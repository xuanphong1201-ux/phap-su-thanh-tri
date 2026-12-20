import {pylons} from './fields.js'
import {lake,fire} from '../state/maps.js'
import {rankOf} from './book.js'
import {reaction} from '../state/rules.js'
import {hit as hitSound} from '../audio/sfx.js'

export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const nearby=(g,site,radius,damage)=>{
  g.collateral?.(site,radius)
  for(const e of g.enemies)if(e.hp>0&&e!==site&&distance(site,e)<=radius)hit(g,e,damage)
}

export function hit(g,e,base,i=-1,ice=false,frontal=false){
  if(e.hp<=0)return
  const b=g.perks||{}
  if(frontal&&e.ward>0&&!e.stun&&!e.flat&&!b.pierce){
    e.ward--
    base*=.24
    g.number(e.x,2.5*e.size,e.z,e.ward?'Đỡ!':'Vỡ khiên!','#b2e5ff')
  }
  if(i===12)e.gravity=4
  if(i===8)e.wind=4
  if(i===1&&b.ice)e.frozen=1.6
  if(ice)e.slow=3.5
  if(i>=0){
    if(i<=5||i>=15||i===8)base*=1+.22*Math.max(0,rankOf(g.p,i)-1)
    if(g.map===2&&lake(e)){
      if(fire(i))g.thaw=4
      if(ice||[1,7,16,18].includes(i))base*=1.5
    }
    if(g.map===4&&fire(i))base*=.45
    if(fire(i))base*=(g.day===3?1.15:1)*(g.rain?.9:1)
    if(g.rain&&[2,10,15,20].includes(i))base*=1.2
    if(g.mods?.['frost'+i]&&!(e.chillFlash>0)){
      e.chillFlash=.6
      frost(g,e)
    }
    if(i===8&&g.mods?.special8)e.push=8
    if(i===2)g.collateral?.(e,1.5)
  }
  const combo=reaction(i,e,g.map)
  if(combo){
    g.onCombo?.(combo)
    if(combo==='shock')e.stun=Math.max(e.stun||0,2)
    if(combo==='crush'){base*=2;e.gravity=0}
    if(combo==='wind'){base*=1.75;e.wind=0}
    if(combo==='steam'){base+=85;e.frozen=0}
  }
  if(i===5&&b.flick)base*=2
  if(e.boss&&b.hunter)base*=1.4
  const crit=b.crit&&(g.combatRandom||Math.random)()<.15
  const dmg=Math.round(1e-9+base*(1+.2*g.p.power)*(1+.1*(b.force||0))*(crit?2:1))
  if(g.run){
    g.run.damage+=Math.min(e.hp,dmg)
    if(g.run.damage>=10000)g.medals.award('damage')
    if(e.boss&&i!==0)g.pure=false
  }
  if(g.practice&&g.report){
    g.report.damage+=dmg
    g.report.targets.add(e.serial)
    g.practice.last=g.report
  }
  e.hp-=dmg;e.flash=.11
  hitSound(e.x,dmg,e.type)
  const heft=e.boss?.15:e.type==='orc'?.5:1
  e.push=Math.max(e.push||0,Math.min(2.6,.25+dmg*.012)*heft)
  e.recoil=Math.min(1,(e.recoil||0)+.35+dmg*.004)
  g.number(e.x,2*e.size,e.z,(crit?'Chí mạng! ':'−')+dmg,crit?'#ffa051':ice?'#9eeaff':'#ffe9a4')
  if(e.hp<=0){
    if(g.onKill)g.onKill(e,i)
    else {g.p.gold+=e.gold;g.persist()}
    g.fx?.kill(e)
    if(b.shatter&&(e.slow>0||e.frozen>0)){
      g.fx?.impact?.({i:1,x:e.x,y:1,z:e.z})
      nearby(g,e,5,55)
    }
  }
  if(combo==='steam'||combo==='wind'){
    g.fx?.impact?.({i:combo==='steam'?1:0,x:e.x,y:1,z:e.z})
    nearby(g,e,6,combo==='steam'?85:45)
  }
}

// A delayed projectile keeps its own element even after the next spell is cast.
export const spellHits=Array.from({length:15},(_,i)=>(g,e,base,ice,front)=>hit(g,e,base,i,ice,front))

export function lightning(g,start,target,q=0){
  const posts=[]
  pylons(q,(x,y,z)=>posts.push({x:-x,y,z},{x,y,z}))
  const bolts=2+Math.floor(q*6)
  let prev=null,next=target,charged=false
  const seen=new Set(),limit=4+bolts+(g.perks?.chain?2:0)+(g.mods?.special2?2:0)
  while(next&&seen.size<limit*(charged?2:1)){
    const end={x:next.x,y:next.size+(next.altitude||0),z:next.z}
    if(seen.size<bolts){
      const post=posts[seen.size%posts.length]
      g.fx?.arc?.(post,end,seen.size*.023,2.6+q*2)
      g.fx?.scorch?.(end,.6+q)
    }
    if(prev)g.fx?.arc?.(prev,end,seen.size*.024,.9+q)
    if(!charged&&reaction(2,next,g.map)){
      charged=true
      for(const e of seen)e.stun=Math.max(e.stun||0,2)
    }
    if(charged)next.stun=Math.max(next.stun||0,2)
    hit(g,next,82+165*q,2)
    seen.add(next)
    prev=end;next=null
    let range=(charged?22:12)+q*34
    for(const e of g.enemies){
      const d=distance(e,prev)
      if(e.hp>0&&!seen.has(e)&&d<=range){next=e;range=d}
    }
  }
  // A lone boss still receives the full visual volley, with damage paid once.
  for(let k=seen.size;prev&&k<bolts;k++)g.fx?.arc?.(posts[k%posts.length],prev,k*.025,2.6+q*2)
  g.shake=18+18*q
}

export function frost(g,p){
  g.fx?.impact?.({i:1,x:p.x,y:1,z:p.z})
  for(const t of g.enemies)if(distance(t,p)<5)t.slow=3
}
export function burn(g,p,force=false){
  if(!force&&!g.perks?.burn)return
  g.fires??=[]
  if(g.fires.length>=12)g.fires.shift()
  g.fires.push({report:g.report,x:p.x,z:p.z,i:p.i,life:3,tick:.5})
}
export function stepFire(g,dt){
  if(!g.fires?.length)return
  g.fires=g.fires.filter(f=>{
    f.life-=dt
    if((f.tick-=dt)<=0){
      if(g.practice)g.report=f.report
      f.tick+=.5
      g.collateral?.(f,4)
      for(const e of g.enemies)if(e.hp>0&&distance(e,f)<4)hit(g,e,16,f.i??0)
    }
    return f.life>0
  })
}
