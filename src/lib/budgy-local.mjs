import { validDate } from './budgy-ai.mjs'

const aliases = {
  Food: /food|grocer|продукт|ед[уаы]|питан|азық|тамақ/iu,
  Transport: /transport|bus|taxi|транспорт|такси|автобус|көлік/iu,
  Fun: /fun|entertainment|кино|развлеч|ойын/iu,
  Housing: /housing|rent|аренд|жиль|пәтер/iu,
  Health: /health|pharmacy|аптек|здоров|дәріхан/iu,
  Education: /educat|обучен|учёб|оқу|білім/iu,
  Shopping: /shopping|одежд|киім/iu,
  Salary: /salary|зарплат|жалақы/iu,
  Freelance: /freelance|фриланс/iu
}
const months = [
  /jan|январ|қаңтар/, /feb|феврал|ақпан/, /mar|март|наурыз/, /apr|апрел|сәуір/,
  /\bmay\b|ма[йея]|мамыр/, /jun|июн|маусым/, /jul|июл|шілде/, /aug|август|тамыз/,
  /sep|сентябр|қыркүйек/, /oct|октябр|қазан/, /nov|ноябр|қараша/, /dec|декабр|желтоқсан/
]
const monthDate = (year, month, day) => [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-')

export function interpret(question, today, previous = {}) {
  const text = question.toLowerCase()
  let metric
  if (/сократ|эконом|совет|save money|cut spend|үнем|кеңес/u.test(text)) metric = 'advice'
  else if (/лимит|limit|шектеу/u.test(text)) metric = 'limit'
  else if (/баланс|balance|қалдық/u.test(text)) metric = 'balance'
  else if (/доход|заработ|поступл|income|earn|кіріс|табыс/u.test(text)) metric = 'income'
  else if (/расход|потрат|траты|spen[dt]|expense|жұмса|шығыс/u.test(text)) metric = 'expense'
  else if (/остал|\bleft\b|қалды/u.test(text)) return { metric: 'remaining' }

  const category = Object.keys(aliases).find(key => aliases[key].test(text))
  const merchant = question.match(/["«“]([^"»”]+)["»”]/u)?.[1] ||
    question.match(/(?:^|\s)(?:в|at)\s+([\p{L}\p{N}-]+)(?=\s|[?!.,]|$)/iu)?.[1]
  const month = months.findIndex(pattern => pattern.test(text))
  const yearMatch = text.match(/\b(20\d{2})\b/)
  const [currentYear, currentMonth] = today.split('-').map(Number)
  const lastMonth = /прошл\S* месяц|last month|өткен ай/u.test(text)
  const thisMonth = /(?:этом|этот|текущ\S*) месяц|this month|осы ай/u.test(text)
  const allTime = /всё время|все время|all time|барлық уақыт/u.test(text)
  const followup = /^(а\s|and\s|ал\s)/u.test(text)
  const place = merchant && !months.some(pattern => pattern.test(merchant.toLowerCase())) &&
    !/^(этом|этот|прошлом|общем)$/iu.test(merchant) ? merchant : ''
  if (!metric && !followup && !category) return { metric: 'clarify' }
  metric ||= previous.metric
  if (!metric || !['expense', 'income', 'balance', 'limit', 'advice'].includes(metric)) return { metric: 'clarify' }
  const plan = { metric, category: category || (followup ? previous.category : '') || '',
    merchant: place || (followup && !category ? previous.merchant : '') || '', from: '', through: '' }
  if (allTime) return plan
  if (month >= 0 || lastMonth || thisMonth || yearMatch) {
    const date = new Date(Date.UTC(currentYear, currentMonth - (lastMonth ? 2 : 1), 1))
    const year = Number(yearMatch?.[1]) || date.getUTCFullYear()
    if (yearMatch && month < 0 && !lastMonth && !thisMonth) return { ...plan, from: year + '-01-01', through: year + '-12-31' }
    const period = month >= 0 ? month + 1 : date.getUTCMonth() + 1
    return { ...plan, from: monthDate(year, period, 1), through: monthDate(year, period, new Date(Date.UTC(year, period, 0)).getUTCDate()) }
  }
  if (followup) return { ...plan, from: previous.from || '', through: previous.through || '' }
  return plan
}

const dateStart = /^(\d{4}-\d{2}-\d{2}|\d{2}[./]\d{2}[./]\d{4})(?=\s|$)/u
const currencyPattern = /₸|\b(?:KZT|USD|EUR|RUB|GBP|CNY|UZS)\b|тенге|теңге|[€$₽£]/giu
const currencyCode = value => ({ '₸': 'KZT', тенге: 'KZT', теңге: 'KZT', '$': 'USD', '€': 'EUR', '₽': 'RUB', '£': 'GBP' }[value.toLowerCase()] || value.toUpperCase())
const amountPattern = /(?:^|\s)([+−-])\s*(\d{1,3}(?:[ ,.]\d{3})+(?:[,.]\d{2})?|\d+(?:[,.]\d{2})?)(?=\s|[₸€$₽£]|$)/gu

const kaspiDateStart = /^(\d{2}\.\d{2}\.\d{2})(?=\s|$)/u
const kaspiForeignAmount = /\(\s*[+−-]\s*[\d ,.]+\s*(?:USD|EUR|RUB|GBP|CNY|UZS)\s*\)/giu

function statementDate(value) {
  if (value.includes('-')) return value
  const [day, month, year] = value.split(/[./]/u)
  return [year.length === 2 ? '20' + year : year, month, day].join('-')
}

export function parseStatement(pages) {
  const rows = []
  let unread = 0
  const kaspi = /kaspi\s*gold/iu.test(pages.flat().join(' ').normalize('NFKC'))
  const documentCurrencies = [...new Set(pages.flat().join(' ').match(currencyPattern)?.map(currencyCode) || [])]
  const documentCurrency = documentCurrencies.length === 1 ? documentCurrencies[0] : ''
  for (const page of pages) {
    if (!page.length) unread++
    for (const line of page) {
      const text = line.normalize('NFKC').replace(/\s+/gu, ' ').trim()
      const dateMatch = text.match(dateStart) || (kaspi && text.match(kaspiDateStart))
      if (!dateMatch) continue
      const date = statementDate(dateMatch[1])
      const rawBody = text.slice(dateMatch[0].length).trim()
      const body = kaspi && rawBody.includes('₸') ? rawBody.replace(kaspiForeignAmount, ' ') : rawBody
      const matches = [...body.matchAll(amountPattern)]
      const match = matches[0]
      const lineCurrencies = [...new Set(body.match(currencyPattern)?.map(currencyCode) || [])]
      if (!validDate(date) || matches.length !== 1 || lineCurrencies.length > 1) {
        unread++
        continue
      }
      const raw = match[2].replace(/ /gu, '')
      const decimal = /[,.]\d{2}$/u.test(raw)
      const amount = Number(decimal ? raw.slice(0, -3).replace(/[,.]/gu, '') + '.' + raw.slice(-2) : raw.replace(/[,.]/gu, ''))
      const title = (body.slice(0, match.index) + ' ' + body.slice(match.index + match[0].length))
        .replace(currencyPattern, '').replace(/\b\d{5,}\b/gu, '').replace(/\s+/gu, ' ').trim()
      const type = match[1] === '+' ? 'income' : 'expense'
      const suggested = Object.keys(aliases).find(key => aliases[key].test(title))
      const category = type === 'income' ? (['Salary', 'Freelance'].includes(suggested) ? suggested : 'Income') : (suggested || 'Other')
      const currency = lineCurrencies[0] || documentCurrency
      if (!title || !(amount > 0) || !currency) {
        unread++
        continue
      }
      rows.push({ date, title, type, amount, category, currency })
    }
  }
  return { rows, unread }
}

export async function readStatement(file, pdfjs) {
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== '%PDF-') throw Error('invalidPdf')
  const task = pdfjs.getDocument({ data: bytes, isEvalSupported: false, useSystemFonts: false })
  try {
    const pdf = await task.promise
    if (pdf.numPages > 25) throw Error('incomplete')
    const pages = []
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number)
      const { items } = await page.getTextContent()
      const lines = []
      for (const item of items) {
        if (!item.str?.trim()) continue
        const [x, y] = item.transform.slice(4)
        let line = lines.find(entry => Math.abs(entry.y - y) < 2)
        if (!line) {
          line = { y, parts: [] }
          lines.push(line)
        }
        line.parts.push({ x, text: item.str })
      }
      pages.push(lines.sort((a, b) => b.y - a.y).map(line =>
        line.parts.sort((a, b) => a.x - b.x).map(part => part.text).join(' ')))
    }
    return parseStatement(pages)
  } finally {
    await task.destroy()
  }
}
