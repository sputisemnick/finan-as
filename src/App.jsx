import { useEffect, useMemo, useState } from 'react'
import { hasSupabase, supabase } from './lib/supabase'

const STORAGE_KEYS = {
  theme: 'orbita_theme',
  session: 'orbita_session',
  data: 'orbita_local_data_v1',
}

const EXPENSE_CATS = ['Alimentação', 'Moradia', 'Transporte', 'Saúde', 'Educação', 'Lazer', 'Supermercado', 'Assinaturas', 'Farmácia', 'Outro']
const INCOME_CATS = ['Salário', 'Freelance', 'Benefício', 'Comissão', 'Investimentos', 'Outro']
const CARD_TYPES = ['Crédito', 'Débito', 'Benefício Alimentação', 'Benefício Refeição', 'Pré-pago']

const BANK_THEMES = {
  Nubank: { bg: ['#8a2be2', '#4c1d95'], logo: 'NU' },
  'C6 Bank': { bg: ['#111827', '#000'], logo: 'C6' },
  Itaú: { bg: ['#ff7a00', '#9a3412'], logo: 'IT' },
  Bradesco: { bg: ['#d90429', '#7f1d1d'], logo: 'BD' },
  Santander: { bg: ['#ef4444', '#991b1b'], logo: 'SN' },
  Inter: { bg: ['#fb923c', '#c2410c'], logo: 'IN' },
  Flash: { bg: ['#7c3aed', '#312e81'], logo: 'FL' },
  Outro: { bg: ['#2563eb', '#1e3a8a'], logo: 'OT' },
}

const uid = () => Math.random().toString(36).slice(2, 10)
const today = () => new Date().toISOString().slice(0, 10)
const currency = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v || 0))
const formatDate = (value) => {
  if (!value) return '—'
  try {
    return new Date(`${value}T00:00:00`).toLocaleDateString('pt-BR')
  } catch {
    return value
  }
}

const seedData = () => ({
  cards: [
    { id: uid(), name: 'Nubank Roxinho', bank: 'Nubank', owner: 'Cássio', type: 'Crédito', limit: 2500, used: 830, dueDay: 10, closingDay: 3, dueDate: '' },
    { id: uid(), name: 'Flash Benefício', bank: 'Flash', owner: 'Cássio', type: 'Benefício Alimentação', limit: 704, used: 240, dueDay: 0, closingDay: 0, dueDate: '' },
    { id: uid(), name: 'Inter Platinum', bank: 'Inter', owner: 'Samantha', type: 'Crédito', limit: 1800, used: 520, dueDay: 15, closingDay: 8, dueDate: '' },
  ],
  expenses: [
    { id: uid(), desc: 'Mercado do mês', amount: 560, cat: 'Supermercado', type: 'variable', owner: 'Casal', date: today(), recurring: false },
    { id: uid(), desc: 'Aluguel', amount: 1200, cat: 'Moradia', type: 'fixed', owner: 'Casal', date: today(), recurring: true },
  ],
  incomes: [
    { id: uid(), desc: 'Salário Cássio', amount: 3200, cat: 'Salário', owner: 'Cássio', date: today(), recurring: true },
    { id: uid(), desc: 'Salário Samantha', amount: 2400, cat: 'Salário', owner: 'Samantha', date: today(), recurring: true },
  ],
  reserve: { goal: 15000, current: 2800 },
})

function getLocalData() {
  const base = seedData()
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.data)
    if (!raw) return base
    return { ...base, ...JSON.parse(raw) }
  } catch {
    return base
  }
}

function saveLocalData(data) {
  localStorage.setItem(STORAGE_KEYS.data, JSON.stringify(data))
}

function getLocalSession() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.session) || 'null')
  } catch {
    return null
  }
}

function saveLocalSession(session) {
  localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session))
}

async function ensureProfile(user) {
  if (!supabase || !user) return
  await supabase.from('profiles').upsert({ id: user.id, email: user.email }, { onConflict: 'id' })
}

