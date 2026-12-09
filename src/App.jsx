import i18nInstance from "./i18n";
import { useTranslation } from "react-i18next";
import React, { useEffect, useMemo, useState } from 'react'
import {
  Home,
  Search,
  Plus,
  ChartNoAxesColumn,
  Users,
  UserRound,
  LogOut,
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Sparkles,
  RefreshCw,
  Camera,
  Copy,
  Check,
  Crown,
  Shield,
  User
} from 'lucide-react'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts'

import { supabase } from './lib/supabase'

import {
  isCloud,
  getSession,
  signIn,
  signUp,
  signOut,
  loadData,
  addTransaction,
  saveBudget,
  createFamily,
  joinFamily,
  setActiveFamily,
  updateProfile,
  uploadAvatar
} from './lib/data'

import BudgyAI from './BudgyAI.jsx'
import { generateInsights } from './lib/insights'

const tr = (key, options) => i18nInstance.t(key.replaceAll(".", "·"), { defaultValue: key, ...options })

const money = n =>
  new Intl.NumberFormat(i18nInstance.language, {
    style: 'currency',
    currency: 'KZT',
    maximumFractionDigits: 0
  }).format(Number(n || 0)).replace('KZT', '₸')

const COLORS = ['#7acb68', '#ffdf63', '#ff7569', '#654bd8', '#b8a8f2']

const today = () => new Date().toISOString().slice(0, 10)

const getInitial = name =>
  (name || 'U').trim().slice(0, 1).toUpperCase()

function Avatar({ src, name, size = 44 }) {
  return (
    <div
      className="avatar profile-avatar"
      style={{ width: size, height: size, minWidth: size }}
    >
      {src ? (
        <img src={src} alt={name || 'User avatar'} />
      ) : (
        getInitial(name)
      )}
    </div>
  )
}

function RoleIcon({ role }) {
  if (role === 'owner') return <Crown size={15} />
  if (role === 'admin') return <Shield size={15} />
  return <User size={15} />
}

function roleName(role) {
  if (role === 'owner') return tr("Owner")
  if (role === 'admin') return tr("Admin")
  return tr("Member")
}

