import {today,shift,clock,monthEnd} from './core/dates.js'
import {scheduled,reschedule} from './core/schedule.js'
import {streak,reward} from './core/progress.js'
import {connect} from './data/store.js'
import {parseBackup,download} from './data/backup.js'
import {enable,notify} from './data/reminders.js'
import {header,home} from './ui/home.js'
import {stats} from './ui/stats.js'
import {editor,readForm,celebration,series,settings,sheet} from './ui/sheets.js'
import {esc} from './ui/common.js'

const $=s=>document.querySelector(s)
const modal=$('dialog')
let store,profile,day=today(),date=day,period='week',cursor=day,screen='home'
let draft,timeout,busy=false,lastMinute=clock(),revisionAtOpen
const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries) if(isIntersecting) {
    target.classList.add('visible')
    observer.unobserve(target)
  }
},{threshold:0.03})

function paint(animate=false) {
  observer.disconnect()
  const main=$('main')
  const old=main.querySelector('header')
  const html=header(profile.habits,screen==='stats')
  const content=screen==='stats'?stats(profile.habits,period,cursor):home(profile.habits,date)
  // Keep the segmented control mounted so the selection glides between tabs.
  if(!old) main.innerHTML=html+'<div id="view"></div>'
  else {
    const next=document.createElement('template')
    next.innerHTML=html
    old.querySelector('.tools').replaceWith(next.content.querySelector('.tools'))
    old.querySelector('nav').classList.toggle('second',screen==='stats')
    old.querySelectorAll('nav button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===Number(screen==='stats'))))
  }
  $('#view').innerHTML=content
  if(animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('#view').animate([{opacity:.4,transform:'translateY(7px)',filter:'blur(5px)'},{opacity:1,transform:'none',filter:'none'}],{duration:320,easing:'ease-out'})
  document.querySelectorAll('.reveal').forEach(el=>{
    if(!animate && el.getBoundingClientRect().top<innerHeight) el.classList.add('visible')
    else observer.observe(el)
  })
}

function toast(msg) {
  const box=modal.open?$('#inside'):$('#outside')
  clearTimeout(timeout)
  document.querySelectorAll('output').forEach(el=>el.hidden=true)
  box.textContent=msg
  box.hidden=false
  timeout=setTimeout(()=>box.hidden=true,4200)
}

function fields() {
  const form=$('#habit')
  if(!form) return
  form.querySelectorAll('[data-option]').forEach(el=>{
    el.hidden=el.dataset.option!==form.elements.kind.value
    el.querySelectorAll('input').forEach(input=>input.disabled=el.hidden)
  })
}
function show(html) {
  $('#outside').hidden=true
  revisionAtOpen=profile.revision
  $('#sheet').innerHTML=html
  $('#inside').hidden=true
  fields()
  if(!modal.open) modal.showModal()
  modal.scrollTop=0
  modal.querySelector('button').focus({preventScroll:true})
}
const confirmSheet=(title,body,action,cta)=>show(sheet(title,`<p>${body}</p>
  <button class="primary" data-do="${action}">${cta}</button><button class="subtle" data-do="close">Отмена</button>`,2))

async function refresh() {
  const latest=await store.load()
  if(latest.revision!==profile.revision) {
    profile=latest
    paint()
  }
}
async function commit(changes,close=true) {
  if(modal.open && revisionAtOpen!==profile.revision) throw Error('Данные изменились. Открой окно заново.')
  profile=await store.save({...profile,...changes})
  if(close) modal.close()
  paint()
}
const replace=h=>commit({habits:profile.habits.map(item=>item.id===h.id?h:item)})
async function toggle(h) {
  if(!h || date>today() || !scheduled(h,date)) return
  $('#outside').hidden=true
  const undo=h.checks.includes(date)
  const checks=undo?h.checks.filter(d=>d!==date):[...h.checks,date].sort()
  const before=streak(h.checks,day,h),after=streak(checks,day,h)
  const restart=after.current===1 && h.checks.length>0
  const award=!undo && date===day && !restart && reward(before,after)
  const positions=new Map([...document.querySelectorAll('article')].map(el=>[el.dataset.id,el.getBoundingClientRect().top]))
  await replace({...h,checks})
  if(!undo && date===day && 'serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistration().then(async reg=>{
      if(reg?.getNotifications) for(const n of await reg.getNotifications({tag:'bunny-'+h.id})) n.close()
    }).catch(()=>{})
  }
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('article').forEach(el=>{
      const delta=positions.get(el.dataset.id)-el.getBoundingClientRect().top
      if(delta) el.animate([{transform:'translateY('+delta+'px)'},{transform:'none'}],{duration:410,easing:'cubic-bezier(.2,.8,.25,1)'})
    })
  }
  const check=document.querySelector('[data-id="'+h.id+'"] .check')
  check?.focus({preventScroll:true})
  if(award) show(celebration(h,after,award))
  else if(!undo) toast(date!==day?'Отметка сохранена':restart?'Рада, что ты вернулась ♡':'Готово! Ещё один шаг для себя ♡')
}

