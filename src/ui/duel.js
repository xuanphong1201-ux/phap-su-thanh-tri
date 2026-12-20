import {room} from '../net/room.js'
import {match,input,advance,flight} from '../state/duel.js'
import {duelControls} from '../input/duel.js'
import {spells} from '../spells/book.js'
import * as sound from '../audio/sfx.js'

const $=id=>document.getElementById(id)
const gestures={
  2:'Hai tay duỗi út → xòe cả hai',4:'Hai tay xòe sát nhau → nắm một tay',
  6:'Xòe → trỏ + giữa → nắm',7:'Xòe → trỏ, giữa, áp út sát nhau → xòe',
  9:'Xòe → cái + út → xòe',10:'Xòe → nắm một tay → xòe',
  21:'Xòe → giơ riêng ngón cái lên → xòe',12:'Xòe → chỉ duỗi út → nắm',14:'Hai tay giơ trỏ + giữa, chạm đầu ngón → gập một tay'
}
const random=()=>crypto.getRandomValues(new Uint32Array(1))[0]
const icon=i=>'<svg viewBox="0 0 64 64"><use href="#i-'+spells[i].icon+'"/></svg>'

export function duelUI(g,view,hooks,connectRoom=room){
  let net,me,game,names,ready,phase,practice,disconnected,hit,connected
  const controls=duelControls(g,submit)
  const code=$('roomCode'),nick=$('nickname'),invite=$('invite'),button=$('ready')
  const arena=$('arena'),lobby=$('lobby'),orb=$('orb'),ring=$('target')
  const invited=new URLSearchParams(globalThis.location?.search).get('pvp')
  try{nick.value=localStorage.getItem('duel-name')||''}catch{}
  function status(message,share=false){
    $('connection').textContent=message
    if(share)invite.hidden=false
    if(!arena.hidden)$('tips').textContent=message
  }
  function camera(message=''){
    $('duelCam').disabled=!!g.camera
    $('duelCam').textContent=g.camera?'Camera đã bật':'Bật camera'
    if(message)status(message)
  }
  $('duelCam').onclick=()=>{
    $('duelCam').disabled=true
    $('duelCam').textContent='Đang bật camera…'
    hooks.camera()
  }
  function open(){
    hooks.enter()
    game=phase=null
    practice=disconnected=connected=false
    ready=[false,false]
    $('duel').hidden=lobby.hidden=$('setup').hidden=false
    arena.hidden=invite.hidden=button.hidden=true
    $('duelTitle').textContent='Đấu bạn bè'
    $('players').textContent=''
    status('')
    camera()
  }
  function leave(){
    net?.send({type:'leave'})
    net?.close()
    net=game=null
    controls.reset(null,0)
    sound.channel(null)
    $('duel').hidden=true
    hooks.leave()
  }
  $('friends').disabled=false
  $('friends').onclick=open
  $('exitRoom').onclick=$('quit').onclick=leave
  window.addEventListener('pagehide',()=>{net?.send({type:'leave'});net?.close()})

  function startRoom(seat){
    const name=nick.value.trim()
    if(!name)return status('Hãy nhập biệt danh để vào phòng.')
    const id=seat?code.value.trim().toUpperCase():random().toString(36).toUpperCase().padStart(6,'0').slice(-6)
    if(!/^[A-Z0-9]{6}$/.test(id))return status('Mã phòng gồm 6 chữ cái hoặc chữ số.')
    try{localStorage.setItem('duel-name',name)}catch{}
    me=seat
    names=['','']
    names[me]=name
    $('setup').hidden=true
    status('Đang kết nối với PeerJS…')
    if(!me){
      invite.querySelector('h2').textContent='Mã phòng · '+id
      const link=invite.querySelector('input'),copy=invite.querySelector('button')
      link.value=location.origin+location.pathname+'?pvp='+id
      copy.textContent='Sao chép link'
      copy.onclick=async()=>{
        try{await navigator.clipboard.writeText(link.value);copy.textContent='Đã sao chép'}
        catch{link.select();copy.textContent='Nhấn Ctrl+C để sao chép'}
      }
    }
    net=connectRoom({host:!me,code:id,status,receive,
      opened(){net.send({type:'hello',name})},
      ended(reason){
        disconnected=true
        net=null
        if(!connected){
          open()
          return status(reason)
        }
        showLobby()
        status(reason)
      }
    })
  }
  $('hostRoom').onclick=()=>startRoom(0)
  $('joinRoom').onclick=()=>startRoom(1)
  $('practice').onclick=()=>{
    me=0;practice=true
    names=[nick.value.trim()||'Bạn','Máy luyện tập']
    begin()
  }
  function showLobby(){
    arena.hidden=invite.hidden=$('setup').hidden=true
    lobby.hidden=false
    controls.reset(null,me)
    g.shield=0
    sound.channel(null)
    const winner=game?.winner??(disconnected&&game?me:null)
    $('duelTitle').textContent=winner===null?'Đấu bạn bè':winner===me?'Chiến thắng!':practice?'Kết thúc luyện chặn':'Thất bại'
    $('players').textContent=names.map((n,i)=>n+(i===me?' (bạn)':'')+(ready[i]?' ✓':'')+(game?' · '+game.hp[i]+' HP':'')).join('   ⚔   ')
    button.hidden=disconnected
    button.disabled=ready[me]
    button.textContent=ready[me]?'Đang chờ đối thủ…':game?'Đấu lại':'Sẵn sàng'
  }
  function begin(){
    ready=[false,false]
    game=match(random(),performance.now(),practice)
    phase=null
    sync()
  }
  function mark(seat){
    if(game&&game.winner===null)return
    ready[seat]=true
    if(practice||ready.every(Boolean))begin()
    else sync()
  }
  button.onclick=()=>{
    if(me){button.disabled=true;net.send({type:'ready'})}
    else mark(0)
  }
  function receive(m){
    if(m.type==='hello'){
      names[1-me]=m.name
      connected=true
      status('')
      if(!me)sync()
    }else if(!me&&connected){
      if(m.type==='ready')mark(1)
      else if(game&&input(game,1,m,performance.now())&&m.type==='cast')sync()
    }else if(me&&m.type==='state'){
      ready=m.ready
      if(m.game){
        m.game.until+=performance.now()
        if(game?.seed===m.game.seed&&game.turn===m.game.turn)Object.assign(game,m.game)
        else {game=m.game;phase=null}
      }
      render()
    }
  }
  function submit(event){
    const m={...event,seed:game.seed,turn:game.turn}
    if(me)net.send(m)
    else if(input(game,0,m,performance.now())&&event.type==='cast')sync()
  }
  function sync(){
    // Send relative deadlines so clock origins need not agree.
    net?.send({type:'state',ready,game:game&&{...game,until:game.until-performance.now()}})
    render()
  }
  function render(){
    if(!game)return showLobby()
    if(phase===game.phase){
      if(game.winner!==null)showLobby()
      return
    }
    phase=game.phase
    lobby.hidden=true
    arena.hidden=false
    orb.hidden=ring.hidden=true
    const attack=game.attacker===me
    for(const [id,i] of [['mine',me],['rival',1-me]]){
      const panel=$(id)
      panel.textContent=names[i]+' · '+game.hp[i]+' HP'
      const bar=document.createElement('progress')
      bar.max=1000;bar.value=game.hp[i];panel.append(bar)
    }
    if(phase==='aim'){
      controls.reset(game,me)
      g.aim={x:0,z:view.webgl?-28:-12}
      hooks.reset(game.hands[me])
      $('handCards').innerHTML=game.hands[me].map((i,j)=>
        '<div style="color:'+spells[i].color+'">'+icon(i)+(j+1)+' · '+spells[i].name+'<small>'+gestures[i]+'</small></div>').join('')
      $('handCards').hidden=!attack
      sound.waveStart()
    }else if(phase==='flight'){
      hit=false
      const i=game.shot.i
      orb.innerHTML=icon(i)
      orb.style.color=spells[i].color
      ring.hidden=attack
      if(attack)view.cue(i)
      sound.cast(i,0)
    }else{
      controls.reset(null,me)
      sound.channel(null)
      $('handCards').hidden=true
      const perfect=game.damage===0
      $('turn').textContent=!game.shot?'Hết giờ':perfect?'CHẶN HOÀN HẢO':(game.damage<game.shot.damage?'Chặn một phần':'Trúng đòn')+' · −'+game.damage+' HP'
      $('tips').textContent=game.offset==null?'':(game.offset<0?'Sớm ':'Muộn ')+Math.abs(game.offset)+' ms'
      if(game.shot){
        if(perfect){if(!attack){view.cue(3);g.shield=.65}sound.pickup()}
        else{g.shake=18;sound.hurt()}
        arena.animate([{boxShadow:'inset 0 0 28vmin 10vmin '+(perfect?'#70faff':'#ff6433')},{boxShadow:'none'}],650)
      }
    }
  }
  function travel(left,attack){
    const i=game.shot.i,p=Math.min(1,Math.max(0,1-left/flight[i]))
    const near=view.project(0,3.7,view.webgl?-4:5)[1],far=view.project(0,3,view.webgl?-28:-12)[1]
    const t=attack?p:1-p
    orb.hidden=left<=0
    const arc=Math.sin(p*Math.PI)
    orb.style.top=(near+(far-near)*t-arc*innerHeight*.15)+'px'
    orb.style.left=(50+(attack?1:-1)*arc*13)+'%'
    orb.style.transform='translate(-50%,-50%) scale('+(1.4-t)+')'
    ring.firstElementChild.style.transform='scale('+Math.max(.4,1+left*1.7/flight[i])+')'
    ring.lastElementChild.textContent=left< -500?'Trễ!':left<=250?'CHẶN!':(left/1000).toFixed(1)
    if(left<=0&&!hit){hit=true;sound.impact(i,0,true)}
  }
  function frame(now,sign){
    if(arena.hidden)return
    if(!me&&advance(game,now))sync()
    const left=game.until-now,attack=game.attacker===me
    if(phase==='result'){
      g.shield=Math.max(0,g.shield-g.frameMs/1000)
      if(game.winner!==null&&left<=0)showLobby()
      return
    }
    const hint=controls.update(sign,now)
    sound.channel(g.channel,g.detail)
    if(phase!==game.phase)return
    const flying=phase==='flight'
    if(flying)travel(game.until-now,attack)
    const label=attack?'Lượt bạn tấn công':'Phòng thủ!'
    const seconds=Math.max(0,Math.ceil((game.until-now-(practice?10000:0))/1000))
    $('turn').textContent=label+' · '+(flying?spells[game.shot.i].name:seconds+' s')
    $('tips').textContent=$('connection').textContent||hint||(attack?'Giữ 1, 2 hoặc 3 để gồng · Thả để tung phép':'Xòe hai tay → nắm cùng lúc khi hai vòng trùng nhau · Giữ rồi thả phím cách')
    if(attack)for(const [j,card] of [...$('handCards').children].entries()){
      const active=g.channel?.i===game.hands[me][j]
      card.style.setProperty('--charge',(active?g.channel.charge*100:0)+'%')
    }
  }
  if(invited!==null){
    open()
    code.value=invited.toUpperCase()
    if(nick.value&&/^[A-Z0-9]{6}$/.test(code.value))startRoom(1)
    else status('Nhập biệt danh rồi chọn Vào phòng.')
  }
  return {frame,camera}
}
