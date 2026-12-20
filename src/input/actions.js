import {blocked,cast,spells} from '../spells/magic.js'
import {assist} from './aim.js'

export function cancelAction(g){
  g.channel=null
  g.suppress=0
}

function aim(g,cursor,i){
  if(cursor)g.cursor=cursor
  if(g.cursor)g.aim=g.fx.ground(g.cursor.x,g.cursor.y)
  // Sword strokes use the exact point; everything else may lock on.
  if(i!==undefined&&i!==11&&i!==3)assist(g,i)
}

function sample(g,c,cursor){
  if(!cursor)return
  c.cursor=cursor
  if(c.i===11){
    const last=c.stroke.at(-1)
    if(!last||Math.hypot(cursor.x-last.x,cursor.y-last.y)>=2)c.stroke.push(cursor)
    if(c.stroke.length>400)c.stroke=c.stroke.filter((_,j)=>j%2===0)
  }
}

function finish(g,c){
  g.channel=null
  g.suppress=.8
  if(c.i===11){
    // Never snap stroke points to actor centres, even when drawing over a face.
    if(c.stroke.length<2)return 'Hãy vẽ một đường kiếm'
    // A single uniform pixel scale preserves even loops and vertical strokes.
    const scale=9/(globalThis.innerHeight||720)
    const bottom=Math.max(...c.stroke.map(p=>p.y))
    c.path=c.stroke.map(({x,y})=>({x:(x-(globalThis.innerWidth||1280)/2)*scale,y:.9+(bottom-y)*scale}))
  }
  aim(g,c.cursor,c.i)
  return cast(g,c.i,c)
}

export function action(g,event){
  const {i,action:kind,side=1,cursor,source='mouse'}=event
  const camera=source==='camera'
  const c=g.channel
  if(c){
    if(c.source!==source||c.side!==side)return
    if(i!==c.i)return
    if(kind==='cancel')return cancelAction(g)
    if(kind==='start'&&c.i===11&&c.stage==='armed'){
      Object.assign(c,{stage:'drawing',age:0,stroke:[]})
    }else if(kind!=='end'&&kind!=='move')return
    if(c.i===11&&c.stage!=='drawing')return
    if(cursor)g.cursor=cursor
    if(!(camera&&i===11&&kind==='end'))sample(g,c,cursor)
    if(kind==='end')return finish(g,c)
    return
  }
  if(kind==='cancel'||kind==='move'||kind==='end')return
  if(camera&&(i===5||event?.flick)&&g.pinchGrace>0)return
  if(camera&&spells[i].unlock&&!g.p[spells[i].unlock]){
    // Tell the player the combo was seen; silence would look like a miss.
    return (kind==='arm'||kind==='cast'||kind==='start')&&i!==10?'Chưa học '+spells[i].name+' · đợi Lĩnh ngộ':undefined
  }
  if(kind==='cast'){
    aim(g,cursor,i)
    const msg=cast(g,i,event)
    if(!msg&&i>=5)g.suppress=.8
    return msg
  }
  const reason=blocked(g,i)
  if(reason)return reason
  aim(g,cursor,i)
  const next={i,side,source,age:0,charge:0,cursor:g.cursor,stage:i===11?'armed':'holding'}
  if(i===11&&kind==='start'){next.stage='drawing';next.stroke=[];sample(g,next,cursor)}
  g.active=i
  g.channel=next
}

export function stepActions(g,dt){
  g.suppress=Math.max(0,(g.suppress||0)-dt)
  g.pinchGrace=Math.max(0,(g.pinchGrace||0)-dt)
  const c=g.channel
  if(!c)return
  c.age+=dt
  if(c.stage==='drawing')g.pinchGrace=.18
  if(spells[c.i].charge)c.charge=Math.min(1,c.age/spells[c.i].charge)
  if(c.i===10)c.charge=Math.min(1,c.age/2)
  if(c.i===14)c.charge=Math.min(1,c.age*(.5+.12*(g.p.fusion||0)))
  if(c.age>=8&&c.i!==21){
    cancelAction(g)
    return 'Đã hủy '+spells[c.i].name
  }
  if(c.source==='mouse'&&c.i!==11){c.cursor=g.cursor;aim(g,g.cursor,c.i)}
}

// Aim between the two hands' fingertips.
function cursor2(g,sign,w,h){
  const [a,b]=sign.hands
  g.cursor={x:((a.aimTip||a.tip).x+(b.aimTip||b.tip).x)/2*w,y:((a.aimTip||a.tip).y+(b.aimTip||b.tip).y)/2*h}
}

