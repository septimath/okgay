/// <reference types="vite/client" />
import * as T from 'three'
import bark from './textures/bark.webp?inline'
import snow from './textures/snow.webp?inline'
import seat from './textures/seat.webp?inline'
import fabric from './textures/fabric.webp?inline'
import stucco from './textures/stucco.webp?inline'

const atlas={bark,snow,seat,fabric,stucco}
type Key=keyof typeof atlas
type Surface={map:T.DataTexture,roughnessMap:T.DataTexture,normalMap:T.DataTexture}
const maps=new Map<Key,Surface>()
export function surface(k:Key){return maps.get(k)!}

// Convert the source's luminance to a small displacement field. Use local
// derivatives for tangent-space normals, not the color texture as a normal.
export async function loadSurfaces(){
  await Promise.all((Object.keys(atlas) as Key[]).map(async k=>{
    const image=new Image()
    image.src=atlas[k]
    await image.decode()
    const n=image.width
    const c=document.createElement('canvas')
    c.width=c.height=n
    const ctx=c.getContext('2d')!
    ctx.drawImage(image,0,0)
    const source=ctx.getImageData(0,0,n,n).data
    const [mid,variation,relief]={
      bark:[99,1.34,1.24],snow:[222,1.52,.64],stucco:[237,2,.67],seat:[34,4.2,.86],fabric:[6,12,.73]
    }[k]
    const tone=new Float32Array(n*n)
    const normal=new Uint8Array(source.length),rgb=new Uint8Array(source.length),rough=new Uint8Array(source.length)
    const clamp=(x:number)=>Math.min(255,Math.max(0,x))
    for(let i=0;i<n*n;i++){
      const j=i*4
      const l=.22*source[j]+.7*source[j+1]+.08*source[j+2]
      const col=variation*(l-mid)
      tone[i]=col/88
      for(let a=0;a<3;a++)rgb[j+a]=clamp((k==='bark'?187:231)+col+(source[j+a]-l)*.28)
      rough[j+1]=clamp(229-col*.66)
      rough[j+3]=rgb[j+3]=255
    }
    for(let i=0;i<n*n;i++){
      const x=i%n,y=i-x
      const du=(tone[y+(x+n-1)%n]-tone[y+(x+1)%n])*relief
      const dv=(tone[(i+n)%tone.length]-tone[(i+tone.length-n)%tone.length])*relief
      const length=127/Math.hypot(du,dv,1)
      normal[i*4]=128+du*length;normal[i*4+1]=128+dv*length;normal[i*4+2]=128+length;normal[i*4+3]=255
    }
    function create(data:Uint8Array,srgb=false){
      const map=new T.DataTexture(data,n,n)
      map.wrapS=map.wrapT=T.MirroredRepeatWrapping
      map.generateMipmaps=map.flipY=true
      if(srgb)map.colorSpace=T.SRGBColorSpace
      map.anisotropy=4;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
      map.needsUpdate=true
      return map
    }
    maps.set(k,{map:create(rgb,true),roughnessMap:create(rough),normalMap:create(normal)})
  }))
}
