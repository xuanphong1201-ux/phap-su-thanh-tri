import {$,modal} from './hud.js'
import {deal,choose,reroll,rerollCost} from '../state/progress.js'
import {perks,rarity,multiplier,events} from '../state/rules.js'
import {medals} from '../state/medals.js'
import {take} from '../state/run.js'
import {spells} from '../spells/book.js'
import {maxHP} from '../state/save.js'
import {pickup} from '../audio/sfx.js'

const icon=id=>'<svg class="ico" aria-hidden="true"><use href="#i-'+id+'"/></svg>'
const timers={}
function pop(id,msg,duration=1500){
  const el=$(id)
  el.hidden=false
  el.textContent=msg
  el.animate?.([{opacity:0,scale:'.75'},{opacity:1,scale:'1.08',offset:.1},{scale:'1',offset:.22},{opacity:1,offset:.83},{opacity:0}],duration)
  clearTimeout(timers[id])
  timers[id]=setTimeout(()=>el.hidden=true,duration)
}
const queue=[]
export function toast(name){
  queue.push(name)
  if(queue.length===1)celebrate()
}
function celebrate(){
  pop('toast','★ Thành tựu · '+queue[0],2100)
  pickup()
  const box=$('toast')
  for(let i=0;i<18;i++){
    const bit=document.createElement('i')
    box.append(bit)
    bit.style.background=['#ffcd60','#64e7ed','#fe7540'][i%3]
    bit.animate?.([{transform:'translate(0,0)'},{transform:'translate('+(Math.random()*280-140)+'px,'+(50+Math.random()*130)+'px) rotate(480deg)',opacity:0}],{duration:900,fill:'forwards'})
  }
  setTimeout(()=>{queue.shift();if(queue.length)celebrate()},2200)
}
export function achievements(g,back){
  const {done,count}=g.medals
  modal('Thành tựu · '+done.size+' / '+medals.length,
    '<div class="awards">'+medals.map(([id,title,hint])=>
      '<section class="'+(done.has(id)?'won':'')+'"><strong>'+(done.has(id)?'★ ':'☆ ')+title+'</strong><small>'+hint+(id==='goblin'?' · '+count+'/100':'')+'</small></section>').join('')+'</div>',[['Quay lại',back]])
}
export function draft(g,next){
  const cost=g.tokens?0:rerollCost(g.roll)
  const cards=deal(g)
  const label=cost?cost+' vàng':'miễn phí'
  modal(g.pending==='rush'?'Chiến lợi phẩm trùm':'Lĩnh ngộ · Cấp '+g.level,
    '<p>Chỉ 0,6 giây hoặc chụm trỏ và cái · Nắm tay 0,85 giây để đổi · '+g.p.gold+' vàng · '+g.tokens+' vé đổi</p><div class="cards"></div>',
    [['Đổi thẻ · '+label,()=>{if(reroll(g)){g.persist();draft(g,next)}}]])
  document.querySelector('#modal article').querySelector('.primary').disabled=cost>g.p.gold
  let chosen=false
  for(const p of cards){
    const b=document.createElement('button')
    b.className='card tier'+p.tier
    b.innerHTML='<small>'+p.type+(p.kind?'':' · '+rarity[p.tier])+'</small>'+icon(p.icon)+'<strong>'+p.name+'</strong><span>'+p.hint+'</span><b>Chọn thẻ</b>'
    b.onclick=()=>{
      if(chosen)return
      chosen=true
      choose(g,p,take)
      pickup()
      next()
    }
    document.querySelector('#modal .cards').append(b)
  }
}
export function summary(g){
  const r=g.run,top=Math.max(0,...Array.from(r.casts,n=>n||0))
  const title=spells[r.casts.indexOf(top)]?.name||'Chưa dùng'
  return '<div class="summary">'+[['Đợt đã qua',g.wave-1],['Quái đã hạ',r.kills],['Chuỗi dài nhất',r.best],['Phép tủ',title],['Sát thương',r.damage],['Vàng kiếm được',r.gold],['Bùa đã nhận',r.taken]].map(([k,v])=>'<span>'+k+'<b>'+v+'</b></span>').join('')+'</div>'
}
const loot=[],fires=[],coins=[]
function slot(pool,i,cls){
  if(!pool[i]){
    const el=pool[i]=document.createElement('div')
    el.className=cls
    $('drops').append(el)
  }
  return pool[i]
}
function fly([x,y]){
  if(!$('treasure').getBoundingClientRect)return
  const el=slot(coins,fly.index++%14,'flight')
  if(!el.innerHTML)el.innerHTML=icon('coin')
  el.hidden=false
  const dest=$('treasure').getBoundingClientRect()
  el.getAnimations().forEach(a=>a.cancel())
  el.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate('+dest.left+'px,'+dest.top+'px) scale(.6)',opacity:0}],{duration:510,easing:'ease-in',fill:'forwards'})
}
fly.index=0
function clear(){
  for(const el of [...loot,...fires,...coins])el.hidden=true
  for(const id of ['cinema','element','shout','banner','streak','vignette'])$(id).hidden=true
  $('hud').classList.toggle('fury',false)
}
function owned(g){
  $('owned').innerHTML=perks.filter(p=>g.perks[p.id]).map(p=>
    '<span class="tier'+p.tier+'" title="'+p.name+' · '+rarity[p.tier]+' · '+p.hint+'">'+icon(p.icon)+(g.perks[p.id]>1?'<b>'+g.perks[p.id]+'</b>':'')+'</span>').join('')
}
function title(name,role,taunt){
  $('cinema').innerHTML='<div><small>'+role+'</small><strong>'+name+'</strong>“'+taunt+'”</div>'
}
function weather(id){
  $('weather').className=id||''
  $('event').textContent=events[id]?.[0]||''
}
function render(g){
  const {run:r,fury,meter}=g
  $('hud').classList.toggle('fury',fury>0)
  $('cinema').hidden=!g.intro
  $('vignette').hidden=g.hp>maxHP(g.p)*.25
  $('rage').style.width=(fury?fury*12.5:meter)+'%'
  const label=fury?Math.ceil(fury)+' giây':meter===100?'R · Giơ hai tay':meter+'%'
  if($('rageval').textContent!==label)$('rageval').textContent=label
  $('streak').hidden=r.chain<2
  if(r.chain>=2){
    const msg=r.chain+' mạng · ×'+String(multiplier(r.chain)).replace('.',',')
    if($('streak').textContent!==msg)$('streak').textContent=msg
    $('streak').style.setProperty('--left',(1-(r.clock-r.last)/2)*100+'%')
  }
  for(let i=0;i<Math.max(loot.length,g.loot.length);i++){
    const el=slot(loot,i,'drop'),p=g.loot[i]
    el.hidden=!p
    if(!p)continue
    if(el.kind!==p.kind){
      el.kind=p.kind
      el.className='drop '+p.kind
      el.innerHTML=p.kind==='chest'?'<i></i>':icon(p.kind)
    }
    el.style.transform='translate('+p.u+'px,'+p.v+'px) translate(-50%,-50%) scale('+(1+p.hold*2)+')'
  }
  if(g.fx.webgl)return
  for(let i=0;i<Math.max(fires.length,g.fires.length);i++){
    const el=slot(fires,i,'embers'),p=g.fires[i]
    el.hidden=!p
    if(!p)continue
    const [x,y]=g.fx.project(p.x,.1,p.z),[u]=g.fx.project(p.x+4,.1,p.z)
    el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%) scale('+Math.abs(u-x)/50+')'
    el.style.opacity=Math.min(.9,p.life)
  }
}
export const rewards={render,clear,owned,weather,title,fly,pop}
