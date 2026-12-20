import { CarFront, House, IndianRupee, Landmark, Target, TrendingUp, UserRound, WalletCards } from "lucide-react"
import { useRef, useState } from "react"
import "./BottomNav.css"

const usNavigationItems = [
    { id: "home", label: "Home", Icon: House },
    { id: "accounts", label: "Accounts", Icon: WalletCards },
    { id: "loan", label: "Auto Loan", Icon: CarFront },
    { id: "goals", label: "Goals", Icon: Target },
    { id: "profile", label: "Profile", Icon: UserRound },
]

const indiaNavigationItems = [
    { id: "home", label: "Home", Icon: House },
    { id: "savings", label: "Savings", Icon: IndianRupee },
    { id: "investments", label: "Investments", Icon: TrendingUp },
    { id: "deposits", label: "Deposits", Icon: Landmark },
    { id: "profile", label: "Profile", Icon: UserRound },
]

export default function BottomNav({ activeView, onNavigate, portfolio = "us" }) {
    const navigationItems = portfolio === "india" ? indiaNavigationItems : usNavigationItems
    const activeIndex = Math.max(0, navigationItems.findIndex((item) => item.id === activeView))
    const tabWeights = navigationItems.map((item) => portfolio === "india" && item.id === "investments" ? 1.22 : 1)
    const [dragPosition, setDragPosition] = useState(null)
    const dragRef = useRef(null)
    const suppressClickRef = useRef(false)

    const getHighlightGeometry = (position) => {
        const totalWeight = tabWeights.reduce((sum, weight) => sum + weight, 0)
        const centers = tabWeights.reduce((result, weight, index) => {
            const previousEnd = index === 0 ? 0 : result[index - 1] + tabWeights[index - 1] / (2 * totalWeight)
            result.push(previousEnd + weight / (2 * totalWeight))
            return result
        }, [])
        const safePosition = Math.max(0, Math.min(navigationItems.length - 1, position))
        const startIndex = Math.floor(safePosition)
        const endIndex = Math.min(navigationItems.length - 1, Math.ceil(safePosition))
        const progress = safePosition - startIndex
        const width = (tabWeights[startIndex] + (tabWeights[endIndex] - tabWeights[startIndex]) * progress) / totalWeight
        const center = centers[startIndex] + (centers[endIndex] - centers[startIndex]) * progress

        return { center, left: center - width / 2, width, centers }
    }

    const getDragPosition = (clientX) => {
        const { bounds, startIndex, startX } = dragRef.current
        const startCenter = getHighlightGeometry(startIndex).center
        const centers = getHighlightGeometry(0).centers
        const targetCenter = Math.max(centers[0], Math.min(centers[centers.length - 1], startCenter + (clientX - startX) / bounds.width))
        const upperIndex = centers.findIndex((center) => center >= targetCenter)
        if (upperIndex <= 0) return 0
        const lowerIndex = upperIndex - 1
        return lowerIndex + (targetCenter - centers[lowerIndex]) / (centers[upperIndex] - centers[lowerIndex])
    }

    const handlePointerDown = (event, index) => {
        if (event.pointerType === "mouse" && event.button !== 0) return

        dragRef.current = {
            bounds: event.currentTarget.parentElement.getBoundingClientRect(),
            hasMoved: false,
            startIndex: index,
            startX: event.clientX,
        }
        setDragPosition(index)
        event.currentTarget.setPointerCapture(event.pointerId)
    }

    const handlePointerMove = (event) => {
        const drag = dragRef.current
        if (!drag) return

        if (Math.abs(event.clientX - drag.startX) > 6) {
            drag.hasMoved = true
            suppressClickRef.current = true
            if (event.cancelable) event.preventDefault()
        }

        if (drag.hasMoved) setDragPosition(getDragPosition(event.clientX))
    }

    const finishDrag = (event) => {
        const drag = dragRef.current
        if (!drag) return

        const destinationIndex = Math.round(getDragPosition(event.clientX))
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
        dragRef.current = null
        setDragPosition(null)

        if (!drag.hasMoved) return

        const destination = navigationItems[destinationIndex]
        if (destination && !destination.disabled && destination.id !== activeView) onNavigate(destination.id)
    }

    const cancelDrag = () => {
        dragRef.current = null
        setDragPosition(null)
        suppressClickRef.current = false
    }

    const handleClick = (item) => {
        if (suppressClickRef.current) {
            suppressClickRef.current = false
            return
        }
        if (!item.disabled) onNavigate(item.id)
    }

    return (
        <footer className="bottom-nav-shell">
            <nav className={`bottom-nav ${portfolio === "india" ? "is-india-nav" : ""}`} aria-label="Primary navigation">
                <span className={`bottom-nav-highlight ${dragPosition !== null ? "is-dragging" : ""}`} style={{ "--highlight-left": `${getHighlightGeometry(dragPosition ?? activeIndex).left * 100}%`, "--highlight-width": `${getHighlightGeometry(dragPosition ?? activeIndex).width * 100}%` }} aria-hidden="true" />
                {navigationItems.map((item) => {
                    const NavIcon = item.Icon

                    return (
                        <button
                            key={item.id}
                            type="button"
                            className={activeView === item.id ? "is-active" : ""}
                            aria-current={activeView === item.id ? "page" : undefined}
                            disabled={item.disabled}
                            aria-disabled={item.disabled || undefined}
                            title={item.disabled ? "Investments coming soon" : undefined}
                            onPointerDown={activeView === item.id ? (event) => handlePointerDown(event, activeIndex) : undefined}
                            onPointerMove={activeView === item.id ? handlePointerMove : undefined}
                            onPointerUp={activeView === item.id ? finishDrag : undefined}
                            onPointerCancel={activeView === item.id ? cancelDrag : undefined}
                            onClick={() => handleClick(item)}
                        >
                            <NavIcon size={20} strokeWidth={activeView === item.id ? 2.3 : 1.8} aria-hidden="true" />
                            <span>{item.label}</span>
                        </button>
                    )
                })}
            </nav>
        </footer>
    )
}
