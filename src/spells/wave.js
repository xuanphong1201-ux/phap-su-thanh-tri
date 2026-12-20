import {T} from '../scene/common.js'

// One reusable strip shared by the bright edge, aura and receding echoes.
export function waveMesh(scene){
  const geometry=new T.BufferGeometry()
  const vertices=new T.BufferAttribute(new Float32Array(400*6),3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',vertices)
  const indices=[]
  for(let i=0;i<798;i+=2)indices.push(i,i+1,i+2,i+1,i+3,i+2)
  geometry.setIndex(indices)
  const meshes=[0xeaffff,0x28caff,0x35dcff,0x248aff,0x58cfff].map((color,k)=>{
    const mat=new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending,fog:false})
    mat.color.multiplyScalar(k?1.65:5)
    mat.forceSinglePass=true
    const mesh=new T.Mesh(geometry,mat)
    mesh.visible=mesh.frustumCulled=false
    scene.add(mesh)
    return mesh
  })
  let lastPath=null
  function hide(){for(const m of meshes)m.visible=false}
  function draw(p,detail){
    const path=p.path
    for(let k=0;k<meshes.length;k++){
      const m=meshes[k],lag=k<2?0:(k-1)*1.15
      if(k>=3&&detail<(k===3?.5:.75)||p.age*49<lag)continue
      m.visible=true
      m.position.z=p.z+lag
      if(k===1)m.position.y=.065*p.radius
      m.material.opacity=k===0?1:k===1?.36:.55/(k-1)
    }
    // Vertex pairs at the exact input samples, with a tangent-based normal.
    if(lastPath===path)return
    lastPath=path
    geometry.setDrawRange(0,6*(path.length-1))
    for(let j=0;j<path.length;j++){
      const a=path[j-1]||path[j],b=path[j+1]||path[j],v=path[j]
      const dx=b.x-a.x,dy=b.y-a.y,s=.14*p.radius/(Math.hypot(dx,dy)||1)
      vertices.setXYZ(2*j,v.x-dy*s,v.y+dx*s,0)
      vertices.setXYZ(2*j+1,v.x+dy*s,v.y-dx*s,0)
    }
    vertices.needsUpdate=true
  }
  return {hide,draw}
}
