import * as T from 'three'
import { createGround, path, pathEdge, randomSource } from './parkGround'
import { Bundle, createTrees, trees, type Height } from './parkTrees'

const V=T.Vector3,C=T.Color
const {abs,min,max,sin,cos,PI}=Math
const tau=2*PI
const up=new V(0,1,0)
const iron=new C(0x34373b), brass=new C(0xa17742), white=new C(0xf2f7ff)
const sites=[
  [-5.15,12.7],[3.02,6.48],[-7.1,-2.6],[8.12,-7.3],
  [-4.89,23.3],[11,26],[-17,26],[16.5,-12.2],[-12,-11.7],
  [20.8,12.6],[23,-4.3],[-23,10],[-22,-6],[4,-25],[-10,-24]
]
function makeGlow(){
  const c=document.createElement('canvas');c.width=c.height=128
  const ctx=c.getContext('2d')!,g=ctx.createRadialGradient(64,64,1,64,64,64)
  ;[[0,1],[.12,.82],[.24,.37],[.48,.10],[.74,.025],[1,0]].forEach(([p,v])=>g.addColorStop(p,`rgba(255,255,255,${v})`))
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  return new T.CanvasTexture(c)
}
function railings(metal:Bundle,snow:Bundle,height:Height){
  const pts:T.Vector3[]=[]
  for(let side=0;side<4;side++){
    const count=side%2?36:28, s=side>=2?-1:1
    for(let i=0;i<count;i++){
      const x=s*(side%2?35.2:70.4*i/count-35.2),z=s*(side%2?90.4*i/count-45.2:-45.2)
      pts.push(new V(x,height(x,z),z))
    }
  }
  for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[(i+1)%pts.length]
    const at=(a:number,h:number)=>p.clone().lerp(q,a).addScaledVector(up,h)
    metal.pipe(at(0,-.15),at(0,1.06),.046,.042,iron,6)
    for(const y of [.19,.94])metal.pipe(at(0,y),at(1,y),.03,.03,iron,5)
    metal.pipe(at(0,.19),at(1,.94),.015,.015,iron,4)
    metal.pipe(at(0,.94),at(1,.19),.015,.015,iron,4)
    snow.pipe(at(0,.963),at(1,.963),.018,.018,white,4)
    snow.mound(at(0,1.063),.067,.048,white)
  }
}
function lights(scene:T.Scene,parent:T.Group,height:Height){
  const metal=new Bundle(), snow=new Bundle(), glass=new Bundle()
  railings(metal,snow,height)
  const halo=new T.SpriteMaterial({map:makeGlow(),transparent:true,opacity:0,depthWrite:false,
    blending:T.AdditiveBlending,color:0xffbe69,toneMapped:false})
  const lamps=sites.map(([x,z])=>{
    const base=new V(x,height(x,z)-.065,z)
    const at=(y:number)=>base.clone().addScaledVector(up,y)
    const post=[
      [-.12,.154],[.14,.154],[.17,.134],[.2,.13],[.225,.114],[.54,.107],[.59,.086],[.63,.08],
      [.67,.094],[.715,.061],[2.51,.047],[2.55,.074],[2.58,.073],[2.62,.053],[2.66,.054],
      [2.71,.107],[2.74,.112],[2.764,.172],[2.81,.161]
    ]
    for(let i=1;i<post.length;i++){
      const [y,r]=post[i-1],[y1,r1]=post[i]
      metal.pipe(at(y),at(y1),r,r1,[3,8,11].includes(i)?brass:iron,12)
    }
    glass.pipe(at(2.81),at(3.23),.14,.218,white,6)
    for(let j=0;j<6;j++){
      const d=new V(cos(j*tau/6),0,sin(j*tau/6))
      metal.pipe(at(2.8).addScaledVector(d,.14),at(3.24).addScaledVector(d,.221),.015,.016,iron,6)
    }
    metal.pipe(at(3.23),at(3.27),.263,.263,iron,6)
    metal.pipe(at(3.27),at(3.44),.263,.04,iron,6)
    snow.pipe(at(3.29),at(3.465),.27,.036,white,6)
    metal.pipe(at(3.43),at(3.56),.052,.007,iron,8)
    snow.mound(at(.055),.31,.11,white)
    const bulb=at(3.02),glow=new T.Sprite(halo)
    glow.position.copy(bulb);glow.scale.setScalar(2.48);parent.add(glow)
    return bulb
  })
  const panes=new T.MeshBasicMaterial({vertexColors:true,color:0xffdea2,side:T.DoubleSide})
  glass.mesh(panes,parent,'Опалы фонарей')
  metal.mesh(new T.MeshStandardMaterial({vertexColors:true,metalness:.46,roughness:.53}),parent,'Литьё и ограда',true,true)
  snow.mesh(new T.MeshStandardMaterial({vertexColors:true}),parent,'Заснеженные навершия',false,true)
  const key=new T.PointLight(0xffb45b,0,9,2)
  key.position.copy(lamps[0]);key.name='Фонарь • подъём';scene.add(key)
  const dusk=new T.Color(0x8794a0),lit=new T.Color(0xffdd96).multiplyScalar(2.4)
  return {lamps,update:(night:number)=>{
    key.intensity=31*night
    panes.color.copy(dusk).lerp(lit,night)
    halo.opacity=.71*night
  }}
}
function debris(parent:T.Group,height:Height){
  const rng=randomSource(8897)
  const stems=new Bundle(),snow=new Bundle()
  const twig=new C(0x544439),bark=new C(0x84603b)
  for(let i=0;i<525;i++){
    const x=rng()*61-30.5,z=rng()*73-36.5
    if(pathEdge(x,z)<.46||Math.hypot(x,z)<5.28||(abs(x)<3&&z<0&&z>-8))continue
    const size=.14+rng()**2*.89
    for(let j=0;j<6;j++){
      const a=j*tau/6+rng()*.69,dx=sin(a),dz=cos(a)
      const p=new V(x+dx*.14,height(x,z)-.082,z+dz*.14)
      const q=p.clone().add(new V(dx*size*.36,size*(.51+rng()*.64),dz*size*.36))
      stems.pipe(p,q,.007+size*.005,.002,twig,3)
      const tip=q.clone().add(new V(.094*dx,rng()*.18,.094*dz))
      stems.pipe(q,tip,.004,.001,bark,3)
      if(j%3===0)stems.pipe(q,tip.clone().add(new V(-dz*.144,.083,dx*.144)),.004,.001,bark,3)
    }
  }
  for(let j=0;j<5100;j++){
    const x=rng()*27-13.5,z=rng()*35-12
    if(Math.hypot(x,z)<4.13||(abs(x)<2.7&&z>-7.58&&z<0))continue
    const d=pathEdge(x,z)
    if((d<-.25||d>.52)&&rng()<.92)continue
    const p=new V(x,height(x,z),z)
    const r=.017+.057*rng()
    if(d>0&&rng()<.79){
      snow.mound(p,r*(.91+rng()),r*.8,white.clone().multiplyScalar(.71+rng()*.39))
    }else if(rng()<.44){
      const a=tau*rng()
      const q=p.clone().add(new V(cos(a)*r*3,0,sin(a)*r*3))
      q.y=height(q.x,q.z)
      stems.pipe(p,q,.005,.002,twig,3)
    }else{
      const c=bark.clone().multiplyScalar(.45+rng()*.66)
      stems.mound(p,r*.51,.008,c)
    }
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  stems.mesh(mat,parent,'Сухостой и листва',false,true)
  snow.mesh(mat,parent,'Снежные комья',false,true)
}
export function createPark(scene:T.Scene){
  const root=new T.Group()
  root.name='Нескучный сад'
  scene.add(root)
  const forest=trees()
  const trunks=forest.map(({x,z,r})=>({x,z,r:r*1.06}))
  for(const [x,z] of sites)trunks.push({x,z,r:.14})
  const dusk={value:0}
  const height=createGround(root,trunks,sites,dusk)
  const windInTrees=createTrees(root,forest,height)
  const lamp=lights(scene,root,height)
  debris(root,height)
  function update(time:number,night:number,wind:number,quality:number){
    dusk.value=min(1,max(0,night))
    lamp.update(dusk.value)
    windInTrees(time,wind,quality)
  }
  return {root,height,path,trunks,lamps:lamp.lamps,update}
}
