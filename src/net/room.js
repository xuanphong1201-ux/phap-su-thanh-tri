import {encode,decode} from './protocol.js'

const broker='Không kết nối được máy chủ PeerJS. Kiểm tra mạng rồi thử lại.'
const missing='Không vào được phòng. Kiểm tra mã phòng, mạng và người tạo phòng.'
const lost='Đã mất kết nối với đối thủ.'
const prefix='phap-su-tt-'
export function room({host,code,status,opened,receive,ended},load=()=>import('https://esm.sh/peerjs@1.5.5')){
  let peer,channel,remote,closed=false,online=false,last=performance.now(),retry=0
  function send(event){
    if(!closed&&channel?.open){
      try{channel.send(encode(event))}catch{offline(channel)}
    }
  }
  function close(){
    if(closed)return
    closed=true
    clearInterval(timer)
    peer?.destroy()
  }
  function fail(message){
    if(closed)return
    close()
    ended(message)
  }
  function offline(c){
    if(!c||closed||channel!==c)return
    channel=null
    c.close()
    status('Đang kết nối lại…')
  }
  function attach(c){
    if(closed||(remote&&c.peer!==remote)||(channel&&channel.open&&!host)){
      c.close()
      return
    }
    const old=channel
    channel=c
    old?.close()
    if(!online&&host)last=performance.now()
    c.on('open',()=>{
      if(channel!==c||closed)return
      remote=c.peer
      last=performance.now()
      online=true
      opened()
    })
    c.on('data',raw=>{
      if(channel!==c||closed)return
      const m=decode(raw)
      if(!m)return fail('Dữ liệu không hợp lệ hoặc khác phiên bản. Hãy tải lại trang.')
      last=performance.now()
      if(m.type==='leave')return fail('Đối thủ đã rời phòng.')
      if(m.type!=='ping')receive(m)
    })
    for(const event of ['close','error'])c.on(event,()=>offline(c))
  }
  function join(){
    retry=performance.now()+2000
    try{
      const c=peer.connect(prefix+code,{reliable:true,serialization:'json'})
      if(c)attach(c)
    }catch{if(!online)fail(missing)}
  }
  const timer=setInterval(()=>{
    const now=performance.now(),age=now-last
    if(!online&&!peer?.open&&age>15000)return fail(broker)
    if(online&&age>12000)return fail(lost)
    if(!online&&(!host||channel)&&age>20000)return fail(missing)
    if(peer?.disconnected&&now>retry){
      retry=now+2000
      try{peer.reconnect()}catch{}
    }
    if(channel?.open){
      send({type:'ping'})
      if(age>6000)offline(channel)
    }else if(!host&&peer?.open&&!channel&&now>retry)join()
  },1500)
  load().then(({Peer})=>{
    if(closed)return
    // No TURN relay. The public server handles discovery and signalling only.
    const options={config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}]}}
    peer=host?new Peer(prefix+code,options):new Peer(options)
    peer.on('open',()=>{
      if(closed)return
      if(!online){
        last=performance.now()
        status(host?'Đang chờ bạn vào phòng…':'Đang vào phòng…',host)
      }
      if(!host&&!channel)join()
    })
    peer.on('connection',c=>host?attach(c):c.close())
    peer.on('error',e=>{
      if(e.type==='unavailable-id')return fail('Mã phòng đã có người dùng. Hãy tạo phòng mới.')
      if(channel?.open||online)return
      fail(['peer-unavailable','webrtc'].includes(e.type)?missing:broker)
    })
    peer.on('disconnected',()=>{
      if(!closed&&!online)status('Đang kết nối lại máy chủ…')
    })
  }).catch(()=>fail(broker))
  return {send,close}
}
