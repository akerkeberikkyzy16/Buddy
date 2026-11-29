
const money = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'KZT',
    maximumFractionDigits: 0
  }).format(value).replace('KZT', '₸')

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
        title: `${budget.category} budget exceeded`,
        message: `You spent ${money(used)}, which is ${Math.round(percent - 100)}% above your monthly limit of ${money(limit)}.`,
        action: 'Review this category and consider reducing further spending.'
      })
    } else if (percent >= 80) {
      results.push({
        type: 'warning',
        title: `${budget.category} budget is almost used`,
        message: `You have used ${Math.round(percent)}% of your ${money(limit)} budget.`,
        action: `You have ${money(limit - used)} remaining. Monitor your spending carefully.`
      })
    }
  })

  // Largest spending category
  if (sortedCategories.length > 0) {
    const [category, amount] = sortedCategories[0]

    results.push({
      type: 'info',
      title: 'Your biggest spending category',
      message: `${category} is currently your largest expense category at ${money(amount)} this month.`,
      action: 'Review these transactions and check whether any expenses can be reduced.'
    })
  }

  // Income and expenses
  if (totalSpent > totalIncome && totalIncome > 0) {
    results.push({
      type: 'danger',
      title: 'Expenses exceed income',
      message: `Your expenses are ${money(totalSpent - totalIncome)} higher than your recorded income this month.`,
      action: 'Review non-essential spending and check whether all income has been recorded.'
    })
  } else if (totalIncome > 0 && totalSpent <= totalIncome) {
    results.push({
      type: 'success',
      title: 'Your income covers your expenses',
      message: `You have ${money(totalIncome - totalSpent)} remaining from your recorded monthly income.`,
      action: 'Consider setting a realistic savings goal for the remaining balance.'
    })
  }

  // Missing budgets
  if (budgets.length === 0) {
    results.push({
      type: 'warning',
      title: 'Create your first budget',
      message: 'You have not set any monthly spending limits yet.',
      action: 'Open the Add section and create budgets for your main expense categories.'
    })
  }

  // Insufficient data
  if (expenses.length < 3) {
    results.push({
      type: 'info',
      title: 'More data will improve your insights',
      message: 'Budgy needs more recorded expenses to identify reliable spending patterns.',
      action: 'Continue adding transactions to receive more relevant recommendations.'
    })
  }

  if (results.length === 0) {
    results.push({
      type: 'success',
      title: 'Looking good!',
      message: 'No significant budget warnings were detected in your current records.',
      action: "Keep tracking your family's income and expenses"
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
