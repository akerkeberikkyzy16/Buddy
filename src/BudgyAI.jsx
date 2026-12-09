import React, { useState } from 'react'
import { FileUp, Send } from 'lucide-react'
import { importTransactions } from './lib/data'
import {
  calculate, incomeCategories, isDuplicate, maxPdfBytes, prepareRows, validRow
} from './lib/budgy-ai.mjs'
import { interpret, readStatement } from './lib/budgy-local.mjs'
import './budgy-ai.css'

const copy = {
  ask: ['Ask about your family budget', 'Спроси о семейном бюджете', 'Отбасылық бюджет туралы сұра'],
  example: ['How much did we spend on food this month?', 'Сколько мы потратили на продукты в этом месяце?', 'Осы айда азық-түлікке қанша жұмсадық?'],
  send: ['Send', 'Отправить', 'Жіберу'],
  wait: ['Working…', 'Обрабатываю…', 'Өңделуде…'],
  upload: ['Bank statement PDF', 'Выписка банка в PDF', 'Банк үзінді көшірмесі (PDF)'],
  uploadInfo: ['Up to 3 MB. You can review the transactions before saving them.', 'До 3 МБ. Операции можно проверить перед сохранением.', '3 МБ дейін. Операцияларды сақтамас бұрын тексере аласыз.'],
  chatInfo: ['Ask about recorded expenses, income, balance or limits. Put a shop name in quotes.', 'Спроси о расходах, доходах, балансе или лимитах. Название магазина можно взять в кавычки.', 'Шығыс, кіріс, қалдық немесе лимит туралы сұраңыз. Дүкен атауын тырнақшаға жазыңыз.'],
  pdfInfo: ['Read PDF', 'Прочитать PDF', 'PDF оқу'],
  pdfConsent: ['The PDF is read in this browser.', 'PDF будет обработан в этом браузере.', 'PDF осы браузерде өңделеді.'],
  readerUnavailable: ['Could not load the PDF reader. Check your connection and retry.', 'Не удалось загрузить модуль чтения PDF. Проверь подключение и повтори.', 'PDF оқу модулі жүктелмеді. Байланысты тексеріңіз.'],
  remaining: ['Do you mean the overall balance or the remaining limit for a category?', 'Ты имеешь в виду общий баланс или остаток лимита по категории?', 'Жалпы қалдықты ма, әлде санат лимитінің қалдығын ба?'],
  advice: ['See the budget recommendations below. Start with the categories closest to their limits.', 'Посмотри рекомендации ниже. Начни с категорий, которые ближе всего к лимиту.', 'Төмендегі ұсыныстарды қарап, лимитке жақын санаттардан бастаңыз.'],
  unsupported: ['No supported transaction rows found. Use a text PDF with signed amounts and currency.', 'Не удалось распознать операции. Нужен текстовый PDF с суммами со знаком и указанной валютой.', 'Операциялар танылмады. Сома таңбасы және валютасы бар мәтіндік PDF қажет.'],
  partial: ['Some rows or pages could not be read. Compare the results with the original before importing.', 'Часть строк или страниц не распознана. Сверь список с выпиской перед импортом.', 'Кей жолдар немесе беттер оқылмады. Импорт алдында түпнұсқамен салыстырыңыз.'],
  signIn: ['Sign in to use Budgy AI.', 'Войди в аккаунт, чтобы пользоваться Budgy AI.', 'Budgy AI пайдалану үшін аккаунтыңызға кіріңіз.'],
  family: ['Create or join a family to use Budgy AI.', 'Создай семью или присоединись к ней, чтобы пользоваться Budgy AI.', 'Budgy AI пайдалану үшін отбасы тобын құрыңыз немесе топқа қосылыңыз.'],
  invalidPdf: ['Choose a valid PDF of up to 3 MB.', 'Выбери корректный PDF размером до 3 МБ.', '3 МБ дейінгі жарамды PDF таңдаңыз.'],
  incomplete: ['Could not read the entire statement. Try a shorter, readable PDF.', 'Не удалось прочитать выписку целиком. Попробуй более короткий и читаемый PDF.', 'Құжат толығымен оқылмады. Қысқа әрі анық PDF жүктеп көріңіз.'],
  error: ['Could not complete the request. Try again.', 'Не удалось выполнить запрос. Попробуй ещё раз.', 'Сұрау орындалмады. Қайталап көріңіз.'],
  saveError: ['Could not save the transactions. Check your family access and try again.', 'Не удалось сохранить операции. Проверь доступ к семейному бюджету и попробуй ещё раз.', 'Операциялар сақталмады. Отбасылық бюджетке кіру рұқсатын тексеріп, қайталап көріңіз.'],
  review: ['Review statement transactions', 'Проверь операции из выписки', 'Үзінді көшірмедегі операцияларды тексеріңіз'],
  empty: ['No transactions found.', 'Операции в выписке не найдены.', 'Операциялар табылмады.'],
  duplicate: ['Possible duplicate', 'Возможный дубль', 'Қайталануы мүмкін'],
  saved: ['Transactions saved', 'Сохранено операций', 'Сақталған операциялар'],
  currency: ['Only KZT transactions can be imported.', 'Импортируются только операции в тенге.', 'Тек теңгедегі операциялар импортталады.'],
  select: ['Include transaction', 'Импортировать операцию', 'Операцияны импорттау'],
  import: ['Import selected', 'Импортировать выбранные', 'Таңдалғандарды импорттау'],
  cancel: ['Cancel', 'Отмена', 'Бас тарту'],
  clarify: ['Which category or period do you mean?', 'Какую категорию или период ты имеешь в виду?', 'Қай санатты немесе кезеңді айтып тұрсыз?'],
  missingLimit: ['No limit is set for', 'Лимит не задан для категории', 'Лимит белгіленбеген санат'],
  limit: ['Remaining limit', 'Остаток лимита', 'Қалған лимит'],
  balance: ['Budget balance', 'Баланс бюджета', 'Бюджет қалдығы'],
  expense: ['Expenses', 'Расходы', 'Шығыстар'],
  income: ['Income', 'Доходы', 'Кірістер'],
  date: ['Date', 'Дата', 'Күні'],
  allTime: ['All recorded transactions', 'За всё время', 'Барлық уақыт']
}

