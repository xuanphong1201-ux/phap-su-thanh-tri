import {T} from '../scene/common.js'

// One opaque horizon, one luminous billboard and a reusable stream of star dust.
export function horizon(scene,camera){
  const root=new T.Group()
  scene.add(root)
  root.add(new T.Mesh(new T.SphereGeometry(1,36,24),new T.MeshBasicMaterial({color:0,fog:false})))
  const clock={value:0}
  const glow=new T.Mesh(new T.PlaneGeometry(7,7),new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      uniform float clock;
      void main(){
        float r=length(p);
        if(r<.97||r>3.5)discard;
        float d=abs(r-1.);
        float a=atan(p.y,p.x)+5.*log(r)-clock;
        float dust=.55+.25*sin(7.*a+sin(34.*r))+.2*cos(13.*a-17.*r);
        float streak=pow(.5+.5*cos(58.*r+sin(4.*a)+sin(9.*a)),4.);
        float halo=exp(-2.*d)*(dust+.6*streak);
        vec3 violet=vec3(.73,.18,1.8);
        vec3 hot=vec3(3.3,2.9,4.);
        vec3 col=hot*(exp(-18.*d)+.3*exp(-8.*d))+violet*halo;
        gl_FragColor=vec4(col,1.-smoothstep(2.5,3.5,r));
      }`
  }))
  root.add(glow)
  const rings=[1.03,1.17,1.45].map((r,j)=>{
    const ring=new T.Mesh(new T.RingGeometry(r-.05,r+.05,56),new T.MeshBasicMaterial({
      color:j?0xad68ff:0xffffff,transparent:true,opacity:[1,.68,.32][j],depthWrite:false,
      blending:T.AdditiveBlending,fog:false
    }))
    root.add(ring)
    return ring
  })
  const positions=new T.BufferAttribute(new Float32Array(240*3),3).setUsage(T.DynamicDrawUsage)
  const geo=new T.BufferGeometry().setAttribute('position',positions)
  const stars=new T.Points(geo,new T.PointsMaterial({color:0xead6ff,size:.095,transparent:true,
    blending:T.AdditiveBlending,depthWrite:false,fog:false}))
  stars.frustumCulled=false
  root.add(stars)
  return (g,time)=>{
    const h=g.hole
    root.visible=!!h
    if(!h)return
    root.position.set(h.x,h.y,h.z)
    root.quaternion.copy(camera.quaternion)
    root.scale.setScalar(h.size)
    const low=g.detail<.54||g.resolution==='low'
    glow.visible=!low
    clock.value=time*2
    for(const ring of rings)ring.visible=low
    const count=Math.floor(240*(low?.25:g.detail))
    geo.setDrawRange(0,count)
    for(let j=0;j<count;j++){
      const u=(j*.618+time*(.42+.03*(j%7)))%1
      const r=1+5*(1-u)**2,a=j*2.4+u*(3+u*5)
      positions.setXYZ(j,r*Math.cos(a),r*Math.sin(a),.28*r*Math.sin(7*j+u))
    }
    positions.needsUpdate=true
  }
}
