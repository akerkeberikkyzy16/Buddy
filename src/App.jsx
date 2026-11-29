
import React, { useEffect, useMemo, useState } from 'react'
import {
  Home,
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

import { generateInsights } from './lib/insights'

const money = n =>
  new Intl.NumberFormat('en-US', {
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
  if (role === 'owner') return 'Owner'
  if (role === 'admin') return 'Admin'
  return 'Member'
}

export default function App() {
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
    name: category,
    value
  }))

  const insights = useMemo(
    () => generateInsights(data.transactions, data.budgets),
    [data.transactions, data.budgets]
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

  const navigation = [
    [Home, 'Home'],
    [Plus, 'Add'],
    [Sparkles, 'AI Insights'],
    [ChartNoAxesColumn, 'Reports'],
    [Users, 'Family'],
    [UserRound, 'Profile']
  ]

  if (!user && !demo) {
    return (
      <main className="auth">
        <div className="brand">
          <span className="brandicon">⌂</span>
          <h1>Budgy</h1>
          <p>Every family, one plan, zero surprises.</p>
        </div>

        <form className="panel authform" onSubmit={submitAuth}>
          <h2>
            {authMode === 'login'
              ? 'Welcome back'
              : 'Create your account'}
          </h2>

          {authMode === 'signup' && (
            <input
              placeholder="Your name"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />
          )}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password (min. 6 characters)"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            minLength="6"
          />

          <button className="primary" disabled={busy}>
            {busy
              ? 'Please wait...'
              : authMode === 'login'
                ? 'Sign in'
                : 'Sign up'}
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
              ? 'Create an account'
              : 'Already have an account? Sign in'}
          </button>
        </form>

        {notice && <div className="alert success">{notice}</div>}

        {error && (
          <div className="alert danger">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <p className="muted center">Cloud mode · Supabase</p>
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
              key={label}
              className={tab === label ? 'navactive' : ''}
              onClick={() => setTab(label)}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </nav>

        <div className="sidebottom">
          <span className="muted small">
            {demo ? 'Demo mode' : 'Cloud account'}
          </span>

          {!demo && (
            <button onClick={() => act(signOut)}>
              <LogOut size={17} />
              Sign out
            </button>
          )}
        </div>
      </aside>

      <main className="content">
        <header>
          <div>
            <span className="eyebrow">FAMILY FINANCE</span>
            <h1>{tab === 'Home' ? 'Good day 👋' : tab}</h1>
          </div>

          <button
            className="header-profile"
            onClick={() => setTab('Profile')}
            title="Open profile"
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
          <div className="demo-banner">
            You're exploring Budgy in Demo Mode. Data is saved only in this
            browser.

            <button
              onClick={() => {
                setDemo(false)
                setError('')
                setNotice('')
              }}
            >
              Use cloud login
            </button>
          </div>
        )}

        {tab === 'Home' && (
          <>
            <section className="balance">
              <div className="balancehead">
                <span>
                  {data.family?.name
                    ? `${data.family.name} balance`
                    : 'Family balance'}
                </span>

                <span className="month">
                  {new Date().toLocaleString('en', { month: 'long' })}
                </span>
              </div>

              <strong>{money(balance)}</strong>

              <div className="balancefoot">
                <span>Income {money(income)}</span>
                <span>Spent {money(spent)}</span>
              </div>
            </section>

            <div className="sectionhead">
              <h2>Budgets</h2>
              <button className="textbutton" onClick={() => setTab('Add')}>
                Manage
              </button>
            </div>

            <section className="budgetlist">
              {budgetRows.length ? (
                budgetRows.map(b => (
                  <div className="budgetrow" key={b.id}>
                    <div className="budgetlabel">
                      <b>{b.category}</b>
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
                        ⚠ {b.category} is {Math.round(b.percent - 100)}%
                        over budget
                      </small>
                    )}
                  </div>
                ))
              ) : (
                <p className="muted">
                  No budgets yet. Add one in the Add section.
                </p>
              )}
            </section>

            <div className="sectionhead">
              <h2>Recent transactions</h2>
              <button
                className="textbutton"
                onClick={() => setTab('Reports')}
              >
                See reports
              </button>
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
                    <small>{t.category} · {t.date}</small>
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
                <p className="muted">No transactions yet.</p>
              )}
            </section>
          </>
        )}

        {tab === 'Add' && (
          <div className="two">
            <section className="panel formpanel">
              <h2>Add transaction</h2>

              <form onSubmit={submitTx}>
                <label>Type</label>

                <div className="switch">
                  <button
                    type="button"
                    className={tx.type === 'expense' ? 'chosen' : ''}
                    onClick={() => setTx({ ...tx, type: 'expense' })}
                  >
                    Expense
                  </button>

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
                  >
                    Income
                  </button>
                </div>

                <label>Description</label>
                <input
                  placeholder="e.g. Groceries"
                  value={tx.title}
                  onChange={e => setTx({ ...tx, title: e.target.value })}
                  required
                />

                <label>Amount (₸)</label>
                <input
                  type="number"
                  min="1"
                  placeholder="0"
                  value={tx.amount}
                  onChange={e => setTx({ ...tx, amount: e.target.value })}
                  required
                />

                <label>Category</label>
                <select
                  value={tx.category}
                  onChange={e => setTx({ ...tx, category: e.target.value })}
                >
                  {(tx.type === 'income'
                    ? ['Income', 'Salary', 'Freelance', 'Other']
                    : categories
                  ).map(c => <option key={c}>{c}</option>)}
                </select>

                <label>Date</label>
                <input
                  type="date"
                  value={tx.date}
                  onChange={e => setTx({ ...tx, date: e.target.value })}
                />

                <button className="primary" disabled={busy}>
                  Save transaction
                </button>
              </form>
            </section>

            <section className="panel formpanel">
              <h2>Set a budget</h2>

              <form onSubmit={doBudget}>
                <label>Category</label>
                <select
                  value={budget.category}
                  onChange={e =>
                    setBudget({ ...budget, category: e.target.value })
                  }
                >
                  {categories.map(c => <option key={c}>{c}</option>)}
                </select>

                <label>Monthly limit (₸)</label>
                <input
                  type="number"
                  min="1"
                  value={budget.limit_amount}
                  onChange={e =>
                    setBudget({ ...budget, limit_amount: e.target.value })
                  }
                  required
                />

                <button className="primary" disabled={busy}>
                  Save budget
                </button>
              </form>

              <p className="muted small">
                Budgets track spending in the selected calendar month.
              </p>
            </section>
          </div>
        )}

        {tab === 'AI Insights' && (
          <section className="ai-insights">
            <div className="panel ai-intro">
              <div className="ai-heading">
                <Sparkles size={28} />
                <div>
                  <h2>Your Financial Assistant</h2>
                  <p>
                    Personalized insights based on your family's financial
                    activity.
                  </p>
                </div>
              </div>

              <span className="ai-label">MONTHLY FINANCIAL ANALYSIS</span>

              <div className="ai-stats">
                <div>
                  <small>Income</small>
                  <strong className="green">{money(insights.totalIncome)}</strong>
                </div>
                <div>
                  <small>Expenses</small>
                  <strong>{money(insights.totalSpent)}</strong>
                </div>
                <div>
                  <small>Transactions</small>
                  <strong>{insights.transactionCount}</strong>
                </div>
              </div>
            </div>

            <div className="sectionhead">
              <h2>Personalized recommendations</h2>
              <span className="muted small">
                {insights.results.length} insights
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
                  <b>Recommended action</b>
                  <p>{item.action}</p>
                </div>
              </article>
            ))}

            <p className="muted small">
              Insights are calculated from recorded financial data.
              They are informational suggestions, not professional
              financial advice.
            </p>
          </section>
        )}

        {tab === 'Reports' && (
          <>
            <div className="stats">
              <div className="panel stat">
                <span>Income</span>
                <b className="green">{money(income)}</b>
              </div>
              <div className="panel stat">
                <span>Expenses</span>
                <b>{money(spent)}</b>
              </div>
              <div className="panel stat">
                <span>Balance</span>
                <b>{money(balance)}</b>
              </div>
            </div>

            <div className="two">
              <section className="panel chartpanel">
                <h2>Spending by category</h2>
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
                  <p className="muted">Add expenses to see your chart.</p>
                )}
              </section>

              <section className="panel chartpanel">
                <h2>Budget usage</h2>
                {budgetRows.length ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={budgetRows}>
                      <XAxis dataKey="category" />
                      <YAxis />
                      <Tooltip formatter={value => money(value)} />
                      <Bar
                        dataKey="used"
                        fill="#654bd8"
                        radius={[7, 7, 0, 0]}
                      />
                      <Bar
                        dataKey="limit_amount"
                        fill="#dcd5fb"
                        radius={[7, 7, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="muted">Set budgets to compare usage.</p>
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
                  <span className="eyebrow">ACTIVE WORKSPACE</span>
                  <h2>{data.family?.name || 'No active family'}</h2>
                  <p className="muted">
                    {data.family
                      ? 'Your family members and shared household budget.'
                      : 'Create a family or join one using an invite code.'}
                  </p>
                </div>
                <Users size={30} color="#654bd8" />
              </div>

              {data.family?.code && (
                <div className="invitecode">
                  <span>Family invite code</span>
                  <div className="invite-code-row">
                    <b>{data.family.code}</b>
                    <button
                      type="button"
                      className="copy-button"
                      onClick={() => copyInvite(data.family.code)}
                      title="Copy invite code"
                    >
                      <Copy size={17} />
                      Copy
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section className="panel members-panel">
              <div className="sectionhead">
                <h2>Family members</h2>
                <span className="muted small">
                  {data.members.length} members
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
                          {member.user_id === user?.id ? 'You' : 'Family member'}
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
                <p className="muted">
                  No members to display yet. Create or join a family.
                </p>
              )}
            </section>

            <section className="panel family-switch-panel">
              <h2>Your families</h2>
              <p className="muted small">
                Switch between the families you belong to.
              </p>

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
                          <Check size={15} /> Active
                        </span>
                      ) : (
                        <button
                          className="textbutton"
                          disabled={busy}
                          onClick={() => switchFamily(family.id)}
                        >
                          Switch
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">You haven't joined any families yet.</p>
              )}
            </section>

            <div className="two family-actions">
              <section className="panel formpanel">
                <h2>Create a family</h2>
                <p className="muted small">
                  Start a new shared budget and invite your relatives.
                </p>

                <form onSubmit={doFamily}>
                  <label>Family name</label>
                  <input
                    value={familyName}
                    onChange={e => setFamilyName(e.target.value)}
                    placeholder="e.g. The Berik family"
                    required
                  />
                  <button className="primary" disabled={busy}>
                    Create family
                  </button>
                </form>
              </section>

              <section className="panel formpanel">
                <h2>Join a family</h2>
                <p className="muted small">
                  Enter an invite code shared by a family member.
                </p>

                <form onSubmit={doJoin}>
                  <label>Invite code</label>
                  <input
                    value={invite}
                    onChange={e => setInvite(e.target.value)}
                    placeholder="Enter family code"
                    required
                  />
                  <button className="primary" disabled={busy}>
                    Join family
                  </button>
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
                <label className="avatar-upload-button" title="Change avatar">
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
                <p>{user?.email || 'Demo account'}</p>
                <span className="profile-status">
                  {demo ? 'Demo account' : 'Budgy member'}
                </span>
              </div>
            </section>

            <section className="panel formpanel profile-edit">
              <h2>Personal information</h2>

              <form onSubmit={saveProfile}>
                <label>Full name</label>
                <input
                  value={profileName}
                  onChange={e => setProfileName(e.target.value)}
                  placeholder="Your full name"
                  required
                />

                <label>Email address</label>
                <input
                  value={user?.email || 'Demo mode'}
                  disabled
                  readOnly
                />

                <button className="primary" disabled={busy}>
                  Save changes
                </button>
              </form>
            </section>

            <section className="panel profile-families">
              <div className="sectionhead">
                <h2>My families</h2>
                <span className="muted small">
                  {data.families.length} joined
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
                          <Check size={15} /> Active
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">
                  You are not a member of any family yet. Go to Family to
                  create or join one.
                </p>
              )}

              <button
                className="primary profile-family-button"
                onClick={() => setTab('Family')}
              >
                Manage families
              </button>
            </section>
          </div>
        )}

        <footer>
          Budgy · Every family, one plan, zero surprises.

          <span>
            {busy ? (
              <RefreshCw size={14} className="spin" />
            ) : (
              ' '
            )}
            {demo ? 'Local demo data' : 'Connected workspace'}
          </span>
        </footer>
      </main>

      <nav className="mobilebar">
        {navigation.map(([Icon, label]) => (
          <button
            key={label}
            className={tab === label ? 'navactive' : ''}
            onClick={() => setTab(label)}
          >
            <Icon size={19} />
            <small>{label === 'AI Insights' ? 'Insights' : label}</small>
          </button>
        ))}
      </nav>
    </div>
  )
}
