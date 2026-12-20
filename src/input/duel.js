import {chargeTime} from '../state/duel.js'

// Consume the same local motion edges as single-player. Only the final
// cast or block leaves the browser.
export function duelControls(g,submit){
  let game,me,armed,spent,twin,seen
  function reset(state,seat){
    for(const type of ['keydown','keyup']){
      if(state)window.addEventListener(type,key)
      else window.removeEventListener(type,key)
    }
    game=state;me=seat
    g.channel=armed=twin=null
    spent=false
    g.active=!game?0:game.attacker===me?game.hands[me][0]:3
  }
  function arm(i,source,now,side=1){
    if(!spent&&!g.channel&&game.hands[me].includes(i)){
      g.active=i
      g.channel={i,source,side:i===14?0:side,start:now,age:0,charge:0,stage:'holding'}
      seen=now
    }
  }
  function fire(now){
    const {i,start}=g.channel
    g.channel=null
    spent=true
    submit({type:'cast',i,charge:Math.min(1,Math.max(0,now-start)/chargeTime(i))})
  }
  function block(now){
    armed=null
    if(!spent&&game.phase==='flight'){
      spent=true
      submit({type:'block',offset:Math.round(now-game.until)})
    }
  }
  function key(e){
    if(!game||game.phase==='result'||e.ctrlKey||e.altKey||e.metaKey)return
    const down=e.type==='keydown',now=performance.now()
    if(e.code==='Space'&&game.attacker!==me){
      e.preventDefault()
      if(e.repeat)return
      if(down)armed='key'
      else if(armed==='key')block(now)
    }
    if(game.attacker!==me||game.phase!=='aim'||e.repeat)return
    const i=game.hands[me][Number(e.code.slice(5))-1]
    if(!e.code.startsWith('Digit')||!i)return
    if(down)arm(i,'key',now)
    else if(g.channel?.source==='key'&&g.channel.i===i)fire(now)
  }
  function camera(sign,now){
    const hands=sign.hands
    if(game.attacker!==me){
      if(armed!=='key'&&hands.length===2){
        if(hands.every(h=>h.id===-2))armed='camera'
        if(armed==='camera'&&hands.every(h=>h.id===3))block(now)
      }
      return
    }
    if(game.phase!=='aim'||g.channel?.source==='key')return
    const pair=hands.length===2&&hands.every(h=>h.pose==='1100')&&
      Math.hypot(hands[0].tip.x-hands[1].tip.x,hands[0].tip.y-hands[1].tip.y)<.9*Math.max(...hands.map(h=>h.span))
    twin=pair?(twin??now):null
    if(pair&&now-twin>=300&&game.hands[me].includes(14)){
      if(g.channel?.i===6)g.channel=null
      arm(14,'camera',now,0)
    }
    for(const e of sign.events||[]){
      if(e.action==='arm')arm(e.i,'camera',now,e.side)
      else if(g.channel?.i===e.i&&g.channel.side===e.side){
        if(e.action==='cancel')g.channel=null
        if(e.action==='end')return fire(now)
      }
    }
    if(sign.id===4&&sign.progress===1)arm(4,'camera',now,0)
    const i=g.channel?.i
    if(i===4||i===14){
      if(hands.length)seen=now
      if(now-seen>600)g.channel=null
      else if(hands.some(h=>h.id===3||(i===14&&(h.gestureCurls||h.curls)[1]>.55)))fire(now)
    }
  }
  return {reset,update(sign,now){
    if(!spent&&sign&&!sign.predicted)camera(sign,now)
    const c=g.channel
    if(c){
      c.age=Math.max(0,now-c.start)/1000
      c.charge=Math.min(1,c.age*1000/chargeTime(c.i))
    }
    return spent?(game.attacker===me?'Đã tung phép':'Đã khép khiên'):armed?'Đã giương khiên · Nắm tay hoặc thả phím cách khi hai vòng trùng nhau':null
  }}
}
