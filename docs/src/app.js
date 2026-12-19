import {today,shift,monthEnd} from './core/dates.js'
import {scheduled,reschedule} from './core/schedule.js'
import {personalRun,reward} from './core/progress.js'
import {connect} from './data/store.js'
import {parseBackup,download} from './data/backup.js'
import {enable,notify} from './data/reminders.js'
import {render,updateCheck,updateTimes} from './ui/render.js'
import {browseHistory} from './ui/series.js'
import {toggleIcons,editor,readForm,celebration,series,settings,sheet} from './ui/sheets.js'
import {esc} from './ui/common.js'

const $=s=>document.querySelector(s)
const modal=$('dialog')
let store,profile,day=today(),date=day,period='week',cursor=day,screen='home'
let draft,timeout,revisionAtOpen,minuteTimer
let writes=Promise.resolve()
function paint(animate=false) {
  render(profile.habits,screen,date,period,cursor,animate)
}

function newId() {
  if(typeof crypto.randomUUID==='function') return crypto.randomUUID()
  const bytes=crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
}

function toast(msg) {
  const box=modal.hasAttribute('open')?$('#inside'):$('#outside')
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
  if(!modal.hasAttribute('open')) {
    if(typeof modal.showModal==='function') modal.showModal()
    else modal.setAttribute('open','')
  }
  modal.scrollTop=0
  modal.querySelector('button').focus({preventScroll:true})
}
const confirmSheet=(title,body,action,cta)=>show(sheet(title,`<p>${body}</p>
  <button class="primary" data-do="${action}">${cta}</button><button class="subtle" data-do="close">Отмена</button>`,2))

async function refresh() {
  const latest=await store.load()
  if(latest.revision>profile.revision) {
    profile=latest
    paint()
  }
}
function closeSheet() {
  if(!modal.hasAttribute('open')) return
  if(typeof modal.close==='function') modal.close()
  else {
    modal.removeAttribute('open')
    modal.dispatchEvent(new Event('close'))
  }
}

async function commit(changes,close=true,changed=null) {
  const opening=$('#sheet').firstElementChild
  const revision=profile.revision
  if(opening && modal.hasAttribute('open') && revisionAtOpen!==revision) throw Error('Данные изменились. Открой окно заново.')
  // A check can update immediately. If persistence fails restore the previous
  // snapshot unless another tab has already published a newer version.
  const previous=profile
  const next={...previous,...changes}
  const optimistic=changed && screen==='home'
  let patched=false
  try {
    if(optimistic) {
      profile=next
      patched=updateCheck(next.habits,changed,date)
    }
    const saved=await store.save(next)
    if(saved.revision<profile.revision) return
    profile=saved
  } catch(error) {
    if(profile===next) { profile=previous; paint() }
    throw error
  }
  if(close && opening && opening===$('#sheet').firstElementChild) closeSheet()
  if(changed && revisionAtOpen===revision) revisionAtOpen=profile.revision
  if(changes.habits && !patched) paint()
}

const replace=h=>commit({habits:profile.habits.map(item=>item.id===h.id?h:item)})
async function toggle(h,selected) {
  if(!h || selected>today() || !scheduled(h,selected)) return
  $('#outside').hidden=true
  const undo=h.checks.includes(selected)
  const checks=undo?h.checks.filter(d=>d!==selected):[...h.checks,selected].sort()
  const updated={...h,checks}
  const before=personalRun(h,day),after=personalRun(updated,day)
  const restart=after.current===1 && h.checks.length>0
  const award=!undo && selected===day && !restart && reward(before,after)
  const habits=profile.habits.map(item=>item===h?updated:item)
  await commit({habits},false,selected===date?updated:null)
  if(!undo && selected===day && 'serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistration().then(async reg=>{
      if(reg?.getNotifications) for(const n of await reg.getNotifications({tag:'bunny-'+h.id})) n.close()
    }).catch(()=>{})
  }
  if(modal.hasAttribute('open') || selected!==date || screen!=='home') return
  if(award) show(celebration(updated,after,award))
  else if(!undo) toast(selected!==day?'Отметка сохранена':restart?'Рада, что ты вернулась ♡':'Готово! Ещё один шаг для себя ♡')
}

