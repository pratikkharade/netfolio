import { useEffect, useMemo, useRef, useState } from "react"
import { AlertCircle, Clock3, RefreshCw } from "lucide-react"
import { data_url, goals_url, india_deposits_fds_url, india_deposits_ppf_url, india_investments_gold_url, india_investments_hdfc_giip_url, india_savings_url, loan_history_url, loan_summary_url } from "../../config.jsx"
import { getTotalByType } from "../helpers.jsx"
import BottomNav from "../BottomNav/BottomNav.jsx"
import Details from "../Details/Details.jsx"
import Goals from "../Goals/Goals.jsx"
import { parseGoalsCSV } from "../Goals/goalsData.js"
import Header from "../Header/Header.jsx"
import IndiaPortfolio from "../India/IndiaPortfolio.jsx"
import LoanDetails from "../Loan/LoanDetails.jsx"
import Overview from "../Overview/Overview.jsx"
import Profile from "../Profile/Profile.jsx"
import PrivacyUnlock from "../PrivacyUnlock/PrivacyUnlock.jsx"
import { parseLoanData } from "../Loan/loanData.js"
import { parseCSV } from "../../utils/csv.js"
import "./Home.css"

const EMPTY_CATEGORIES = {
    checking: [],
    saving: [],
    investment: [],
    retirement: [],
    rent: [],
    cc: [],
}

const VALUES_HIDDEN_KEY = "netfolio-values-hidden"
const PORTFOLIO_KEY = "netfolio-active-portfolio"
const US_VIEW_HASHES = {
    home: "#home",
    accounts: "#accounts",
    goals: "#goals",
    loan: "#auto-loan",
    profile: "#profile",
}
const INDIA_VIEW_HASHES = {
    home: "#india-home",
    savings: "#india-savings",
    deposits: "#india-deposits",
    investments: "#india-investments",
    profile: "#india-profile",
}

function getRouteFromHash() {
    const indiaView = Object.entries(INDIA_VIEW_HASHES).find(([, hash]) => hash === window.location.hash)?.[0]
    if (indiaView) return { portfolio: "india", view: indiaView }

    const usView = Object.entries(US_VIEW_HASHES).find(([, hash]) => hash === window.location.hash)?.[0]
    if (usView) return { portfolio: "us", view: usView }

    return { portfolio: localStorage.getItem(PORTFOLIO_KEY) === "india" ? "india" : "us", view: "home" }
}

function createEmptyCategories() {
    return Object.fromEntries(
        Object.keys(EMPTY_CATEGORIES).map((category) => [category, []])
    )
}

function parsePortfolioCSV(rawData) {
    const rows = parseCSV(rawData)

    const updatedAt = rows[0]?.[1]?.trim() || null
    const accounts = rows
        .slice(2)
        .filter((row) => row.length >= 4 && row[0]?.trim())
        .map((row) => ({
            name: row[0].trim(),
            type: row[1]?.trim(),
            category: row[2]?.trim(),
            balance: Number.parseFloat(row[3] || 0),
        }))
        .filter((account) => Number.isFinite(account.balance) && account.balance !== 0)

    return { accounts, updatedAt }
}

function parseIndiaSavingsCSV(rawData) {
    return parseCSV(rawData)
        .slice(1)
        .filter((row) => row.some((cell) => cell.trim()))
        .map((row) => {
            const balanceSource = row[1]?.trim() || ""
            const balance = Number.parseFloat(balanceSource.replace(/[^\d.-]/g, ""))
            return {
                bank: row[0]?.trim() || "Unnamed account",
                balance: Number.isFinite(balance) ? balance : null,
                balanceSource,
            }
        })
}

function parseIndiaDepositsCSV(rawData) {
    return parseCSV(rawData)
        .slice(1)
        .filter((row) => row.some((cell) => cell.trim()))
        .map((row) => {
            const initialBalanceSource = row[2]?.trim() || ""
            const initialBalance = Number.parseFloat(initialBalanceSource.replace(/[^\d.-]/g, ""))
            return {
                owner: row[0]?.trim() || "Unnamed owner",
                fixedDepositNumber: row[1]?.trim() || "—",
                initialBalance: Number.isFinite(initialBalance) ? initialBalance : null,
                initialBalanceSource,
                maturityAmount: row[3]?.trim() || "—",
                totalInterest: row[4]?.trim() || "—",
                maturityDate: row[5]?.trim() || "—",
                interestRate: row[6]?.trim() || "—",
            }
        })
}