export default function App() {
  const { i18n } = useTranslation();
  const languagePicker = <select aria-label={tr("Language")} value={i18n.language} onChange={e => { localStorage.setItem("budgy-language", e.target.value); i18n.changeLanguage(e.target.value) }} style={{width: "auto", minWidth: 75}}><option value="en">EN</option><option value="ru">RU</option><option value="kk">KZ</option></select>
  const [user, setUser] = useState(null)

  const [data, setData] = useState({
    profile: null,
    family: null,
    activeFamily: null,
    families: [],
    members: [],
    transactions: [],
    budgets: []
  })

  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('Home')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [authMode, setAuthMode] = useState('login')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')

  const [profileName, setProfileName] = useState('')
  const [tx, setTx] = useState({
    title: '',
    category: 'Food',
    type: 'expense',
    amount: '',
    date: today()
  })

  const [budget, setBudget] = useState({
    category: 'Food',
    limit_amount: ''
  })

  const [familyName, setFamilyName] = useState('Our Family')
  const [invite, setInvite] = useState('')
  const [demo, setDemo] = useState(!isCloud())

  async function refresh(u = user) {
    if (!u && !demo) return

    setBusy(true)

    try {
      const result = await loadData(u)
      setData(result)
      setProfileName(result.profile?.full_name || '')
    } catch (e) {
      setError(e.message || 'Could not load your data.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (!supabase) return

    let mounted = true

    async function initialize() {
      try {
        const session = await getSession()

        if (!mounted) return

        if (session?.user) {
          setUser(session.user)
          setDemo(false)

          const result = await loadData(session.user)

          if (mounted) {
            setData(result)
            setProfileName(result.profile?.full_name || '')
          }
        }
      } catch (e) {
        if (mounted) {
          setError(e.message || 'Authentication initialization failed.')
        }
      }
    }

    initialize()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return

      const currentUser = session?.user || null
      setUser(currentUser)

      if (currentUser) {
        setDemo(false)

        setTimeout(async () => {
          if (!mounted) return

          try {
            const result = await loadData(currentUser)
            if (!mounted) return

            setData(result)
            setProfileName(result.profile?.full_name || '')
          } catch (e) {
            if (mounted) setError(e.message || 'Could not load your data.')
          }
        }, 0)
      } else {
        setData({
          profile: null,
          family: null,
          activeFamily: null,
          families: [],
          members: [],
          transactions: [],
          budgets: []
        })
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (demo) refresh(null)
  }, [demo])

  const income = useMemo(
    () =>
      data.transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [data.transactions]
  )

  const spent = useMemo(
    () =>
      data.transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [data.transactions]
  )

  const balance = income - spent

  const budgetRows = data.budgets.map(b => {
    const used = data.transactions
      .filter(
        t =>
          t.type === 'expense' &&
          t.category === b.category &&
          String(t.date).slice(0, 7) === today().slice(0, 7)
      )
      .reduce((sum, t) => sum + Number(t.amount || 0), 0)

    return {
      ...b,
      used,
      percent: b.limit_amount
        ? (used / Number(b.limit_amount)) * 100
        : 0
    }
  })

  const byCategory = Object.entries(
    data.transactions
      .filter(t => t.type === 'expense')
      .reduce((result, t) => {
        result[t.category] =
          (result[t.category] || 0) + Number(t.amount || 0)
        return result
      }, {})
  ).map(([category, value]) => ({
    name: tr(category),
    value
  }))

  const insights = useMemo(
    () => generateInsights(data.transactions, data.budgets),
    [data.transactions, data.budgets, i18n.language]
  )

  async function act(fn) {
    setError('')
    setNotice('')
    setBusy(true)

    try {
      await fn()
      const result = await loadData(user)
      setData(result)
      setProfileName(result.profile?.full_name || '')
    } catch (e) {
      setError(e.message || String(e))
    } finally {
      setBusy(false)
    }
  }

  async function submitAuth(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)

    try {
      if (authMode === 'signup') {
        if (password.length < 6) {
          throw new Error('Password must contain at least 6 characters.')
        }

        const result = await signUp(email.trim(), password, name.trim())

        if (result.session) {
          setNotice('Account created successfully! Welcome to Budgy.')
        } else {
          setNotice(
            'Account created! Please check your email and confirm your account before signing in.'
          )
        }
      } else {
        await signIn(email.trim(), password)
        setNotice('Welcome back!')
      }
    } catch (e) {
      setError(e.message || 'Authentication failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function submitTx(e) {
    e.preventDefault()

    if (!tx.title.trim() || Number(tx.amount) <= 0) {
      setError('Enter a title and an amount greater than zero.')
      return
    }

    await act(async () => {
      await addTransaction(user, {
        ...tx,
        title: tx.title.trim(),
        amount: Number(tx.amount)
      })

      setTx({
        ...tx,
        title: '',
        amount: ''
      })

      setNotice('Transaction saved.')
    })
  }

  async function doFamily(e) {
    e.preventDefault()

    await act(async () => {
      await createFamily(user, familyName)
      setFamilyName('Our Family')
      setNotice('Family created. You are the owner.')
    })
  }

  async function doJoin(e) {
    e.preventDefault()

    await act(async () => {
      await joinFamily(user, invite)
      setInvite('')
      setNotice('You joined the family.')
    })
  }

  async function doBudget(e) {
    e.preventDefault()
    if (!canAdmin && !demo) return

    await act(async () => {
      await saveBudget(
        user,
        budget.category,
        Number(budget.limit_amount)
      )

      setNotice('Budget saved.')
    })
  }

  async function saveProfile(e) {
    e.preventDefault()

    if (!profileName.trim()) {
      setError('Please enter your name.')
      return
    }

    await act(async () => {
      await updateProfile(user, profileName)
      setNotice('Your profile has been updated.')
    })
  }

  async function changeAvatar(e) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5 MB.')
      return
    }

    await act(async () => {
      await uploadAvatar(user, file)
      setNotice('Profile picture updated.')
    })

    e.target.value = ''
  }

  async function switchFamily(familyId) {
    if (familyId === data.family?.id) return

    await act(async () => {
      await setActiveFamily(user, familyId)
      setNotice('Active family changed.')
    })
  }

  async function copyInvite(code) {
    try {
      await navigator.clipboard.writeText(code)
      setNotice('Invite code copied.')
    } catch {
      setError('Could not copy the code. Please copy it manually.')
    }
  }

  const categories = [
    'Food',
    'Transport',
    'Fun',
    'Housing',
    'Health',
    'Education',
    'Shopping',
    'Other'
  ]

  const myRole = data.families.find(f => f.id === data.family?.id)?.role || data.members.find(m => m.user_id === user?.id)?.role
  const canAdmin = !demo && !!user && !!data.family?.id && ['owner', 'admin'].includes(myRole)
  useEffect(() => { if (tab === 'Admin Panel' && !canAdmin) setTab('Home') }, [tab, canAdmin])
  const navigation = [
    [Home, 'Home'],
    [Search, 'Search'],
    [Plus, 'Add'],
    [Sparkles, 'Budgy AI'],
    [ChartNoAxesColumn, 'Reports'],
    [Users, 'Family'],
    [UserRound, 'Profile'],
    ...(canAdmin ? [[Shield, 'Admin Panel']] : [])
  ]

  if (!user && !demo) {
    return (
      <main className="auth">
        {languagePicker}
        <div className="brand">
          <span className="brandicon">⌂</span>
          <h1>Budgy</h1>
          <p>{tr("Every family, one plan, zero surprises.")}</p>
        </div>

        <form className="panel authform" onSubmit={submitAuth}>
          <h2>
            {authMode === 'login'
              ? tr("Welcome back")
              : tr("Create your account")}
          </h2>

          {authMode === 'signup' && (
            <input
              placeholder={tr("Your name")}
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />
          )}

          <input
            type="email"
            placeholder={tr("Email")}
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder={tr("Password (min. 6 characters)")}
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            minLength="6"
          />

          <button className="primary" disabled={busy}>
            {busy
              ? tr("Please wait...")
              : authMode === 'login'
                ? tr("Sign in")
                : tr("Sign up")}
          </button>

          <button
            type="button"
            className="textbutton"
            disabled={busy}
            onClick={() => {
              setError('')
              setNotice('')
              setAuthMode(authMode === 'login' ? 'signup' : 'login')
            }}
          >
            {authMode === 'login'
              ? tr("Create an account")
              : tr("Already have an account? Sign in")}
          </button>
        </form>

        {notice && <div className="alert success">{notice}</div>}

        {error && (
          <div className="alert danger">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <p className="muted center">{tr("Cloud mode · Supabase")}</p>
      </main>
    )
  }

  const displayName =
    data.profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Budgy User'

  const avatarUrl = data.profile?.avatar_url || ''

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brandline">
          <span className="brandicon">⌂</span>
          <b>Budgy</b>
        </div>

        <nav>
          {navigation.map(([Icon, label]) => (
            <button
              key={tr(label)}
              className={tab === label ? 'navactive' : ''}
              onClick={() => setTab(label)}
            >
              <Icon size={19} />
              {tr(label)}
            </button>
          ))}
        </nav>

        <div className="sidebottom">
          <span className="muted small">
            {demo ? tr("Demo mode") : tr("Cloud account")}
          </span>

          {!demo && (
            <button onClick={() => act(signOut)}>
              <LogOut size={17} />{tr("Sign out")}</button>
          )}
        </div>
      </aside>

      <main className="content">
        <header>
          {languagePicker}
          <div>
            <span className="eyebrow">{tr("FAMILY FINANCE")}</span>
            <h1>{tab === 'Home' ? tr("Good day 👋") : tr(tab)}</h1>
          </div>

          <button
            className="header-profile"
            onClick={() => setTab('Profile')}
            title={tr("Open profile")}
          >
            <Avatar src={avatarUrl} name={displayName} />
          </button>
        </header>

        {error && (
          <div className="alert danger">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {notice && (
          <div className="alert success">
            {notice}
          </div>
        )}

        {demo && (
          <div className="demo-banner">{tr("You're exploring Budgy in Demo Mode. Data is saved only in this browser.")}<button
              onClick={() => {
                setDemo(false)
                setError('')
                setNotice('')
              }}
            >{tr("Use cloud login")}</button>
          </div>
        )}

        {tab === 'Admin Panel' && canAdmin && <AdminPanel key={data.family.id} data={data} role={myRole} user={user} categories={categories} refresh={refresh} />}
        {tab === 'Search'  && <section className="panel formpanel">
          <h2>{tr("Search")}</h2>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder={tr("Search transactions, budgets and categories")} />
          {query.trim() && (() => {
            const matches = (...values) => values.some(v => String(v ?? '').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
            const txs = data.transactions.filter(x => matches(x.title, x.category, tr(x.category), x.amount, x.date))
            const bs = data.budgets.filter(x => matches(x.category, tr(x.category), x.limit_amount))
            const cs = [...new Set([...categories, ...data.transactions.map(x => x.category)])].filter(x => matches(x, tr(x)))
            return <><h3>{tr("Transactions")} ({txs.length})</h3>{txs.map(x => <p key={x.id}>{x.title} · {tr(x.category)} · {money(x.amount)} · {x.date}</p>)}<h3>{tr("Budgets")} ({bs.length})</h3>{bs.map(x => <p key={x.id}>{tr(x.category)} · {money(x.limit_amount)}</p>)}<h3>{tr("Categories")} ({cs.length})</h3>{cs.map(x => <p key={x}>{tr(x)}</p>)}{!txs.length && !bs.length && !cs.length && <p>{tr("No results")}</p>}</>
          })()}
        </section>}
        {tab === 'Home' && (
          <>
            <section className="balance">
              <div className="balancehead">
                <span>
                  {data.family?.name
                    ? tr("{{name}} balance", {name: data.family.name})
                    : tr("Family balance")}
                </span>

                <span className="month">
                  {new Date().toLocaleString(i18n.language, { month: 'long' })}
                </span>
              </div>

              <strong>{money(balance)}</strong>

              <div className="balancefoot">
                <span>{tr("Income")} {money(income)}</span>
                <span>{tr("Spent")} {money(spent)}</span>
              </div>
            </section>

            <div className="sectionhead">
              <h2>{tr("Budgets")}</h2>
              <button className="textbutton" onClick={() => setTab('Add')}>{tr("Manage")}</button>
            </div>

            <section className="budgetlist">
              {budgetRows.length ? (
                budgetRows.map(b => (
                  <div className="budgetrow" key={b.id}>
                    <div className="budgetlabel">
                      <b>{tr(b.category)}</b>
                      <span>
                        {money(b.used)} / {money(b.limit_amount)}
                      </span>
                    </div>

                    <div className="track">
                      <div
                        style={{
                          width: `${Math.min(100, b.percent)}%`,
                          background:
                            b.percent > 100
                              ? '#ff7569'
                              : COLORS[
                                  categories.indexOf(b.category) %
                                    COLORS.length
                                ]
                        }}
                      />
                    </div>

                    {b.percent > 100 && (
                      <small className="over">
                        ⚠ {tr("{{category}} is {{percent}}% over budget", {category: tr(b.category), percent: Math.round(b.percent - 100)})}
                      </small>
                    )}
                  </div>
                ))
              ) : (
                <p className="muted">{tr("No budgets yet. Add one in the Add section.")}</p>
              )}
            </section>

            <div className="sectionhead">
              <h2>{tr("Recent transactions")}</h2>
              <button
                className="textbutton"
                onClick={() => setTab('Reports')}
              >{tr("See reports")}</button>
            </div>

            <section className="panel txlist">
              {data.transactions.slice(0, 6).map(t => (
                <div className="txitem" key={t.id}>
                  <div className={`txicon ${t.type}`}>
                    {t.type === 'income' ? (
                      <ArrowDownLeft />
                    ) : (
                      <ArrowUpRight />
                    )}
                  </div>

                  <div className="txdesc">
                    <b>{t.title}</b>
                    <small>{tr(t.category)} · {t.date}</small>
                  </div>

                  <strong
                    className={t.type === 'income' ? 'green' : 'amount'}
                  >
                    {t.type === 'income' ? '+' : '−'}
                    {money(t.amount)}
                  </strong>
                </div>
              ))}

              {!data.transactions.length && (
                <p className="muted">{tr("No transactions yet.")}</p>
              )}
            </section>
          </>
        )}

        {tab === 'Add' && (
          <div className="two">
            <section className="panel formpanel">
              <h2>{tr("Add transaction")}</h2>

              <form onSubmit={submitTx}>
                <label>{tr("Type")}</label>

                <div className="switch">
                  <button
                    type="button"
                    className={tx.type === 'expense' ? 'chosen' : ''}
                    onClick={() => setTx({ ...tx, type: 'expense', category: 'Food' })}
                  >{tr("Expense")}</button>

                  <button
                    type="button"
                    className={tx.type === 'income' ? 'chosen' : ''}
                    onClick={() =>
                      setTx({
                        ...tx,
                        type: 'income',
                        category: 'Income'
                      })
                    }
                  >{tr("Income")}</button>
                </div>

                <label>{tr("Description")}</label>
                <input
                  placeholder={tr("e.g. Groceries")}
                  value={tx.title}
                  onChange={e => setTx({ ...tx, title: e.target.value })}
                  required
                />

                <label>{tr("Amount (₸)")}</label>
                <input
                  type="number"
                  min="1"
                  placeholder="0"
                  value={tx.amount}
                  onChange={e => setTx({ ...tx, amount: e.target.value })}
                  required
                />

                <label>{tr("Category")}</label>
                <select
                  value={tx.category}
                  onChange={e => setTx({ ...tx, category: e.target.value })}
                >
                  {(tx.type === 'income'
                    ? ['Income', 'Salary', 'Freelance', 'Other']
                    : categories
                  ).map(c => <option key={c} value={c}>{tr(c)}</option>)}
                </select>

                <label>{tr("Date")}</label>
                <input
                  type="date"
                  value={tx.date}
                  onChange={e => setTx({ ...tx, date: e.target.value })}
                />

                <button className="primary" disabled={busy}>{tr("Save transaction")}</button>
              </form>
            </section>

            {(canAdmin || demo) && <section className="panel formpanel">
              <h2>{tr("Set a budget")}</h2>

              <form onSubmit={doBudget}>
                <label>{tr("Category")}</label>
                <select
                  value={budget.category}
                  onChange={e =>
                    setBudget({ ...budget, category: e.target.value })
                  }
                >
                  {categories.map(c => <option key={c} value={c}>{tr(c)}</option>)}
                </select>

                <label>{tr("Monthly limit (₸)")}</label>
                <input
                  type="number"
                  min="1"
                  value={budget.limit_amount}
                  onChange={e =>
                    setBudget({ ...budget, limit_amount: e.target.value })
                  }
                  required
                />

                <button className="primary" disabled={busy}>{tr("Save budget")}</button>
              </form>

              <p className="muted small">{tr("Budgets track spending in the selected calendar month.")}</p>
            </section>}
          </div>
        )}

        {tab === 'Budgy AI' && (
          <section className="ai-insights">
            <BudgyAI key={JSON.stringify([user?.id, data.family?.id])} data={data} user={user}
              categories={categories} language={i18n.language} tr={tr} refresh={refresh} />
            <div className="panel ai-intro">
              <div className="ai-heading">
                <Sparkles size={28} />
                <div>
                  <h2>{tr("Your Financial Assistant")}</h2>
                  <p>{tr("Personalized insights based on your family's financial activity.")}</p>
                </div>
              </div>

              <span className="ai-label">{tr("MONTHLY FINANCIAL ANALYSIS")}</span>

              <div className="ai-stats">
                <div>
                  <small>{tr("Income")}</small>
                  <strong className="green">{money(insights.totalIncome)}</strong>
                </div>
                <div>
                  <small>{tr("Expenses")}</small>
                  <strong>{money(insights.totalSpent)}</strong>
                </div>
                <div>
                  <small>{tr("Transactions")}</small>
                  <strong>{insights.transactionCount}</strong>
                </div>
              </div>
            </div>

            <div className="sectionhead">
              <h2>{tr("Personalized recommendations")}</h2>
              <span className="muted small">
                {tr("{{count}} insights", {count: insights.results.length})}
              </span>
            </div>

            {insights.results.map((item, index) => (
              <article
                className={`panel insight-card ${item.type}`}
                key={`${item.title}-${index}`}
              >
                <div className="insight-title">
                  <Sparkles size={19} />
                  <h3>{item.title}</h3>
                </div>
                <p>{item.message}</p>
                <div className="insight-action">
                  <b>{tr("Recommended action")}</b>
                  <p>{item.action}</p>
                </div>
              </article>
            ))}

            <p className="muted small">{tr("Insights are calculated from recorded financial data. They are informational suggestions, not professional financial advice.")}</p>
          </section>
        )}

        {tab === 'Reports' && (
          <>
            <div className="stats">
              <div className="panel stat">
                <span>{tr("Income")}</span>
                <b className="green">{money(income)}</b>
              </div>
              <div className="panel stat">
                <span>{tr("Expenses")}</span>
                <b>{money(spent)}</b>
              </div>
              <div className="panel stat">
                <span>{tr("Balance")}</span>
                <b>{money(balance)}</b>
              </div>
            </div>

            <div className="two">
              <section className="panel chartpanel">
                <h2>{tr("Spending by category")}</h2>
                {byCategory.length ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie
                        data={byCategory}
                        dataKey="value"
                        nameKey="name"
                        outerRadius={90}
                        label
                      >
                        {byCategory.map((item, index) => (
                          <Cell
                            key={item.name}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={value => money(value)} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="muted">{tr("Add expenses to see your chart.")}</p>
                )}
              </section>

              <section className="panel chartpanel">
                <h2>{tr("Budget usage")}</h2>
                {budgetRows.length ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={budgetRows}>
                      <XAxis dataKey="category" tickFormatter={tr} />
                      <YAxis />
                      <Tooltip formatter={value => money(value)} />
                      <Bar
                        name={tr("Spent")} dataKey="used"
                        fill="#654bd8"
                        radius={[7, 7, 0, 0]}
                      />
                      <Bar
                        name={tr("Monthly limit (₸)")} dataKey="limit_amount"
                        fill="#dcd5fb"
                        radius={[7, 7, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="muted">{tr("Set budgets to compare usage.")}</p>
                )}
              </section>
            </div>
          </>
        )}

        {tab === 'Family' && (
          <div className="family-page">
            <section className="panel family-current">
              <div className="family-current-top">
                <div>
                  <span className="eyebrow">{tr("ACTIVE WORKSPACE")}</span>
                  <h2>{data.family?.name || tr("No active family")}</h2>
                  <p className="muted">
                    {data.family
                      ? tr("Your family members and shared household budget.")
                      : tr("Create a family or join one using an invite code.")}
                  </p>
                </div>
                <Users size={30} color="#654bd8" />
              </div>

              {data.family?.code && (
                <div className="invitecode">
                  <span>{tr("Family invite code")}</span>
                  <div className="invite-code-row">
                    <b>{data.family.code}</b>
                    <button
                      type="button"
                      className="copy-button"
                      onClick={() => copyInvite(data.family.code)}
                      title={tr("Copy invite code")}
                    >
                      <Copy size={17} />{tr("Copy")}</button>
                  </div>
                </div>
              )}
            </section>

            <section className="panel members-panel">
              <div className="sectionhead">
                <h2>{tr("Family members")}</h2>
                <span className="muted small">
                  {tr("{{count}} members", {count: data.members.length})}
                </span>
              </div>

              {data.members.length ? (
                <div className="member-list">
                  {data.members.map(member => (
                    <div className="member-row" key={member.user_id || member.id}>
                      <Avatar
                        src={member.avatar_url}
                        name={member.full_name}
                        size={42}
                      />
                      <div className="member-info">
                        <b>{member.full_name}</b>
                        <small>
                          {member.user_id === user?.id ? tr("You") : tr("Family member")}
                        </small>
                      </div>
                      <span className={`role-pill role-${member.role}`}>
                        <RoleIcon role={member.role} />
                        {roleName(member.role)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">{tr("No members to display yet. Create or join a family.")}</p>
              )}
            </section>

            <section className="panel family-switch-panel">
              <h2>{tr("Your families")}</h2>
              <p className="muted small">{tr("Switch between the families you belong to.")}</p>

              {data.families.length ? (
                <div className="family-list">
                  {data.families.map(family => (
                    <div className="family-row" key={family.id}>
                      <div className="family-symbol">⌂</div>
                      <div className="member-info">
                        <b>{family.name}</b>
                        <small>{roleName(family.role)}</small>
                      </div>
                      {family.id === data.family?.id ? (
                        <span className="active-family-label">
                          <Check size={15} />{tr("Active")}</span>
                      ) : (
                        <button
                          className="textbutton"
                          disabled={busy}
                          onClick={() => switchFamily(family.id)}
                        >{tr("Switch")}</button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">{tr("You haven't joined any families yet.")}</p>
              )}
            </section>

            <div className="two family-actions">
              <section className="panel formpanel">
                <h2>{tr("Create a family")}</h2>
                <p className="muted small">{tr("Start a new shared budget and invite your relatives.")}</p>

                <form onSubmit={doFamily}>
                  <label>{tr("Family name")}</label>
                  <input
                    value={familyName}
                    onChange={e => setFamilyName(e.target.value)}
                    placeholder={tr("e.g. The Berik family")}
                    required
                  />
                  <button className="primary" disabled={busy}>{tr("Create family")}</button>
                </form>
              </section>

              <section className="panel formpanel">
                <h2>{tr("Join a family")}</h2>
                <p className="muted small">{tr("Enter an invite code shared by a family member.")}</p>

                <form onSubmit={doJoin}>
                  <label>{tr("Invite code")}</label>
                  <input
                    value={invite}
                    onChange={e => setInvite(e.target.value)}
                    placeholder={tr("Enter family code")}
                    required
                  />
                  <button className="primary" disabled={busy}>{tr("Join family")}</button>
                </form>
              </section>
            </div>
          </div>
        )}

        {tab === 'Profile' && (
          <div className="profile-page">
            <section className="panel profile-hero">
              <div className="profile-avatar-large">
                <Avatar src={avatarUrl} name={displayName} size={94} />
                <label className="avatar-upload-button" title={tr("Change avatar")}>
                  <Camera size={17} />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={changeAvatar}
                    disabled={busy}
                  />
                </label>
              </div>

              <div className="profile-hero-info">
                <h2>{displayName}</h2>
                <p>{user?.email || tr("Demo account")}</p>
                <span className="profile-status">
                  {demo ? tr("Demo account") : tr("Budgy member")}
                </span>
              </div>
            </section>

            <section className="panel formpanel profile-edit">
              <h2>{tr("Personal information")}</h2>

              <form onSubmit={saveProfile}>
                <label>{tr("Full name")}</label>
                <input
                  value={profileName}
                  onChange={e => setProfileName(e.target.value)}
                  placeholder={tr("Your full name")}
                  required
                />

                <label>{tr("Email address")}</label>
                <input
                  value={user?.email || tr("Demo mode")}
                  disabled
                  readOnly
                />

                <button className="primary" disabled={busy}>{tr("Save changes")}</button>
              </form>
            </section>

            <section className="panel profile-families">
              <div className="sectionhead">
                <h2>{tr("My families")}</h2>
                <span className="muted small">
                  {tr("{{count}} joined", {count: data.families.length})}
                </span>
              </div>

              {data.families.length ? (
                <div className="family-list">
                  {data.families.map(family => (
                    <div className="family-row" key={family.id}>
                      <div className="family-symbol">⌂</div>
                      <div className="member-info">
                        <b>{family.name}</b>
                        <small>
                          <RoleIcon role={family.role} />
                          {' '}{roleName(family.role)}
                        </small>
                      </div>
                      {family.id === data.family?.id && (
                        <span className="active-family-label">
                          <Check size={15} />{tr("Active")}</span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">{tr("You are not a member of any family yet. Go to Family to create or join one.")}</p>
              )}

              <button
                className="primary profile-family-button"
                onClick={() => setTab('Family')}
              >{tr("Manage families")}</button>
            </section>
          </div>
        )}

        <footer>{tr("Budgy · Every family, one plan, zero surprises.")}<span>
            {busy ? (
              <RefreshCw size={14} className="spin" />
            ) : (
              ' '
            )}
            {demo ? tr("Local demo data") : tr("Connected workspace")}
          </span>
        </footer>
      </main>

      <nav className="mobilebar">
        {navigation.map(([Icon, label]) => (
          <button
            key={tr(label)}
            className={tab === label ? 'navactive' : ''}
            onClick={() => setTab(label)}
          >
            <Icon size={19} />
            <small>{tr(label)}</small>
          </button>
        ))}
      </nav>
    </div>
  )
}

function AdminPanel({data, role, user, categories, refresh}) {
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const fid = data.family.id
  async function run(action) {
    setBusy(true); setMessage('')
    try { const result = await action(); if (result.error) throw result.error; setEditing(null); await refresh(); setMessage(tr('Changes saved')) }
    catch(e) { setMessage(e.message || String(e)) } finally { setBusy(false) }
  }
  function remove(table, id) {
    if (window.confirm(tr('Confirm deletion'))) run(() => supabase.from(table).delete().eq('family_id', fid).eq('id', id).select('id').single())
  }
  function save(e) {
    e.preventDefault()
    const {table, id, title, category, type, amount, date, limit_amount} = editing
    const values = table === 'transactions' ? {title: title.trim(), category, type, amount: Number(amount), date} : {category, limit_amount: Number(limit_amount)}
    if (table === 'transactions' && !values.title) return
    run(() => id ? supabase.from(table).update(values).eq('family_id', fid).eq('id', id).select('id').single() : supabase.from(table).insert({...values, family_id: fid, ...(table === 'transactions' ? {created_by:user.id} : {})}).select('id').single())
  }
  const change = (key,value) => setEditing(old => ({...old,[key]:value}))
  return <div className="formpanel" style={{display:'grid',gap:16}}>
    <section className="panel formpanel"><h2>{tr('Admin Panel')}</h2><p>{data.family.name} · {roleName(role)}</p>{message && <p role="status">{message}</p>}</section>
    {editing && <section className="panel formpanel"><form onSubmit={save}><h2>{tr(editing.id ? 'Edit' : 'Add')}</h2>
      {editing.table === 'transactions' && <><label>{tr('Description')}</label><input required value={editing.title} onChange={e=>change('title',e.target.value)}/><label>{tr('Type')}</label><select value={editing.type} onChange={e=>setEditing({...editing,type:e.target.value,category:e.target.value==='income'?'Income':'Food'})}><option value="expense">{tr('Expense')}</option><option value="income">{tr('Income')}</option></select></>}
      <label>{tr('Category')}</label><select value={editing.category} onChange={e=>change('category',e.target.value)}>{[...new Set([...(editing.type==='income'?['Income','Salary','Freelance','Other']:categories),editing.category])].map(c=><option key={c} value={c}>{tr(c)}</option>)}</select>
      <label>{tr('Amount (₸)')}</label><input required type="number" min="0.01" step="0.01" value={editing.table==='transactions'?editing.amount:editing.limit_amount} onChange={e=>change(editing.table==='transactions'?'amount':'limit_amount',e.target.value)}/>
      {editing.table==='transactions' && <><label>{tr('Date')}</label><input required type="date" value={editing.date} onChange={e=>change('date',e.target.value)}/></>}
      <button className="primary" disabled={busy}>{tr('Save changes')}</button><button type="button" disabled={busy} onClick={()=>setEditing(null)}>{tr('Cancel')}</button></form></section>}
    <section className="panel formpanel"><h2>{tr('Family members')}</h2>{data.members.map(m=><div className="member-row" key={m.user_id}><div className="member-info"><b>{m.full_name}</b><small>{roleName(m.role)}</small></div>{role==='owner' && m.role!=='owner' && <select disabled={busy} value={m.role} onChange={e=>{const r=e.target.value;run(()=>supabase.rpc('admin_set_member_role',{fid,target:m.user_id,new_role:r}))}}><option value="member">{tr('Member')}</option><option value="admin">{tr('Admin')}</option></select>}{m.role!=='owner' && (role==='owner'||m.role==='member') && <button disabled={busy} onClick={()=>{if(window.confirm(tr('Confirm deletion')))run(()=>supabase.rpc('admin_remove_member',{fid,target:m.user_id}))}}>{tr('Remove')}</button>}</div>)}</section>
    {['transactions','budgets'].map(table=><section className="panel formpanel" key={table}><h2>{tr(table==='transactions'?'Transactions':'Budgets')}</h2><button className="primary" disabled={busy} onClick={()=>setEditing(table==='transactions'?{table,title:'',category:'Food',type:'expense',amount:'',date:today()}:{table,category:'Food',limit_amount:''})}>{tr('Add')}</button>{data[table].map(x=><div className="member-row" key={x.id} style={{flexWrap:'wrap'}}><div className="member-info"><b>{x.title || tr(x.category)}</b><small>{money(x.amount ?? x.limit_amount)}</small></div><button disabled={busy} onClick={()=>setEditing({...x,table})}>{tr('Edit')}</button><button disabled={busy} onClick={()=>remove(table,x.id)}>{tr('Delete')}</button></div>)}</section>)}
  </div>
}
