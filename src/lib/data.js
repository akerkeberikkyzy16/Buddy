
import { supabase } from './supabase'

const KEY = 'budgy_demo_v1'

const seed = {
  profile: {
    id: 'demo-user',
    full_name: 'Demo User',
    avatar_url: ''
  },
  family: {
    id: 'demo-family',
    name: 'My Family',
    code: 'BUDGY24',
    invite_code: 'BUDGY24',
    role: 'owner'
  },
  families: [
    {
      id: 'demo-family',
      name: 'My Family',
      code: 'BUDGY24',
      invite_code: 'BUDGY24',
      role: 'owner'
    }
  ],
  members: [
    {
      id: 'demo-user',
      user_id: 'demo-user',
      full_name: 'Demo User',
      avatar_url: '',
      role: 'owner'
    }
  ],
  transactions: [
    {
      id: 't1',
      title: 'Groceries',
      category: 'Food',
      type: 'expense',
      amount: 32000,
      date: new Date().toISOString().slice(0, 10),
      member: 'Akerke'
    },
    {
      id: 't2',
      title: 'Salary',
      category: 'Income',
      type: 'income',
      amount: 160000,
      date: new Date().toISOString().slice(0, 10),
      member: 'Akerke'
    },
    {
      id: 't3',
      title: 'Bus card',
      category: 'Transport',
      type: 'expense',
      amount: 5000,
      date: new Date().toISOString().slice(0, 10),
      member: 'Sagi'
    }
  ],
  budgets: [
    { id: 'b1', category: 'Food', limit_amount: 50000 },
    { id: 'b2', category: 'Transport', limit_amount: 20000 },
    { id: 'b3', category: 'Fun', limit_amount: 12000 }
  ]
}

function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))

    return saved
      ? {
          ...seed,
          ...saved,
          profile: { ...seed.profile, ...saved.profile },
          families: saved.families || seed.families,
          members: saved.members || seed.members,
          transactions: saved.transactions || seed.transactions,
          budgets: saved.budgets || seed.budgets
        }
      : structuredClone(seed)
  } catch {
    return structuredClone(seed)
  }
}

function write(value) {
  localStorage.setItem(KEY, JSON.stringify(value))
}

export function isCloud() {
  return !!supabase
}

export async function getSession() {
  if (!supabase) return null

  const { data, error } = await supabase.auth.getSession()
  if (error) throw error

  return data.session
}

export async function signIn(email, password) {
  if (!supabase) throw Error('Cloud login is not configured.')

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  })

  if (error) throw error
  return data
}

export async function signUp(email, password, name) {
  if (!supabase) throw Error('Cloud registration is not configured.')

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
      emailRedirectTo: 'https://buddy-53cu.netlify.app'
    }
  })

  if (error) throw error
  return data
}

export async function signOut() {
  if (!supabase) return

  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

async function loadTransactions(familyId) {
  const rows = []
  const pageSize = 500
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from('transactions').select('*')
      .eq('family_id', familyId)
      .order('date', { ascending: false }).order('id', { ascending: false })
      .range(offset, offset + pageSize - 1)
    if (error) return { data: null, error }
    rows.push(...data)
    if (data.length < pageSize) return { data: rows, error: null }
  }
}

export async function loadData(user) {
  if (!supabase) return read()

  if (!user?.id) {
    throw Error('Please sign in to load your account.')
  }

  // 1. Загружаем только профиль текущего пользователя.
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url, family_id')
    .eq('id', user.id)
    .maybeSingle()

  if (profileError) throw profileError

  if (!profile) {
    throw Error('Your profile was not found. Please sign out and sign in again.')
  }

  // 2. Загружаем все семьи, в которых состоит пользователь.
  const { data: memberships, error: membershipsError } = await supabase
    .from('family_members')
    .select(`
      family_id,
      role,
      joined_at,
      families (
        id,
        name,
        invite_code,
        created_at
      )
    `)
    .eq('user_id', user.id)
    .order('joined_at', { ascending: true })

  if (membershipsError) throw membershipsError

  const families = (memberships || [])
    .filter(item => item.families)
    .map(item => ({
      ...item.families,
      code: item.families.invite_code,
      role: item.role,
      joined_at: item.joined_at
    }))

  // 3. Определяем активную семью.
  let activeFamily =
    families.find(item => item.id === profile.family_id) ||
    families[0] ||
    null

  if (activeFamily && activeFamily.id !== profile.family_id) {
    const { error } = await supabase.rpc('set_active_family', {
      target_family: activeFamily.id
    })

    if (error) throw error
  }

  if (!activeFamily) {
    return {
      profile,
      family: null,
      activeFamily: null,
      families,
      members: [],
      transactions: [],
      budgets: []
    }
  }

  // 4. Загружаем транзакции, бюджеты и участников.
  const [
    { data: transactions, error: transactionsError },
    { data: budgets, error: budgetsError },
    { data: memberRows, error: membersError }
  ] = await Promise.all([
    loadTransactions(activeFamily.id),

    supabase
      .from('budgets')
      .select('*')
      .eq('family_id', activeFamily.id),

    supabase
      .from('family_members')
      .select(`
        user_id,
        role,
        joined_at,
        profiles!family_members_user_id_profiles_fkey (
          id,
          full_name,
          avatar_url
        )
      `)
      .eq('family_id', activeFamily.id)
      .order('joined_at', { ascending: true })
  ])

  if (transactionsError) throw transactionsError
  if (budgetsError) throw budgetsError
  if (membersError) throw membersError

  const members = (memberRows || []).map(item => ({
    id: item.user_id,
    user_id: item.user_id,
    full_name: item.profiles?.full_name || 'Budgy member',
    avatar_url: item.profiles?.avatar_url || '',
    role: item.role,
    joined_at: item.joined_at
  }))

  return {
    profile,
    family: activeFamily,
    activeFamily,
    families,
    members,
    transactions: transactions || [],
    budgets: budgets || []
  }
}

