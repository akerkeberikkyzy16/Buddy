import { supabase } from './supabase'
const KEY='budgy_demo_v1'
const seed = {
  family:{id:'demo-family',name:'My Family',code:'BUDGY24'},
  transactions:[
    {id:'t1',title:'Groceries',category:'Food',type:'expense',amount:32000,date:new Date().toISOString().slice(0,10),member:'Akerke'},
    {id:'t2',title:'Salary',category:'Income',type:'income',amount:160000,date:new Date().toISOString().slice(0,10),member:'Akerke'},
    {id:'t3',title:'Bus card',category:'Transport',type:'expense',amount:5000,date:new Date().toISOString().slice(0,10),member:'Sagi'}
  ],
  budgets:[{id:'b1',category:'Food',limit_amount:50000},{id:'b2',category:'Transport',limit_amount:20000},{id:'b3',category:'Fun',limit_amount:12000}]
}
function read(){try{return JSON.parse(localStorage.getItem(KEY))||seed}catch{return seed}}
function write(v){localStorage.setItem(KEY,JSON.stringify(v))}
export function isCloud(){return !!supabase}
export async function getSession(){if(!supabase)return null; const {data}=await supabase.auth.getSession();return data.session}
export async function signIn(email,password){if(!supabase)throw Error('Cloud login is not configured. Use Demo Mode or configure Supabase.');return supabase.auth.signInWithPassword({email,password})}
export async function signUp(email,password,name){if(!supabase)throw Error('Cloud registration is not configured. Configure Supabase first.');return supabase.auth.signUp({email,password,options:{data:{full_name:name}}})}
export async function signOut(){if(supabase)await supabase.auth.signOut()}
export async function loadData(user){
  if(!supabase)return read()
  const {data:profile}=await supabase.from('profiles').select('family_id,full_name').eq('id',user.id).maybeSingle()
  if(!profile?.family_id)return {...seed,transactions:[],budgets:[],family:{id:null,name:'No family yet',code:''}}
  const [{data:family},{data:transactions},{data:budgets}]=await Promise.all([
    supabase.from('families').select('*').eq('id',profile.family_id).single(),
    supabase.from('transactions').select('*').eq('family_id',profile.family_id).order('date',{ascending:false}),
    supabase.from('budgets').select('*').eq('family_id',profile.family_id)
  ])
  return {family:{...family,code:family.invite_code},transactions:transactions||[],budgets:budgets||[]}
}
export async function createFamily(user,name){
  if(!supabase){const d=read();d.family.name=name;d.family.code=Math.random().toString(36).slice(2,8).toUpperCase();write(d);return d}
  const {data,error}=await supabase.rpc('create_family',{family_name:name});if(error)throw error;return data
}
export async function addTransaction(user,item){
  if(!supabase){const d=read();d.transactions.unshift({...item,id:crypto.randomUUID(),member:'Demo User'});write(d);return}
  const {data:profile}=await supabase.from('profiles').select('family_id').eq('id',user.id).single()
  if(!profile?.family_id)throw Error('Create or join a family first.')
  const {error}=await supabase.from('transactions').insert({...item,family_id:profile.family_id,created_by:user.id});if(error)throw error
}
export async function saveBudget(user,category,limit_amount){
  if(!supabase){const d=read();const old=d.budgets.find(x=>x.category===category);if(old)old.limit_amount=limit_amount;else d.budgets.push({id:crypto.randomUUID(),category,limit_amount});write(d);return}
  const {data:profile}=await supabase.from('profiles').select('family_id').eq('id',user.id).single()
  if(!profile?.family_id)throw Error('Create or join a family first.')
  const {error}=await supabase.from('budgets').upsert({family_id:profile.family_id,category,limit_amount},{onConflict:'family_id,category'});if(error)throw error
}
export async function joinFamily(user,code){
  if(!supabase){const d=read();if(code.toUpperCase()!==d.family.code)throw Error('Invalid demo invite code.');return}
  const {error}=await supabase.rpc('join_family',{invite_code:code.toUpperCase()});if(error)throw error
}
