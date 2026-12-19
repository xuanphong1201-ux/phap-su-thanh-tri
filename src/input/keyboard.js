// Keyboard and mouse fallback. Hold-pose spells repeat while their key is held;
// channelled spells go through the same action() state machine as the camera.
const repeat={Digit1:0,Digit2:1,Digit3:2,Digit4:3,Space:4,Digit5:6,Digit6:7,Digit7:8,Minus:13}
const channelled={Digit8:10,Digit9:11,Digit0:12,Equal:14}
export const keyLabels={0:'1',1:'2',2:'3',3:'4',4:'Cách',5:'Chuột',6:'5',7:'6',8:'7',9:'Chuột phải',
  10:'8',11:'9',12:'0',13:'-',14:'='}

export function keyboard(game,pause,use,act){
  const held=new Set()
  const at=e=>({x:e.clientX,y:e.clientY})
  const send=(i,action,cursor=game.cursor)=>act({i,action,side:1,cursor,source:'mouse'})
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
    if(e.code==='Escape'||e.code==='KeyP'){pause();return}
    if(game.mode!=='play')return
    if(e.code in repeat){
      e.preventDefault()
      const i=repeat[e.code]
      held.add(i);use(i)
    }else if(e.code in channelled){
      e.preventDefault()
      const i=channelled[e.code]
      if(game.channel?.i===i&&i===12)return
      send(i,'arm')
    }
  })
  window.addEventListener('keyup',e=>{
    held.delete(repeat[e.code])
    const i=channelled[e.code]
    // Thunder and the fusion orb release on key up; sword and gravity wait for the mouse.
    if((i===10||i===14)&&game.channel?.i===i)send(i,'end')
  })
  window.addEventListener('pointermove',e=>{
    const target=/** @type {Element} */(e.target)
    if(game.mode==='play'&&!game.camera&&!target?.closest?.('button')){
      game.cursor=at(e)
      const c=game.channel
      if(c&&c.source==='mouse'&&(c.i===9||c.stage==='drawing'))send(c.i,'move',at(e))
    }
  })
  window.addEventListener('contextmenu',e=>{if(game.mode==='play')e.preventDefault()})
  window.addEventListener('pointerdown',e=>{
    const target=/** @type {Element} */(e.target)
    if(game.mode!=='play'||game.camera||target?.closest?.('button,article,#modal'))return
    game.cursor=at(e)
    const c=game.channel
    if(e.button===2){send(9,'start',at(e));return}
    if(e.button!==0)return
    if(c?.i===11&&c.stage==='armed'){send(11,'start',at(e));return}
    if(c?.i===12){send(12,'end',at(e));return}
    send(5,'cast',at(e))
  })
  window.addEventListener('pointerup',e=>{
    const c=game.channel
    if(!c||c.source!=='mouse')return
    if(e.button===2&&c.i===9)send(9,'end',at(e))
    else if(e.button===0&&c.i===11&&c.stage==='drawing')send(11,'end',at(e))
  })
  window.addEventListener('blur',()=>{held.clear();if(game.mode==='play')pause()})
  return held
}
