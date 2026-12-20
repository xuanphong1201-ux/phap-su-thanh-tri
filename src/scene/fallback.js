// Lightweight Canvas fallback when WebGL or the CDN is unavailable.
import {canvasHands} from '../player/canvas-hands.js'
import {landscape} from './biomes.js'
import {mapOf} from '../state/maps.js'
import {scenery as siege} from './siege.js'
import {gate,spawn,widthAt} from '../enemies/road.js'
import {castle} from './castle.js'
import {field} from './field.js'
import {drawEnemy} from '../enemies/fallback.js'
import {effects} from '../spells/effects.js'
import {duskGrade} from '../spells/rune-stack.js'
import {qualityScaler,displaySettings} from './quality.js'

const angle=.47, c=Math.cos(angle), s=Math.sin(angle)
const colors=new Map()
function rgb(hex){
  if(!colors.has(hex)){
    const n=parseInt(hex.slice(1),16)
    colors.set(hex,[n>>16,n>>8&255,n&255])
  }
  return colors.get(hex)
}
export function createCanvas(canvas,g,number){
  if(!canvas.getContext('2d')){
    const replacement=canvas.cloneNode()
    canvas.replaceWith(replacement)
    canvas=replacement
  }
  const ctx=canvas.getContext('2d')
  const hands=canvasHands(ctx,g)
  const dusk=duskGrade(),quality=qualityScaler()
  let activeMap=g.map
  const scenery=document.createElement('canvas')
  const lamps=[]
  const sky=document.createElement('canvas')
  sky.style='position:fixed;inset:0;width:100%;height:100%'
  canvas.before(sky)
  let w,h,f,base,dx=0,dy=0,faces=[]
  function resize(){
    const {ratio:scale}=displaySettings(g.resolution,g.aa,0,devicePixelRatio)
    scenery.width=0
    w=innerWidth; h=innerHeight
    f=base=Math.min(h*1.02,Math.max(h*.91,w*.49))
    canvas.width=w*scale;canvas.height=h*scale
    ctx.setTransform(scale,0,0,scale,0,0)
    sky.width=canvas.width;sky.height=canvas.height
    const skyCtx=sky.getContext('2d')
    skyCtx.setTransform(scale,0,0,scale,0,0)
    const grad=skyCtx.createLinearGradient(0,0,0,h*.41)
    ;(activeMap?['#24223b',mapOf(activeMap).sky,mapOf(activeMap).sky,'#ffe09f']:['#283463','#a05d86','#ff996c','#ffe09f']).forEach((v,i)=>grad.addColorStop(i/3,v))
    skyCtx.fillStyle=grad;skyCtx.fillRect(0,0,w,h)
    for(let i=0;i<160;i++){
      skyCtx.fillStyle='#fff5deae';skyCtx.fillRect(Math.random()*w,Math.random()*h*.18,1.5,1.5)
    }
    const x=w*.69,y=h*.145,r=h*.062
    skyCtx.shadowColor='#ffb570';skyCtx.shadowBlur=48
    skyCtx.fillStyle='#fff1c6';skyCtx.beginPath();skyCtx.arc(x,y,r,0,7);skyCtx.fill()
    skyCtx.shadowBlur=0
    for(let j=0;j<4;j++){
      skyCtx.fillStyle=['#a56786','#765479','#4e476b','#2d3856'][j]
      skyCtx.beginPath();skyCtx.moveTo(0,h)
      for(let i=0;i<=42;i++){
        const v=.12+j*.045+.035*Math.sin(i*1.7+j)+.037*Math.sin(i*.55+j)+.065*Math.cos((i/42-.69)*7)
        skyCtx.lineTo(w*i/42,h*v)
      }
      skyCtx.lineTo(w,h);skyCtx.fill()
    }
  }
  resize();window.addEventListener('resize',resize)
  function project(x,y,z){
    const d=(12-z)*c+(10-y)*s
    return [w/2+dx+x*f/d,h/2+dy+((10-y)*c-(12-z)*s)*f/d,d]
  }
  function ground(x,y){
    const t=(y-h/2)/f
    const z=Math.max(-spawn,Math.min(-gate,12-10*(c-t*s)/Math.max(.01,s+t*c)))
    const limit=widthAt(-z)
    return {x:Math.max(-limit,Math.min(limit,(x-w/2)*((12-z)*c+10*s)/f)),z}
  }
  function face(points,hex,light=1){
    let depth=0
    const screen=[]
    for(const p of points){
      const q=project(...p)
      if(q[2]<.25)return
      depth+=q[2];screen.push(q)
    }
    depth/=points.length
    const fog=Math.min(.85,Math.max(0,(depth-22)/68))
    const color=rgb(hex)
    const channel=(i,v)=>Math.min(255,Math.round(color[i]*light*(1-fog)+fog*v))
    const r=channel(0,114),g=channel(1,95),b=channel(2,135)
    faces.push([depth,screen,'rgb('+r+','+g+','+b+')'])
  }
  function solid(x,y,z,r,height,color,n=6,top=r,rz=r,rotation=0){
    const a=[],b=[]
    for(let i=0;i<n;i++){
      const t=rotation+2*Math.PI*i/n
      const u=Math.sin(t),v=Math.cos(t)
      a.push([x+u*r,y,z+v*rz])
      b.push([x+u*top,y+height,z+v*rz*top/r])
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      const light=.78+.24*Math.sin(rotation+2*Math.PI*(i+.5)/n)
      face(top?[a[i],a[j],b[j],b[i]]:[a[i],a[j],b[i]],color,light)
    }
    if(top)face(b,color,1.15)
    if(y>9)face(a,color,.6)
  }
  function box(x,y,z,width,height,length,color){
    solid(x,y,z,width/Math.SQRT2,height,color,4,width/Math.SQRT2,length/Math.SQRT2,Math.PI/4)
  }

  function crown(z){
    const groundY=project(0,0,z)[1]
    const t=(Math.min(.14*h,groundY*.32)-h/2)/f
    return 10-(12-z)*(s+t*c)/(c-t*s)
  }
  const r={box,solid,project,face,crown}
  const fx=effects(g,r)
  function paint(ctx){
    faces.sort((a,b)=>b[0]-a[0])
    ctx.lineWidth=.65
    for(const [,poly,color] of faces){
      ctx.fillStyle=ctx.strokeStyle=color
      ctx.beginPath()
      for(const [x,y] of poly)ctx.lineTo(x,y)
      ctx.closePath();ctx.fill();ctx.stroke()
    }
  }
  function draw(enemies,dt,time){
    // The fallback has a fixed lens. Rebuild the static background only on resize.
    if(g.map!==activeMap){activeMap=g.map;resize()}
    if(!scenery.width){
      scenery.width=canvas.width;scenery.height=canvas.height
      const background=scenery.getContext('2d')
      background.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
      const lamp=(...args)=>lamps.push(args)
      dx=dy=0
      lamps.length=0;faces=[]
      if(!g.map){field(r,0,lamp);castle(r,0,lamp)}
      else for(const [k,c,x,y,z,w,h,l] of landscape(g.map)){
        if(k===0||k===3)box(x,y-h/2,z,w,h,l,c)
        else solid(x,y-h/2,z,w/2,h,c,8,k===2||k===4?0:w*.38,l/2)
      }
      paint(background)
    }
    dx=g.kick*(3*Math.sin(g.shakeTime*41)+Math.sin(g.shakeTime*67))
    dy=g.kick*(4*Math.cos(g.shakeTime*37)+Math.sin(g.shakeTime*59))
    faces=[]
    fx.tick(dt);fx.clear()
    for(const light of lamps)fx.glow(...light)
    for(const e of enemies)if(!e.machine&&!e.captured&&!e.dummy)drawEnemy(r,e,time)
    if(g.climber)drawEnemy(r,{...g.climber,color:'#82b638'},time)
    siege(g,time,(k,c,x,y,z,w,h,l)=>{
      if(k===0||k===3)box(x,y-h/2,z,w,h,l,c)
      else solid(x,y-h/2,z,w/2,h,c,7,k===1?w*.42:0,l/2)
    })
    fx.draw(dt,time)
    ctx.clearRect(0,0,w,h)
    const zoom=f/base
    ctx.drawImage(scenery,dx+w*(1-zoom)/2,dy+h*(1-zoom)/2,w*zoom,h*zoom)
    paint(ctx)
    if(g.mode!=='menu'){
      ctx.fillStyle=['#ffe59618','#fffac705','#ff733728','#07154380'][g.day]
      ctx.fillRect(0,0,w,h)
      if(g.sand>0){ctx.fillStyle='#e7964255';ctx.fillRect(0,0,w,h)}
      if(dusk(g.day)){ctx.fillStyle='#80246638';ctx.fillRect(0,0,w,h)}
      hands.paint(w,h,time,project)
    }
  }
  return {
    resize, snapshot(c){c.drawImage(sky,0,0,320,180);c.drawImage(canvas,0,0,320,180)},
    cue:hands.cue,shove:()=>hands.cue(25),
    draw,webgl:false,prepare(dt,clock,sign){
      hands.prepare(dt,sign);f=base*(1+.24*(g.zoom||0))
      if(!document.hidden&&clock>=2&&g.mode==='play')g.detail=[1,.75,.54,.4,.28][quality(g.frameMs)]
    },
    ground(x,y){return ground(x,y)},
    project(x,y,z){const [u,v,d]=project(x,y,z);return [u,v,d>0?0:2]},
    arc:fx.arc,scorch:fx.scorch,
    impact(p){
      if([4,6,8,10,12,21].includes(p.i))fx.blast(p)
      g.burst(p.x,p.y,p.z,p.i===21?'#c792ff':p.i===7?'#8dfbff':p.i===9?'#fff2ae':'#ff9133',12)
    },
    launch(i,sign){
      hands.cue(i,sign)
      const side=sign?.side||1
      const hand=hands.position(side)
      const u=(hand.x-.5)*w/f,v=(hand.y-.5)*h/f
      const d=8/(c-v*s)
      return {x:u*d,y:10-d*(s+v*c),z:4}
    },
    kill(e){
      g.burst(e.x,e.size,e.z,e.color,17)
      number(e.x,2*e.size+1,e.z,'Bay màu!','#fff2bf',true)
    },
    dispose(){window.removeEventListener('resize',resize);fx.dispose()},
    clear:fx.reset
  }
}
