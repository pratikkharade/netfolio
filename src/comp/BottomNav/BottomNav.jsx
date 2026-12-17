import { CarFront, House, IndianRupee, Landmark, Target, TrendingUp, UserRound, WalletCards } from "lucide-react"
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
    { id: "investments", label: "Investments", Icon: TrendingUp, disabled: true },
    { id: "profile", label: "Profile", Icon: UserRound },
]

export default function BottomNav({ activeView, onNavigate, portfolio = "us" }) {
    const navigationItems = portfolio === "india" ? indiaNavigationItems : usNavigationItems
    const activeIndex = Math.max(0, navigationItems.findIndex((item) => item.id === activeView))

    return (
        <footer className="bottom-nav-shell">
            <nav className="bottom-nav" aria-label="Primary navigation">
                <span className="bottom-nav-highlight" style={{ "--active-index": activeIndex }} aria-hidden="true" />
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
                            onClick={() => !item.disabled && onNavigate(item.id)}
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
