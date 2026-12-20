import {atHazard,terrainSpeed} from '../state/maps.js'
import {pace,gate,laneX} from '../enemies/road.js'

// Tự ngắm: spells lock onto the monster nearest the point the player shows
// (hand or mouse); when no monster is near that point, onto the one closest
// to the gate. Slow spells lead a walking target.
const KEY='thanh-tri-autoaim'
let enabled=true
try{enabled=globalThis.localStorage?.getItem(KEY)!=='0'}catch{}
export const autoAim={
  get on(){return enabled},
  set on(v){enabled=!!v;try{localStorage.setItem(KEY,v?'1':'0')}catch{}}
}

const reach=()=>.22*Math.max(globalThis.innerWidth||1024,globalThis.innerHeight||768)
export function lockTarget(g){
  if(!enabled)return null
  const alive=(g.enemies||[]).filter(e=>e.hp>0&&!e.grabbed&&!e.captured)
  if(!alive.length)return null
  if(g.cursor&&g.fx?.project){
    let best=null,range=reach()
    for(const e of alive){
      const [x,y]=g.fx.project(e.x,e.size*.95+(e.altitude||0),e.z)
      const d=Math.hypot(x-g.cursor.x,y-g.cursor.y)
      if(d<range){range=d;best=e}
    }
    if(best)return best
  }
  return alive.reduce((a,b)=>b.z>a.z?b:a)
}
// Point the aim at the locked monster. i is the spell about to fly.
export function assist(g,i){
  if(atHazard(g)&&i!==3){g.aim={...g.hazard};return null}
  if(i===21)return null
  const e=lockTarget(g)
  if(!e)return null
  const flight=i===4?.72:i===10||i===12?0:.15
  const walking=!e.stun&&!(e.flat>0)&&!(e.push>0)
  const lead=walking?terrainSpeed(g,e)*e.speed*pace*(e.slow>0?.4:1)*flight:0
  const z=Math.min(e.z+lead,-gate)
  g.aim={x:e.lane==null?e.x:laneX(e.lane,-z),z}
  return e
}
