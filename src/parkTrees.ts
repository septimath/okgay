import * as T from 'three'
import { materialMaps, pathEdge, randomSource } from './parkGround'

const V=T.Vector3,C=T.Color
const {max,cos,sin,PI,abs,hypot}=Math
const TAU=2*PI
const up=new V(0,1,0)
export type Height=(x:number,z:number)=>number
export type Tree={x:number,z:number,r:number,h:number,lean:number,az:number}

// Round stems and sub-branches are packed per material instead of creating a mesh for every twig.
export class Bundle{
  vertices:number[]=[]
  normals:number[]=[]
  uvs:number[]=[]
  colors:number[]=[]
  indices:number[]=[]
  vertex(p:T.Vector3,n:T.Vector3,c:T.Color,u:number,v:number){
    this.vertices.push(p.x,p.y,p.z)
    this.normals.push(n.x,n.y,n.z)
    this.colors.push(c.r,c.g,c.b)
    this.uvs.push(u,v)
  }
  pipe(a:T.Vector3,b:T.Vector3,r:number,rr:number,c:T.Color,count=6,offset=0){
    const k=this.vertices.length/3
    const length=a.distanceTo(b), t=b.clone().sub(a).normalize()
    const u=abs(t.y)>.88 ? new V(1,0,0) : new V(0,1,0)
    u.addScaledVector(t,-u.dot(t)).normalize()
    const v=t.clone().cross(u)
    for(let i=0;i<=count;i++){
      const phi=TAU*i/count
      const dir=u.clone().multiplyScalar(cos(phi)).addScaledVector(v,sin(phi))
      const normal=dir.clone().addScaledVector(t,(r-rr)/length).normalize()
      const s=i/count*max(1,Math.round(r*5))
      this.vertex(a.clone().addScaledVector(dir,r),normal,c,s,offset)
      this.vertex(b.clone().addScaledVector(dir,rr),normal,c,s,offset+length*.68)
      const j=k+2*i
      if(i<count)this.indices.push(j,j+2,j+1,j+2,j+3,j+1)
    }
  }
  // Closed faceted mounds accumulated along ploughed edges.
  mound(p:T.Vector3,r:number,h:number,c:T.Color){
    const k=this.vertices.length/3
    this.vertex(p.clone().addScaledVector(up,h),up,c,.5,.5)
    for(let i=0;i<6;i++){
      const a=i*TAU/6, dir=new V(sin(a),0,cos(a))
      this.vertex(p.clone().addScaledVector(dir,r*.7).addScaledVector(up,h*.45),
        dir.clone().addScaledVector(up,1.58).normalize(),c,sin(a),cos(a))
      this.vertex(p.clone().addScaledVector(dir,r).addScaledVector(up,-h*.55),dir.clone().addScaledVector(up,.75).normalize(),c,0,0)
      const m=k+1+2*i,n=k+1+2*((i+1)%6)
      this.indices.push(k,m,n,m,m+1,n,n,m+1,n+1)
    }
  }
  mesh(mat:T.Material,parent:T.Group,name:string,cast=false,receive=false){
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
    geom.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
    geom.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    geom.setAttribute('uv',new T.Float32BufferAttribute(this.uvs,2))
    geom.setIndex(this.indices)
    const obj=new T.Mesh(geom,mat)
    obj.name=name
    obj.castShadow=cast
    obj.receiveShadow=receive
    parent.add(obj)
    return obj
  }
}

export function trees(){
  const rng=randomSource(45771)
  const all:Tree[]=[]
  function tree(x:number,z:number,r:number,h:number,lean:number,az:number){
    all.push({x,z,r,h,lean,az})
  }
  tree(-6.72,13.72,.34,15,.042,.12)
  tree(.57,13.0,.414,16.8,.086,2.04)
  tree(-6.47,5.16,.29,15,.056,1.07)
  tree(4.7,4.0,.3,17,.066,3.79)
  tree(5.7,3.1,.14,12,.112,5)
  tree(-5.14,-2.1,.32,17,.024,3.08)
  tree(5.45,-4.2,.19,13,.052,6.05)
  tree(-4.3,-6.08,.17,11,.045,.48)
  tree(-3.14,-6.7,.11,12,.04,1.92)
  for(let i=0;i<560;i++){
    const x=rng()*68-34,z=rng()*88-44
    const dist=hypot(x,z)
    if(dist<10.55 || pathEdge(x,z)<.78 || (z>3&&z<20&&abs(x+.19*z)<2.9))continue
    if(all.some(a=>hypot(x-a.x,z-a.z)<(dist<22?2.9:3.8)))continue
    const r=.095+.265*rng()**1.35
    tree(x,z,r,8.2+r*18+rng()*3,(rng()-.5)*.204,rng()*TAU)
    if(all.length>=182)break
  }
  return all
}