export async function createFamily(user, name) {
  if (!supabase) {
    const d = read()
    const id = crypto.randomUUID()
    const code = Math.random().toString(36).slice(2, 8).toUpperCase()

    const family = {
      id,
      name: name.trim(),
      code,
      invite_code: code,
      role: 'owner'
    }

    d.families = [...(d.families || []), family]
    d.family = family
    d.members = [
      {
        id: 'demo-user',
        user_id: 'demo-user',
        full_name: d.profile?.full_name || 'Demo User',
        avatar_url: d.profile?.avatar_url || '',
        role: 'owner'
      }
    ]

    write(d)
    return family
  }

  const { data, error } = await supabase.rpc('create_family', {
    family_name: name.trim()
  })

  if (error) throw error
  return data
}

export async function joinFamily(user, code) {
  if (!supabase) {
    const d = read()
    const family = (d.families || []).find(
      item => item.code?.toUpperCase() === code.trim().toUpperCase()
    )

    if (!family) throw Error('Invalid demo invite code.')

    d.family = family
    write(d)
    return family
  }

  const { data, error } = await supabase.rpc('join_family', {
    invite_code: code.trim().toUpperCase()
  })

  if (error) throw error
  return data
}

export async function setActiveFamily(user, familyId) {
  if (!supabase) {
    const d = read()
    const family = (d.families || []).find(item => item.id === familyId)

    if (!family) throw Error('Family not found.')

    d.family = family
    write(d)
    return
  }

  const { error } = await supabase.rpc('set_active_family', {
    target_family: familyId
  })

  if (error) throw error
}

export async function updateProfile(user, fullName) {
  if (!supabase) {
    const d = read()
    d.profile = {
      ...d.profile,
      full_name: fullName.trim()
    }
    write(d)
    return
  }

  const { error } = await supabase
    .from('profiles')
    .update({ full_name: fullName.trim() })
    .eq('id', user.id)

  if (error) throw error
}

export async function uploadAvatar(user, file) {
  if (!supabase) {
    const d = read()
    const localUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })

    d.profile = {
      ...d.profile,
      avatar_url: localUrl
    }

    write(d)
    return localUrl
  }

  if (!user?.id) throw Error('Please sign in first.')

  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `${user.id}/${Date.now()}.${extension}`

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(path, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type
    })

  if (uploadError) throw uploadError

  const { data } = supabase.storage
    .from('avatars')
    .getPublicUrl(path)

  const avatarUrl = data.publicUrl

  const { error: profileError } = await supabase
    .from('profiles')
    .update({ avatar_url: avatarUrl })
    .eq('id', user.id)

  if (profileError) throw profileError

  return avatarUrl
}

export async function addTransaction(user, item) {
  if (!supabase) {
    const d = read()

    d.transactions.unshift({
      ...item,
      id: crypto.randomUUID(),
      member: d.profile?.full_name || 'Demo User'
    })

    write(d)
    return
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('family_id')
    .eq('id', user.id)
    .single()

  if (profileError) throw profileError
  if (!profile?.family_id) throw Error('Create or join a family first.')

  const { error } = await supabase
    .from('transactions')
    .insert({
      ...item,
      family_id: profile.family_id,
      created_by: user.id
    })

  if (error) throw error
}

export async function saveBudget(user, category, limit_amount) {
  if (!supabase) {
    const d = read()
    const old = d.budgets.find(item => item.category === category)

    if (old) {
      old.limit_amount = limit_amount
    } else {
      d.budgets.push({
        id: crypto.randomUUID(),
        category,
        limit_amount
      })
    }

    write(d)
    return
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('family_id')
    .eq('id', user.id)
    .single()

  if (profileError) throw profileError
  if (!profile?.family_id) throw Error('Create or join a family first.')

  const { error } = await supabase
    .from('budgets')
    .upsert(
      {
        family_id: profile.family_id,
        category,
        limit_amount
      },
      { onConflict: 'family_id,category' }
    )

  if (error) throw error
}

export async function importTransactions(user, familyId, rows) {
  if (!supabase || !user?.id || !familyId) throw Error('A signed-in family is required.')

  const { data, error } = await supabase
    .from('transactions')
    .upsert(rows.map(({ id, title, category, type, amount, date }) => ({
      id, title: title.trim(), category, type, amount: Number(amount), date,
      family_id: familyId, created_by: user.id
    })), { onConflict: 'id', ignoreDuplicates: true })
    .select('id')

  if (error) throw error
  return data.length
}
