import * as T from 'three'
import {batch,ball,box,cable,group,label,material,mesh,ring,rod,tau,xyz,type V} from './studioMesh'

const ink=material(0x201418,.18,.3)
const scarlet=new T.MeshPhysicalMaterial({color:0xbc0611,roughness:.21,metalness:.32,clearcoat:1,clearcoatRoughness:.13})
const claret=material(0x5d060f,.24,.43)
const gilded=material(0xffcc68,.185,.75)
const bronze=material(0xbd731f,.26,.72)
const pearl=material(0xffeed0,.3,.16)
const sapphire=material(0x056399,.2,.3)
const jade=material(0x087372,.25,.42)
const chrome=material(0xe3ecff,.17,.9)

function turn(p:T.Group,mat:T.Material,profile:[number,number][],n=72){
  return mesh(p,new T.LatheGeometry(profile.map(x=>new T.Vector2(...x)),n),mat)
}

// Units inside the miniature are millimetres. Each horse is tangent to its orbit.
function horse(g:T.Group,i:number){
  const coat=i%2?pearl:gilded, mane=i%2?bronze:ink, saddle=[scarlet,sapphire,jade][i%3]
  const part=(m:T.Material,x:number,y:number,z:number,a:number,b:number,c:number,tilt=0)=>{
    const o=ball(g,m,[x,y,z],1,10)
    o.scale.set(a,b,c);o.rotation.z=tilt
  }
  part(coat,0,0,0,17,7.6,6.7,.06)
  part(coat,12,7,0,6.3,12.6,5.5,-.37)
  part(coat,19,15,0,8.4,4.7,4.4,-.39)
  part(coat,24,12,0,3.2,3.5,3.8)
  part(mane,10,11,0,3.3,10.1,5.1,-.35)
  part(saddle,-1,6,0,8.2,2.8,7.9)
  part(gilded,-.6,8.1,0,6.3,1.25,6.4)
  for(const s of [-1,1]){
    rod(g,coat,[16,18,2*s],[15,23,3.4*s],2,5,.1)
    ball(g,ink,[19.3,16.4,s*4.25],1.19,6)
    cable(g,scarlet,[[12,5,s*5.5],[17,13,4.4*s],[23,11,s*3.4]],.82,5)
    rod(g,saddle,[-3,6,7*s],[-3,-2,7*s],1,4)
    ball(g,gilded,[-3,-3,7*s],2,6)
    for (const k of [-1,1]){
      const toe:V=[k*(19+s*3),-15+s*k*4,s*4]
      cable(g,coat,[[k*10,-2,s*3.7],[k*(15+2*s),-7+s*k*3,s*4],toe],2.12,6)
      ball(g,mane,toe,2.56,6)
    }
  }
  for(const s of [-1,1])cable(g,mane,[[-12,2,s],[-19,5,s],[-26,0,s*2],[-30,2+s*2,s]],1.8,7)
}

function arrow(p:T.Group){
  const g=group(p,[0,52,0])
  box(g,gilded,[15,5.2,369],[0,0,73],2)
  box(g,scarlet,[9,5.9,363],[0,0,73],1.7)
  for(const s of [-1,1])box(g,bronze,[2.5,3,209],[s*7.1,-1,132])
  for(const [z,r] of [[-107,13],[-96,11],[-88,7]]){
    rod(g,z===-96?scarlet:gilded,[0,0,z-5],[0,0,z+5],r,18)
  }
  const tip=new T.Shape()
  tip.moveTo(-32,-217);tip.lineTo(0,-307);tip.lineTo(32,-217);tip.lineTo(0,-233);tip.closePath()
  for(const [m,s,y] of [[gilded,1,-3],[scarlet,.815,2]] as const){
    const blade=mesh(g,new T.ExtrudeGeometry(tip,{depth:5,bevelSize:1,bevelThickness:1,bevelSegments:2}),m)
    blade.rotation.x=-Math.PI/2
    blade.scale.setScalar(s);blade.position.set(0,y,255*(1-s))
  }
  ball(g,gilded,[0,6,251],5.7).scale.y=.5
  ball(g,scarlet,[0,8,251],3)
}

