// Keyboard and mouse fallback. Hold-pose spells repeat while their key is held;
// channelled spells go through the same action() state machine as the camera.
const repeat={Digit1:0,Digit2:1,Digit3:2,Digit4:3}
import {pickupLoot} from '../state/run.js'
const instant={KeyD:0,KeyZ:15,KeyX:16,KeyC:17,KeyV:18,KeyB:19,KeyN:20,Digit7:8,Minus:13}
const channelled={Space:4,Digit5:6,Digit6:7,KeyQ:9,Digit8:10,Digit9:11,Digit0:12,Equal:14}
export const keyLabels={0:'1',1:'2',2:'3',3:'4',4:'Cách',5:'D',6:'5',7:'6',8:'7',9:'Q',
  10:'8',11:'9',12:'0',13:'-',14:'=',15:'Z',16:'X',17:'C',18:'V',19:'B',20:'N'}

export function keyboard(game,pause,use,act){
  const held=new Set()
  const at=e=>({x:e.clientX,y:e.clientY})
  const send=(i,action,cursor=game.cursor)=>act({i,action,side:1,cursor,source:'mouse'})
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(game.mode==='play'&&e.code.startsWith('Arrow')){
      e.preventDefault()
      const c=game.cursor||{x:innerWidth/2,y:innerHeight/2}
      game.cursor={x:Math.min(innerWidth,Math.max(0,c.x+16*((e.code==='ArrowRight')-(e.code==='ArrowLeft')))),
        y:Math.min(innerHeight,Math.max(0,c.y+16*((e.code==='ArrowDown')-(e.code==='ArrowUp'))))}
      if(game.channel?.i===11)send(11,game.channel.stroke?'move':'start',game.channel.stroke?game.cursor:c)
      if(game.channel?.i===11)send(11,'move')
      return
    }
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
    if(e.code==='Escape'||e.code==='KeyP'){pause();return}
    if(game.mode!=='play')return
    if(e.code==='KeyE')return pickupLoot(game)
    if(e.code==='Enter'&&[11,12].includes(game.channel?.i))return send(game.channel.i,'end')
    if(e.code==='KeyF')return game.shove?.()
    if(e.code==='KeyR')return game.enrage?.()
    if(e.code in repeat){
      e.preventDefault()
      const i=repeat[e.code]
      held.add(i);use(i)
    }else if(e.code in instant){send(instant[e.code],'cast')}else if(e.code in channelled){
      e.preventDefault()
      const i=channelled[e.code]
      if(game.channel?.i===i&&i===12)return
      send(i,'arm')
    }
  })
  window.addEventListener('keyup',e=>{
    held.delete(repeat[e.code])
    const i=channelled[e.code]
    if((i===4||i===10||i===14||i===6||i===7||i===9)&&game.channel?.i===i)send(i,'end')
  })
  window.addEventListener('pointermove',e=>{
    const target=/** @type {Element} */(e.target)
    if(game.mode==='play'&&!target?.closest?.('button')){
      game.cursor=at(e)
      const c=game.channel
      if(c&&c.source==='mouse'&&c.stage==='drawing')send(c.i,'move',at(e))
    }
  })
  window.addEventListener('contextmenu',e=>{if(game.mode==='play')e.preventDefault()})
  window.addEventListener('pointerdown',e=>{
    const target=/** @type {Element} */(e.target)
    if(game.mode!=='play'||target?.closest?.('button,article,#modal'))return
    game.cursor=at(e)
    const c=game.channel
    if(e.button===2)return game.shove?.()
    if(e.button!==0)return
    if(c?.i===11&&c.stage==='armed'){send(11,'start',at(e));return}
    if(c?.i===12){send(12,'end',at(e));return}
    send(0,'cast',at(e))
  })
  window.addEventListener('pointerup',e=>{
    const c=game.channel
    if(!c||c.source!=='mouse')return
    if(e.button===0&&c.i===11&&c.stage==='drawing')send(11,'end',at(e))
  })
  window.addEventListener('blur',()=>{held.clear();if(game.mode==='play')pause()})
  return held
}
