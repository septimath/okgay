import * as T from 'three'
import {ball,bake,box,group,line,pi,V} from './form'
import {wool,trim,tailor,rubber,thread,hide,trousers,button,portrait,winterCoat} from './avatarTailoring'

function boot(g:T.Group){
  box(g,rubber,0,-.078,-.06,.12,.035,.299,.017)
  box(g,hide,0,-.053,-.063,.123,.025,.297,.011)
  for(let i=0;i<11;i++)for(const s of [-1,1]){
    const tread=box(g,rubber,.029*s,-.097,.069-i*.026,.052,.013,.016)
    tread.rotation.y=.19*s
  }
  tailor(g,hide,[[-.048,.061,.149,-.065],[-.013,.06,.146,-.065],[.002,.059,.136,-.058],[.022,.058,.087,-.019],[.047,.059,.073,-.004],[.092,.058,.066]])
  for(let i=0;i<4;i++){
    const y=.009+i*.012,z=-.142+i*.022
    line(g,thread,.0024,[-.036,y,z],[0,y+.008,z],[.036,y,z])
  }

  for(const s of [-1,1]){
    line(g,thread,.0014,[s*.032,-.04,.058],[s*.058,-.04,.015],[s*.061,-.04,-.081],[s*.051,-.04,-.143],[s*.026,-.04,-.189])
    line(g,hide,.005,[s*.042,.063,.041],[s*.052,.029,.041],[s*.059,-.021,.024])
    for(let i=0;i<3;i++)line(g,thread,.0018,[s*.032,.011+i*.013,-.139+i*.022],[-s*.031,.022+i*.013,-.119+i*.022])
  }
  bake(g)
}

function makeLeg(p:T.Group){
  const thigh=group(p), calf=group(p), shoe=group(p)
  tailor(thigh,trousers,[[-.455,.037,.043],[-.426,.073,.074],[-.377,.07,.077],[-.25,.082,.087],[-.094,.091,.102],[.024,.09,.099]])
  const flap=group(thigh)
  tailor(flap,wool,[[-.213,.101,.122],[-.202,.105,.125],[-.114,.099,.118],[.047,.104,.126]])
  tailor(flap,trim,[[-.214,.103,.124],[-.206,.106,.125]])
  tailor(calf,trousers,[[-.38,.061,.073],[-.359,.066,.079],[-.326,.059,.066],[-.316,.064,.073],[-.29,.06,.065],[-.201,.064,.072,.004],[-.148,.069,.08,.011],[-.084,.071,.076,.007],[-.047,.067,.072,.001],[-.031,.071,.074],[.003,.069,.07],[.03,.059,.057],[.062,.03,.034],[.072,0,0]])
  boot(shoe)
  return {thigh,calf,shoe,flap}
}

function makeArm(p:T.Group,s:number){
  const upper=group(p),lower=group(p),glove=group(p)
  const folds=(a:number,y:number,w:number,d:number):[number,number,number]=>[
    Math.sin(a)*(w+.0018*Math.sin(6*a+31*y)),y+.008*Math.cos(2*a+16*y),Math.cos(a)*d]
  tailor(upper,wool,[[-.353,.051,.053],[-.322,.061,.061],[-.295,.058,.061],
    [-.284,.062,.067],[-.264,.059,.063],[-.23,.063,.068],[-.118,.068,.077],
    [-.04,.073,.082],[.008,.072,.077],[.036,.057,.063],[.051,.035,.041],[.058,0,0]],28,folds)
  line(upper,trim,.0019,[s*.031,.044,.038],[s*.05,0,.056],[s*.043,-.116,.059],[s*.041,-.212,.05],[s*.033,-.314,.051])
  tailor(lower,wool,[[-.287,.051,.058],[-.27,.053,.058],[-.224,.05,.055],
    [-.202,.052,.056],[-.18,.049,.054],[-.123,.056,.061],[-.07,.064,.069],
    [-.043,.064,.065],[-.02,.058,.062],[.008,.063,.068],[.046,.044,.051]],28,folds)
  tailor(lower,trim,[[-.285,.053,.059],[-.28,.055,.06],[-.248,.055,.06],[-.245,.051,.056]])
  for(const y of [-.267,-.229])button(lower,s*.054,y,0,s*pi/2,.009)
  bake(upper);bake(lower)
  tailor(glove,hide,[[.021,.036,.043],[.05,.043,.049],[.088,.042,.048]])
  ball(glove,hide,0,.022,0,.035,.065,.049)
  for(let k=-1;k<=1;k++)line(glove,thread,.001,[s*.026,-.012,k*.02],[s*.035,.014,k*.019],[s*.035,.038,k*.016])
  for(let k=0;k<4;k++){
    const finger=ball(glove,hide,-s*.009,-.034,-.033+k*.022,.015,.047-k*.002,.012)
    finger.rotation.z=-s*.3
  }
  ball(glove,hide,-s*.027,.009,-.039,.018,.04,.02)
  bake(glove)
  return {upper,lower,glove}
}

