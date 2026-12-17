import { ArrowUpRight, BookOpen, ChevronDown, ChevronUp, CircleDollarSign, Coins, Landmark, TrendingUp } from "lucide-react"
import { useState } from "react"
import Card from "../Card/Card.jsx"
import "./IndiaPortfolio.css"

const INDIA_DATA = {
    investments: [
        ["Growth equity fund", "₹5,84,320", "+15.21%"],
        ["Balanced advantage fund", "₹2,76,900", "+11.03%"],
        ["Short duration debt fund", "₹1,48,560", "+6.57%"],
        ["Gold fund", "₹1,37,000", "+14.28%"],
    ],
}

const INDIA_INVESTMENTS_TOTAL = 0

function formatIndianCurrency(value, fallback) {
    if (!Number.isFinite(value)) return fallback || "Unavailable"
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(value)
}

function maturityTime(value) {
    const timestamp = Date.parse(value)
    return Number.isFinite(timestamp) ? timestamp : Number.POSITIVE_INFINITY
}

function getPpfTotals(transactions) {
    const totalDeposits = transactions
        .filter((transaction) => ["deposit", "deposits"].includes(transaction.transaction))
        .reduce((sum, transaction) => sum + transaction.amount, 0)
    const totalInterest = transactions
        .filter((transaction) => transaction.transaction === "interest")
        .reduce((sum, transaction) => sum + transaction.amount, 0)

    return { totalDeposits, totalInterest, balance: totalDeposits + totalInterest }
}

function PageHeader({ eyebrow, title }) {
    return <div className="india-heading"><p className="section-eyebrow">{eyebrow}</p><div className="india-title-row"><h1>{title}</h1><span className="india-page-flag" role="img" aria-label="India portfolio" title="India portfolio">🇮🇳</span></div></div>
}

function Summary({ label, value, change, onClick }) {
    const content = <><div className="india-summary-topline"><span>{label}</span></div><strong>{value}</strong>{change && <small><ArrowUpRight size={15} /> {change}</small>}</>
    return onClick
        ? <button type="button" className="india-summary india-summary-button" onClick={onClick}>{content}</button>
        : <article className="india-summary">{content}</article>
}

function IndiaHome({ hideValues, onNavigate, savingsTotal, depositsTotal, ppfBalance }) {
    const netWorth = savingsTotal + depositsTotal + ppfBalance + INDIA_INVESTMENTS_TOTAL

    return <section className="india-view"><PageHeader eyebrow="OVERVIEW" title="Pratik's Finances" />
        <Card title="Net worth" valueLabel={formatIndianCurrency(netWorth)} tone="primary" featured hideValue={hideValues} />
        <div className="india-stat-grid"><Summary label="Savings" value={hideValues ? "XXXXX" : formatIndianCurrency(savingsTotal)} onClick={() => onNavigate("savings")} /><Summary label="Fixed deposits" value={hideValues ? "XXXXX" : formatIndianCurrency(depositsTotal)} onClick={() => onNavigate("deposits")} /><Summary label="PPF" value={hideValues ? "XXXXX" : formatIndianCurrency(ppfBalance)} onClick={() => onNavigate("deposits")} /><Summary label="Investments" value={hideValues ? "XXXXX" : formatIndianCurrency(INDIA_INVESTMENTS_TOTAL)} /></div>
    </section>
}

function Savings({ hideValues, accounts, status, error }) {
    const total = accounts.reduce((sum, account) => sum + (account.balance || 0), 0)

    return <section className="india-view"><PageHeader eyebrow="ACCOUNTS" title="Savings" /><Summary label="Total savings" value={hideValues ? "XXXXX" : formatIndianCurrency(total)} /><section className="india-panel"><h2>My savings accounts</h2>{status === "loading" ? <p className="india-state">Loading savings accounts…</p> : status === "error" ? <p className="india-state">{error}</p> : accounts.map((account, index) => <div className="india-row" key={`${account.bank}-${index}`}><CircleDollarSign /><span>{account.bank}</span><strong>{hideValues ? "XXXXX" : formatIndianCurrency(account.balance, account.balanceSource)}</strong></div>)}</section></section>
}