const pdfBase = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.624/build/'

async function openReader() {
  try {
    const pdfjs = await import(/* @vite-ignore */ pdfBase + 'pdf.mjs')
    pdfjs.GlobalWorkerOptions.workerSrc = pdfBase + 'pdf.worker.mjs'
    return pdfjs
  } catch {
    throw Error('readerUnavailable')
  }
}

export default function BudgyAI({ data, user, categories, language, tr, refresh }) {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([])
  const [lastPlan, setLastPlan] = useState({})
  const [file, setFile] = useState(null)
  const [rows, setRows] = useState(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const lang = { en: 0, ru: 1, kk: 2 }[language] ?? 0
  const t = key => (copy[key] || copy.error)[lang]
  const money = new Intl.NumberFormat(language, { style: 'currency', currency: 'KZT' })
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Almaty', dateStyle: 'short' }).format(new Date())
  const availableCategories = [...new Set([...categories, ...incomeCategories, ...data.transactions.map(row => row.category)])]

  function send(event) {
    event.preventDefault()
    const text = question.trim()
    if (!text || busy) return
    setQuestion('')
    const plan = interpret(text, today, lastPlan)
    let answer = t(plan.metric)
    if (['expense', 'income', 'balance', 'limit'].includes(plan.metric)) {
      const value = calculate(plan, data, today, availableCategories)
      setLastPlan(plan)
      if (value.kind === 'missingLimit') answer = t('missingLimit') + ' ' + tr(value.category)
      else if (value.kind === 'clarify') answer = t('clarify')
      else {
        const period = [value.from, value.through].filter(Boolean).join(' – ')
        answer = [t(value.kind), value.category && tr(value.category), value.merchant,
          value.month || period || t('allTime'), money.format(value.amount)].filter(Boolean).join(' · ')
      }
    }
    setMessages(previous => [...previous, { role: 'user', text }, { role: 'assistant', text: answer }])
  }

  async function analyze() {
    if (!file || busy) return
    setBusy(true)
    setStatus('')
    try {
      const result = await readStatement(file, await openReader())
      if (!result.rows.length) throw Error('unsupported')
      if (result.rows.length > 200) throw Error('incomplete')
      setRows(await prepareRows(result.rows, data.family.id, file, categories, data.transactions))
      if (result.unread) setStatus(t('partial'))
      setFile(null)
    } catch (error) {
      setStatus(t(error.message))
    } finally {
      setBusy(false)
    }
  }

  function edit(id, update) {
    setRows(previous => previous.map(row => row.id === id ? { ...row, ...update } : row))
  }

  const selected = rows?.filter(row => row.selected && row.currency === 'KZT') || []
  async function save() {
    if (busy || !selected.length || selected.some(row => !validRow(row, categories))) return
    setBusy(true)
    setStatus('')
    try {
      const count = await importTransactions(user, data.family.id, selected)
      setRows(null)
      setStatus(t('saved') + ' · ' + count)
      await refresh()
    } catch {
      setStatus(t('saveError'))
    } finally {
      setBusy(false)
    }
  }

  if (!user || !data.family) return <section className="panel formpanel"><p>{t(user ? 'family' : 'signIn')}</p></section>

  return <section className="panel formpanel budgy-ai">
    <h2>{t('ask')}</h2>
    {messages.length > 0 && <div className="budgy-ai-messages" role="log" aria-label="Budgy AI">
      {messages.map((entry, index) => <p key={index} className={entry.role === 'user' ? 'budgy-ai-user' : ''}>{entry.text}</p>)}
    </div>}
    <form onSubmit={send} className="budgy-ai-compose">
      <input aria-label={t('ask')} placeholder={t('example')} value={question}
        onChange={event => setQuestion(event.target.value)} maxLength={600} required disabled={busy} />
      <button type="submit" className="primary" disabled={busy || !question.trim()}><Send size={16} />{t('send')}</button>
    </form>
    <p className="muted small">{t('chatInfo')}</p>
    <div className="budgy-ai-upload">
      <label><FileUp size={17} /> {t('upload')}
        <input type="file" accept=".pdf,application/pdf" disabled={busy || rows !== null}
          onChange={event => {
            const selectedFile = event.target.files?.[0]
            event.target.value = ''
            if (!selectedFile) return
            setRows(null)
            if (selectedFile.size > maxPdfBytes || !/\.pdf$/i.test(selectedFile.name)) {
              setFile(null)
              setStatus(t('invalidPdf'))
            } else {
              setFile(selectedFile)
              setStatus('')
            }
          }} />
      </label>
      <p className="muted small">{t('uploadInfo')}</p>
      {file && <><b>{file.name}</b><p>{t('pdfConsent')}</p>
        <button className="primary" type="button" disabled={busy} onClick={analyze}>{t('pdfInfo')}</button>
        <button type="button" disabled={busy} onClick={() => setFile(null)}>{t('cancel')}</button></>}
    </div>
    {rows && <div className="budgy-ai-review">
      <h3>{t('review')}</h3>
      {!rows.length && <p>{t('empty')}</p>}
      {rows.map(row => <div key={row.id} className="budgy-ai-row">
        <input type="checkbox" aria-label={t('select') + ' ' + row.title}
          checked={row.selected} disabled={busy || row.currency !== 'KZT'}
          onChange={event => edit(row.id, { selected: event.target.checked })} />
        <input type="date" aria-label={t('date')} value={row.date} disabled={busy}
          onChange={event => edit(row.id, { date: event.target.value })} />
        <input aria-label={tr('Description')} value={row.title} maxLength={140} disabled={busy}
          onChange={event => edit(row.id, { title: event.target.value })} />
        <select aria-label={tr('Type')} value={row.type} disabled={busy}
          onChange={event => edit(row.id, { type: event.target.value, category: event.target.value === 'income' ? 'Income' : 'Other' })}>
          <option value="expense">{t('expense')}</option><option value="income">{t('income')}</option>
        </select>
        <input type="number" aria-label={tr('Amount')} value={row.amount} min="0.01" step="0.01" disabled={busy}
          onChange={event => edit(row.id, { amount: event.target.value })} />
        <select aria-label={tr('Category')} value={row.category} disabled={busy}
          onChange={event => edit(row.id, { category: event.target.value })}>
          {(row.type === 'income' ? incomeCategories : categories).map(category =>
            <option key={category} value={category}>{tr(category)}</option>)}
        </select>
        {row.currency !== 'KZT' ? <small>{t('currency')} ({row.currency})</small> :
          isDuplicate(row, data.transactions) && <small>{t('duplicate')}</small>}
      </div>)}
      <button type="button" className="primary" disabled={busy || !selected.length ||
        selected.some(row => !validRow(row, categories))} onClick={save}>{t('import')} ({selected.length})</button>
      <button type="button" disabled={busy} onClick={() => setRows(null)}>{t('cancel')}</button>
    </div>}
    {(busy || status) && <p role="status">{busy ? t('wait') : status}</p>}
  </section>
}