function parseIndiaPpfCSV(rawData) {
    return parseCSV(rawData)
        .slice(1)
        .filter((row) => row.some((cell) => cell.trim()))
        .map((row) => {
            const amountSource = row[2]?.trim() || ""
            const amount = Number.parseFloat(amountSource.replace(/[^\d.-]/g, ""))
            return {
                transaction: row[1]?.trim().toLowerCase() || "",
                amount: Number.isFinite(amount) ? amount : 0,
            }
        })
}

function parseIndiaGoldCSV(rawData) {
    const rows = parseCSV(rawData)
    const rate = Number.parseFloat((rows[0]?.[1] || "").replace(/[^\d.-]/g, ""))

    return {
        ratePerTenGrams: Number.isFinite(rate) ? rate : null,
        holdings: rows
            .slice(2)
            .filter((row) => row.some((cell) => cell.trim()))
            .map((row) => {
                const weight = Number.parseFloat((row[2] || "").replace(/[^\d.-]/g, ""))
                const value = Number.parseFloat((row[3] || "").replace(/[^\d.-]/g, ""))
                return {
                    type: row[0]?.trim().toLowerCase() || "",
                    subtype: row[1]?.trim() || "Unspecified",
                    weight: Number.isFinite(weight) ? weight : 0,
                    value: Number.isFinite(value) ? value : 0,
                }
            }),
    }
}

function parseIndiaGiipCSV(rawData) {
    return Object.fromEntries(
        parseCSV(rawData)
            .filter((row) => row[0]?.trim())
            .map((row) => [row[0].trim().toLowerCase(), row[1]?.trim() || ""])
    )
}

async function fetchCSV(url, signal) {
    const separator = url.includes("?") ? "&" : "?"
    const response = await fetch(`${url}${separator}t=${Date.now()}`, {
        signal,
        cache: "no-store",
    })
    if (!response.ok) throw new Error(`Request failed with status ${response.status}`)
    return response.text()
}