async function submit(form) {
  const {plan,...props}=readForm(form)
  const h=profile.habits.find(item=>item.id===form.dataset.id)
  if(h) await replace({...h,...props,plans:reschedule(h,plan,day)})
  else {
    const habit={...props,id:crypto.randomUUID(),plans:[plan],archive:null,checks:[],pauses:[]}
    await commit({habits:[...profile.habits,habit]})
    navigator.storage?.persist?.().catch(()=>{})
    if(!scheduled(habit,date)) { date=day; paint() }
  }
  toast(h?'Изменения сохранены':'Привычка добавлена')
}

async function action(button) {
  const {do:key,index}=button.dataset
  const id=button.closest('[data-id]')?.dataset.id
  const h=profile.habits.find(item=>item.id===id)
  switch(key) {
    case 'day':
      date=button.dataset.date
      if(screen==='stats') window.scrollTo(0,0)
      screen='home'
      break
    case 'home': case 'stats':
      screen=key; date=cursor=day; window.scrollTo(0,0); break
    case 'prev': case 'next':
      date=shift(date,key==='prev'?-7:7); break
    case 'week': case 'month':
      period=key; cursor=day; break
    case 'earlier': case 'later': {
      const first=cursor.slice(0,8)+'01'
      const earlier=key==='earlier'
      cursor=period==='week'?shift(cursor,earlier?-7:7):shift(first,earlier?-1:monthEnd(first))
      break
    }
    case 'new': case 'idea': return show(editor(null,index,date<day?day:date))
    case 'edit': return show(h.archive?settings(profile):editor(h))
    case 'toggle': return toggle(h)
    case 'series': return show(series(profile.habits))
    case 'settings': return show(settings(profile))
    case 'close': return modal.close()
    case 'archive':
      draft=h
      return confirmSheet('Убрать в архив?',`«${esc(h.name)}» исчезнет из планов. История сохранится, вернуть привычку можно в настройках.`,'confirmArchive','В архив')
    case 'confirmArchive':
      await replace({...draft,archive:draft.checks.includes(day)?shift(day,1):day})
      return toast('Привычка в архиве')
    case 'restore': {
      const pauses=h.archive<day?[...(h.pauses||[]),[h.archive,day]]:h.pauses
      await replace({...h,archive:null,pauses})
      return toast('Привычка возвращена')
    }
    case 'notices': {
      const on=!(profile.notifications && window.Notification?.permission==='granted')
      const msg=on?await enable():''
      if(msg) return toast(msg)
      await commit({notifications:on},false)
      show(settings(profile))
      return toast(on?'Уведомления включены':'Уведомления выключены')
    }
    case 'export':
      download(profile.habits)
      await commit({backupAt:day},false)
      return show(settings(profile))
    case 'import': return $('#import').click()
    case 'confirmImport':
      date=cursor=day
      await commit({habits:draft,backupAt:null})
      return toast('Копия восстановлена')
  }
  paint(true)
}
async function change(input) {
  if(input.name==='kind') fields()
  if(input.id!=='import' || !input.files?.length) return
  const file=input.files[0]
  input.value=''
  if(file.size>10*1024*1024) throw Error('Файл больше 10 МБ')
  try { draft=parseBackup(await file.text()) }
  catch { throw Error('Проверь JSON. Нужна целая копия Bunny версии 1.') }
  if(modal.open) confirmSheet('Восстановить копию?',`Привычек в файле — ${draft.length}. Они заменят текущие привычки и отметки (${profile.habits.length} привычек). Сначала сохрани текущие данные, если они тебе нужны.`,'confirmImport','Заменить данные')
}

async function guarded(fn) {
  if(busy) return
  busy=true
  try { await fn() }
  catch(e) {
    console.error(e)
    toast(e instanceof DOMException?'Не удалось сохранить данные. Проверь доступ к памяти.':e.message)
    await refresh()
  } finally { busy=false }
}
async function tick() {
  if(busy) return
  await refresh()
  const current=today()
  if(day!==current || lastMinute!==clock()) {
    if(date===day) date=current
    if(cursor===day) cursor=current
    day=current; lastMinute=clock()
    if(!modal.open) paint()
  }
  await notify(profile,store,toast)
}
async function start() {
  store=await connect()
  profile=await store.load()
  paint(true)
  store.subscribe(refresh)
  document.addEventListener('click',e=>{
    const button=e.target.closest('button[data-do]')
    if(button) guarded(()=>action(button))
    else if(e.target===modal) modal.close()
  })
  document.addEventListener('submit',e=>{ e.preventDefault(); guarded(()=>submit(e.target)) })
  document.addEventListener('change',e=>guarded(()=>change(e.target)))
  modal.addEventListener('close',()=>{ $('#sheet').replaceChildren(); paint(); tick() })
  setInterval(tick,15000)
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) tick() })
  await tick()
}
start().catch(e=>{
  console.error(e)
  if(!profile) $('main').textContent='Не удалось открыть хранилище Bunny. Разреши хранение данных сайта и обнови страницу.'
})
