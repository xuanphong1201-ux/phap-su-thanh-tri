import {blocked,cast,spells} from '../spells/magic.js'
import {drop,fling,commandBite} from '../spells/dynamic.js'
import {laneX} from '../enemies/road.js'
import {assist} from './aim.js'

export function cancelAction(g){
  const c=g.channel
  if(c?.enemy?.grabbed&&c.enemy.serial===c.serial)drop(c.enemy)
  g.channel=null
  g.suppress=0
}

function aim(g,cursor,i){
  if(cursor)g.cursor=cursor
  if(g.cursor)g.aim=g.fx.ground(g.cursor.x,g.cursor.y)
  // Path and grab spells use the exact point; everything else may lock on.
  if(i!==undefined&&i!==9&&i!==11&&i!==3)assist(g,i)
}

function sample(g,c,cursor){
  if(!cursor)return
  c.cursor=cursor
  if(c.i===11){
    const last=c.stroke.at(-1)
    if(!last||Math.hypot(cursor.x-last.x,cursor.y-last.y)>=1)c.stroke.push(cursor)
  }else if(c.i===9){
    const e=c.enemy
    // Preserve the offset between the clicked body part and its feet.
    const pos=g.fx.ground(cursor.x,cursor.y+c.offset,'drag')
    const x=Math.max(laneX(-1,-pos.z),Math.min(laneX(1,-pos.z),pos.x))
    const dt=Math.max(.016,c.age-c.lastMove)
    if(e.x!==x||e.z!==pos.z){
      c.vx=.42*c.vx+.58*(x-e.x)/dt
      c.vz=.42*c.vz+.58*(pos.z-e.z)/dt
      c.lastMove=c.age
      e.x=x;e.z=pos.z
    }
  }
}

function finish(g,c){
  g.channel=null
  g.suppress=.32
  if(c.i===9){
    if(c.enemy.grabbed&&c.enemy.serial===c.serial)fling(g,c)
    return
  }
  if(c.i===11){
    // Never snap stroke points to actor centres, even when drawing over a face.
    c.path=c.stroke.map(({x,y})=>g.fx.ground(x,y,'plane'))
    if(!c.path.some(p=>Math.hypot(p.x-c.path[0].x,p.z-c.path[0].z)>.08))return 'Hãy vẽ một đường kiếm'
  }
  aim(g,c.cursor,c.i)
  return cast(g,c.i,c)
}

// Both input devices use the same state machine. A pinch belongs to a primed
// sword before it can grab a target or become a flick on release.
export function action(g,event){
  const {i,action:kind,side=1,cursor,source='mouse'}=event
  const camera=source==='camera'
  if(kind==='bite')return void commandBite(g)
  const c=g.channel
  if(c){
    if(c.source!==source||c.side!==side)return
    const pinch=i===9&&c.i===11
    if(i!==c.i&&!pinch)return
    if(kind==='cancel'){
      if(!pinch||c.stage==='drawing')cancelAction(g)
      return
    }
    if(kind==='start'&&c.i===11&&c.stage==='armed'){
      Object.assign(c,{stage:'drawing',age:0,stroke:[]})
    }else if(kind!=='end'&&kind!=='move')return
    if(c.i===11&&c.stage!=='drawing')return
    if(cursor)g.cursor=cursor
    sample(g,c,cursor)
    if(kind==='end')return finish(g,c)
    return
  }
  if(kind==='cancel'||kind==='move'||kind==='end')return
  if(camera&&i===5&&g.pinchGrace>0)return
  if(camera&&spells[i].unlock&&!g.p[spells[i].unlock]){
    // Tell the player the combo was seen; silence would look like a miss.
    return i!==10&&(kind==='arm'||kind==='cast'||kind==='start'&&i!==9)?'Chưa học '+spells[i].name+' · mua trong cửa hàng':undefined
  }
  if(kind==='cast'){
    aim(g,cursor,i)
    const msg=cast(g,i,event)
    if(!msg&&i>=5)g.suppress=.32
    return msg
  }
  const reason=blocked(g,i)
  if(reason)return camera&&i===9?undefined:reason
  aim(g,cursor,i)
  const next={i,side,source,age:0,charge:0,cursor:g.cursor,stage:i===11||i===12?'armed':'holding'}
  if(i===9){
    const enemy=cursor&&g.fx.pick(cursor.x,cursor.y)
    if(!enemy||enemy.fling||enemy.flat>0||!['goblin','archer'].includes(enemy.type))
      return camera?undefined:'Hãy chọn yêu tinh hoặc cung thủ'
    const [,foot]=g.fx.project(enemy.x,0,enemy.z)
    Object.assign(next,{enemy,serial:enemy.serial,vx:0,vz:0,lastMove:0,offset:foot-cursor.y})
    cast(g,i,next)
  }
  g.active=i
  g.channel=next
  if(camera&&i===11)return 'Kiếm Ảnh · vẽ bằng đầu ngón trỏ, gập ngón để chém'
}

export function stepActions(g,dt){
  g.suppress=Math.max(0,(g.suppress||0)-dt)
  g.pinchGrace=Math.max(0,(g.pinchGrace||0)-dt)
  const c=g.channel
  if(!c)return
  c.age+=dt
  if(c.i===9||c.stage==='drawing')g.pinchGrace=.18
  if(c.i===9){
    if(c.enemy.hp<=0||c.enemy.serial!==c.serial||!c.enemy.grabbed)return cancelAction(g)
    if(c.age-c.lastMove>.05){
      c.vx*=Math.exp(-dt*14)
      c.vz*=Math.exp(-dt*14)
    }
  }else if(c.i===10)c.charge=Math.min(1,c.age/2)
  else if(c.i===14)c.charge=Math.min(1,c.age*(.5+.12*(g.p.fusion||0)))
  else if(c.stage==='drawing'){
    if(c.age>=3)return finish(g,c)
  }else if(c.age>=(c.i===11?4:3)){
    cancelAction(g)
    return 'Đã hủy '+spells[c.i].name
  }
}

export function cameraActions(g,sign,w,h){
  const pixel=(x,y)=>({x:x*w,y:y*h})
  if(g.channel?.source==='mouse')return
  const hand=sign.hands.find(p=>p.side===(g.channel?.side||sign.side))
  if(hand||sign.id===4)g.cursor=pixel(sign.x,sign.y)
  if(g.channel&&hand){
    g.cursor=pixel(hand.aimX,hand.aimY)
    g.channel.cursor=g.cursor
    // Charged spells keep their ground circle under the hand.
    if(g.channel.i===10||g.channel.i===12)aim(g,undefined,g.channel.i)
  }
  let message
  for(const event of sign.events||[]){
    const cursor=pixel(event.x,event.y)
    const result=action(g,{...event,cursor,source:'camera'})
    if(result)message=result
  }
  // With Thiên Lôi learned, one fist belongs to the thunder combo; the
  // shield then needs both fists (interpret reports that as side 0).
  const busy=g.channel||g.suppress>0||hand?.pinched||(sign.id===3&&sign.side!==0&&g.p.thunder)
  if(!busy&&sign.id>=0){
    g.active=sign.id
    if(sign.progress===1){
      aim(g,undefined,sign.id)
      return cast(g,sign.id,sign)
    }
  }
  return message
}