function DepositCard({ deposit, hideValues, isOpen, onToggle }) {
    const amount = (value, fallback) => hideValues ? "XXXXX" : formatIndianCurrency(value, fallback)
    const amountFromText = (value) => {
        const numericValue = Number.parseFloat(String(value).replace(/[^\d.-]/g, ""))
        return hideValues ? "XXXXX" : formatIndianCurrency(numericValue, value)
    }
    const details = [
        ["Fixed Deposit Number", deposit.fixedDepositNumber],
        ["Interest Rate", deposit.interestRate],
        ["Maturity Amount", amountFromText(deposit.maturityAmount)],
        ["Interest generated", amountFromText(deposit.totalInterest)],
    ]

    return <article className={`india-deposit-card ${isOpen ? "is-open" : ""}`}>
        <button type="button" className="india-deposit-toggle" onClick={onToggle} aria-expanded={isOpen}>
            <Landmark aria-hidden="true" />
            <span><small>Owner</small><strong>{deposit.owner}</strong></span>
            <span><small>FD amount</small><strong>{amount(deposit.initialBalance, deposit.initialBalanceSource)}</strong></span>
            <span><small>Maturity date</small><strong>{deposit.maturityDate}</strong></span>
            {isOpen ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
        </button>
        <div className="india-deposit-expandable" aria-hidden={!isOpen}>
            <dl className="india-deposit-details">{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        </div>
    </article>
}

function PpfSection({ hideValues, transactions, status, error }) {
    const [isOpen, setIsOpen] = useState(false)
    const { totalDeposits, totalInterest, balance } = getPpfTotals(transactions)
    const value = (amount) => hideValues ? "XXXXX" : amount

    return <section className="india-ppf-section" aria-labelledby="ppf-title">
        <div className="india-ppf-heading"><BookOpen aria-hidden="true" /><h2 id="ppf-title">Public Provident Fund (PPF)</h2></div>
        <article className={`india-ppf-card ${isOpen ? "is-open" : ""}`}>
            <button type="button" className="india-ppf-balance" onClick={() => setIsOpen((open) => !open)} aria-expanded={isOpen}><span className="india-ppf-icon" aria-hidden="true"><BookOpen /></span><span><span className="india-amount-eyebrow">Balance</span><strong>{value(formatIndianCurrency(balance))}</strong></span>{isOpen ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}</button>
            <div className="india-ppf-expandable" aria-hidden={!isOpen}>
                {status === "loading" ? <p className="india-state">Loading PPF transactions…</p> : status === "error" ? <p className="india-state">{error}</p> : <div className="india-ppf-details"><div><span>Total deposits</span><strong>{value(formatIndianCurrency(totalDeposits))}</strong></div><div><span>Total interest</span><strong>{value(formatIndianCurrency(totalInterest))}</strong></div><div><span>Annual contribution</span><strong>{value("₹1,50,000")}</strong></div><div><span>Interest rate</span><strong>7.1%</strong></div></div>}
            </div>
        </article>
    </section>
}

function Deposits({ hideValues, deposits, status, error, ppfTransactions, ppfStatus, ppfError }) {
    const [expandedDeposits, setExpandedDeposits] = useState(() => new Set())
    const [isFdsOpen, setIsFdsOpen] = useState(false)
    const total = deposits.reduce((sum, deposit) => sum + (deposit.initialBalance || 0), 0)
    const sortedDeposits = [...deposits].sort((first, second) => maturityTime(first.maturityDate) - maturityTime(second.maturityDate))
    const depositIds = sortedDeposits.map((deposit, index) => `${deposit.fixedDepositNumber}-${index}`)
    const areAllExpanded = depositIds.length > 0 && depositIds.every((id) => expandedDeposits.has(id))

    const toggleDeposit = (id) => {
        setExpandedDeposits((current) => {
            const next = new Set(current)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }

    const toggleAllDeposits = () => {
        setExpandedDeposits(areAllExpanded ? new Set() : new Set(depositIds))
    }

    return <section className="india-view"><PageHeader eyebrow="ACCOUNTS" title="Deposits" /><PpfSection hideValues={hideValues} transactions={ppfTransactions} status={ppfStatus} error={ppfError} /><section className={`india-fds-section ${isFdsOpen ? "is-open" : ""}`}><div className="india-fds-heading"><Coins aria-hidden="true" /><h2>Fixed Deposits ({sortedDeposits.length})</h2></div><button type="button" className="india-fds-balance" onClick={() => setIsFdsOpen((open) => !open)} aria-expanded={isFdsOpen}><span className="india-fds-icon" aria-hidden="true"><Coins /></span><span><span className="india-amount-eyebrow">Total FD Balances</span><strong>{hideValues ? "XXXXX" : formatIndianCurrency(total)}</strong></span>{isFdsOpen ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}</button><div className="india-fds-expandable" aria-hidden={!isFdsOpen} inert={!isFdsOpen}><div className="india-fds-content"><div className="india-fds-list-actions">{sortedDeposits.length > 0 && <button type="button" onClick={toggleAllDeposits}>{areAllExpanded ? "Collapse All" : "Expand All"}</button>}</div>{status === "loading" ? <p className="india-state">Loading fixed deposits…</p> : status === "error" ? <p className="india-state">{error}</p> : sortedDeposits.map((deposit, index) => { const id = depositIds[index]; return <DepositCard key={id} deposit={deposit} hideValues={hideValues} isOpen={expandedDeposits.has(id)} onToggle={() => toggleDeposit(id)} /> })}</div></div></section></section>
}

function Investments({ hideValues }) {
    return <section className="india-view"><PageHeader eyebrow="INDIA PORTFOLIO" title="Investments" /><Summary label="Portfolio value" value={hideValues ? "XXXXX" : "₹12,46,780"} change="12.84% vs. invested" /><section className="india-panel"><h2>Holdings</h2>{INDIA_DATA.investments.map(([name, value, change]) => <div className="india-row" key={name}><TrendingUp /><span>{name}<small>{change}</small></span><strong>{hideValues ? "XXXXX" : value}</strong></div>)}</section></section>
}

export default function IndiaPortfolio({ view, hideValues, onNavigate, savingsAccounts, savingsStatus, savingsError, deposits, depositsStatus, depositsError, ppfTransactions, ppfStatus, ppfError }) {
    const savingsTotal = savingsAccounts.reduce((sum, account) => sum + (account.balance || 0), 0)
    const depositsTotal = deposits.reduce((sum, deposit) => sum + (deposit.initialBalance || 0), 0)
    const { balance: ppfBalance } = getPpfTotals(ppfTransactions)

    if (view === "savings") return <Savings hideValues={hideValues} accounts={savingsAccounts} status={savingsStatus} error={savingsError} />
    if (view === "deposits") return <Deposits hideValues={hideValues} deposits={deposits} status={depositsStatus} error={depositsError} ppfTransactions={ppfTransactions} ppfStatus={ppfStatus} ppfError={ppfError} />
    if (view === "investments") return <Investments hideValues={hideValues} />
    return <IndiaHome hideValues={hideValues} onNavigate={onNavigate} savingsTotal={savingsTotal} depositsTotal={depositsTotal} ppfBalance={ppfBalance} />
}