export default function FinanceApp({ setIsAuthenticated, theme, onThemeChange }) {
    const contentRef = useRef(null)
    const toastTimeoutRef = useRef(null)
    const [data, setData] = useState([])
    const [date, setDate] = useState(null)
    const [status, setStatus] = useState("loading")
    const [error, setError] = useState("")
    const [requestKey, setRequestKey] = useState(0)
    const [loanData, setLoanData] = useState(null)
    const [loanStatus, setLoanStatus] = useState("loading")
    const [loanError, setLoanError] = useState("")
    const [goalDefinitions, setGoalDefinitions] = useState([])
    const [goalsStatus, setGoalsStatus] = useState("loading")
    const [goalsError, setGoalsError] = useState("")
    const [indiaSavings, setIndiaSavings] = useState([])
    const [indiaSavingsStatus, setIndiaSavingsStatus] = useState("loading")
    const [indiaSavingsError, setIndiaSavingsError] = useState("")
    const [indiaDeposits, setIndiaDeposits] = useState([])
    const [indiaDepositsStatus, setIndiaDepositsStatus] = useState("loading")
    const [indiaDepositsError, setIndiaDepositsError] = useState("")
    const [indiaPpfTransactions, setIndiaPpfTransactions] = useState([])
    const [indiaPpfStatus, setIndiaPpfStatus] = useState("loading")
    const [indiaPpfError, setIndiaPpfError] = useState("")
    const [indiaGold, setIndiaGold] = useState({ ratePerTenGrams: null, holdings: [] })
    const [indiaGoldStatus, setIndiaGoldStatus] = useState("loading")
    const [indiaGoldError, setIndiaGoldError] = useState("")
    const [indiaGiip, setIndiaGiip] = useState({})
    const [indiaGiipStatus, setIndiaGiipStatus] = useState("loading")
    const [indiaGiipError, setIndiaGiipError] = useState("")
    const [hideValues, setHideValues] = useState(
        () => localStorage.getItem(VALUES_HIDDEN_KEY) === "true"
    )
    const [isUnlockOpen, setIsUnlockOpen] = useState(false)
    const initialRoute = getRouteFromHash()
    const [portfolio, setPortfolio] = useState(initialRoute.portfolio)
    const [activeView, setActiveView] = useState(initialRoute.view)
    const [showUpdateToast, setShowUpdateToast] = useState(false)

    useEffect(() => {
        const handleHashChange = () => {
            const route = getRouteFromHash()
            setPortfolio(route.portfolio)
            setActiveView(route.view)
        }
        window.addEventListener("hashchange", handleHashChange)
        return () => window.removeEventListener("hashchange", handleHashChange)
    }, [])

    useEffect(() => {
        contentRef.current?.scrollTo({ top: 0, behavior: "auto" })
    }, [activeView, portfolio])

    useEffect(() => {
        const controller = new AbortController()
        let isCancelled = false

        fetchCSV(data_url, controller.signal)
            .then(parsePortfolioCSV)
            .then((spreadsheetPortfolio) => {
                if (isCancelled) return

                setDate(spreadsheetPortfolio.updatedAt)
                setData(spreadsheetPortfolio.accounts)
                setStatus("success")
                setError("")
                setShowUpdateToast(true)
                window.clearTimeout(toastTimeoutRef.current)
                toastTimeoutRef.current = window.setTimeout(
                    () => setShowUpdateToast(false),
                    3000
                )
            })
            .catch((fetchError) => {
                if (fetchError.name === "AbortError") return
                setStatus("error")
                setError("We couldn’t load your latest account data.")
            })

        Promise.all([
            fetchCSV(loan_summary_url, controller.signal),
            fetchCSV(loan_history_url, controller.signal),
        ])
            .then(([summaryCSV, historyCSV]) => {
                const nextLoanData = parseLoanData(summaryCSV, historyCSV)
                if (nextLoanData.summary.currentBalance === null && nextLoanData.payments.length === 0) {
                    throw new Error("The loan spreadsheet does not contain recognizable data.")
                }
                return nextLoanData
            })
            .then((nextLoanData) => {
                if (isCancelled) return

                setLoanData(nextLoanData)
                setLoanStatus("success")
                setLoanError("")
            })
            .catch((fetchError) => {
                if (fetchError.name === "AbortError") return
                setLoanData(null)
                setLoanStatus("error")
                setLoanError("Make both loan tabs available to anyone with the link, then refresh.")
            })

        fetchCSV(goals_url, controller.signal)
            .then(parseGoalsCSV)
            .then((nextGoals) => {
                if (nextGoals.length === 0) throw new Error("The goals tab does not contain any enabled goals.")
                if (isCancelled) return

                setGoalDefinitions(nextGoals)
                setGoalsStatus("success")
                setGoalsError("")
            })
            .catch((fetchError) => {
                if (fetchError.name === "AbortError") return
                setGoalDefinitions([])
                setGoalsStatus("error")
                setGoalsError(fetchError.message || "Check the goals tab and refresh again.")
            })

        fetchCSV(india_savings_url, controller.signal)
            .then(parseIndiaSavingsCSV)
            .then((nextIndiaSavings) => {
                if (isCancelled) return

                setIndiaSavings(nextIndiaSavings)
                setIndiaSavingsStatus("success")
                setIndiaSavingsError("")
            })
            .catch((fetchError) => {
                if (fetchError.name === "AbortError") return
                setIndiaSavings([])
                setIndiaSavingsStatus("error")
                setIndiaSavingsError("We couldn’t load India savings.")
            })

        fetchCSV(india_deposits_fds_url, controller.signal)
            .then(parseIndiaDepositsCSV)
            .then((nextIndiaDeposits) => {
                if (isCancelled) return

                setIndiaDeposits(nextIndiaDeposits)
                setIndiaDepositsStatus("success")
                setIndiaDepositsError("")
            })
            .catch((fetchError) => {
                if (fetchError.name === "AbortError") return
                setIndiaDeposits([])
                setIndiaDepositsStatus("error")
                setIndiaDepositsError("We couldn’t load fixed deposits.")
            })

        fetchCSV(india_deposits_ppf_url, controller.signal)
            .then(parseIndiaPpfCSV)
            .then((nextPpfTransactions) => {
                if (isCancelled) return

                setIndiaPpfTransactions(nextPpfTransactions)
                setIndiaPpfStatus("success")
                setIndiaPpfError("")
            })
            .catch((fetchError) => {
                if (fetchError.name === "AbortError") return
                setIndiaPpfTransactions([])
                setIndiaPpfStatus("error")
                setIndiaPpfError("We couldn’t load PPF transactions.")
            })

        fetchCSV(india_investments_gold_url, controller.signal)
            .then(parseIndiaGoldCSV)
            .then((nextIndiaGold) => {
                if (isCancelled) return

                setIndiaGold(nextIndiaGold)
                setIndiaGoldStatus("success")
                setIndiaGoldError("")
            })
            .catch((fetchError) => {
                if (fetchError.name === "AbortError") return
                setIndiaGold({ ratePerTenGrams: null, holdings: [] })
                setIndiaGoldStatus("error")
                setIndiaGoldError("We couldn’t load gold investments.")
            })

        fetchCSV(india_investments_hdfc_giip_url, controller.signal)
            .then(parseIndiaGiipCSV)
            .then((nextIndiaGiip) => {
                if (isCancelled) return

                setIndiaGiip(nextIndiaGiip)
                setIndiaGiipStatus("success")
                setIndiaGiipError("")
            })
            .catch((fetchError) => {
                if (fetchError.name === "AbortError") return
                setIndiaGiip({})
                setIndiaGiipStatus("error")
                setIndiaGiipError("We couldn’t load HDFC GIIP.")
            })

        return () => {
            isCancelled = true
            controller.abort()
            window.clearTimeout(toastTimeoutRef.current)
        }
    }, [requestKey])

    const categories = useMemo(() => data.reduce((groups, item) => {
        if (groups[item.category]) groups[item.category].push(item)
        return groups
    }, createEmptyCategories()), [data])

    const totalAssets = useMemo(() => getTotalByType(data, "asset"), [data])
    const totalLiabilities = useMemo(() => getTotalByType(data, "liability"), [data])
    const netWorth = totalAssets - totalLiabilities
    const isLoading = status === "loading"

    const handleRefresh = () => {
        window.clearTimeout(toastTimeoutRef.current)
        setShowUpdateToast(false)
        setStatus("loading")
        setError("")
        setLoanStatus("loading")
        setLoanError("")
        setGoalsStatus("loading")
        setGoalsError("")
        setIndiaSavingsStatus("loading")
        setIndiaSavingsError("")
        setIndiaDepositsStatus("loading")
        setIndiaDepositsError("")
        setIndiaPpfStatus("loading")
        setIndiaPpfError("")
        setIndiaGoldStatus("loading")
        setIndiaGoldError("")
        setIndiaGiipStatus("loading")
        setIndiaGiipError("")
        setRequestKey((key) => key + 1)
    }

    const handleToggleValues = () => {
        if (hideValues) {
            setIsUnlockOpen(true)
            return
        }

        localStorage.setItem(VALUES_HIDDEN_KEY, "true")
        setHideValues(true)
    }

    const handleNavigate = (view) => {
        const viewHashes = portfolio === "india" ? INDIA_VIEW_HASHES : US_VIEW_HASHES
        const nextHash = viewHashes[view]
        if (window.location.hash === nextHash) {
            setActiveView(view)
            return
        }

        window.location.hash = nextHash
    }

    const handlePortfolioChange = (nextPortfolio) => {
        localStorage.setItem(PORTFOLIO_KEY, nextPortfolio)
        const nextHash = nextPortfolio === "india" ? INDIA_VIEW_HASHES.home : US_VIEW_HASHES.home
        setPortfolio(nextPortfolio)
        setActiveView("home")
        window.location.hash = nextHash
    }

    const showPortfolioError = portfolio === "us" && status === "error" && (activeView === "home" || activeView === "accounts")

    return (
        <div className="home-container">
            <Header
                isLoading={isLoading}
                onRefresh={handleRefresh}
                hideValues={hideValues}
                onToggleValues={handleToggleValues}
                homeHash={portfolio === "india" ? INDIA_VIEW_HASHES.home : US_VIEW_HASHES.home}
            />

            <main id="app-content" className="app-main" ref={contentRef}>
                <div className={`app-main-inner app-view-${activeView}`}>
                    {showPortfolioError ? (
                        <section className="dashboard-error" role="alert" aria-live="polite">
                            <div className="dashboard-error-icon" aria-hidden="true">
                                <AlertCircle size={22} />
                            </div>
                            <div>
                                <h2>Couldn’t load your portfolio</h2>
                                <p>{error} Check your connection and try again.</p>
                            </div>
                            <button type="button" onClick={handleRefresh}>
                                <RefreshCw size={16} aria-hidden="true" />
                                Try again
                            </button>
                        </section>
                    ) : portfolio === "india" && activeView !== "profile" ? (
                        <IndiaPortfolio
                            view={activeView}
                            hideValues={hideValues}
                            onNavigate={handleNavigate}
                            onPortfolioChange={handlePortfolioChange}
                            savingsAccounts={indiaSavings}
                            savingsStatus={indiaSavingsStatus}
                            savingsError={indiaSavingsError}
                            deposits={indiaDeposits}
                            depositsStatus={indiaDepositsStatus}
                            depositsError={indiaDepositsError}
                            ppfTransactions={indiaPpfTransactions}
                            ppfStatus={indiaPpfStatus}
                            ppfError={indiaPpfError}
                            gold={indiaGold}
                            goldStatus={indiaGoldStatus}
                            goldError={indiaGoldError}
                            giip={indiaGiip}
                            giipStatus={indiaGiipStatus}
                            giipError={indiaGiipError}
                        />
                    ) : activeView === "home" ? (
                        <Overview
                            netWorth={netWorth}
                            totalAssets={totalAssets}
                            totalLiabilities={totalLiabilities}
                            isLoading={isLoading}
                            loanSummary={loanData?.summary}
                            loanStatus={loanStatus}
                            hideValues={hideValues}
                            onPortfolioChange={handlePortfolioChange}
                        />
                    ) : activeView === "accounts" ? (
                        <Details
                            categories={categories}
                            netWorth={netWorth}
                            totalAssets={totalAssets}
                            totalLiabilities={totalLiabilities}
                            isLoading={isLoading}
                            hideValues={hideValues}
                            onPortfolioChange={handlePortfolioChange}
                        />
                    ) : activeView === "goals" ? (
                        <Goals
                            definitions={goalDefinitions}
                            accounts={data}
                            metrics={{
                                "net worth": netWorth,
                                "total assets": totalAssets,
                                "total liabilities": totalLiabilities,
                            }}
                            status={goalsStatus === "error" || status === "error" ? "error" : goalsStatus === "loading" || status === "loading" ? "loading" : "success"}
                            error={goalsStatus === "error" ? goalsError : error}
                            hideValues={hideValues}
                            onPortfolioChange={handlePortfolioChange}
                        />
                    ) : activeView === "loan" ? (
                        <section className="loan-page" aria-labelledby="auto-loan-page-title">
                            <div className="loan-page-heading">
                                <p className="section-eyebrow">FINANCING</p>
                                <div className="page-title-row"><h1 id="auto-loan-page-title">Auto Loan</h1><button type="button" className="us-page-flag" aria-label="Double-click to switch to India portfolio" title="Double-click to switch to India" onDoubleClick={() => handlePortfolioChange("india")}>🇺🇸</button></div>
                            </div>
                            <LoanDetails
                                loanData={loanData}
                                status={loanStatus}
                                error={loanError}
                                hideValues={hideValues}
                            />
                        </section>
                    ) : (
                        <Profile
                            date={date}
                            isLoading={isLoading}
                            hasError={status === "error"}
                            setIsAuthenticated={setIsAuthenticated}
                            theme={theme}
                            onThemeChange={onThemeChange}
                            portfolio={portfolio}
                            onPortfolioChange={handlePortfolioChange}
                        />
                    )}
                </div>
            </main>

            <BottomNav activeView={activeView} onNavigate={handleNavigate} portfolio={portfolio} />

            {showUpdateToast && (
                <div className="update-toast" role="status" aria-live="polite">
                    <Clock3 size={16} aria-hidden="true" />
                    <span>Last updated</span>
                    <strong>{date || "recently"}</strong>
                </div>
            )}

            {isUnlockOpen && (
                <PrivacyUnlock
                    onCancel={() => setIsUnlockOpen(false)}
                    onUnlock={() => {
                        localStorage.removeItem(VALUES_HIDDEN_KEY)
                        setHideValues(false)
                        setIsUnlockOpen(false)
                    }}
                />
            )}
        </div>
    )
}
