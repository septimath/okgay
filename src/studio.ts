import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { batch, group, mesh, paint } from './studioMesh'
import { buildTable } from './studioTable'
import {buildCrown} from './studioCrown'
import {buildCamera} from './studioCamera'
import { buildRig } from './studioRig'

function reflector(parent:T.Group,radius:number,height:number,ceiling:boolean) {
  const pane = new Reflector(new T.CircleGeometry(radius,128), {
    multisample:2, textureWidth:256, textureHeight:256, color:ceiling ? 0x9998a0 : 0x9398a0
  })
  pane.name = ceiling ? 'Потолочные панели' : 'Зеркало стола'
  pane.rotation.x = ceiling ? Math.PI/2 : -Math.PI/2
  pane.position.y = height
  // The avatar's head may be hidden on the primary camera's layer.
  pane.camera.layers.enable(1)
  parent.add(pane)
  return pane
}

function floor(model:T.Group){
  const wool=paint(1024,1024,c=>{
    const image=c.createImageData(1024,1024)
    let seed=52108
    for(let i=0;i<1024*1024;i++){
      const x=i%1024-512,y=Math.floor(i/1024)-512,r=Math.sqrt(x*x+y*y)
      const pile=.8+.2*((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
      const grain=1+.042*Math.cos(x*1.38+y*.21)+.021*Math.cos(y*.82-x*.19)
      const fringe=1-.3*T.MathUtils.smoothstep(r,413,504)
      const light=Math.exp(-((Math.abs(x)-304)**2+(Math.abs(y)-304)**2)*.000053)
      const value=pile*grain*fringe*(.87+.71*light)
      image.data.set([94*value,68*value,75*value,255],4*i)
    }
    c.putImageData(image,0,0)
  })
  const carpet=new T.MeshStandardMaterial({map:wool,bumpMap:wool,bumpScale:.012,roughness:.97})
  mesh(model,new T.CircleGeometry(3.31,144),carpet,[0,.002,0]).rotation.x=-Math.PI/2
}

export function createStudio(scene:T.Scene) {
  const root = group(scene)
  root.name = 'Съёмочный зал'
  const model = new T.Group()
  const {seats,seats3d,top} = buildTable(model,root)
  floor(model)
  buildRig(model)
  buildCamera(model)
  batch(model,root)
  const mirror = reflector(root,1.026,.76,false)
  const ceiling = reflector(root,1.757,3.289,true)

  // Keep the light count constant when the studio mesh is culled from the street.
  const key = new T.SpotLight(0xffe7ce,7.8,4.03,.862,.67,2)
  key.castShadow=true;key.shadow.autoUpdate=false;key.shadow.needsUpdate=true;key.shadow.mapSize.set(1024,1024)
  key.shadow.camera.near=.44;key.shadow.camera.far=4.03
  key.shadow.bias=-.00013;key.shadow.normalBias=.002;key.shadow.radius=2.2
  key.shadow.camera.layers.enable(1)
  key.target.position.set(0,.63,0); scene.add(key.target)
  for(const seat of seats3d)seat.traverse(o=>{if(o instanceof T.Mesh&&!o.material.transparent)o.castShadow=true})
  root.traverse(o=>{if(o instanceof T.Mesh&&o.material.isMeshStandardMaterial&&!o.material.transparent)o.castShadow=true})
  // The lighting bridge carries its own key. Keep its casing out of the key's shadow map.
  const rig=new T.Group()
  buildCrown(rig)
  batch(rig,root)
  const rim = new T.PointLight(0xc3d4ff,6.7,3.73,2)
  const fill = new T.PointLight(0xffb875,7.3,3.84,2)
  key.position.set(.56,2.85,-.36)
  rim.position.set(-1.72,2.53,-1.46)
  fill.position.set(1.8,2.35,1.51)
  const back=new T.PointLight(0xffb168,5.65,3.47,2)
  back.position.set(1.88,1.96,-1.85)
  const edge=new T.PointLight(0xffcd9c,4.8,3.1,2)
  edge.position.set(-2,1.92,1.7)
  scene.add(key,rim,fill,back,edge)

  let now = 0, quality = 1, active=false
  function schedule(pane:Reflector, opposite:Reflector, overhead:boolean){
    const original = pane.onBeforeRender
    let last = -Infinity, fov=0
    const pose=new T.Matrix4()
    pane.onBeforeRender = function(renderer,world,camera,geometry,material,drawGroup) {
      // Monitor, PMREM capture, and the other mirror never trigger extra passes.
      if ((renderer.getRenderTarget()&&renderer.getRenderTarget()!.texture.name!=='PlayerHDR') || camera.position.lengthSq()>40) return
      const still=!active&&camera.matrixWorld.equals(pose)&&camera.projectionMatrix.elements[5]===fov
      const hz = still ? (overhead?1:4) : overhead ? [4,7,12,18][quality] : [14,30,45,60][quality]
      if(now>=last && now-last<1/hz) return
      if(overhead && camera.matrixWorld.elements[9] > .22) return
      pose.copy(camera.matrixWorld);fov=camera.projectionMatrix.elements[5]
      last=now
      const wasVisible = opposite.visible
      opposite.visible=false
      try {
        original.call(this,renderer,world,camera,geometry,material,drawGroup)
      } finally {
        opposite.visible=wasVisible
      }
    }
    return () => { last = -Infinity }
  }
  const resetTable=schedule(mirror,ceiling,false)
  const resetCeiling=schedule(ceiling,mirror,true)
  let previous = -1
  function update(time:number,level:number,moving:boolean){
    active=moving||top.running
    key.shadow.needsUpdate ||= root.visible
    now=time
    top.update(now)
    quality=level
    if(previous===level) return
    previous=level
    const w = [512,960,1536,2048][level]
    mirror.getRenderTarget().samples=level>1?2:0
    ceiling.getRenderTarget().samples=0
    mirror.getRenderTarget().setSize(w,Math.round(w*.625))
    ceiling.getRenderTarget().setSize(w/2,Math.round(w*.3125))
    resetTable()
    resetCeiling()
  }
  return {seats,seats3d,mirror,root,update,top}
}