export function carousel(table:T.Group,root:T.Group,shadow:T.Material){
  const base=group(table,[0,.76,0])
  label(base,shadow,.321,.321,[0,.0009,0])
  base.scale.setScalar(.001)
  turn(base,ink,[[0,1],[73,1],[75,5],[75,9],[71,12],[18,15]])
  turn(base,claret,[[71,11],[72,15],[66,21],[58,23],[50,25],[31,34],[24,41],[19,47],[9,48]])
  for(const [r,y,t] of [[73,9,1.7],[69,18,2],[58,23,1.2],[50,25,1.1],[24,40,2.6],[21,45,1.2]])
    ring(base,gilded,[0,y,0],r,t)
  rod(base,bronze,[0,22,0],[0,84,0],14,24)

  const rotor=group(root,[0,.76,0]),work=new T.Group()
  rotor.scale.setScalar(.001)
  rotor.name='Карусель и стрелка'
  arrow(work)
  turn(work,scarlet,[[16,55],[21,59],[41,64],[64,73],[86,84],[98,95],[102,105],[103,115],[97,119],[0,119]])
  for(const [r,y,t] of [[28,61,1.3],[48,67,1.2],[69,76,1.25],[87,85,1.6],[98,96,1.7],[102,106,2.4],[103,115,2.5],[96,119,1.1],[75,119,1.2],[45,119,2.5]])
    ring(work,gilded,[0,y,0],r,t)
  turn(work,claret,[[102,107],[103,113]])
  for(let i=0;i<44;i++)ball(work,gilded,xyz(tau*i/44,103,111),1.7,6)
  turn(work,gilded,[[39,116],[37,124],[28,131],[19,144],[17,163],[23,176],[34,184],[34,192],[0,191]])
  for(let i=0;i<6;i++){
    const bay=group(work,[0,0,0],tau*i/6)
    const rider=group(bay,[0,147+4*Math.sin(i*2),69])
    rider.rotation.z=.13*Math.cos(i*2.4)
    horse(rider,i)
    rod(bay,bronze,[0,119,69],[0,182,69],1.4)
    for(const y of [122,169,177])ball(bay,gilded,[0,y,69],2.4,6)
    const rib=group(bay,[0,0,0],tau/12)
    cable(rib,gilded,[[0,118,101],[0,140,97],[0,165,88],[0,187,67],[0,199,42]],.95,10)
    for(let j=0;j<4;j++){
      const arch=group(bay,[0,0,0],j*tau/24)
      ball(arch,i%2?scarlet:sapphire,[0,152,18],3.4,6).scale.y=5
      ball(arch,gilded,[0,184,65],3.1,6)
      cable(arch,bronze,[[0,193,59],[5,187,64],[10,186,65],[15,192,58]],1.25,6)
    }
  }
  const glass=material(0xcce9ff,.085,.32)
  glass.transparent=true;glass.opacity=.077;glass.depthWrite=false
  glass.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge = pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
      diffuseColor.a += .32*edge;
      outgoingLight += vec3(.1,.125,.16)*edge + 2.1*(reflectedLight.directSpecular+reflectedLight.indirectSpecular);
      #include <opaque_fragment>`)
  }
  turn(work,glass,[[100,116],[100,123],[98,136],[95,147],[89,161],[79,174],[66,185],[46,196],[30,202],[17,204]])
  turn(work,scarlet,[[66,185],[62,190],[49,197],[27,207],[25,212],[18,215],[0,215]])
  for(const [r,y] of [[66,186],[61,191],[44,200],[26,208],[24,213]])ring(work,gilded,[0,y,0],r,1.66)
  for(let i=0;i<24;i++){
    const arch=group(work,[0,0,0],tau*i/24)
    rod(arch,gilded,[0,191,60],[0,205,31],1.2,5,.44)
    ball(arch,pearl,[0,196,52],1.96,6)
  }
  batch(work,rotor)
  const knob=group(root,[0,.76,0]),handle=new T.Group()
  knob.scale.setScalar(.001)
  rod(handle,chrome,[0,171,0],[0,258,0],5.6,12)
  for(const a of [0,Math.PI])cable(handle,bronze,Array.from({length:29},(_,j)=>xyz(a+j*.64,6,211+1.55*j)),1.4,34)
  turn(handle,scarlet,[[6,248],[12,248],[15,255],[24,259],[34,263],[36,269],[34,275],[24,280],[0,283]])
  for(const [r,y] of [[12,251],[36,269],[20,281]])ring(handle,gilded,[0,y,0],r,1.3,48)
  ball(handle,gilded,[0,282,0],9).scale.y=.32
  batch(handle,knob)
  let start=-1,angle=-tau*2/13,total=0
  rotor.rotation.y=angle
  function spin(t:number){
    if(start!==-1)return false
    start=t;angle=rotor.rotation.y
    total=(65+Math.floor(Math.random()*13))*tau/13
    return true
  }
  function update(t:number){
    if(start<0)return
    const age=Math.max(0,t-start)
    const press=T.MathUtils.smoothstep(age,0,.18)-T.MathUtils.smoothstep(age,.18,.55)
    knob.position.y=.76-.029*press
    const u=T.MathUtils.clamp((age-.07)/4.45,0,1)
    // Integral of a quick launch followed by quadratic drag. Exact sector stop.
    rotor.rotation.y=angle+total*(1-(1-u)**3*(1+3*u))
    if(u===1){rotor.rotation.y%=tau;start=-1}
  }
  return {spin,update,get running(){return start!==-1}}
}
