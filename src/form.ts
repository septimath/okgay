import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export const V=T.Vector3, pi=Math.PI
export function place<O extends T.Object3D>(parent:T.Object3D,o:O,x=0,y=0,z=0){
  o.position.set(x,y,z); parent.add(o);return o
}
export const group=(p:T.Object3D,x=0,y=0,z=0)=>place(p,new T.Group(),x,y,z)
export function mat(color:number,roughness=.62,metalness=0,extra:T.MeshStandardMaterialParameters={}){
  return new T.MeshStandardMaterial({color,roughness,metalness,...extra})
}
export const glow=(color:number)=>new T.MeshBasicMaterial({color})
const cache=new Map<string,T.BufferGeometry>()
function shape(id:string,make:()=>T.BufferGeometry){
  if(!cache.has(id)) cache.set(id,make())
  return cache.get(id)!
}
export function mesh(p:T.Object3D,g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){
  const o=place(p,new T.Mesh(g,m),x,y,z)
  o.castShadow=o.receiveShadow=true;return o
}
export function box(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=0){
  const o=mesh(p,r?shape([w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,2,r)):shape('cube',()=>new T.BoxGeometry()),m,x,y,z)
  if(!r)o.scale.set(w,h,d)
  return o
}
export function ball(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h=w,d=w){
  const o=mesh(p,shape('ball',()=>new T.SphereGeometry(1,18,12)),m,x,y,z)
  o.scale.set(w,h,d);return o
}
export function cyl(p:T.Object3D,m:T.Material,x:number,y:number,z:number,r:number,h:number,b=r,n=24){
  const o=mesh(p,shape('c'+[r,b,h,n].join(),()=>new T.CylinderGeometry(r,b,h,n)),m,x,y,z);return o
}
export function ring(p:T.Object3D,m:T.Material,x:number,y:number,z:number,r:number,th:number){
  return mesh(p,shape('t'+[r,th].join(),()=>new T.TorusGeometry(r,th,8,56)),m,x,y,z)
}
export function line(p:T.Object3D,m:T.Material,r:number,...xyz:number[][]){
  const points=xyz.map(([x,y,z])=>new V(x,y,z))
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(8,points.length*3),r,7),m,0,0,0)
}
// Bake rigid details into one local buffer per finish. Moving pivots stay separate.
export function bake(p:T.Group){
  p.updateWorldMatrix(true,true)
  const inv=p.matrixWorld.clone().invert()
  const by=new Map<T.Material,T.BufferGeometry[]>()
  p.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
    if(!by.has(o.material))by.set(o.material,[])
    by.get(o.material)!.push(g)
  })
  p.clear()
  by.forEach((list,m)=>{const o=mesh(p,mergeGeometries(list),m,0,0,0);o.castShadow=!m.transparent})
  return p
}
export function print(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void){
  const c=document.createElement('canvas');c.width=w;c.height=h
  draw(c.getContext('2d')!);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export const leather=mat(0x201c20,.69),steel=mat(0x85868a,.28,.8),gold=mat(0xbc8543,.27,.75),ink=mat(0x101218,.45,.3)
