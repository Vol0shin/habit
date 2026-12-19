import {today,clock} from '../core/dates.js'
import {scheduled,planAt} from '../core/schedule.js'

export const worker='serviceWorker' in navigator ?
  navigator.serviceWorker.register('./sw.js').catch(()=>null) : Promise.resolve(null)

export async function enable() {
  if(!('Notification' in window) || !isSecureContext) return 'Открой сайт по HTTPS. На iPhone добавь его на экран «Домой» и открой оттуда.'
  if(await Notification.requestPermission()!=='granted' || Notification.permission!=='granted')
    return 'Уведомления недоступны. Проверь разрешения браузера и устройства.'
  if(!await worker) return 'Системные уведомления здесь недоступны.'
  return ''
}

let lastDay
const notified=new Set()
export async function notify(profile,store,toast) {
  const day=today(), now=clock()
  if(day!==lastDay) { notified.clear(); lastDay=day }
  for(const h of profile.habits) {
    if(!h.remind || !scheduled(h,day) || h.checks.includes(day)) continue
    const time=planAt(h,day).time
    const key=h.id+'-'+time
    if(time>now || notified.has(key)) continue
    notified.add(key)
    try { if(!await store.claim(day,key)) continue }
    catch(error) { notified.delete(key); throw error }
    const msg='Пора выполнить «'+h.name+'»'
    toast(msg)
    if(!profile.notifications || window.Notification?.permission!=='granted' || !await worker) continue
    const registration=await navigator.serviceWorker.ready
    await registration.showNotification('Bunny · '+time,{
      body:msg,tag:'bunny-'+h.id,icon:'./assets/icon-192.png'
    }).catch(()=>toast('Проверь разрешение на уведомления'))
  }
}