async function submit(form) {
  const {plan,...props}=readForm(form)
  const h=profile.habits.find(item=>item.id===form.dataset.id)
  if(h) await replace({...h,...props,plans:reschedule(h,plan,day)})
  else {
    const habit={...props,id:newId(),plans:[plan],archive:null,checks:[],pauses:[]}
    if(!scheduled(habit,date)) date=day
    await commit({habits:[...profile.habits,habit]})
    navigator.storage?.persist?.().catch(()=>{})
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
    case 'icons': return toggleIcons(button)
    case 'series': return show(series(profile.habits))
    case 'series-back': case 'series-forward': case 'series-day':
      return browseHistory(button,profile.habits)
    case 'series-home':
      closeSheet()
      screen='home'
      date=day
      window.scrollTo(0,0)
      break
    case 'settings': return show(settings(profile))
    case 'close': return closeSheet()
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
  if(modal.hasAttribute('open')) confirmSheet('Восстановить копию?',`Привычек в файле — ${draft.length}. Они заменят текущие привычки и отметки (${profile.habits.length} привычек). Сначала сохрани текущие данные, если они тебе нужны.`,'confirmImport','Заменить данные')
}

function reportError(error) {
  console.error(error)
  toast(error instanceof DOMException?'Не удалось сохранить данные. Проверь доступ к памяти.':error.message)
}

// Only mutations wait for the previous transaction. Opening a form, navigating
// and switching repeat options must stay responsive while IndexedDB is busy.
function enqueue(task) {
  writes=writes.then(task).catch(async error=>{
    reportError(error)
    await refresh()
  }).catch(reportError)
}

const changesData=new Set(['confirmArchive','restore','export','confirmImport'])
function handleClick(event) {
  const button=event.target.closest('button[data-do]')
  if(!button) {
    if(event.target===modal) closeSheet()
    return
  }
  const key=button.dataset.do
  if(key==='toggle') {
    const id=button.closest('[data-id]').dataset.id
    const selected=date
    enqueue(()=>toggle(profile.habits.find(h=>h.id===id),selected))
  } else if(changesData.has(key)) enqueue(()=>action(button))
  else action(button).catch(reportError)
}

function reminders() {
  notify(profile,store,toast).catch(reportError)
}

function tick() {
  clearTimeout(minuteTimer)
  const current=today()
  if(day!==current) {
    if(date===day) date=current
    if(cursor===day) cursor=current
    day=current
    paint()
  } else if(date===day && screen==='home') updateTimes()
  reminders()
  minuteTimer=setTimeout(tick,60030-Date.now()%60000)
}

async function start() {
  store=await connect()
  profile=await store.load()
  document.addEventListener('click',handleClick)
  document.addEventListener('submit',e=>{
    e.preventDefault()
    const form=e.target
    const save=form.querySelector('[type=submit]')
    if(save.disabled) return
    save.disabled=true
    enqueue(async()=>{
      try { if(form.isConnected) await submit(form) }
      finally { save.disabled=false }
    })
  })
  document.addEventListener('change',e=>change(e.target).catch(reportError))
  modal.addEventListener('close',()=>{
    if(modal.hasAttribute('open')) return
    $('#sheet').replaceChildren()
    reminders()
  })
  store.subscribe(()=>refresh().catch(reportError))
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden) refresh().then(tick).catch(reportError)
  })
  paint(true)
  tick()
}
start().catch(e=>{
  console.error(e)
  if(!profile) $('main').textContent='Не удалось открыть хранилище Bunny. Разреши хранение данных сайта и обнови страницу.'
})
