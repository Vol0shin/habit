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

export async function notify(profile,store,toast) {
  const day=today(), now=clock()
  for(const h of profile.habits) {
    if(!h.remind || !scheduled(h,day) || h.checks.includes(day)) continue
    const time=planAt(h,day).time
    if(time>now || !await store.claim(day,h.id+'-'+time)) continue
    const msg='Пора выполнить «'+h.name+'»'
    toast(msg)
    if(!profile.notifications || window.Notification?.permission!=='granted' || !await worker) continue
    const registration=await navigator.serviceWorker.ready
    await registration.showNotification('Bunny · '+time,{
      body:msg,tag:'bunny-'+h.id,icon:'./assets/icon-192.png'
    }).catch(()=>toast('Проверь разрешение на уведомления'))
  }
}