export function cameraActions(g,sign,w,h){
  g.combo=sign.combo
  const pixel=(x,y)=>({x:x*w,y:y*h})
  if(g.channel?.source==='mouse')return
  const hand=sign.hands.find(p=>p.side===(g.channel?.side||sign.side))
  if(hand||sign.id===4)g.cursor=pixel(sign.x,sign.y)
  if(g.channel&&hand){
    g.cursor=pixel(hand.aimX,hand.aimY)
    g.channel.cursor=g.cursor
    // Charged spells keep their ground circle under the hand.
    if(g.channel.i!==11)aim(g,undefined,g.channel.i)
  }
  let message
  for(const event of sign.events||[]){
    if(event.i===2&&event.action==='arm'){
      g.twinSince=null
      if(g.channel?.i===4||g.channel?.i===14)cancelAction(g)
    }
    if(event.i===-3){g.shove?.();continue}
    const cursor=pixel(event.x,event.y)
    const result=action(g,{...event,cursor,source:'camera'})
    if(result)message=result
  }
  if(sign.predicted)return message
  if(g.channel?.i===2){
    if(sign.hands.length!==2)return cancelAction(g)
    const [a,b]=sign.hands
    g.channel.cursor=pixel((a.x+b.x)/2,(a.y+b.y)/2)
    aim(g,g.channel.cursor,2)
    return message
  }
  if(sign.hands.some(h=>h.pylon)||sign.id===2){g.twinSince=null;return message}
  // Hỗn Nguyên Cầu: both hands raise index+middle with the fingertips touching;
  // fold either hand to fire. Takes priority over a one-hand spear charge.
  const c14=g.channel?.i===14&&g.channel.source==='camera'?g.channel:null
  if(c14){
    if(sign.hands.length)c14.seen=c14.age
    if(sign.hands.length===2&&sign.hands.some(h=>(h.gestureCurls||h.curls)[1]>.55||h.id===3))
      return action(g,{i:14,action:'end',side:0,cursor:g.cursor,source:'camera'})||message
    if(c14.age-(c14.seen||0)>.6){cancelAction(g);return 'Đã hủy Hỗn Nguyên Cầu'}
    g.active=14
    return message
  }
  const twin=sign.hands.length===2&&sign.hands.every(h=>h.pose==='1100')&&
    Math.hypot(sign.hands[0].tip.x-sign.hands[1].tip.x,sign.hands[0].tip.y-sign.hands[1].tip.y)<
      .9*Math.max(sign.hands[0].span,sign.hands[1].span)
  if(twin&&g.p[spells[14].unlock]){
    const now=sign.time??performance.now()
    g.twinSince??=now
    if(now-g.twinSince>=300&&(!g.channel||g.channel.i===6)&&!g.cool[14]){
      g.twinSince=null
      if(g.channel)cancelAction(g)
      cursor2(g,sign,w,h)
      return action(g,{i:14,action:'arm',side:0,cursor:g.cursor,source:'camera'})||message
    }
    return message
  }
  g.twinSince=null
  // Meteor: two open palms held together charge it; clench either hand to drop it.
  const c4=g.channel?.i===4&&g.channel.source==='camera'?g.channel:null
  if(c4){
    if(sign.hands.length)c4.seen=c4.age
    if(sign.hands.some(h=>h.id===3))return action(g,{i:4,action:'end',side:0,cursor:g.cursor,source:'camera'})||message
    if(c4.age-(c4.seen||0)>.6){cancelAction(g);return 'Đã hủy Thiên thạch'}
    g.active=4
    return message
  }
  if(!g.channel&&sign.id===4&&sign.progress===1&&!g.suppress){
    const r=action(g,{i:4,action:'arm',side:0,cursor:g.cursor,source:'camera'})
    return r||message
  }
  const pending=hand?.combo?.i
  // While a combo is ready (palm seen) or being built, basic shapes are combo steps, not casts.
  const busy=g.channel||g.suppress>0||(hand?.pinched&&sign.id!==1)||hand?.combo||(pending&&g.p[spells[pending].unlock]&&sign.side!==0)
  if(g.channel)g.active=g.channel.i
  // A single fist is a combo step (thunder, spear, sword, gravity release);
  // the shield needs BOTH hands clenched, so the two can never collide.
  const lone=sign.id===3&&sign.side!==0
  if(!busy&&!lone&&sign.id>=0){
    g.active=sign.id
    if(sign.progress===1){
      aim(g,undefined,sign.id)
      if(g.practice?.free)g.suppress=.32
      return cast(g,sign.id,sign)
    }
  }
  return message
}
