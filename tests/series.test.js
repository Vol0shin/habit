import test from 'node:test'
import assert from 'node:assert/strict'
import {icons,visibleIcons} from '../docs/src/core/icons.js'
import {encouragement} from '../docs/src/core/encouragement.js'
import {seriesContent,history} from '../docs/src/ui/series.js'
import {parseBackup,serialize} from '../docs/src/data/backup.js'

const day='2025-01-02'
const habit=(icon=0)=>({
  id:'sample-'+String(icon).padStart(3,'0'),name:'Вода',description:'',icon,
  plans:[{kind:'daily',time:'09:00',from:'2024-12-01'}],
  checks:['2024-12-22','2024-12-31','2025-01-01'],
  remind:false,archive:null,pauses:[]
})

test('old and new icon IDs round-trip through version 1 JSON',()=>{
  const all=icons.map((_,i)=>habit(i))
  assert.equal(icons.length,48)
  assert.deepEqual(parseBackup(serialize(all)),all)
  assert.throws(()=>parseBackup(serialize([habit(48)])))
  for(const h of all) {
    const top=visibleIcons(h.icon,false)
    assert.equal(new Set(top).size,6)
    assert(top.includes(h.icon))
    assert.equal(visibleIcons(h.icon,true).length,icons.length)
  }
})
test('new user, paused series, pending today and completed today show distinct messages',()=>{
  assert.equal(seriesContent([],day).title,'Зажжём огонёк?')
  const h=habit()
  assert.equal(seriesContent([h],'2025-01-03').title,'Начнём новую серию?')
  const pending=seriesContent([h],day)
  assert.equal(pending.title,'2 дня в ударе!')
  assert.match(pending.body,/ещё есть время/)
  assert.match(pending.body,/31 дек/)
  h.checks.push(day)
  const done=seriesContent([{...h}],day)
  assert.equal(done.title,'3 дня в ударе!')
  assert.match(done.body,/Так держать!/)
})
test('historical marks are distinct from the current streak across New Year',()=>{
  const content=history([habit()],day,'2025-01-01',day)
  assert.equal(content.split('class="lit"').length-1,2)
  assert.match(content,/Вчера/)
  const previous=history([habit()],'2024-12-26','2024-12-22',day)
  assert.match(previous,/class="past"/)
  assert.match(previous,/Вода/)
})
test('phrases rotate without immediate repeats and use Russian plural forms',()=>{
  const all=new Set()
  for(const n of [0,1,2,3,5,7,10,14,15,20,21,30,50,66,100,365]) {
    let last
    for(let i=0;i<20;i++) {
      const result=encouragement({current:n,best:n},n>0)
      assert.notEqual(result.text,last)
      if(n===21) assert.match(result.title,/21 день/)
      if(n===5) assert.match(result.title,/5 дней/)
      last=result.text
      all.add(last)
    }
  }
  assert(all.size>=55)
})