// Alpha-cutout brush for distal sprays. It is drawn once; the branch roots stay attached in wind.
function sprayMap(){
  const rng=randomSource(887)
  const c=document.createElement('canvas')
  c.width=c.height=1024
  const ctx=c.getContext('2d')!
  ctx.lineCap='round'
  ctx.strokeStyle='#ffffff'
  function stroke(x:number,y:number,angle:number,len:number,width:number,n:number){
    for(let j=0;j<3;j++){
      const a=x,b=y
      angle+=(rng()-.5)*.44
      x+=sin(angle)*len/3
      y-=cos(angle)*len/3
      ctx.lineWidth=max(1.25,width*(1-j*.19))
      ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(x,y);ctx.stroke()
      if(n>0&&(j>0||n>3))stroke(x,y,angle*.84+(rng()<.5?-1:1)*(.29+.57*rng()),len*(.44+.24*rng()),width*.58,n-1)
    }
  }
  stroke(512,1023,.09,342,13,5)
  stroke(512,1023,-.56,230,9,5)
  stroke(512,1023,.48,262,8,5)
  const map=new T.CanvasTexture(c)
  map.anisotropy=2
  return map
}
export function createTrees(parent:T.Group,forest:Tree[],height:Height){
  const bark=new Bundle(), cap=new Bundle(), twigs=new Bundle(), far=new Bundle()
  const rng=randomSource(33125)
  const frost=new C(0xe8eef5), nearBrown=new C(0x74665e), distant=new C(0x574e4a)
  const heading=(a:number,y:number)=>new V(sin(a),y,cos(a)).normalize()
  function spray(batch:Bundle,p:T.Vector3,dir:T.Vector3,len:number,angle:number,c:T.Color){
    const side=new V(cos(angle),0,-sin(angle))
    side.addScaledVector(dir,-side.dot(dir)).normalize()
    const n=side.clone().cross(dir).normalize()
    const k=batch.vertices.length/3
    for(let i=0;i<4;i++){
      const a=i%2,b=i>>1
      batch.vertex(p.clone().addScaledVector(side,(a-.5)*len).addScaledVector(dir,b*len),n,c,a,b)
    }
    batch.indices.push(k,k+1,k+2,k+1,k+3,k+2)
  }
  function branch(start:T.Vector3,axis:T.Vector3,len:number,r:number,depth:number,c:T.Color,detail:number){
    const steps=detail>0?3:2
    let p=start,dir=axis
    for(let i=0;i<steps;i++){
      const a=r*(1-.7*i/steps),b=r*(1-.7*(i+1)/steps)
      dir=dir.clone().add(heading(TAU*rng(),rng()*.9).multiplyScalar(.24)).normalize()
      const q=p.clone().addScaledVector(dir,len/steps)
      const n=detail===2&&a>.065?7:a>.037?5:3
      bark.pipe(p.clone().addScaledVector(dir,-a*.79),q.clone().addScaledVector(dir,b*.63),a,b,c,n)
      if(detail&&abs(dir.y)<.65&&b>.019&&rng()<.86){
        cap.pipe(p.clone().addScaledVector(up,a*.84),q.clone().addScaledVector(up,b*.89),a*.64,b*.51,frost,5)
      }
      if(depth>0&&(i>0||detail===2)){
        const fork=dir.clone().addScaledVector(heading(TAU*rng(),rng()-.35),.7+rng()*.67).normalize()
        branch(q,fork,len*(.42+.25*rng()),a*.53,depth-1,c,detail)
      }else if(depth===0&&i===steps-1){
        const d=dir.clone().addScaledVector(up,.27).normalize()
        const a=rng()*PI
        const size=(1.12+rng())*(detail===0?1.78:1.24)
        spray(twigs,q,d,size,a,distant)
        if(detail>0)spray(twigs,q,d,size*.87,a+1.48,distant)
      }
      p=q
    }
  }

  for(const tree of forest){
    const {x,z,r,h,lean,az}=tree
    const dist=hypot(x,z), detail=dist<17?2:dist<28?1:0
    const segments=detail===2?13:detail?9:6
    const trunkColor=nearBrown.clone().multiplyScalar(.58+.88*rng())
    const base=new V(x,height(x,z)-.1,z)
    let p=base
    const heading0=new V(sin(az),0,cos(az))
    const at=(u:number)=>base.clone().addScaledVector(up,h*u)
      .addScaledVector(heading0,h*(lean*u+.018*sin(u*6)*u))
      .add(new V(.12*u*cos(az+u*12),0,.15*u*sin(az+u*14)))
    const rises=detail?[0,.024,.081,.19,.29,.39,.49,.6,.68,.76,.84,.92,1]:[0,.06,.25,.42,.62,.8,1]
    let a=r*1.39
    for(let j=1;j<rises.length;j++){
      const u=rises[j],q=at(u),b=r*(1.03-.993*u**1.6)
      const v=q.clone().sub(p).normalize()
      bark.pipe(p.clone().addScaledVector(v,-a*.18),q.clone().addScaledVector(v,b*.17),
        a,b,trunkColor,j<5?segments:6,(p.y+.1)*.68)
      if(u>.26&&u<.95){
        const az0=az+j*2.4+rng()*.65
        const axis=heading(az0,.27+rng()*1.14)
        const len=h*(.108+.14*rng())*(1.4-.76*u)
        branch(q,axis,len,b*.59,detail,trunkColor,detail)
      }
      a=b;p=q
    }
    if(detail){
      for(let j=0;j<5;j++){
        const dir=heading(j*TAU/5+rng()*.43,0)
        const root=base.clone().addScaledVector(dir,r*(1.81+1.27*rng()))
        root.y=height(root.x,root.z)-.022
        bark.pipe(root,base.clone().addScaledVector(up,.4),.022,r*.71,trunkColor,7)
        cap.mound(root.clone().lerp(base,.24),r*(.63+.38*rng()),.179,frost)
      }
    }
    if(x===.57 || x===-6.72){
      // Low, asymmetric foreground forks: leave an opening below them towards the cupola.
      const q=at((3.18+(x>0?.26:.79))/h)
      branch(q,new V(x>0?-.88:.8,.42,-.23).normalize(),3.92,r*.42,2,trunkColor,2)
    }
    spray(twigs,p,up,2.38,az,distant)
  }
  for(let j=0;j<920;j++){
    const az=rng()*TAU,len=1+rng()**1.18*1.2
    const x=sin(az)*37*len,z=cos(az)*47*len
    const a=new V(x,height(x,z)-.28,z)
    const b=a.clone().add(new V(rng()-.5,4.5+rng()*5.4,rng()-.5))
    const c=distant.clone().multiplyScalar(.78+rng()*.53)
    bark.pipe(a,b,.085+rng()*.27,.094,c,4)
    spray(far,b,up,10+rng()*10,-az,c)
    spray(far,b,up,9+rng()*7,-az+1.45,c)
  }
  const trunkMat=new T.MeshStandardMaterial({vertexColors:true,...materialMaps(true),roughness:1,normalScale:new T.Vector2(.79,.79)})
  bark.mesh(trunkMat,parent,'Стволы, развилки и открытые корни',true,true)
  cap.mesh(new T.MeshStandardMaterial({vertexColors:true}),parent,'Снег на развилках',false,true)
  const atlas=sprayMap()
  const time={value:0},wind={value:0}
  const twigMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:atlas,alphaTest:.16,alphaToCoverage:true})
  twigMat.onBeforeCompile=shader=>{
    shader.uniforms.t=time
    shader.uniforms.windPower=wind
    shader.vertexShader='uniform float t; uniform float windPower;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      transformed.x+=uv.y*windPower*(.047*sin(t*1.76+.55*position.x)+.032*sin(t*2.4+.38*position.z));
      transformed.z+=uv.y*windPower*.031*sin(t*1.98+.39*position.x);`)
  }
  twigs.mesh(twigMat,parent,'Тонкие побеги')
  const farMesh=far.mesh(twigMat,parent,'Лес за оградой')
  return (elapsed:number,power:number,quality:number)=>{
    time.value=elapsed
    wind.value=power
    const limit=quality===0?.41:quality===1?.67:1
    farMesh.geometry.setDrawRange(0,Math.floor(limit*920)*12)
  }
}
