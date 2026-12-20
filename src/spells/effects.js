import {attract} from './black-hole.js'
import {spells} from './magic.js'
import {canvasRunes} from './canvas-runes.js'
import {towerField} from './pylons.js'
import {gravityRadius} from './fields.js'
import {handRune,meteorProgress} from './rune-stack.js'
export function effects(g,r){
  const layer=document.createElement('canvas')
  layer.style='position:fixed;inset:0;pointer-events:none'
  document.querySelector('#floaters').before(layer)
  const ctx=layer.getContext('2d')
  const runes=canvasRunes(ctx,r)
  const at=p=>r.project(p.x,p.y,p.z)
  function glow(x,y,z,color,size){
    const [u,v,d]=r.project(x,y,z)
    if(d<1)return
    const radius=innerHeight*size/d
    const grad=ctx.createRadialGradient(u,v,0,u,v,radius)
    grad.addColorStop(0,color+'d0');grad.addColorStop(1,color+'00')
    ctx.fillStyle=grad;ctx.fillRect(u-radius,v-radius,2*radius,2*radius)
  }
  const free=Array.from({length:400},()=>({}))
  function spawn(kind,life){
    const p=free.pop()||g.effects.shift()
    p.kind=kind;p.life=life
    g.effects.push(p)
    return p
  }
  const towers=towerField()
  function bar(x,y,z,u,v,w,size,color,electric){
    const [a,b,d]=r.project(x,y,z),[c,e]=r.project(u,v,w)
    ctx.strokeStyle=electric?'#bafaff':'#'+color.toString(16)
    ctx.lineWidth=Math.max(1,innerHeight*size/d)
    ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,e);ctx.stroke()
  }
  function tip(x,y,z,q){glow(x,y,z,'#7ddcff',2+q)}
  function scorch({x,z},radius){
    Object.assign(spawn('scar',3),{x,z,y:.1,radius})
  }
  function arc(a,b,delay,weight=1){
    const p=spawn('arc',.27)
    p.a=a;p.b=b;p.weight=weight
  }
  function blast({x,y,z,radius,i}){
    const p=spawn('blast',.55)
    p.x=x;p.y=y;p.z=z;p.radius=radius;p.i=i
  }
  function reset(){
    towers.clear()
    runes.clear()
    while(g.effects.length)free.push(g.effects.pop())
    clear()
  }
  g.burst=(x,y,z,color,n)=>{
    for(let i=0;i<n&&free.length;i++){
      const p=spawn('dust',.35+Math.random()*.5)
      p.x=x;p.y=y;p.z=z;p.color=color
      p.vx=12*Math.random()-6;p.vy=Math.random()*9;p.vz=Math.random()*10-5
    }
  }
  function tick(dt){
    let n=0
    for(const p of g.effects){
      if(p.kind==='dust'){
        p.x+=dt*p.vx;p.y+=dt*p.vy;p.z+=dt*p.vz;p.vy-=dt*20
        if(g.hole&&attract(p,g.hole,dt,1.5))p.life=0
      }
      p.life-=dt
      if(p.life>0)g.effects[n++]=p
      else free.push(p)
    }
    g.effects.length=n
  }
  function clear(){
    if(layer.width!==innerWidth||layer.height!==innerHeight){
      layer.width=innerWidth;layer.height=innerHeight
    }
    ctx.clearRect(0,0,innerWidth,innerHeight)
  }
  function draw(dt,time){
    towers.draw(g,dt,time,bar,tip)
    runes.draw(g,dt,time)
    if(g.hole?.size>0){
      const [x,y,d]=at(g.hole),size=innerHeight*g.hole.size/d
      ctx.save()
      ctx.translate(x,y)
      const halo=ctx.createRadialGradient(0,0,size,0,0,size*3)
      halo.addColorStop(0,'white');halo.addColorStop(.06,'#eddaff')
      halo.addColorStop(.22,'#932effa6');halo.addColorStop(1,'#44119900')
      ctx.fillStyle=halo;ctx.fillRect(-3*size,-3*size,6*size,6*size)
      for(let j=0;j<84;j++){
        const u=(time*.64+j*.618)%1,a=j*2.4+u*7,radius=size*(1+4*(1-u)**2)
        ctx.strokeStyle=j%3?'#b484ff99':'#ffffffcc';ctx.lineWidth=1.6
        ctx.beginPath();ctx.arc(0,0,radius,a,a+.17*u);ctx.stroke()
      }
      ctx.fillStyle='black';ctx.beginPath();ctx.arc(0,0,size,0,7);ctx.fill()
      ctx.restore()
    }
    if(g.channel?.i===12){
      const [x,y,d]=r.project(g.aim.x,.1,g.aim.z)
      const size=gravityRadius(g,g.channel.charge)*innerHeight/d
      ctx.strokeStyle='#d094ff';ctx.lineWidth=2
      for(let j=0;j<8;j++){
        const t=(time+j/8)%1,r=size*(1-.6*t)
        ctx.beginPath();ctx.ellipse(x,y-size*t*.5,r,r*.31,0,6*t,6*t+4);ctx.stroke()
      }
    }
    for(const e of g.enemies){
      if(e.captured)continue
      const [x,y,d]=r.project(e.x,2.22*e.size+(e.altitude||0)+(e.lift||0),e.z)
      const w=Math.max(24,innerHeight*1.4*e.size/d)
      ctx.fillStyle='#24142a';ctx.fillRect(x-w/2-1,y-1,w+2,6)
      ctx.fillStyle=e.slow>0?'#72e8ff':'#ff6266'
      ctx.fillRect(x-w/2,y,w*e.hp/e.max,4)
    }
    if(g.channel&&!handRune(g.channel.i)&&g.channel.i!==2&&spells[g.channel.i].charge){
      const {i,charge}=g.channel
      const [x,y]=r.project(g.aim.x,.2,g.aim.z)
      ctx.strokeStyle=spells[i].color;ctx.lineWidth=5
      ctx.beginPath();ctx.arc(x,y,32,-Math.PI/2,Math.PI*(charge*2-.5));ctx.stroke()
    }
    for(const shot of [...g.shots,...g.arrows]){
      const p=shot.i===4?{...shot.point,i:4,y:r.crown(shot.point.z)*(1-meteorProgress(shot)**2)}:shot
      const color=spells[p.i]?.color||'#ff4a37'
      if(p.i===11){
        ctx.save()
        ctx.lineJoin='round';ctx.shadowColor=color;ctx.shadowBlur=(g.detail??1)*12
        for(let k=0;k<=(g.detail<.54?1:3);k++){
          if(k*1.15>p.age*49)break
          ctx.globalAlpha=k?.55/k:1
          ctx.strokeStyle=k?color:'#efffff'
          ctx.lineWidth=Math.max(1.5,innerHeight*.24*p.radius/(12-p.z))
          ctx.beginPath()
          for(const v of p.path){
            const [x,y]=r.project(v.x,v.y,p.z+k*1.15)
            ctx.lineTo(x,y)
          }
          ctx.stroke()
        }
        ctx.restore()
        continue
      }
      if(p.i===7||p.i===9){
        const [x,y,d]=at(p),rad=p.radius*innerHeight/d
        ctx.save();ctx.strokeStyle=color;ctx.lineWidth=3;ctx.shadowColor=color;ctx.shadowBlur=12
        for(let j=0;j<4;j++){
          ctx.beginPath();ctx.ellipse(x,y-j*rad*.16,rad,rad*.32,p.i===7?.15*Math.sin(p.age*6+j):0,0,7);ctx.stroke()
        }
        if(p.i===9){ctx.lineWidth=rad*.49;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(...at(p.start).slice(0,2));ctx.stroke()}
        ctx.restore()
      }
      if(p.i===6){
        const [x,y]=at(p),[u,v]=at(p.start)
        ctx.strokeStyle=color;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.28*(u-x),y+.28*(v-y));ctx.stroke()
      }
      const size=p.i===4?1.9:p.heavy?.83:.28
      r.solid(p.x,p.y,p.z,size,size*1.5,color,6,size*.55)
      glow(p.x,p.y,p.z,color,size*3.7)
      const [x,y,d]=at(p)
      if(d>0){
        ctx.fillStyle='#fffad2';ctx.beginPath()
        ctx.arc(x,y,Math.max(2,innerHeight*size*.55/d),0,7);ctx.fill()
      }
    }
    for(const p of g.effects){
      if(p.kind==='dust'){
        const [x,y,d]=at(p)
        const a=Math.max(2,innerHeight*.12/d)
        ctx.fillStyle=p.color;ctx.fillRect(x,y,a,a)
      }else if(p.kind==='scar'){
        const [x,y,d]=at(p),radius=innerHeight*p.radius/d
        ctx.fillStyle='#251122bb';ctx.beginPath();ctx.ellipse(x,y,radius,radius*.32,0,0,7);ctx.fill()
      }else if(p.kind==='arc'){
        const [x,y]=at(p.a),[u,v]=at(p.b)
        ctx.save();ctx.shadowBlur=14;ctx.shadowColor='#ca88ff'
        ctx.strokeStyle='#fffaff';ctx.lineWidth=2*p.weight;ctx.beginPath();ctx.moveTo(x,y)
        for(let i=1;i<12;i++)ctx.lineTo(x+(u-x)*i/12+Math.random()*28-14,y+(v-y)*i/12)
        ctx.lineTo(u,v);ctx.stroke();ctx.restore()
      }else{
        const [x,y,d]=at(p),size=innerHeight*(p.radius||10)/d
        if(p.i===12){
          ctx.strokeStyle='#291638';ctx.lineWidth=3
          for(let j=0;j<10;j++){
            const a=j*.628,r=size*(.78+.2*Math.cos(j*4))
            ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.56*r*Math.cos(a+.17),y+.18*r*Math.sin(a+.17))
            ctx.lineTo(x+r*Math.cos(a),y+.32*r*Math.sin(a));ctx.stroke()
          }
        }
        glow(p.x,1,p.z,p.i===21?'#af4aff':'#ff8228',size*d/innerHeight)
        ctx.beginPath();ctx.strokeStyle=p.i===21?'#cb93ff':'#ffde6f';ctx.lineWidth=6*p.life
        ctx.ellipse(x,y,size*(1-p.life),size*.33*(1-p.life),0,0,7);ctx.stroke()
      }
    }
    if(g.shield>0){
      const grad=ctx.createLinearGradient(0,innerHeight*.6,0,innerHeight)
      grad.addColorStop(0,'#55ffd400');grad.addColorStop(1,'#55ffd4b0')
      ctx.fillStyle=grad;ctx.fillRect(0,0,innerWidth,innerHeight)
    }
  }
  return {clear,glow,draw,tick,arc,scorch,blast,reset,dispose(){reset();layer.remove()}}
}
