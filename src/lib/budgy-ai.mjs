export const maxPdfBytes = 3_000_000
export const incomeCategories = ['Income', 'Salary', 'Freelance', 'Other']

export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value
}

const normalize = value => String(value ?? '').normalize('NFKC').trim().toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const cents = value => Math.round(Number(value) * 100)
const sum = rows => rows.reduce((total, row) => total + cents(row.amount), 0) / 100
const matchingPeriod = (row, from, through) =>
  (!from || row.date >= from) && (!through || row.date <= through)

export function totals(rows) {
  const income = sum(rows.filter(row => row.type === 'income'))
  const expense = sum(rows.filter(row => row.type === 'expense'))
  return { income, expense, balance: (cents(income) - cents(expense)) / 100 }
}

export function calculate(plan, data, today, categories) {
  const { metric, category, merchant } = plan
  let { from, through } = plan
  if ((from && !validDate(from)) || (through && !validDate(through)) ||
      (from && through && from > through) || (category && !categories.includes(category))) {
    return { kind: 'clarify' }
  }
  if (metric === 'limit') {
    const budget = data.budgets.find(row => row.category === category)
    if (!category) return { kind: 'clarify' }
    if (!budget) return { kind: 'missingLimit', category }
    const month = (from || through || today).slice(0, 7)
    if (through && through.slice(0, 7) !== month) return { kind: 'clarify' }
    const expense = sum(data.transactions.filter(row =>
      row.type === 'expense' && row.category === category && row.date.startsWith(month)))
    return { kind: 'limit', category, month, amount: (cents(budget.limit_amount) - cents(expense)) / 100 }
  }

  const term = normalize(merchant)
  const rows = data.transactions.filter(row => matchingPeriod(row, from, through) &&
    (!category || row.category === category) && (!term || normalize(row.title).includes(term)))
  const amounts = totals(rows)
  return { kind: metric, amount: amounts[metric], from, through, category, merchant }
}

export function isDuplicate(row, existing) {
  return existing.some(item => item.id === row.id || (
    item.date === row.date && item.type === row.type &&
    cents(item.amount) === cents(row.amount) && normalize(item.title) === normalize(row.title)
  ))
}

export function validRow(row, expenseCategories) {
  const amount = Number(row.amount)
  const categories = row.type === 'income' ? incomeCategories : expenseCategories
  return validDate(row.date) && ['expense', 'income'].includes(row.type) &&
    typeof row.title === 'string' && row.title.trim().length > 0 && row.title.length <= 140 &&
    Number.isFinite(amount) && amount > 0 && amount <= 9999999999.99 &&
    Math.abs(amount * 100 - cents(amount)) < 0.001 && categories.includes(row.category)
}

function hex(bytes) {
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('')
}

export async function prepareRows(rows, familyId, file, expenseCategories, existing) {
  const fileHash = hex(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()))
  return Promise.all(rows.map(async (row, index) => {
    const bytes = new TextEncoder().encode(JSON.stringify([familyId, fileHash, index]))
    const hash = hex(await crypto.subtle.digest('SHA-256', bytes))
    const id = [hash.slice(0, 8), hash.slice(8, 12), '4' + hash.slice(13, 16),
      '8' + hash.slice(17, 20), hash.slice(20, 32)].join('-')
    const categories = row.type === 'income' ? incomeCategories : expenseCategories
    const candidate = { ...row, id, title: row.title.trim().slice(0, 140),
      category: categories.includes(row.category) ? row.category : 'Other' }
    return { ...candidate, selected: row.currency === 'KZT' &&
      validRow(candidate, expenseCategories) && !isDuplicate(candidate, existing) }
  }))
}
