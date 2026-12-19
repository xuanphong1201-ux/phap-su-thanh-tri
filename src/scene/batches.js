import {T} from './common.js'
import {scenery} from './siege.js'
export function createSiege(scene){
  const solid=new T.MeshStandardMaterial({roughness:.78}),glow=new T.MeshBasicMaterial()
  const dummy=new T.Object3D(),color=new T.Color()
  const box=new T.BoxGeometry(),cone=new T.ConeGeometry(.5,1,10)
  const batches=[box,new T.SphereGeometry(.5,10,8),cone,box,cone].map((geometry,i)=>{
    const mesh=new T.InstancedMesh(geometry,i>2?glow:solid,640)
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
    return mesh
  })
  const lights=[-1,1].map(s=>{
    const light=new T.PointLight(0xff7928,0,6)
    light.position.set(s*2,5.4,-3.4)
    scene.add(light)
    return light
  })
  function put(k,c,x,y,z,w,h,l,rz=0,rx=0){
    const mesh=batches[k]
    if(mesh.count>=640)return
    dummy.position.set(x,y,z)
    dummy.scale.set(w,h,l)
    dummy.rotation.set(rx,0,rz)
    dummy.updateMatrix()
    mesh.setMatrixAt(mesh.count,dummy.matrix)
    mesh.setColorAt(mesh.count++,color.set(c).multiplyScalar(k>2?3:1))
  }
  return (g,time)=>{
    for(const light of lights)light.intensity=g.day===3?9+Math.sin(time*17):0
    for(const m of batches)m.count=0
    scenery(g,time,put)
    for(const m of batches){
      m.visible=m.count>0
      if(m.visible)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
    }
  }
}
