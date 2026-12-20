import { T } from './common.js'
import {meteorPosition} from '../spells/rune-stack.js'

// Keep the existing renderer usable if the optional CDN add-ons fail to load.
const [smaaModule,fxaaModule]=await Promise.all([
  import('three/addons/postprocessing/SMAAPass.js').catch(()=>null),
  import('three/addons/shaders/FXAAShader.js').catch(()=>null)
])

export function createPipeline(renderer,scene,camera,handsScene,handCamera) {
  // All render targets stay linear until the last pass. The world depth is sampled
  // before clearing for the independent first-person lens.
  const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
  const pixelType=hdr?T.HalfFloatType:T.UnsignedByteType;
  const world=new T.WebGLRenderTarget(2,2,{type:pixelType})
  world.depthTexture=new T.DepthTexture(2,2)
  const combined=new T.WebGLRenderTarget(2,2,{type:pixelType})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2))
  quad.frustumCulled=false
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  function pass(material,target){
    renderer.setRenderTarget(target)
    quad.material=material
    renderer.render(quad,ortho)
  }
  const fullscreen=`varying vec2 uv0;
    void main(){uv0=uv; gl_Position=vec4(position.xy,0.,1.);}`;
  function screenMaterial(uniforms,fragmentShader){
    return new T.ShaderMaterial({uniforms,vertexShader:fullscreen,fragmentShader:'varying vec2 uv0;\n'+fragmentShader,depthTest:false,depthWrite:false});
  }
  const invSize=new T.Vector2(),lens=new T.Vector2();
  const occlusionRT=new T.WebGLRenderTarget(2,2,{depthBuffer:false});
  const aoQuad=screenMaterial({zMap:{value:null},lens:{value:lens},texel:{value:invSize}},`
    uniform sampler2D zMap;
    uniform vec2 lens,texel;
    vec3 positionAt(vec2 uv) {
      float d=textureLod(zMap,uv,0.).r;
      float distanceZ=(.24*185.)/(185.-d*(185.-.24));
      return vec3((2.*uv-1.)*lens,-1.)*distanceZ;
    }
    void main(){
      vec3 p=positionAt(uv0);
      vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
      if(p.z < -39.) {gl_FragColor=vec4(1.);return;}
      float angle=6.28318*fract(52.982*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
      vec2 dir=vec2(cos(angle),sin(angle));
      float radius=clamp(-.032*p.z,.11,.68);
      vec2 reach=-.5*radius/(lens*p.z);
      float ao=0.;
      for(int i=0;i<10;i++){
        vec3 v=positionAt(uv0+dir*(reach*(float(i)+.75)*.1+texel))-p;
        float len=length(v);
        ao+=max(dot(normal,v)/(len+.0001)-.14,0.)*(1.-smoothstep(.0,radius,len));
        dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
      }
      gl_FragColor=vec4(vec3(1.-min(.48,ao*.27)),1.);
    }`);
  // Warp only the world behind the pinky sigil. Hands and UI stay sharp.
  const vortex=new T.Vector4(0,0,1,-1),center=new T.Vector3()
  const flame=new T.Vector4()
  const sao=screenMaterial({lens:{value:new T.Vector3()},dusk:{value:false},flame:{value:flame},tDiffuse:{value:null},useAO:{value:true},mask:{value:occlusionRT.texture},texel:{value:invSize},vortex:{value:vortex}},`
    uniform bool dusk;
    uniform bool useAO;uniform sampler2D tDiffuse,mask;
    uniform vec2 texel;
    uniform vec4 vortex,flame;uniform vec3 lens;
    void main(){
      vec2 at=uv0;
      if(lens.z>0.){
        vec2 metric=vec2(vortex.z,1.);
        vec2 q=(at-lens.xy)*metric;
        float r=length(q)/lens.z;
        float f=smoothstep(1.04,1.65,r)*(1.-smoothstep(1.65,3.6,r));
        at+=f*(.18*q+.16*vec2(-q.y,q.x))/metric;
      }
      if(vortex.w>=0.){
        vec2 metric=vec2(vortex.z,1.);
        vec2 q=(uv0-vortex.xy)*metric;
        float r=length(q);
        float pull=1.-smoothstep(.018,.211,r);
        float twist=pull*(.32+.08*cos(61.*r-vortex.w));
        at+=(-.28*pull*q+vec2(-q.y,q.x)*twist)/metric;
      }
      if(flame.z>0.){
        vec2 p=(at-flame.xy)*vec2(vortex.z,1.)/flame.z;
        float halo=1.-smoothstep(.22,1.,length(p));
        at.x+=.0028*halo*sin(27.*p.y+flame.w+2.*sin(13.*p.x-flame.w*.36));
      }
      vec2 d=1.45*texel;
      float occ=useAO?(texture2D(mask,at+d).r+texture2D(mask,at-d).r+
        texture2D(mask,at+vec2(d.x,-d.y)).r+texture2D(mask,at-vec2(d.x,-d.y)).r)*.25:1.;
      vec4 surface=texture2D(tDiffuse,at);
      vec3 color=surface.rgb*occ;
      if(dusk){
        float sky=smoothstep(.48,.94,uv0.y);
        vec3 graded=color*mix(vec3(.97,.78,.94),vec3(.81,.50,.88),sky)
          +vec3(.037,.009,.064)+sky*vec3(.095,.017,.078);
        color=mix(graded,color,smoothstep(1.,1.45,surface.a));
      }
      gl_FragColor=vec4(color,surface.a);
    }`);
  aoQuad.uniforms.zMap.value=world.depthTexture
  sao.uniforms.tDiffuse.value=world.texture

  // Extract each 2x2 footprint before blurring at half resolution. Only bright HDR
  // emission can enter the bloom buffer. The sky and daylight stay below it.
  const bloomTargets=Array.from({length:2},()=>new T.WebGLRenderTarget(2,2,{type:pixelType,depthBuffer:false}));
  const brightQuad=screenMaterial({source:{value:null},texel:{value:invSize}},`
    uniform sampler2D source;
    uniform vec2 texel;
    vec3 bright(vec2 uv){
      // Additive sprites accumulate alpha above one in the HDR buffer.
      // Opaque spell cores write the same marker explicitly.
      vec4 sampleColor=texture2D(source,uv);
      vec3 c=sampleColor.rgb*smoothstep(1.001,1.16,sampleColor.a);
      float m=max(max(c.r,c.g),c.b);
      return min(c,vec3(9.))*smoothstep(1.8,3.6,m);
    }
    void main(){
      vec2 d=texel*.5;
      gl_FragColor=vec4((bright(uv0-d)+bright(uv0+d)+bright(uv0+vec2(d.x,-d.y))+bright(uv0-vec2(d.x,-d.y)))*.25,1.);
    }`);
  const blurQuad=screenMaterial({source:{value:null},stepUV:{value:new T.Vector2()}},`
    uniform sampler2D source;
    uniform vec2 stepUV;
    void main(){
      vec2 a=stepUV*1.3846,b=stepUV*3.2308;
      gl_FragColor=texture2D(source,uv0)*.22703+
        (texture2D(source,uv0-a)+texture2D(source,uv0+a))*.316216+
        (texture2D(source,uv0-b)+texture2D(source,uv0+b))*.07027;
    }`);
  const finish=screenMaterial({
    bloomStrength:{value:0},toneMappingExposure:{value:renderer.toneMappingExposure},
    heat:{value:-1},tDiffuse:{value:null},bloom:{value:bloomTargets[0].texture}
  },`
    uniform float heat,bloomStrength;
    uniform sampler2D tDiffuse,bloom;
    #include <tonemapping_pars_fragment>
    void main(){
      vec2 offset=vec2(0.);
      if(heat>=0.)offset.x=.0019*sin(uv0.y*235.+heat*4.+sin(uv0.x*29.+heat))*smoothstep(.22,.55,uv0.y);
      vec3 c=texture2D(tDiffuse,uv0+offset).rgb;

      vec2 q=uv0-.5;
      if(bloomStrength>0.)c+=texture2D(bloom,uv0).rgb*bloomStrength;
      c*=1.-.25*smoothstep(.062,.49,dot(q,q));
      // AA sees display colors. Offscreen targets bypass renderer tone mapping.
      c=ACESFilmicToneMapping(c);
      gl_FragColor=vec4(mix(1.055*pow(c,vec3(1./2.4))-.055,12.92*c,lessThanEqual(c,vec3(.0031308))),1.);
      gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
    }`);
  finish.toneMapped=false
  const display=new T.WebGLRenderTarget(2,2,{depthBuffer:false})
  const fxaa=fxaaModule&&new T.ShaderMaterial({...fxaaModule.FXAAShader,depthTest:false,depthWrite:false,toneMapped:false})
  if(fxaa){
    fxaa.uniforms.tDiffuse.value=display.texture
    fxaa.uniforms.resolution.value=invSize
  }
  const gl=renderer.getContext()
  const samples=renderer.capabilities.isWebGL2&&renderer.capabilities.maxSamples>=4&&
    gl.getInternalformatParameter(gl.RENDERBUFFER,hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES)?.includes(4)?4:0
  let smaa,aa
  function quality(n,mode){
    level=n
    sao.uniforms.useAO.value=n<2
    if(aa===mode)return
    aa=mode
    const count=mode==='smaa'?samples:0
    for(const rt of [world,combined]){
      if(rt.samples!==count){rt.dispose();rt.samples=count}
    }
    scene.traverse(o=>{
      if(o.material?.alphaTest>0){
        o.material.alphaToCoverage=count>0
        o.material.needsUpdate=true
      }
    })
    if(mode==='smaa'&&smaaModule){
      smaa=new smaaModule.SMAAPass(2,2)
      smaa.renderToScreen=true
    }else{
      smaa?.dispose()
      smaa=null
    }
    if(mode==='off')display.dispose()
  }
  brightQuad.uniforms.source.value=combined.texture
  finish.uniforms.tDiffuse.value=combined.texture
  let level=0
  function render(sigil,heat,shots,time,dusk,hole){
    const lens=sao.uniforms.lens.value
    lens.z=0
    if(hole&&level<3){
      center.copy(hole).project(camera)
      lens.set(.5+.5*center.x,.5+.5*center.y,.5*hole.size*camera.projectionMatrix.elements[5]/-hole.z)
    }
    sao.uniforms.dusk.value=dusk
    flame.z=0
    vortex.z=camera.aspect
    if(level<3)for(const p of shots){
      if(p.i!==0&&p.i!==4&&p.i!==6&&p.i!==14)continue
      if(p.i===4)meteorPosition(p,camera.fov,center)
      else center.copy(p)
      center.project(camera)
      if(Math.abs(center.z)>1)continue
      const r=Math.min(.27,(p.i===4?4:p.i===14?2.4:1.1)/Math.max(1,p.i===4?-p.point.z:-p.z))
      if(r>flame.z)flame.set(.5+.5*center.x,.5+.5*center.y,r,time*12)
    }
    finish.uniforms.heat.value=heat
    if(sigil){
      sigil.getWorldPosition(center).project(handCamera)
      vortex.set(.5+.5*center.x,.5+.5*center.y,handCamera.aspect,performance.now()*.008)
    }else vortex.w=-1
    renderer.setRenderTarget(world)
    renderer.render(scene,camera)
    if(level<2)pass(aoQuad,occlusionRT)
    pass(sao,combined)
    renderer.autoClear=false
    renderer.clearDepth()
    renderer.render(handsScene,handCamera)
    renderer.autoClear=true
    // Byte targets cannot preserve the HDR spell marker. Skip extraction
    // and both blurs there and on the bottom two automatic quality tiers.
    const enabled=hdr&&level<3
    finish.uniforms.bloomStrength.value=enabled ? .32 : 0
    if(enabled)bloom()
    if(aa==='off'||(!smaa&&!fxaa))return pass(finish,null)
    pass(finish,display)
    if(smaa)smaa.render(renderer,null,display)
    else pass(fxaa,null)
  }
  function bloom(){
    const [a,b]=bloomTargets
    pass(brightQuad,a)
    const u=blurQuad.uniforms
    for(let i=0;i<(level?1:2);i++){
      const radius=(i?2.15:1)*2
      u.source.value=a.texture;u.stepUV.value.set(radius/a.width,0)
      pass(blurQuad,b)
      u.source.value=b.texture;u.stepUV.value.set(0,radius/a.height)
      pass(blurQuad,a)
    }
  }
  function resizePipeline(){
    const size=renderer.getDrawingBufferSize(new T.Vector2());
    world.setSize(size.x,size.y)
    combined.setSize(size.x,size.y)
    invSize.set(1/size.x,1/size.y);
    lens.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
    for(const rt of bloomTargets)rt.setSize(Math.ceil(size.x/2),Math.ceil(size.y/2))
    for(const rt of [occlusionRT,display,smaa])rt?.setSize(size.x,size.y)
  }
  return {resize:resizePipeline,render,quality,
    dispose(){
      smaa?.dispose();fxaa?.dispose()
      for(const obj of [display,world,combined,occlusionRT,...bloomTargets,quad.geometry,aoQuad,sao,brightQuad,blurQuad,finish])obj.dispose()
    }}
}
