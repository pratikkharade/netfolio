import { ArrowUpRight, BookOpen, ChevronDown, ChevronUp, CircleDollarSign, Coins, Landmark, Scale, Sparkles, Tag } from "lucide-react"
import { useState } from "react"
import Card from "../Card/Card.jsx"
import "./IndiaPortfolio.css"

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

function sumGoldHoldings(holdings) {
    return holdings.reduce((total, holding) => ({
        weight: total.weight + holding.weight,
        value: total.value + holding.value,
    }), { weight: 0, value: 0 })
}

function formatWeight(value) {
    return `${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value)} gms`
}

const GIIP_MONEY_FIELDS = new Set(["target", "paid-so-far", "life-cover", "annual-return", "lump-sum-return"])

function formatGiipLabel(key) {
    return key.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function formatGiipValue(key, value) {
    const numericValue = Number.parseFloat(String(value).replace(/[^\d.-]/g, ""))
    if (!Number.isFinite(numericValue)) return value || "Unavailable"
    if (GIIP_MONEY_FIELDS.has(key)) return formatIndianCurrency(numericValue)
    if (key === "total-years" || key === "years-left") return `${numericValue} years`
    return value
}

function GoldBarsIcon(props) {
    return <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <path d="M18 10h12l5 11H13z" />
        <path d="M9 22h13l5 12H4z" />
        <path d="M26 22h13l5 12H21z" />
        <path d="M24 5V1M14 8l-3-4M34 8l3-4" />
    </svg>
}

function RingIcon(props) {
    return <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <circle cx="24" cy="30" r="13" />
        <path d="m17 17 3-8h8l3 8-7 6zM20 9l4 6 4-6" />
    </svg>
}

function PageHeader({ eyebrow, title, onPortfolioChange }) {
    return <div className="india-heading"><p className="section-eyebrow">{eyebrow}</p><div className="india-title-row"><h1>{title}</h1><button type="button" className="india-page-flag" aria-label="Double-click to switch to US portfolio" title="Double-click to switch to US" onDoubleClick={() => onPortfolioChange("us")}>🇮🇳</button></div></div>
}

function Summary({ label, value, change, onClick }) {
    const content = <><div className="india-summary-topline"><span>{label}</span></div><strong>{value}</strong>{change && <small><ArrowUpRight size={15} /> {change}</small>}</>
    return onClick
        ? <button type="button" className="india-summary india-summary-button" onClick={onClick}>{content}</button>
        : <article className="india-summary">{content}</article>
}

function IndiaHome({ hideValues, onNavigate, savingsTotal, depositsTotal, ppfBalance, investmentsTotal, onPortfolioChange }) {
    const netWorth = savingsTotal + depositsTotal + ppfBalance + investmentsTotal

    return <section className="india-view"><PageHeader eyebrow="OVERVIEW" title="Pratik's Finances" onPortfolioChange={onPortfolioChange} />
        <Card title="Net worth" valueLabel={formatIndianCurrency(netWorth)} tone="primary" featured hideValue={hideValues} />
        <div className="india-stat-grid"><Summary label="Savings" value={hideValues ? "XXXXX" : formatIndianCurrency(savingsTotal)} onClick={() => onNavigate("savings")} /><Summary label="Fixed deposits" value={hideValues ? "XXXXX" : formatIndianCurrency(depositsTotal)} onClick={() => onNavigate("deposits")} /><Summary label="PPF" value={hideValues ? "XXXXX" : formatIndianCurrency(ppfBalance)} onClick={() => onNavigate("deposits")} /><Summary label="Investments" value={hideValues ? "XXXXX" : formatIndianCurrency(investmentsTotal)} onClick={() => onNavigate("investments")} /></div>
    </section>
}

function Savings({ hideValues, accounts, status, error, onPortfolioChange }) {
    const total = accounts.reduce((sum, account) => sum + (account.balance || 0), 0)

    return <section className="india-view"><PageHeader eyebrow="CASH RESERVES" title="Savings" onPortfolioChange={onPortfolioChange} /><Summary label="Total savings" value={hideValues ? "XXXXX" : formatIndianCurrency(total)} /><section className="india-panel"><h2>My savings accounts</h2>{status === "loading" ? <p className="india-state">Loading savings accounts…</p> : status === "error" ? <p className="india-state">{error}</p> : accounts.map((account, index) => <div className="india-row" key={`${account.bank}-${index}`}><CircleDollarSign /><span>{account.bank}</span><strong>{hideValues ? "XXXXX" : formatIndianCurrency(account.balance, account.balanceSource)}</strong></div>)}</section></section>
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

function Deposits({ hideValues, deposits, status, error, ppfTransactions, ppfStatus, ppfError, onPortfolioChange }) {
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

    return <section className="india-view"><PageHeader eyebrow="GUARANTEED RETURNS" title="Deposits" onPortfolioChange={onPortfolioChange} /><PpfSection hideValues={hideValues} transactions={ppfTransactions} status={ppfStatus} error={ppfError} /><section className={`india-fds-section ${isFdsOpen ? "is-open" : ""}`}><div className="india-fds-heading"><Coins aria-hidden="true" /><h2>Fixed Deposits ({sortedDeposits.length})</h2></div><button type="button" className="india-fds-balance" onClick={() => setIsFdsOpen((open) => !open)} aria-expanded={isFdsOpen}><span className="india-fds-icon" aria-hidden="true"><Coins /></span><span><span className="india-amount-eyebrow">Total FD Balances</span><strong>{hideValues ? "XXXXX" : formatIndianCurrency(total)}</strong></span>{isFdsOpen ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}</button><div className="india-fds-expandable" aria-hidden={!isFdsOpen} inert={!isFdsOpen}><div className="india-fds-content"><div className="india-fds-list-actions">{sortedDeposits.length > 0 && <button type="button" onClick={toggleAllDeposits}>{areAllExpanded ? "Collapse All" : "Expand All"}</button>}</div>{status === "loading" ? <p className="india-state">Loading fixed deposits…</p> : status === "error" ? <p className="india-state">{error}</p> : sortedDeposits.map((deposit, index) => { const id = depositIds[index]; return <DepositCard key={id} deposit={deposit} hideValues={hideValues} isOpen={expandedDeposits.has(id)} onToggle={() => toggleDeposit(id)} /> })}</div></div></section></section>
}

function GoldCard({ title, value, hideValues, icon, children }) {
    const [isOpen, setIsOpen] = useState(false)

    return <article className={`india-gold-card ${isOpen ? "is-open" : ""}`}>
        <button type="button" className="india-gold-toggle" onClick={() => setIsOpen((open) => !open)} aria-expanded={isOpen}>
            {icon}
            <span>{title}</span>
            <strong>{hideValues ? "XXXXX" : formatIndianCurrency(value)}</strong>
            {isOpen ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
        </button>
        <div className="india-gold-expandable" aria-hidden={!isOpen}>{children}</div>
    </article>
}

function GoldSection({ hideValues, gold, status, error }) {
    const pureGold = gold.holdings.filter((holding) => holding.type === "pure")
    const jewellery = gold.holdings.filter((holding) => holding.type === "jewellery")
    const pureTotal = sumGoldHoldings(pureGold)
    const jewelleryTotal = sumGoldHoldings(jewellery)
    const totalGoldValue = pureTotal.value + jewelleryTotal.value

    return <section className="india-gold-section" aria-labelledby="gold-title">
        <div className="india-gold-heading"><GoldBarsIcon aria-hidden="true" /><h2 id="gold-title">Gold</h2><strong>{hideValues ? "XXXXX" : formatIndianCurrency(totalGoldValue)}</strong></div>
        <div className="india-gold-content">
            {status === "loading" ? <p className="india-state">Loading gold investments…</p> : status === "error" ? <p className="india-state">{error}</p> : <><GoldCard title="Pure gold" value={pureTotal.value} hideValues={hideValues} icon={<GoldBarsIcon aria-hidden="true" />}><div className="india-pure-gold-details"><div><Scale aria-hidden="true" /><span>Total weight</span><strong>{hideValues ? "XXXXX" : formatWeight(pureTotal.weight)}</strong></div><div><Tag aria-hidden="true" /><span>Current rate (per 10 gms)</span><strong>{hideValues ? "XXXXX" : formatIndianCurrency(gold.ratePerTenGrams)}</strong></div></div></GoldCard><GoldCard title="Jewellery" value={jewelleryTotal.value} hideValues={hideValues} icon={<Sparkles aria-hidden="true" />}><div className="india-jewellery-list">{jewellery.map((item, index) => <div className="india-jewellery-item" key={`${item.subtype}-${index}`}><RingIcon aria-hidden="true" /><span><small>Subtype</small><strong>{item.subtype}</strong></span><span><small>Total weight</small><strong>{hideValues ? "XXXXX" : formatWeight(item.weight)}</strong></span><span><small>Value</small><strong>{hideValues ? "XXXXX" : formatIndianCurrency(item.value)}</strong></span></div>)}</div></GoldCard></>}
        </div>
    </section>
}

function GiipSection({ hideValues, data, status, error }) {
    const [isOpen, setIsOpen] = useState(false)
    const paidSoFar = formatGiipValue("paid-so-far", data["paid-so-far"])
    const details = Object.entries(data).filter(([key]) => key !== "paid-so-far")

    return <section className="india-giip-section" aria-labelledby="giip-title">
        <div className="india-giip-heading"><Landmark aria-hidden="true" /><h2 id="giip-title">HDFC GIIP</h2></div>
        <article className={`india-giip-card ${isOpen ? "is-open" : ""}`}>
            <button type="button" className="india-giip-toggle" onClick={() => setIsOpen((open) => !open)} aria-expanded={isOpen}><span className="india-amount-eyebrow">Paid so far</span><strong>{hideValues ? "XXXXX" : paidSoFar}</strong>{isOpen ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}</button>
            <div className="india-giip-expandable" aria-hidden={!isOpen}>{status === "loading" ? <p className="india-state">Loading HDFC GIIP…</p> : status === "error" ? <p className="india-state">{error}</p> : <div className="india-giip-details">{details.map(([key, value]) => <div key={key}><span>{formatGiipLabel(key)}</span><strong>{hideValues ? "XXXXX" : formatGiipValue(key, value)}</strong></div>)}</div>}</div>
        </article>
    </section>
}

function Investments({ hideValues, gold, status, error, giip, giipStatus, giipError, onPortfolioChange }) {
    return <section className="india-view"><PageHeader eyebrow="LONG-TERM GROWTH" title="Investments" onPortfolioChange={onPortfolioChange} /><div className="india-investment-stack"><GoldSection hideValues={hideValues} gold={gold} status={status} error={error} /><GiipSection hideValues={hideValues} data={giip} status={giipStatus} error={giipError} /></div></section>
}

export default function IndiaPortfolio({ view, hideValues, onNavigate, onPortfolioChange, savingsAccounts, savingsStatus, savingsError, deposits, depositsStatus, depositsError, ppfTransactions, ppfStatus, ppfError, gold, goldStatus, goldError, giip, giipStatus, giipError }) {
    const savingsTotal = savingsAccounts.reduce((sum, account) => sum + (account.balance || 0), 0)
    const depositsTotal = deposits.reduce((sum, deposit) => sum + (deposit.initialBalance || 0), 0)
    const { balance: ppfBalance } = getPpfTotals(ppfTransactions)
    const goldTotal = sumGoldHoldings(gold.holdings).value
    const giipPaidSoFar = Number.parseFloat(String(giip["paid-so-far"] || "").replace(/[^\d.-]/g, ""))
    const investmentsTotal = goldTotal + (Number.isFinite(giipPaidSoFar) ? giipPaidSoFar : 0)

    if (view === "savings") return <Savings hideValues={hideValues} accounts={savingsAccounts} status={savingsStatus} error={savingsError} onPortfolioChange={onPortfolioChange} />
    if (view === "deposits") return <Deposits hideValues={hideValues} deposits={deposits} status={depositsStatus} error={depositsError} ppfTransactions={ppfTransactions} ppfStatus={ppfStatus} ppfError={ppfError} onPortfolioChange={onPortfolioChange} />
    if (view === "investments") return <Investments hideValues={hideValues} gold={gold} status={goldStatus} error={goldError} giip={giip} giipStatus={giipStatus} giipError={giipError} onPortfolioChange={onPortfolioChange} />
    return <IndiaHome hideValues={hideValues} onNavigate={onNavigate} savingsTotal={savingsTotal} depositsTotal={depositsTotal} ppfBalance={ppfBalance} investmentsTotal={investmentsTotal} onPortfolioChange={onPortfolioChange} />
}
