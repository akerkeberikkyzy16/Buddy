import i18n from "../i18n"
const tr = (key, options) => i18n.t(key.replaceAll(".", "В·"), {defaultValue: key, ...options})

const money = (value) =>
  new Intl.NumberFormat(i18n.language, {
    style: 'currency',
    currency: 'KZT',
    maximumFractionDigits: 0
  }).format(value).replace('KZT', 'в‚ё')

export function generateInsights(transactions = [], budgets = []) {
  const now = new Date()
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const currentTransactions = transactions.filter(
    t => String(t.date).slice(0, 7) === month
  )

  const expenses = currentTransactions.filter(t => t.type === 'expense')
  const incomes = currentTransactions.filter(t => t.type === 'income')

  const totalSpent = expenses.reduce(
    (sum, t) => sum + Number(t.amount || 0), 0
  )

  const totalIncome = incomes.reduce(
    (sum, t) => sum + Number(t.amount || 0), 0
  )

  const categoryTotals = {}

  expenses.forEach(t => {
    categoryTotals[t.category] =
      (categoryTotals[t.category] || 0) + Number(t.amount || 0)
  })

  const sortedCategories = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])

  const results = []

  // Budget analysis
  budgets.forEach(budget => {
    const limit = Number(budget.limit_amount || 0)
    if (limit <= 0) return

    const used = categoryTotals[budget.category] || 0
    const percent = used / limit * 100

    if (percent >= 100) {
      results.push({
        type: 'danger',
        title: tr("{{category}} budget exceeded", {category: tr(budget.category)}),
        message: tr("You spent {{used}}, which is {{percent}}% above your monthly limit of {{limit}}.", {used: money(used), percent: Math.round(percent - 100), limit: money(limit)}),
        action: tr(tr("Review this category and consider reducing further spending."))
      })
    } else if (percent >= 80) {
      results.push({
        type: 'warning',
        title: tr("{{category}} budget is almost used", {category: tr(budget.category)}),
        message: tr("You have used {{percent}}% of your {{limit}} budget.", {percent: Math.round(percent), limit: money(limit)}),
        action: tr("You have {{remaining}} remaining. Monitor your spending carefully.", {remaining: money(limit-used)})
      })
    }
  })

  // Largest spending category
  if (sortedCategories.length > 0) {
    const [category, amount] = sortedCategories[0]

    results.push({
      type: 'info',
      title: tr(tr("Your biggest spending category")),
      message: tr("{{category}} is currently your largest expense category at {{amount}} this month.", {category: tr(category), amount: money(amount)}),
      action: tr(tr("Review these transactions and check whether any expenses can be reduced."))
    })
  }

  // Income and expenses
  if (totalSpent > totalIncome && totalIncome > 0) {
    results.push({
      type: 'danger',
      title: tr(tr("Expenses exceed income")),
      message: tr("Your expenses are {{amount}} higher than your recorded income this month.", {amount: money(totalSpent-totalIncome)}),
      action: tr(tr("Review non-essential spending and check whether all income has been recorded."))
    })
  } else if (totalIncome > 0 && totalSpent <= totalIncome) {
    results.push({
      type: 'success',
      title: tr(tr("Your income covers your expenses")),
      message: tr("You have {{amount}} remaining from your recorded monthly income.", {amount: money(totalIncome-totalSpent)}),
      action: tr(tr("Consider setting a realistic savings goal for the remaining balance."))
    })
  }

  // Missing budgets
  if (budgets.length === 0) {
    results.push({
      type: 'warning',
      title: tr(tr("Create your first budget")),
      message: tr(tr("You have not set any monthly spending limits yet.")),
      action: tr(tr("Open the Add section and create budgets for your main expense categories."))
    })
  }

  // Insufficient data
  if (expenses.length < 3) {
    results.push({
      type: 'info',
      title: tr(tr("More data will improve your insights")),
      message: tr(tr("Budgy needs more recorded expenses to identify reliable spending patterns.")),
      action: tr(tr("Continue adding transactions to receive more relevant recommendations."))
    })
  }

  if (results.length === 0) {
    results.push({
      type: 'success',
      title: tr(tr("Looking good!")),
      message: tr(tr("No significant budget warnings were detected in your current records.")),
      action: tr("Keep tracking your family's income and expenses")
    })
  }

  return {
    month,
    totalSpent,
    totalIncome,
    transactionCount: currentTransactions.length,
    expenseCount: expenses.length,
    results
  }
}