import {randomFor} from './progress.js'
import {events,combos,selectEvent,offer,newRun,streak} from './rules.js'
import {maxHP,maxMana} from './save.js'
import {hit} from '../spells/combat.js'
import * as sound from '../audio/sfx.js'

const bosses={
  boss:['Chủ tịch hội gáy sớm','Dậy đi! Ta gáy lần ba rồi đấy!','Gà quay nguyên con!'],
  troll:['Kiện tướng ủi cổng','Cổng nhà ngươi có bảo hành không?','Heo đất vỡ, chia tiền!'],
  monarch:['Bà hoàng thức khuya','Đứa nào bật đèn phòng ta?','Hết pin, treo ngược!']
}
const shouts={3:'Liên hoàn!',6:'Hủy diệt!',9:'Không ai cản nổi!',12:'Pháp sư thần sầu!'}
export function beginRun(g,ui){
  Object.assign(g,{run:newRun(),perks:{},meter:0,fury:0,revived:false,ui})
  ui.owned(g)
  g.onCombo=id=>{
    g.medals.combo(id)
    if(g.lastCombo===id&&g.run.clock-g.comboTime<.4)return
    g.lastCombo=id;g.comboTime=g.run.clock
    if(g.goal?.type==='combo')g.goal.count++
    ui.pop('element',combos[id])
    sound.punch()
  }
  g.onKill=(e,i)=>{
    const r=g.run,b=g.perks,award=g.medals.award
    const mult=streak(r,r.clock)
    r.kills++
    g.xp=(g.xp||0)+1
    if(i===0&&g.goal?.type==='fire')g.goal.count++
    if(e.boss&&g.goal?.type==='boss'&&g.goal.time<=30)g.goal.count=1
    award('first')
    if(e.type==='goblin')g.medals.goblin()
    if(e.giant)award('giant')
    if(r.chain>=10)award('ten')
    if(r.chain>=30)award('thirty')
    if(shouts[r.chain]||r.chain%15===0){
      ui.pop('shout',shouts[r.chain]||'Pháp sư thần sầu!')
      sound.punch()
    }
    if(!g.fury)g.meter=Math.min(100,g.meter+(b.rage?20:10))
    if(b.leech)g.mana=Math.min(maxMana(g.p),g.mana+4)
    if(b.heal&&g.hp>0)g.hp=Math.min(maxHP(g.p),g.hp+2)
    const bonus=g.event==='rain'&&e.age<=5?15:0
    gold(g,Math.round((e.gold+3*(b.tax||0)+bonus)*mult)*(g.event==='blood'?2:1),e)
    const roll=(g.dropRandom||Math.random)()
    if(roll<.32)drop(g,e,roll<.018?'chest':roll<.14?'mana':'coin')
    if(e.boss){
      award('boss')
      if(g.pure&&i===0)award('pure')
      if(e.type==='monarch')award('royal')
      g.intro=0;g.slow=1.65
      ui.pop('shout',e.variant==='lord'?e.name+' đã gục!':bosses[e.type][2])
      g.fx.impact({i:4,x:e.x,y:1,z:e.z,radius:10})
    }
  }
  g.introduce=e=>{
    g.intro=2.7
    if(e.variant==='lord')ui.title(e.name,'Chúa tể vùng đất',['','Quân ướp xác, trỗi dậy!','Khiên băng của ta đâu?','Đầm lầy nuôi ta bất tử!','Gọi đội cảm tử!'][g.map])
    else ui.title(e.name,...bosses[e.type])
    sound.boss(e.type)
  }
  g.enrage=()=>{
    if(g.mode!=='play'||g.meter<100||g.fury||(!g.enemies.length&&!g.queue.length))return
    g.fx?.cue?.(22)
    g.meter=0;g.fury=8;g.drum=0
    g.cool=g.cool.map(t=>t/2)
    g.medals.award('rage')
    ui.pop('shout','Cuồng Nộ!')
    sound.punch()
  }
}
export function beginWave(g){
  g.eventRandom=g.seed?randomFor(g.seed,'events'+g.wave):()=>Math.random()
  g.combatRandom=g.kind==='daily'?randomFor(g.seed,'combat'+g.wave):Math.random
  g.dropRandom=g.seed?randomFor(g.seed,'loot'+g.wave):()=>Math.random()
  Object.assign(g,{event:g.kind==='rush'?null:selectEvent(g.wave,g.eventRandom),nextEvent:1,gateStrike:false,clean:true,pure:true,usedSlow:false,
    intro:0,slow:0,zoom:0,loot:[],fires:[],pulse:0,lastCombo:null})
  g.run.last=-Infinity;g.run.chain=0
  g.ui.weather(g.event)
  if(g.event)g.ui.pop('banner',events[g.event].join(' · '),3200)
}
export function take(g,p){
  g.perks[p.id]=(g.perks[p.id]||0)+1
  if(++g.run.taken>=5)g.medals.award('five')
  if(p.tier===2)g.medals.award('rare')
  g.ui.owned(g)
}
function gold(g,n,site){
  g.p.gold+=n;g.run.gold+=n
  if(g.run.gold>=1000)g.medals.award('wealth')
  g.persist()
  g.number(site.x,site.size||1,site.z,'+'+n+' ◈','#ffce58')
  g.ui.fly(g.fx.project(site.x,1,site.z))
}
function drop(g,e,kind){
  if(g.loot.length>=24)collect(g,g.loot.shift())
  g.loot.push({kind,x:Math.max(-12,Math.min(12,e.x)),z:e.z,age:0,hold:0,rain:e.rain})
}
function collect(g,p){
  if(p.hold>=.22){g.medals.award('aim');g.fx?.cue?.(23)}
  if(p.kind==='chest')g.medals.award('chest')
  if(p.kind==='mana'){
    g.mana=Math.min(maxMana(g.p),g.mana+25)
    g.number(p.x,2,p.z,'+25 ♦','#98faff')
  }else if(p.kind==='chest'&&(g.dropRandom||Math.random)()<.5){
    const card=offer(g.perks,g.dropRandom)[0]
    take(g,card)
    g.ui.pop('banner','Bùa trong rương · '+card.name)
  }else gold(g,(p.kind==='chest'?150:12)*(g.perks.magnet?2:1),p)
  sound.pickup()
}
export function pickupLoot(g){
  const p=g.loot?.reduce((a,b)=>!a||b.age>a.age?b:a,null)
  if(p){p.hold=.22;collect(g,p);g.loot.splice(g.loot.indexOf(p),1)}
}
export function finishWave(g){
  for(const p of g.loot)collect(g,p)
  g.loot=[]
  if(g.clean)g.medals.award('clean')
  if(g.wave>=10)g.medals.award('wave')
  g.ui.clear()
}
function weather(g,dt){
  if(!g.queue.length&&!g.enemies.some(e=>e.hp>0))return
  if(g.event!=='rain'&&g.event!=='storm')return
  if((g.nextEvent-=dt)>0)return
  if(g.event==='rain'){
    g.nextEvent=1.35
    drop(g,{x:g.eventRandom()*16-8,z:-26,rain:true},'coin')
  }else if(g.event==='storm'){
    if(!g.gateStrike&&g.eventRandom()<.16){
      g.gateStrike=true;g.nextEvent=1.1
      g.ui.pop('banner','Sét sắp đánh cổng · Dựng Hộ thuẫn!',1100)
      return
    }
    const target=g.gateStrike?null:g.enemies[Math.floor(g.eventRandom()*g.enemies.length)]
    if(!target&&!g.gateStrike)return
    g.gateStrike=false
    g.nextEvent=2+g.eventRandom()*2
    const {x,z,size:y}=target||{x:0,z:-8,size:3}
    g.fx.arc({x:x+1,y:22,z},{x,y,z},0)
    sound.punch()
    g.shake=7
    if(target)hit(g,target,90)
    else g.hurt(12)
  }
}
export function tickRun(g,real,world,sign){
  const r=g.run
  r.clock+=real
  if(r.clock-r.last>2)r.chain=0
  if(sign?.raised)g.enrage()
  g.fury=Math.max(0,g.fury-real)
  if(g.fury&&(g.drum-=real)<=0){sound.beat(true);g.drum=.29}
  if(g.hp<=maxHP(g.p)*.25&&(g.pulse-=real)<=0){sound.beat(false);g.pulse=.92}
  g.intro=Math.max(0,g.intro-real)
  g.zoom=Math.sin(Math.PI*g.intro/2.7)
  g.slow=Math.max(0,g.slow-real)
  if(g.perks.time&&!g.usedSlow&&g.enemies.some(e=>e.boss&&e.hp>0&&e.hp<=e.max*.25)){
    g.usedSlow=true;g.slow=3
    g.ui.pop('shout','Giờ hấp hối!')
  }
  weather(g,world)
  for(let i=g.loot.length-1;i>=0;i--){
    const p=g.loot[i]
    p.age+=real
    p.z+=(-10-p.z)*real*.36
    p.x-=p.x*real*.32
    const y=1.6+.26*Math.sin(p.age*5)+(p.rain?Math.max(0,14-p.age*12):0)
    const [u,v]=g.fx.project(p.x,y,p.z)
    p.u=u;p.v=v
    const pointing=(!sign||sign.id===0)&&g.cursor&&Math.hypot(g.cursor.x-u,g.cursor.y-v)<38
    p.hold=pointing?p.hold+real:0
    if(p.age>=(g.perks.magnet?1:4)||p.hold>=.22){
      collect(g,p)
      g.loot.splice(i,1)
    }
  }
  g.ui.render(g)
}
