// All writes for a profile use one transaction. Reject stale views from other tabs.
const open = () => new Promise((resolve,reject)=>{
  const request=indexedDB.open('bunny',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('local')
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(request.error)
})

export async function connect() {
  const db=await open()
  const channel=typeof BroadcastChannel==='function' ? new BroadcastChannel('bunny-sync') : null
  const empty={habits:[],notifications:false,revision:0,backupAt:null}
  function transact(key,update) {
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('local',update?'readwrite':'readonly')
      const store=tx.objectStore('local')
      const request=store.get(key)
      let result,reason
      request.onsuccess=()=>{
        try {
          result=update ? update(request.result) : request.result
          if(update) store.put(result,key)
        } catch(e) { reason=e; tx.abort() }
      }
      tx.oncomplete=()=>resolve(result)
      tx.onabort=()=>reject(reason || tx.error || new DOMException('Запись отменена','AbortError'))
    })
  }
  return {
    load:async()=>await transact('profile') || empty,
    subscribe(fn){ if(channel) channel.onmessage=fn },
    async save(profile) {
      const result=await transact('profile',old=>{
        if((old?.revision??0)!==profile.revision) throw Error('Данные изменились в другой вкладке. Повтори действие.')
        return {...profile,revision:profile.revision+1}
      })
      channel?.postMessage(result.revision)
      return result
    },
    async claim(date,key) {
      let fresh=false
      await transact('notices',old=>{
        const entries=old?.date===date ? old.entries : []
        fresh=!entries.includes(key)
        return {date,entries:fresh?[...entries,key]:entries}
      })
      return fresh
    }
  }
}
