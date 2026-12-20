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
    { id: "deposits", label: "Deposits", Icon: Landmark },
    { id: "investments", label: "Investments", Icon: TrendingUp },
    { id: "profile", label: "Profile", Icon: UserRound },
]

export default function BottomNav({ activeView, onNavigate, portfolio = "us" }) {
    const navigationItems = portfolio === "india" ? indiaNavigationItems : usNavigationItems
    const activeIndex = Math.max(0, navigationItems.findIndex((item) => item.id === activeView))
    const [dragPosition, setDragPosition] = useState(null)
    const dragRef = useRef(null)
    const suppressClickRef = useRef(false)

    const getDragPosition = (clientX) => {
        const { bounds, startIndex, startX } = dragRef.current
        const tabWidth = bounds.width / navigationItems.length
        return Math.max(0, Math.min(navigationItems.length - 1, startIndex + (clientX - startX) / tabWidth))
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

        const tabWidth = drag.bounds.width / navigationItems.length
        const destinationIndex = Math.round(Math.max(0, Math.min(navigationItems.length - 1, drag.startIndex + (event.clientX - drag.startX) / tabWidth)))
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
            <nav className="bottom-nav" aria-label="Primary navigation">
                <span className={`bottom-nav-highlight ${dragPosition !== null ? "is-dragging" : ""}`} style={{ "--active-index": dragPosition ?? activeIndex }} aria-hidden="true" />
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
