
import React, { useEffect, useMemo, useState } from 'react'
import {
  Home,
  Plus,
  ChartNoAxesColumn,
  Users,
  LogOut,
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Sparkles,
  RefreshCw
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
  joinFamily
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

export default function App() {
  const [user, setUser] = useState(null)
  const [data, setData] = useState({
    family: null,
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
      setData(await loadData(u))
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (supabase) {
      getSession().then(s => {
        if (s?.user) {
          setUser(s.user)
          setDemo(false)
          refresh(s.user)
        }
      })

      const {
        data: { subscription }
      } = supabase.auth.onAuthStateChange((_e, s) => {
        setUser(s?.user || null)

        if (s?.user) {
          setDemo(false)
          setTimeout(() => refresh(s.user), 0)
        }
      })

      return () => subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (demo) refresh(null)
  }, [demo])

  const income = useMemo(
    () =>
      data.transactions
        .filter(t => t.type === 'income')
        .reduce((s, t) => s + Number(t.amount), 0),
    [data]
  )

  const spent = useMemo(
    () =>
      data.transactions
        .filter(t => t.type === 'expense')
        .reduce((s, t) => s + Number(t.amount), 0),
    [data]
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
      .reduce((s, t) => s + Number(t.amount), 0)

    return {
      ...b,
      used,
      percent: b.limit_amount ? (used / Number(b.limit_amount)) * 100 : 0
    }
  })

  const byCategory = Object.entries(
    data.transactions
      .filter(t => t.type === 'expense')
      .reduce(
        (a, t) => ({
          ...a,
          [t.category]: (a[t.category] || 0) + Number(t.amount)
        }),
        {}
      )
  ).map(([name, value]) => ({ name, value }))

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
      await refresh()
    } catch (e) {
      setError(e.message || String(e))
    } finally {
      setBusy(false)
    }
  }

  async function submitAuth(e) {
    e.preventDefault()

    await act(async () => {
      if (authMode === 'signup') {
        await signUp(email, password, name)
      } else {
        await signIn(email, password)
      }

      setNotice('Authentication request completed.')
    })
  }

  async function submitTx(e) {
    e.preventDefault()

    if (!tx.title || Number(tx.amount) <= 0) {
      return setError('Enter a title and an amount greater than zero.')
    }

    await act(async () => {
      await addTransaction(user, {
        ...tx,
        amount: Number(tx.amount)
      })

      setTx({ ...tx, title: '', amount: '' })
      setNotice('Transaction saved.')
    })
  }

  async function doFamily(e) {
    e.preventDefault()

    await act(async () => {
      await createFamily(user, familyName)
      setNotice('Family created.')
    })
  }

  async function doJoin(e) {
    e.preventDefault()

    await act(async () => {
      await joinFamily(user, invite)
      setNotice('You joined the family.')
    })
  }

  async function doBudget(e) {
    e.preventDefault()

    await act(async () => {
      await saveBudget(user, budget.category, Number(budget.limit_amount))
      setNotice('Budget saved.')
    })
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
    [Users, 'Family']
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

          <button className="primary">
            {authMode === 'login' ? 'Sign in' : 'Sign up'}
          </button>

          <button
            type="button"
            className="textbutton"
            onClick={() =>
              setAuthMode(authMode === 'login' ? 'signup' : 'login')
            }
          >
            {authMode === 'login'
              ? 'Create an account'
              : 'Already have an account? Sign in'}
          </button>
        </form>

        <p className="muted center">Cloud mode · Supabase</p>

        {error && <p className="error">{error}</p>}
      </main>
    )
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brandline">
          <span className="brandicon">⌂</span>
          <b>Budgy</b>
        </div>

        <nav>
          {navigation.map(([I, n]) => (
            <button
              key={n}
              className={tab === n ? 'navactive' : ''}
              onClick={() => setTab(n)}
            >
              <I size={19} />
              {n}
            </button>
          ))}
        </nav>

        <div className="sidebottom">
          <span className="muted small">
            {demo ? 'Demo mode' : 'Cloud account'}
          </span>

          {!demo && (
            <button onClick={() => act(signOut)}>
              <LogOut size={17} /> Sign out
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

          <div className="avatar">
            {(user?.user_metadata?.full_name || 'A')
              .slice(0, 1)
              .toUpperCase()}
          </div>
        </header>

        {error && (
          <div className="alert danger">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {notice && <div className="alert success">{notice}</div>}

        {demo && (
          <div className="demo-banner">
            You're exploring Budgy in Demo Mode. Data is saved only in this
            browser.
            <button
              onClick={() => {
                setDemo(false)
                setError('')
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
                <span>Family balance</span>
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
                        ⚠ {b.category} is {Math.round(b.percent - 100)}% over
                        budget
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
                    <small>
                      {t.category} · {t.date}
                    </small>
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
                      setTx({ ...tx, type: 'income', category: 'Income' })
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
                  ).map(c => (
                    <option key={c}>{c}</option>
                  ))}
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
                  {categories.map(c => (
                    <option key={c}>{c}</option>
                  ))}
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

                <button className="primary">Save budget</button>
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
                  <strong className="green">
                    {money(insights.totalIncome)}
                  </strong>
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
              Insights are calculated from recorded financial data. They are
              informational suggestions, not professional financial advice.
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
                        {byCategory.map((x, i) => (
                          <Cell
                            key={x.name}
                            fill={COLORS[i % COLORS.length]}
                          />
                        ))}
                      </Pie>

                      <Tooltip formatter={v => money(v)} />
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
                      <Tooltip formatter={v => money(v)} />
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
          <div className="two">
            <section className="panel formpanel">
              <Users color="#654bd8" />

              <h2>{data.family?.name || 'Your family'}</h2>

              <p className="muted">
                Invite relatives to share one household budget.
              </p>

              {data.family?.code && (
                <div className="invitecode">
                  <span>Family invite code</span>
                  <b>{data.family.code}</b>
                </div>
              )}

              <form onSubmit={doFamily}>
                <label>Create a family</label>
                <input
                  value={familyName}
                  onChange={e => setFamilyName(e.target.value)}
                  required
                />
                <button className="primary">Create family</button>
              </form>
            </section>

            <section className="panel formpanel">
              <h2>Join a family</h2>

              <form onSubmit={doJoin}>
                <label>Invite code</label>
                <input
                  value={invite}
                  onChange={e => setInvite(e.target.value)}
                  placeholder="Enter family code"
                  required
                />
                <button className="primary">Join family</button>
              </form>

              <p className="muted small">
                Demo mode uses the sample family code shown above. Cloud mode
                uses a secure invite code.
              </p>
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
        {navigation.map(([I, n]) => (
          <button
            key={n}
            className={tab === n ? 'navactive' : ''}
            onClick={() => setTab(n)}
          >
            <I size={19} />
            <small>{n}</small>
          </button>
        ))}
      </nav>
    </div>
  )
}