function StatCard({ label, value, hint }) {
  return (
    <div className="stat-card">
      <span className="stat-label">{label}</span>
      <strong>{value}</strong>
      <small>{hint}</small>
    </div>
  )
}

function CardItem({ card, onDelete }) {
  const theme = BANK_THEMES[card.bank] || BANK_THEMES.Outro
  const pct = card.limit > 0 ? Math.min((card.used / card.limit) * 100, 100) : 0
  return (
    <article className="bank-card" style={{ '--card-a': theme.bg[0], '--card-b': theme.bg[1] }}>
      <div className="bank-card__top">
        <div className="chip">{theme.logo}</div>
        <button className="icon-button ghost" onClick={() => onDelete(card.id)} aria-label="Excluir cartão">✕</button>
      </div>
      <div className="bank-card__name">{card.name}</div>
      <div className="bank-card__meta">{card.bank} · {card.owner}</div>
      <div className="bank-card__meta">{card.type}</div>
      {card.limit > 0 && (
        <>
          <div className="usage-bar"><span style={{ width: `${pct}%` }} /></div>
          <div className="bank-card__values">
            <span>Usado: {currency(card.used)}</span>
            <span>Limite: {currency(card.limit)}</span>
          </div>
        </>
      )}
      <div className="bank-card__detail-grid">
        <div><small>Vencimento</small><strong>{card.dueDate ? formatDate(card.dueDate) : card.dueDay ? `dia ${card.dueDay}` : '—'}</strong></div>
        <div><small>Fechamento</small><strong>{card.closingDay ? `dia ${card.closingDay}` : '—'}</strong></div>
      </div>
    </article>
  )
}

function EntryRow({ item, type, onDelete }) {
  return (
    <div className="entry-row">
      <div>
        <strong>{item.desc}</strong>
        <span>{item.cat} · {item.owner} · {formatDate(item.date)}</span>
      </div>
      <div className="entry-row__right">
        <strong className={type === 'income' ? 'positive' : 'negative'}>{currency(item.amount)}</strong>
        <button className="icon-button ghost" onClick={() => onDelete(item.id)} aria-label="Excluir item">✕</button>
      </div>
    </div>
  )
}

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h3>{title}</h3>
          <button className="icon-button" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

