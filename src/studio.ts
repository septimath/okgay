import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { batch, group } from './studioMesh'
import { buildTable } from './studioTable'
import { buildRig } from './studioRig'

function reflector(parent:T.Group,radius:number,height:number,ceiling:boolean) {
  const pane = new Reflector(new T.CircleGeometry(radius,128), {
    multisample:0, textureWidth:256, textureHeight:256, color:ceiling ? 0x9998a0 : 0xb5bdc5
  })
  pane.name = ceiling ? 'Потолочные панели' : 'Зеркало стола'
  pane.rotation.x = ceiling ? Math.PI/2 : -Math.PI/2
  pane.position.y = height
  // The avatar's head may be hidden on the primary camera's layer.
  pane.camera.layers.enable(1)
  parent.add(pane)
  return pane
}

export function createStudio(scene:T.Scene) {
  const root = group(scene)
  root.name = 'Съёмочный зал'
  const model = new T.Group()
  const {seats,seats3d} = buildTable(model,root)
  buildRig(model)
  batch(model,root)
  const mirror = reflector(root,1.026,.76,false)
  const ceiling = reflector(root,1.757,3.289,true)

  // Keep the light count constant when the studio mesh is culled from the street.
  const key = new T.PointLight(0xfff1db,8.1,3.76,2)
  const rim = new T.PointLight(0xb8d6ff,3.3,3.2,2)
  const fill = new T.PointLight(0xffb967,3.5,3.3,2)
  key.position.set(.28,2.55,.29)
  rim.position.set(-1.52,2.28,-1.29)
  fill.position.set(1.67,2.19,1.3)
  scene.add(key,rim,fill)

  let now = 0, quality = 1
  function schedule(pane:Reflector, opposite:Reflector, overhead:boolean){
    const original = pane.onBeforeRender
    let last = -Infinity
    pane.onBeforeRender = function(renderer,world,camera,geometry,material,drawGroup) {
      // Monitor, PMREM capture, and the other mirror never trigger extra passes.
      if (renderer.getRenderTarget() || camera.position.lengthSq()>40) return
      const hz = overhead ? [4,7,12,18][quality] : [9,17,28,45][quality]
      if(now>=last && now-last<1/hz) return
      if(overhead && camera.matrixWorld.elements[9] < -.65) return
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
  function update(time:number,level:number){
    now=time
    quality=level
    if(previous===level) return
    previous=level
    const w = [384,640,960,1280][level]
    mirror.getRenderTarget().setSize(w,Math.round(w*.625))
    ceiling.getRenderTarget().setSize(w/2,Math.round(w*.3125))
    resetTable()
    resetCeiling()
  }
  return {seats,seats3d,mirror,root,update}
}
