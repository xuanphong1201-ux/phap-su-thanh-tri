// Shared primitive meshes, PBR materials and geometry caches from art preview v2.
async function loadThree(source){
  let timer
  try{
    return await Promise.race([
      import(source),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Three.js timeout')),6000)})
    ])
  }finally{clearTimeout(timer)}
}
export const T=await loadThree('three').catch(()=>loadThree('three-alt'))

const PI = Math.PI, TAU = 2 * PI, {sin,cos,pow} = Math;
const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const clamp = (x,lo=0,hi=1) => Math.max(lo,Math.min(hi,x));
const mix = (a,b,k) => a+(b-a)*k;
const approach = (a,b,rate,dt) => mix(a,b,1-Math.exp(-rate*dt));
let seed = 4917;
const rand = (lo=0,hi=1) => mix(lo,hi,((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296));
const pick = a => a[Math.floor(rand(0,a.length))];
const sides = [-1,1], Y = V(0,1,0);
export function setSeed(n){seed=n}
const swatches=new Map(),emissions=new Map();
function surface(c){
  if(c?.isMaterial)return c;
  if(!swatches.has(c))swatches.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}));
  return swatches.get(c);
}
function flat(c){
  if(!emissions.has(c))emissions.set(c,new T.MeshStandardMaterial({color:0,emissive:c,emissiveIntensity:5,roughness:1,fog:false}));
  return emissions.get(c);
}
function add(parent,obj,x=0,y=0,z=0){
  obj.position.set(x,y,z); parent.add(obj); return obj;
}
function group(parent,x=0,y=0,z=0){return add(parent,new T.Group(),x,y,z)}
function mesh(parent,geom,c,x=0,y=0,z=0){return add(parent,new T.Mesh(geom,surface(c)),x,y,z)}
const sphere = new T.SphereGeometry(1,22,15);
const bead = new T.SphereGeometry(1,14,10);
const geometry = new Map();
function shape(key,create){if(!geometry.has(key)) geometry.set(key,create());return geometry.get(key)}
function ball(parent,c,x,y,z,a,b=a,d=a){
  const m=mesh(parent,Math.max(a,b,d)<.135?bead:sphere,c,x,y,z);
  m.scale.set(a,b,d);return m;
}
// Keep the central face flat and use the outer rows for the rounded bevel.
export function roundedBox(w,h,d,r){
  const geo=new T.BoxGeometry(1,1,1,5,5,5)
  const {position,normal,uv}=geo.attributes
  const n=V(),p=V()
  const bevel=a=>Math.sign(a)*Math.max(0,Math.abs(a)-.10001)
  const side=(a,length,b)=>Math.sign(a)*(length/2-r)+b*r
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i)
    n.set(bevel(p.x),bevel(p.y),bevel(p.z)).normalize()
    const x=side(p.x,w,n.x),y=side(p.y,h,n.y),z=side(p.z,d,n.z)
    const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i)
    uv.setXY(i,.5+(nx?-nx*z/d:(nz||1)*x/w),.5+(ny?-ny*z/d:y/h))
    normal.setXYZ(i,n.x,n.y,n.z)
    position.setXYZ(i,x,y,z)
  }
  return geo
}
function stone(p,c,x,y,z,w,h,d,r){
  const geo=shape([w,h,d,r].join(','),()=>roundedBox(w,h,d,r));
  return mesh(p,geo,c,x,y,z);
}
function radial(stops) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d'), gradient=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [p,c] of stops) gradient.addColorStop(p,c);
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
}
const shadeMat = new T.MeshStandardMaterial({color:0x140e07,roughness:1,transparent:true,depthWrite:false,
  map:radial([[0,'#ffffffad'],[.48,'#ffffff76'],[.8,'#ffffff27'],[1,'#ffffff00']]),opacity:.57});
const quad = new T.PlaneGeometry(1,1);
function shadow(p,x,z,rx,rz,y=.055){
  const m=mesh(p,quad,shadeMat,x,y,z);
  m.rotation.x=-PI/2;m.scale.set(2*rx,2*rz,1);return m;
}
const haloTex = radial([[0,'#fff'],[.22,'#ffffffd0'],[.48,'#ffffff58'],[.8,'#ffffff14'],[1,'#ffffff00']]);
function halo(parent,c,size,x=0,y=0,z=0){
  const material=new T.MeshStandardMaterial({map:haloTex,color:0,emissive:c,roughness:1,
    blending:T.AdditiveBlending,depthWrite:false,fog:false,transparent:true});
  const aura=mesh(parent,quad,material,x,y,z);
  aura.scale.set(size,size,1);return aura;
}
function textureCanvas(width,height,draw,srgb=true){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  draw(canvas.getContext('2d'),width,height);
  const map=new T.CanvasTexture(canvas);
  if(srgb)map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.anisotropy=4;
  return map;
}
function indexed(positions,indices,uv,colors){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
const poseDummy=new T.Object3D();
const pebble=new T.OctahedronGeometry(1,0);
function limitHighlights(shader){
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
    'outgoingLight=min(outgoingLight,vec3(2.45));\n#include <opaque_fragment>');
}

export {
  PI, TAU, sin, cos, pow, V, clamp, mix, approach, rand, pick, sides, Y, surface, flat,
  add, group, mesh, sphere, bead, shape, ball, stone, radial, quad, shadow, halo, textureCanvas,
  indexed, poseDummy, pebble, limitHighlights
}

// Mark only bright emissive pixels for the HDR extraction pass.
export function bloomCore(material){
  const compile=material.onBeforeCompile
  const key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-spell'
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      #include <opaque_fragment>
      gl_FragColor.a+=smoothstep(1.,2.,max(max(totalEmissiveRadiance.r,totalEmissiveRadiance.g),totalEmissiveRadiance.b));`)
  }
}
