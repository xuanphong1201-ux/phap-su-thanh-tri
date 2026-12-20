import {maps,unlocked} from '../state/maps.js'
import {tower} from '../state/progress.js'
import {$,modal} from './hud.js'

export function mapMenu(g,view,debug,close){
  const previews=[]
  const label=()=>$('maps').textContent='Bản đồ · '+maps[g.map].name+(g.rotate?' ↻':'')
  label()
  $('maps').onclick=()=>{
    const {bests=[]}=tower()
    modal('Bản đồ','<p>Đạt đợt 10 để mở vùng kế tiếp. Bắn vào tinh thể vàng để quét một lối mỗi đợt.</p><div class="atlas"></div>',[
      ['Đổi vùng mỗi 10 đợt · Chiến dịch · '+(g.rotate?'Bật':'Tắt'),()=>{g.rotate=!g.rotate;label();$('maps').onclick()}],
      ['Quay lại',close]
    ])
    const saved=g.map
    maps.forEach((m,id)=>{
      const b=document.createElement('button')
      b.disabled=!unlocked(id,bests,debug)
      b.className=id===saved?'chosenMap':''
      if(!previews[id]){
        const canvas=document.createElement('canvas')
        canvas.width=320;canvas.height=180
        g.map=id
        view.prepare(0,0,null);view.draw([],0,0)
        view.snapshot(canvas.getContext('2d'))
        previews[id]=canvas
      }
      b.append(previews[id])
      const description=document.createElement('span')
      description.innerHTML='<strong>'+m.name+'</strong><small>'+m.lanes.length+' lối · Kỷ lục '+(bests[id]||0)+'</small><small>'+m.tip+'</small><small>'+(b.disabled?'🔒 '+maps[id-1].name+' · Đợt 10':'◆ '+m.hazard)+'</small>'
      b.append(description)
      b.onclick=()=>{g.map=id;label();close()}
      document.querySelector('#modal .atlas').append(b)
    })
    g.map=saved
  }
  return label
}
