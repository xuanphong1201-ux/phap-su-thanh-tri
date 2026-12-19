import {T} from './common.js'
import {landscape} from './biomes.js'

export function terrain(scene,land){
  const cache=new Map()
  const box=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,12,8),peak=new T.ConeGeometry(.5,1,9)
  const solid=new T.MeshStandardMaterial({roughness:.86}),glow=new T.MeshBasicMaterial()
  function build(id){
    const root=new T.Group(),rows=landscape(id),dummy=new T.Object3D(),color=new T.Color()
    ;[box,ball,peak,box,peak,ball].forEach((geometry,k)=>{
      const parts=rows.filter(row=>row[0]===k)
      if(!parts.length)return
      const batch=new T.InstancedMesh(geometry,k<3?solid:glow,parts.length)
      parts.forEach(([,c,x,y,z,w,h,l,r=0],j)=>{
        dummy.position.set(x,y,z);dummy.scale.set(w,h,l);dummy.rotation.z=r
        dummy.updateMatrix()
        batch.setMatrixAt(j,dummy.matrix)
        batch.setColorAt(j,color.set(c).multiplyScalar(k<3?1:2.5))
      })
      batch.receiveShadow=true
      root.add(batch)
    })
    cache.set(id,root);scene.add(root)
  }
  return id=>{
    land.visible=!id
    if(id&&!cache.has(id))build(id)
    for(const [key,obj] of cache)obj.visible=id===key
  }
}