// Two-link inverse kinematics in avatar space. The pole selects which way
// the knee or elbow folds. A small extension permits the final grip.
const axis=new V(),mid=new V(),direction=new V(),down=new V(0,-1,0)
function link(bone:T.Group,from:T.Vector3,to:T.Vector3,length:number){
  direction.subVectors(to,from)
  bone.position.copy(from)
  bone.scale.y=direction.length()/length
  bone.quaternion.setFromUnitVectors(down,direction.normalize())
}
function bend(a:T.Group,b:T.Group,from:T.Vector3,to:T.Vector3,pole:T.Vector3,upper:number,lower:number,reach:number){
  axis.subVectors(to,from)
  const span=T.MathUtils.clamp(axis.length(),.06,reach)
  axis.normalize()
  to.copy(from).addScaledVector(axis,span)
  const t=(upper*upper-lower*lower+span*span)/(2*span)
  const lift=Math.sqrt(Math.max(.00012,upper*upper-t*t))
  pole.addScaledVector(axis,-axis.dot(pole)).normalize()
  mid.copy(from).addScaledVector(axis,t).addScaledVector(pole,lift)
  link(a,from,mid,upper)
  link(b,mid,to,lower)
}

export function createAvatar(scene:T.Scene){
  const root=group(scene),torso=group(root),head=group(root)
  root.name='Посетитель'
  const drape=winterCoat(torso)
  const expression=portrait(head)
  const limbs=[-1,1].map(s=>({s,...makeLeg(root),...makeArm(root,s)}))
  const start=new V(),end=new V(),pole=new V()
  const mix=T.MathUtils.lerp
  const footPoint=new V()
  const delta=[0,0]
  function update(time:number,phase:number,moving:number,sitting:number,hand:T.Vector3|null,look:number,travel=0,ground?:(x:number,z:number)=>number) {
    const sit=sitting
    const walk=moving*(1-sit)
    drape(sit,walk,phase)
    const shift=Math.sin(phase)*.022*walk
    const breath=.0032*Math.sin(2.1*time)*(1-moving)
    const hips=mix(.924-.021*Math.cos(2*phase)*walk,.563,sit)
    torso.position.set(shift,hips+breath,-.012*sit)
    torso.rotation.set(-.049*walk-.106*sit,.105*walk*Math.cos(phase)+look*.09,shift*.74)
    torso.scale.y=1-.132*sit
    head.position.set(shift,hips+.716+breath-.081*sit,-.029-.052*sit-.023*walk)
    head.rotation.set(-.087*sit+.012*Math.sin(time*1.5)+.016*walk*Math.cos(phase*2),look+.032*Math.sin(time*.93),.009*Math.sin(time*1.7)+.035*walk*Math.cos(phase))
    expression(time,look)
    if(hand)root.updateWorldMatrix(true,false)
    for(const {s,thigh,calf,shoe,upper,lower,glove,flap} of limbs){
      const cycle=((phase/pi+(s>0?1:0))%2+2)%2
      const swing=Math.max(0,cycle-1)
      const lift=Math.sin(pi*swing)
      const advance=cycle<1 ? cycle-.5 : .5+swing-2*swing*swing*(3-2*swing)
      start.set(.097*s+shift,hips,0)
      end.set(s*(.105+.024*sit),.104+lift*.108*walk,.60*advance*walk-.422*sit)
      const a=end.x,forward=end.z
      end.x=Math.cos(travel)*a+Math.sin(travel)*forward
      end.z=Math.cos(travel)*forward-Math.sin(travel)*a
      footPoint.copy(end).applyQuaternion(root.quaternion).add(root.position)
      const k=s>0?1:0
      delta[k]=ground?T.MathUtils.clamp(ground(footPoint.x,footPoint.z)-root.position.y,-.15,.17):0
      end.y+=delta[k]
      const legLength=mix(.414,.43,sit)
      bend(thigh,calf,start,end,pole.set(.024*s,0,-1),legLength,legLength,.89)
      thigh.scale.z=1-.32*sit
      flap.scale.set(.79+.21*sit,.99,.81+.19*sit)
      flap.visible=sit>.14
      shoe.position.copy(end)
      shoe.rotation.set(-lift*.28*walk,-s*.081+travel*.26,0)
      start.set(.194*s,.459,0).multiply(torso.scale).applyQuaternion(torso.quaternion).add(torso.position)
      if(s>0 && hand) {
        root.worldToLocal(end.copy(hand))
      }else{
        end.set(s*mix(.247,.198,sit)+shift,mix(hips-.184,.833,sit)+.038*walk,
          mix(-.058-.222*s*Math.cos(phase)*walk,-.519,sit))
      }
      bend(upper,lower,start,end,pole.set(s*(.156+.055*sit),-.74-.62*sit,.97-.72*sit),.32,.347,.753)
      glove.position.copy(end)
      glove.quaternion.copy(lower.quaternion)
      glove.rotateX(.10*walk)
      if(sit>0)glove.rotateY(sit*s*1.32)
    }
  }
  update(0,0,0,0,null,0)
  return {root,head,update}
}
