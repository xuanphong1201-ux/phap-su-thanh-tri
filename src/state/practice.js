import {types} from '../enemies/waves.js'
import {fresh,maxHP,maxMana} from './save.js'
import {spells} from '../spells/book.js'

const posts=[[-2.6,-13],[1,-23],[6,-36]]
export function practiceState(){
  const p={...fresh(),practice:true}
  for(const s of spells)if(s.unlock)p[s.unlock]=1
  const practice={selected:21,free:true,last:null,serial:0,respawns:[]}
  return {
    practice,p,kind:'practice',mode:'play',map:0,wave:1,hp:maxHP(p),mana:maxMana(p),
    enemies:[],pool:[],queue:[],cool:spells.map(()=>0),defenses:[],mods:{},perks:{},
    run:null,level:1,xp:0,goal:{type:'fire',count:0},intro:0,slow:0,fury:0,meter:0,
    report:null,delay:0,ui:null,enrage:null,medals:null,onCombo:null,introduce:null,
    persist(){},hurt(){},collateral(){},
    onKill(e){
      if(e.dummy)practice.respawns.push({post:e.post,left:1.6})
    }
  }
}

export function addTarget(g,type,post=0){
  const room=g.practice,dummy=type==='dummy'
  const spec=types[dummy?'goblin':type]
  const hp=({dummy:500,orc:780,boss:3500})[type]||spec.hp
  const [x,z]=dummy?posts[post]:type==='goblin'?[(post%3-1)*2.6,-18-4*Math.floor(post/3)]:
    type==='bat'?[4,-19]:type==='boss'?[0,-30]:[-3,-21]
  if(!dummy&&g.enemies.length+room.respawns.length>=40)return
  const e=g.pool.pop()||{}
  for(const k of Object.keys(e))delete e[k]
  g.enemies.push(Object.assign(e,spec,{type,dummy,post,x,z,hp,max:hp,size:dummy?1.33:spec.size,
    serial:++room.serial,speed:0,phase:room.serial*1.7,age:0,special:6,altitude:type==='bat'?2.1:0,
    gravity:0,wind:0,frozen:0,slow:0,flash:0,push:0,flat:0,stun:0,roll:0,lift:0}))
}
export function tickPractice(g,dt){
  const pending=g.practice.respawns
  for(let j=pending.length-1;j>=0;j--){
    if((pending[j].left-=dt)>0)continue
    addTarget(g,'dummy',pending[j].post)
    pending.splice(j,1)
  }
}
export function clearTargets(g,restore=false){
  for(const e of g.enemies){e.hp=0;g.pool.push(e)}
  g.enemies.length=g.practice.respawns.length=0
  g.practice.last=g.report=null
  if(restore)posts.forEach((_,i)=>addTarget(g,'dummy',i))
}
