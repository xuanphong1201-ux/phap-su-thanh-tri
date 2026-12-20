import {T,TAU,clamp,sin,cos,rand,textureCanvas,limitHighlights} from './common.js'

// Paint once in impact space. The red channel marks fractured earth,
// green is the broad halo and blue the tapering incandescent seam.
function fractureMap(){
  return textureCanvas(768,768,(ctx,w,h)=>{
    ctx.translate(w/2,h/2)
    ctx.fillStyle='#000'
    ctx.fillRect(-w/2,-h/2,w,h)
    ctx.lineCap='round'
    const segments=[]
    function crack(x,y,heading,count,step,width,branch){
      let a=heading
      for(let j=0;j<count;j++){
        a=.6*a+.4*heading+rand(-.67,.67)
        const d=step*rand(.5,1.5),u=x+d*cos(a),v=y+d*sin(a)
        segments.push([x,y,u,v,width*(1-.88*j/count)])
        x=u;y=v
        if(branch&&j%5===2)crack(x,y,heading+(j%2?1:-1)*rand(.58,1.32),8,10,width*.4,false)
      }
    }
    for(let i=0;i<16;i++)crack(0,0,(i+rand(-.28,.28))*TAU/16,21,rand(13,19),rand(4,9),true)
    for(const [scale,color] of [[5,'#003000'],[2.4,'#ff5600'],[1,'#ffffed']]){
      ctx.strokeStyle=color
      for(const [x,y,u,v,width] of segments){
        ctx.lineWidth=Math.max(.7,width*scale)
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
      }
    }
  },false)
}

export function createCrater(terrain,cover){
  const origin=new T.Vector4(),power={value:0},map=fractureMap()
  terrain.material.onBeforeCompile=shader=>{
    limitHighlights(shader)
    shader.uniforms.impactSite={value:origin}
    shader.uniforms.pressure=power
    shader.uniforms.fractures={value:map}
    shader.vertexShader='varying vec2 fieldXZ;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nfieldXZ=position.xz;')
    shader.fragmentShader=`
      varying vec2 fieldXZ;
      uniform vec4 impactSite;
      uniform float pressure;
      uniform sampler2D fractures;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(pressure>0.){
        vec2 q=(fieldXZ-impactSite.xy)*impactSite.z;
        float r=length(q),t=impactSite.w;
        float front=smoothstep(r,r+.15,t*3.6);
        float mask=pressure*front*(1.-smoothstep(.76,1.,r));
        vec3 crack=texture2D(fractures,.5+.5*q).rgb;
        outgoingLight*=(1.-mask*.64*(1.-r))*(1.-mask*.76*crack.r);
        float pulse=.9+.17*sin(5.*t-16.*r)+3.*exp(-2.8*t);
        outgoingLight+=mask*pulse*(vec3(.34,.02,1.)*crack.g+
                                   vec3(2.4,.94,4.3)*crack.b);
      }
      #include <opaque_fragment>`)
  }

  // Move real vertices and their small props in lockstep. Cache only
  // affected positions, and restore their exact heights on reset.
  let age=0,duration=0,lastNormal=0
  const buffers=[]
  function profile(x,z){
    const u=x-origin.x,v=z-origin.y,r=Math.hypot(u,v)*origin.z
    if(r>=1)return 0
    const rim=clamp(1-Math.abs(r-.71+.036*sin(4*u+v)*cos(3*v))/.19)
    const bowl=clamp(1-(r/.69)**2)
    return -.17*bowl*bowl/origin.z+rim*rim*(.34+.12*sin(7*u-3*v))
  }
  // Reuse compact buffers across impacts instead of allocating a record
  // for every vertex and ground prop on each meteor strike.
  const slots=[terrain.geometry.attributes.position,...Array.from(cover,m=>m.instanceMatrix)].map((attr,i)=>{
    const stride=i?16:3,count=attr.array.length/stride
    return {attr,stride,offset:i?12:0,indices:new Uint32Array(count),
      base:new Float32Array(count),delta:new Float32Array(count),length:0}
  })
  function collect(slot){
    const {attr,stride,offset,indices,base,delta}=slot,a=attr.array
    let n=0
    for(let k=offset;k<a.length;k+=stride){
      if(a[k+1]>2)continue
      const dy=profile(a[k],a[k+2])
      if(!dy)continue
      indices[n]=k+1;base[n]=a[k+1];delta[n++]=dy
    }
    slot.length=n
    if(n)buffers.push(slot)
  }
  function displace(value){
    if(value===power.value)return
    power.value=value
    for(const {attr,indices,base,delta,length} of buffers){
      for(let i=0;i<length;i++)attr.array[indices[i]]=base[i]+delta[i]*value
      attr.needsUpdate=true
    }
    if(!value||value===1||age-lastNormal>=.08){
      terrain.geometry.computeVertexNormals()
      lastNormal=age
    }
  }
  function clear(){
    displace(0)
    buffers.length=0
    lastNormal=age=duration=0
  }
  function impact({x,z,radius,duration:life}){
    clear()
    origin.set(x,z,1/radius,0)
    duration=life??5
    for(const slot of slots)collect(slot)
  }
  function update(dt){
    if(!duration)return
    age+=dt
    if(age>=duration){clear();return}
    origin.w=age
    const t=clamp(Math.min(age/.19,(duration-age)/1.2))
    displace(t*t*(3-2*t))
  }
  return {impact,update,clear,dispose:()=>map.dispose(),groundOffset:(x,z)=>power.value?profile(x,z)*power.value:0}
}