function AuthScreen({ onLogin, mode, setMode, authForm, setAuthForm, loading, isCloud }) {
  return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="auth-badge">Orbit Finance</div>
        <h1>Controle financeiro com visual tech</h1>
        <p>
          Website em React com tema dia/noite, cadastro de cartões com vencimento,
          e estrutura pronta para usar banco de dados com login e senha.
        </p>

        <div className="auth-tabs">
          <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Entrar</button>
          <button className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>Criar conta</button>
        </div>

        <div className="auth-grid">
          <Field label="E-mail">
            <input type="email" value={authForm.email} onChange={(e) => setAuthForm((p) => ({ ...p, email: e.target.value }))} placeholder="voce@email.com" />
          </Field>
          <Field label="Senha">
            <input type="password" value={authForm.password} onChange={(e) => setAuthForm((p) => ({ ...p, password: e.target.value }))} placeholder="••••••••" />
          </Field>
        </div>

        <button className="primary-button" onClick={onLogin} disabled={loading}>
          {loading ? 'Carregando...' : mode === 'login' ? 'Entrar' : 'Criar conta'}
        </button>

        <div className="auth-note">
          {isCloud
            ? 'Modo online com Supabase habilitado.'
            : 'Modo local ativo. O layout funciona sem banco, usando localStorage até você configurar o Supabase.'}
        </div>
      </section>
    </main>
  )
}

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem(STORAGE_KEYS.theme) || 'dark')
  const [activeTab, setActiveTab] = useState('dashboard')
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({ email: '', password: '' })
  const [message, setMessage] = useState('')
  const [modal, setModal] = useState(null)
  const [data, setData] = useState(seedData())
  const [expenseForm, setExpenseForm] = useState({ desc: '', amount: '', cat: 'Alimentação', type: 'variable', owner: 'Casal', date: today(), recurring: false })
  const [incomeForm, setIncomeForm] = useState({ desc: '', amount: '', cat: 'Salário', owner: 'Cássio', date: today(), recurring: false })
  const [cardForm, setCardForm] = useState({ name: '', bank: 'Nubank', owner: 'Cássio', type: 'Crédito', limit: '', used: '', dueDay: '', closingDay: '', dueDate: '' })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(STORAGE_KEYS.theme, theme)
  }, [theme])

  useEffect(() => {
    let ignore = false

    async function bootstrap() {
      setLoading(true)
      if (hasSupabase) {
        const { data: auth } = await supabase.auth.getSession()
        if (ignore) return
        const currentSession = auth.session
        setSession(currentSession)
        if (currentSession?.user) {
          await ensureProfile(currentSession.user)
          await loadRemoteData(currentSession.user.id)
        }
        supabase.auth.onAuthStateChange(async (_event, newSession) => {
          if (ignore) return
          setSession(newSession)
          if (newSession?.user) {
            await ensureProfile(newSession.user)
            await loadRemoteData(newSession.user.id)
          } else {
            setData(getLocalData())
          }
        })
      } else {
        const localSession = getLocalSession()
        setSession(localSession)
        setData(getLocalData())
      }
      if (!ignore) setLoading(false)
    }

    bootstrap()
    return () => {
      ignore = true
    }
  }, [])

  async function loadRemoteData(userId) {
    if (!supabase || !userId) return
    const [cardsRes, expensesRes, incomesRes, reserveRes] = await Promise.all([
      supabase.from('cards').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      supabase.from('expenses').select('*').eq('user_id', userId).order('date', { ascending: false }),
      supabase.from('incomes').select('*').eq('user_id', userId).order('date', { ascending: false }),
      supabase.from('reserves').select('*').eq('user_id', userId).maybeSingle(),
    ])

    setData({
      cards: (cardsRes.data || []).map((item) => ({
        id: item.id,
        name: item.name,
        bank: item.bank,
        owner: item.owner,
        type: item.type,
        limit: Number(item.limit_amount || 0),
        used: Number(item.used_amount || 0),
        dueDay: Number(item.due_day || 0),
        closingDay: Number(item.closing_day || 0),
        dueDate: item.due_date || '',
      })),
      expenses: (expensesRes.data || []).map((item) => ({ ...item, amount: Number(item.amount) })),
      incomes: (incomesRes.data || []).map((item) => ({ ...item, amount: Number(item.amount) })),
      reserve: reserveRes.data ? { goal: Number(reserveRes.data.goal_amount || 0), current: Number(reserveRes.data.current_amount || 0) } : seedData().reserve,
    })
  }

  async function syncData(nextData) {
    setData(nextData)
    if (hasSupabase && session?.user?.id) {
      setSaving(true)
      const userId = session.user.id

      await supabase.from('cards').delete().eq('user_id', userId)
      await supabase.from('expenses').delete().eq('user_id', userId)
      await supabase.from('incomes').delete().eq('user_id', userId)
      await supabase.from('reserves').delete().eq('user_id', userId)

      if (nextData.cards.length) {
        await supabase.from('cards').insert(nextData.cards.map((item) => ({
          id: item.id,
          user_id: userId,
          name: item.name,
          bank: item.bank,
          owner: item.owner,
          type: item.type,
          limit_amount: item.limit,
          used_amount: item.used,
          due_day: item.dueDay,
          closing_day: item.closingDay,
          due_date: item.dueDate || null,
        })))
      }

      if (nextData.expenses.length) {
        await supabase.from('expenses').insert(nextData.expenses.map((item) => ({ ...item, user_id: userId })))
      }

      if (nextData.incomes.length) {
        await supabase.from('incomes').insert(nextData.incomes.map((item) => ({ ...item, user_id: userId })))
      }

      await supabase.from('reserves').insert({
        user_id: userId,
        goal_amount: nextData.reserve.goal,
        current_amount: nextData.reserve.current,
      })

      setSaving(false)
      return
    }

    saveLocalData(nextData)
  }

  async function handleAuth() {
    setLoading(true)
    setMessage('')
    try {
      if (hasSupabase) {
        if (authMode === 'signup') {
          const { error } = await supabase.auth.signUp({
            email: authForm.email,
            password: authForm.password,
          })
          if (error) throw error
          setMessage('Conta criada. Verifique seu e-mail para confirmar o acesso.')
        } else {
          const { error } = await supabase.auth.signInWithPassword({
            email: authForm.email,
            password: authForm.password,
          })
          if (error) throw error
        }
      } else {
        const local = { user: { email: authForm.email || 'demo@local.app' } }
        saveLocalSession(local)
        setSession(local)
        setData(getLocalData())
      }
    } catch (error) {
      setMessage(error.message || 'Não foi possível autenticar.')
    } finally {
      setLoading(false)
    }
  }

  async function handleLogout() {
    if (hasSupabase) {
      await supabase.auth.signOut()
    } else {
      localStorage.removeItem(STORAGE_KEYS.session)
      setSession(null)
    }
  }

  const totalIncome = useMemo(() => data.incomes.reduce((sum, item) => sum + Number(item.amount), 0), [data.incomes])
  const totalExpenses = useMemo(() => data.expenses.reduce((sum, item) => sum + Number(item.amount), 0), [data.expenses])
  const cardDebt = useMemo(() => data.cards.filter((item) => item.type === 'Crédito').reduce((sum, item) => sum + Number(item.used), 0), [data.cards])
  const balance = totalIncome - totalExpenses
  const reservePct = data.reserve.goal ? Math.min((data.reserve.current / data.reserve.goal) * 100, 100) : 0
  const topCategories = useMemo(() => {
    const map = {}
    data.expenses.forEach((item) => {
      map[item.cat] = (map[item.cat] || 0) + Number(item.amount)
    })
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [data.expenses])

  const currentUser = session?.user?.email || session?.user?.id || session?.user || 'local'

  if (loading && !session) {
    return <div className="loading-screen">Carregando...</div>
  }

  if (!session) {
    return (
      <>
        <AuthScreen
          onLogin={handleAuth}
          mode={authMode}
          setMode={setAuthMode}
          authForm={authForm}
          setAuthForm={setAuthForm}
          loading={loading}
          isCloud={hasSupabase}
        />
        {message ? <div className="floating-message">{message}</div> : null}
      </>
    )
  }

  const removeCard = (id) => syncData({ ...data, cards: data.cards.filter((item) => item.id !== id) })
  const removeExpense = (id) => syncData({ ...data, expenses: data.expenses.filter((item) => item.id !== id) })
  const removeIncome = (id) => syncData({ ...data, incomes: data.incomes.filter((item) => item.id !== id) })

  function submitCard() {
    if (!cardForm.name.trim()) return
    const next = {
      ...cardForm,
      id: uid(),
      limit: Number(cardForm.limit || 0),
      used: Number(cardForm.used || 0),
      dueDay: Number(cardForm.dueDay || 0),
      closingDay: Number(cardForm.closingDay || 0),
    }
    syncData({ ...data, cards: [next, ...data.cards] })
    setCardForm({ name: '', bank: 'Nubank', owner: 'Cássio', type: 'Crédito', limit: '', used: '', dueDay: '', closingDay: '', dueDate: '' })
    setModal(null)
  }

  function submitExpense() {
    if (!expenseForm.desc.trim() || !expenseForm.amount) return
    const next = { ...expenseForm, id: uid(), amount: Number(expenseForm.amount) }
    syncData({ ...data, expenses: [next, ...data.expenses] })
    setExpenseForm({ desc: '', amount: '', cat: 'Alimentação', type: 'variable', owner: 'Casal', date: today(), recurring: false })
    setModal(null)
  }

  function submitIncome() {
    if (!incomeForm.desc.trim() || !incomeForm.amount) return
    const next = { ...incomeForm, id: uid(), amount: Number(incomeForm.amount) }
    syncData({ ...data, incomes: [next, ...data.incomes] })
    setIncomeForm({ desc: '', amount: '', cat: 'Salário', owner: 'Cássio', date: today(), recurring: false })
    setModal(null)
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="brand">Orbit Finance</div>
          <div className="brand-sub">Dashboard web do casal</div>
        </div>

        <nav className="sidebar-nav">
          {[
            ['dashboard', 'Dashboard'],
            ['cards', 'Cartões'],
            ['expenses', 'Gastos'],
            ['income', 'Rendas'],
            ['settings', 'Configurações'],
          ].map(([id, label]) => (
            <button key={id} className={activeTab === id ? 'active' : ''} onClick={() => setActiveTab(id)}>
              {label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span>{String(currentUser)}</span>
          <button className="ghost-button" onClick={handleLogout}>Sair</button>
        </div>
      </aside>

      <main className="content">
        <header className="topbar">
          <div>
            <small className="eyebrow">Finanças conectadas</small>
            <h1>{activeTab === 'dashboard' ? 'Visão geral' : activeTab === 'cards' ? 'Cartões' : activeTab === 'expenses' ? 'Gastos' : activeTab === 'income' ? 'Rendas' : 'Configurações'}</h1>
          </div>
          <div className="topbar-actions">
            <button className="ghost-button" onClick={() => setTheme((p) => (p === 'dark' ? 'light' : 'dark'))}>{theme === 'dark' ? '☀️ Dia' : '🌙 Noite'}</button>
            <span className="sync-badge">{hasSupabase ? (saving ? 'Salvando...' : 'Banco online') : 'Modo local'}</span>
          </div>
        </header>

        {activeTab === 'dashboard' && (
          <section className="page-grid">
            <div className="hero-card">
              <small>Saldo mensal</small>
              <h2 className={balance >= 0 ? 'positive' : 'negative'}>{balance >= 0 ? '+' : ''}{currency(balance)}</h2>
              <p>Resumo da renda, gastos e cartões em um visual mais moderno e pronto para web.</p>
            </div>

            <div className="stats-grid">
              <StatCard label="Renda" value={currency(totalIncome)} hint="Entradas do mês" />
              <StatCard label="Gastos" value={currency(totalExpenses)} hint="Saídas registradas" />
              <StatCard label="Cartões" value={currency(cardDebt)} hint="Em uso no crédito" />
              <StatCard label="Reserva" value={`${reservePct.toFixed(0)}%`} hint="Da meta atual" />
            </div>

            <div className="panel">
              <div className="panel__header">
                <h3>Top categorias</h3>
              </div>
              {topCategories.length ? topCategories.map(([name, value]) => (
                <div key={name} className="metric-row">
                  <span>{name}</span>
                  <strong>{currency(value)}</strong>
                </div>
              )) : <div className="empty-state">Adicione gastos para ver o ranking.</div>}
            </div>

            <div className="panel">
              <div className="panel__header">
                <h3>Reserva de emergência</h3>
                <button className="ghost-button" onClick={() => setActiveTab('settings')}>Editar</button>
              </div>
              <div className="reserve-value">{currency(data.reserve.current)} <span>/ {currency(data.reserve.goal)}</span></div>
              <div className="progress"><span style={{ width: `${reservePct}%` }} /></div>
              <p className="panel-copy">Meta sugerida entre 3x e 6x dos gastos mensais.</p>
            </div>
          </section>
        )}

        {activeTab === 'cards' && (
          <section className="page-section">
            <div className="panel__header sticky-actions">
              <h3>Cartões cadastrados</h3>
              <button className="primary-button" onClick={() => setModal('card')}>+ Novo cartão</button>
            </div>
            <div className="card-grid">
              {data.cards.map((card) => <CardItem key={card.id} card={card} onDelete={removeCard} />)}
            </div>
          </section>
        )}

        {activeTab === 'expenses' && (
          <section className="page-section">
            <div className="panel__header sticky-actions">
              <h3>Gastos</h3>
              <button className="primary-button" onClick={() => setModal('expense')}>+ Novo gasto</button>
            </div>
            <div className="list-panel">
              {data.expenses.length ? data.expenses.map((item) => <EntryRow key={item.id} item={item} type="expense" onDelete={removeExpense} />) : <div className="empty-state">Nenhum gasto cadastrado.</div>}
            </div>
          </section>
        )}

        {activeTab === 'income' && (
          <section className="page-section">
            <div className="panel__header sticky-actions">
              <h3>Rendas</h3>
              <button className="primary-button" onClick={() => setModal('income')}>+ Nova renda</button>
            </div>
            <div className="list-panel">
              {data.incomes.length ? data.incomes.map((item) => <EntryRow key={item.id} item={item} type="income" onDelete={removeIncome} />) : <div className="empty-state">Nenhuma renda cadastrada.</div>}
            </div>
          </section>
        )}

        {activeTab === 'settings' && (
          <section className="page-grid two-col">
            <div className="panel">
              <div className="panel__header">
                <h3>Tema</h3>
              </div>
              <p className="panel-copy">Alterne entre o modo dia e noite a qualquer momento.</p>
              <button className="ghost-button" onClick={() => setTheme((p) => (p === 'dark' ? 'light' : 'dark'))}>Trocar tema</button>
            </div>

            <div className="panel">
              <div className="panel__header"><h3>Reserva</h3></div>
              <div className="settings-grid">
                <Field label="Meta da reserva">
                  <input type="number" value={data.reserve.goal} onChange={(e) => setData((prev) => ({ ...prev, reserve: { ...prev.reserve, goal: Number(e.target.value || 0) } }))} />
                </Field>
                <Field label="Valor atual">
                  <input type="number" value={data.reserve.current} onChange={(e) => setData((prev) => ({ ...prev, reserve: { ...prev.reserve, current: Number(e.target.value || 0) } }))} />
                </Field>
              </div>
              <button className="primary-button" onClick={() => syncData(data)}>Salvar reserva</button>
            </div>

            <div className="panel full-span">
              <div className="panel__header"><h3>Estrutura do banco</h3></div>
              <pre className="code-block">{`profiles(id uuid pk, email text)
cards(id text pk, user_id uuid, name text, bank text, owner text, type text, limit_amount numeric, used_amount numeric, due_day int, closing_day int, due_date date)
expenses(id text pk, user_id uuid, desc text, amount numeric, cat text, type text, owner text, date date, recurring bool)
incomes(id text pk, user_id uuid, desc text, amount numeric, cat text, owner text, date date, recurring bool)
reserves(user_id uuid unique, goal_amount numeric, current_amount numeric)`}</pre>
            </div>
          </section>
        )}
      </main>

      {modal === 'card' && (
        <Modal title="Cadastrar cartão" onClose={() => setModal(null)}>
          <div className="modal-grid">
            <Field label="Nome do cartão"><input value={cardForm.name} onChange={(e) => setCardForm((p) => ({ ...p, name: e.target.value }))} /></Field>
            <Field label="Banco"><select value={cardForm.bank} onChange={(e) => setCardForm((p) => ({ ...p, bank: e.target.value }))}>{Object.keys(BANK_THEMES).map((bank) => <option key={bank}>{bank}</option>)}</select></Field>
            <Field label="Titular"><select value={cardForm.owner} onChange={(e) => setCardForm((p) => ({ ...p, owner: e.target.value }))}><option>Cássio</option><option>Samantha</option></select></Field>
            <Field label="Tipo"><select value={cardForm.type} onChange={(e) => setCardForm((p) => ({ ...p, type: e.target.value }))}>{CARD_TYPES.map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Limite"><input type="number" value={cardForm.limit} onChange={(e) => setCardForm((p) => ({ ...p, limit: e.target.value }))} /></Field>
            <Field label="Em uso"><input type="number" value={cardForm.used} onChange={(e) => setCardForm((p) => ({ ...p, used: e.target.value }))} /></Field>
            <Field label="Dia do vencimento"><input type="number" value={cardForm.dueDay} onChange={(e) => setCardForm((p) => ({ ...p, dueDay: e.target.value }))} /></Field>
            <Field label="Dia do fechamento"><input type="number" value={cardForm.closingDay} onChange={(e) => setCardForm((p) => ({ ...p, closingDay: e.target.value }))} /></Field>
            <Field label="Data de vencimento específica (opcional)" >
              <input type="date" value={cardForm.dueDate} onChange={(e) => setCardForm((p) => ({ ...p, dueDate: e.target.value }))} />
            </Field>
          </div>
          <button className="primary-button full" onClick={submitCard}>Salvar cartão</button>
        </Modal>
      )}

      {modal === 'expense' && (
        <Modal title="Cadastrar gasto" onClose={() => setModal(null)}>
          <div className="modal-grid">
            <Field label="Descrição"><input value={expenseForm.desc} onChange={(e) => setExpenseForm((p) => ({ ...p, desc: e.target.value }))} /></Field>
            <Field label="Valor"><input type="number" value={expenseForm.amount} onChange={(e) => setExpenseForm((p) => ({ ...p, amount: e.target.value }))} /></Field>
            <Field label="Categoria"><select value={expenseForm.cat} onChange={(e) => setExpenseForm((p) => ({ ...p, cat: e.target.value }))}>{EXPENSE_CATS.map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Tipo"><select value={expenseForm.type} onChange={(e) => setExpenseForm((p) => ({ ...p, type: e.target.value }))}><option value="fixed">Fixo</option><option value="variable">Variável</option></select></Field>
            <Field label="Quem paga"><select value={expenseForm.owner} onChange={(e) => setExpenseForm((p) => ({ ...p, owner: e.target.value }))}><option>Casal</option><option>Cássio</option><option>Samantha</option></select></Field>
            <Field label="Data"><input type="date" value={expenseForm.date} onChange={(e) => setExpenseForm((p) => ({ ...p, date: e.target.value }))} /></Field>
          </div>
          <button className="primary-button full" onClick={submitExpense}>Salvar gasto</button>
        </Modal>
      )}

      {modal === 'income' && (
        <Modal title="Cadastrar renda" onClose={() => setModal(null)}>
          <div className="modal-grid">
            <Field label="Descrição"><input value={incomeForm.desc} onChange={(e) => setIncomeForm((p) => ({ ...p, desc: e.target.value }))} /></Field>
            <Field label="Valor"><input type="number" value={incomeForm.amount} onChange={(e) => setIncomeForm((p) => ({ ...p, amount: e.target.value }))} /></Field>
            <Field label="Categoria"><select value={incomeForm.cat} onChange={(e) => setIncomeForm((p) => ({ ...p, cat: e.target.value }))}>{INCOME_CATS.map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="De quem"><select value={incomeForm.owner} onChange={(e) => setIncomeForm((p) => ({ ...p, owner: e.target.value }))}><option>Cássio</option><option>Samantha</option><option>Casal</option></select></Field>
            <Field label="Data"><input type="date" value={incomeForm.date} onChange={(e) => setIncomeForm((p) => ({ ...p, date: e.target.value }))} /></Field>
          </div>
          <button className="primary-button full" onClick={submitIncome}>Salvar renda</button>
        </Modal>
      )}

      {message ? <div className="floating-message">{message}</div> : null}
    </div>
  )
}
