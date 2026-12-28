import * as T from 'three'
import { ball, bake, box, cyl, group, ink, leather, line, mat, mesh, pi, print, V } from './form'

// Cross sections in metres, bottom to top. Width and depth are half-extents.
type Band = [number,number,number,number?]
function tailor(p:T.Group,m:T.Material,bands:Band[],count=22){
  const verts:number[]=[], uv:number[]=[], indices:number[]=[]
  for(let i=0;i<bands.length;i++){
    const [y,w,d,offset=0]=bands[i]
    for(let k=0;k<=count;k++){
      const a=2*pi*k/count
      verts.push(w*Math.sin(a),y,d*Math.cos(a)+offset)
      uv.push(k/count,i/(bands.length-1))
      if(i && k){
        const n=i*(count+1)+k
        indices.push(n-count-2,n-count-1,n,n-count-2,n,n-1)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return mesh(p,g,m,0,0,0)
}

function cloth(color:number,strength:number){
  const grain=print(128,128,c=>{
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){
      const v=Math.round(198+16*Math.cos(x*pi*.5)+19*Math.cos((x+y)*pi*.25)+17*Math.sin(2543*x+37*y))
      c.fillStyle='rgb('+v+','+v+','+v+')'
      c.fillRect(x,y,1,1)
    }
  })
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.repeat.set(2,2)
  return mat(color,.82,0,{bumpMap:grain,bumpScale:strength})
}
const wool=cloth(0x222f44,.0007)
const trim=mat(0x344259,.76)
const scarf=cloth(0xa64327,.0012)
const stripe=mat(0xd37348,.8)
const trousers=mat(0x31313b,.81)
const rubber=mat(0x111117,.74)
const thread=mat(0x806d55,.7)
const hat=cloth(0x202027,.0014)
const bronze=mat(0xb39461,.35,.72)

function winterCoat(g:T.Group){
  tailor(g,wool,[
    [-.058,.14,.102],[-.035,.196,.133],[.088,.199,.139],[.2,.174,.126],
    [.305,.187,.142],[.403,.213,.15],[.482,.225,.134],[.531,.182,.116],
    [.556,.125,.1],[.563,.043,.042]
  ])
  for(const s of [-1,1]){
    const slit=box(g,trim,s*.15,.112,-.081,.025,.152,.017,.006)
    slit.rotation.set(0,-s*.65,s*.27)
    line(g,trim,.002,[s*.122,-.01,.107],[s*.095,.14,.113],[s*.11,.357,.125],[s*.14,.515,.093])
    for(const y of [.06,.158,.256,.354]){
      const z=(y>.2?-.131:-.128)
      cyl(g,ink,s*.055,y,z,.013,.01,.014,12).rotation.x=pi/2
      cyl(g,bronze,s*.055,y,z-.006,.004,.002,.004,8).rotation.x=pi/2
    }
    const lapel=box(g,trim,.09*s,.436,-.131,.082,.195,.02,.01)
    lapel.rotation.set(0,-s*.31,-s*.42)
  }
  line(g,trim,.003,[.017,-.02,-.134],[.015,.12,-.137],[.017,.215,-.128],[.018,.39,-.15])
  line(g,trim,.003,[0,-.035,.134],[0,.15,.133],[0,.308,.142],[0,.55,.1])
  const tail=box(g,scarf,-.018,.405,-.161,.091,.257,.033,.012)
  tail.rotation.z=-.125
  for(let i=0;i<7;i++)
    line(g,scarf,.003,[-.071+i*.012,.288,-.159],[-.072+i*.012,.257,-.16],[-.071+i*.012,.245+.009*Math.cos(i),-.159])
  for(let k=0;k<3;k++)box(g,stripe,-.029,.296+k*.011,-.178,.085,.004,.003).rotation.z=-.125
  tailor(g,scarf,[[.46,.1,.13,-.03],[.487,.158,.17,-.017],[.52,.16,.161,-.01],[.551,.148,.147],[.587,.142,.13],[.61,.125,.12],[.61,.078,.07]])
  for(let k=0;k<3;k++){
    const band=tailor(g,k===1?stripe:scarf,[[0,.154-k*.005,.169-k*.011,-.01],[.011,.16-k*.005,.174-k*.011,-.01],[.019,.152-k*.005,.17-k*.011,-.01]])
    band.position.y=.493+k*.03
    band.rotation.z=(k-1)*.107
  }
  bake(g)
}

function portrait(g:T.Group){
  const skin=mat(0xc88c6a,.76)
  const stubble=mat(0x674537,.85)
  const cheeks=mat(0xab6751,.75)
  const whites=mat(0xd5b99d,.66)
  cyl(g,skin,0,-.126,0,.058,.104,.064,18)
  tailor(g,skin,[[-.119,.019,.033,-.024],[-.101,.049,.065,-.019],[-.055,.073,.079,-.009],[-.018,.081,.085,-.007],[.026,.083,.088],[.075,.076,.084],[.102,.04,.049]])
  // Hair peeking out behind the cuff, at the nape.
  ball(g,stubble,0,.002,.035,.084,.084,.066)
  ball(g,skin,0,-.025,-.091,.014,.028,.016)
  ball(g,skin,0,-.04,-.1,.017,.012,.015)
  for(const s of [-1,1]){
    ball(g,cheeks,.081*s,-.023,.002,.012,.029,.018)
    ball(g,whites,.032*s,-.002,-.082,.015,.005,.004)
    ball(g,ink,.032*s,-.002,-.086,.005,.005,.003)
    line(g,stubble,.004,[s*.013,.008,-.087],[s*.034,.013,-.082],[s*.052,.01,-.071])
    line(g,stubble,.003,[s*.017,-.054,-.091],[s*.013,-.054,-.093],[s*.003,-.052,-.094])
  }
  tailor(g,stubble,[[-.121,.014,.026,-.031],[-.11,.045,.061,-.023],[-.09,.061,.075,-.016],[-.074,.069,.078,-.012]])
  line(g,cheeks,.0025,[-.023,-.067,-.088],[0,-.065,-.091],[.023,-.067,-.088])
  tailor(g,hat,[[.017,.087,.094],[.034,.099,.103],[.082,.097,.101],[.123,.077,.075],[.15,.038,.04],[.157,0,0]],32)
  tailor(g,hat,[[.014,.091,.097],[.018,.101,.106],[.064,.102,.106],[.071,.098,.101]],32)
  for(let i=0;i<48;i++){
    const a=pi*i/24
    const rib=cyl(g,hat,.101*Math.sin(a),.041,.106*Math.cos(a),.0032,.044,.0032,5)
    rib.rotation.z=.02*Math.sin(a)
  }
  box(g,leather,.062,.039,-.086,.032,.027,.004).rotation.y=-.61
  bake(g)
  g.traverse(o=>o.layers.set(1))
}

function boot(g:T.Group){
  box(g,rubber,0,-.078,-.06,.12,.035,.299,.017)
  box(g,leather,0,-.053,-.063,.123,.025,.297,.011)
  for(let i=0;i<11;i++)for(const s of [-1,1]){
    const tread=box(g,rubber,.029*s,-.097,.069-i*.026,.052,.013,.016)
    tread.rotation.y=.19*s
  }
  tailor(g,leather,[[-.048,.061,.149,-.065],[-.013,.06,.146,-.065],[.002,.059,.136,-.058],[.022,.058,.087,-.019],[.047,.059,.073,-.004],[.092,.058,.066]])
  for(let i=0;i<4;i++){
    const y=.009+i*.012,z=-.142+i*.022
    line(g,thread,.0024,[-.036,y,z],[0,y+.008,z],[.036,y,z])
  }
  bake(g)
}

function makeLeg(p:T.Group){
  const thigh=group(p), calf=group(p), shoe=group(p)
  tailor(thigh,trousers,[[-.455,.037,.043],[-.426,.073,.074],[-.377,.07,.077],[-.25,.082,.087],[-.094,.091,.102],[.024,.09,.099]])
  tailor(thigh,wool,[[-.213,.101,.122],[-.202,.105,.125],[-.114,.099,.118],[.047,.104,.126]])
  tailor(thigh,trim,[[-.214,.103,.124],[-.206,.106,.125]])
  tailor(calf,trousers,[[-.38,.058,.07],[-.359,.065,.076],[-.326,.059,.066],[-.316,.063,.071],[-.206,.066,.073],[-.13,.072,.079],[-.072,.067,.076],[-.028,.076,.081],[.006,.074,.071],[.044,.045,.039]])
  boot(shoe)
  return {thigh,calf,shoe}
}

function makeArm(p:T.Group,s:number){
  const upper=group(p),lower=group(p),glove=group(p)
  tailor(upper,wool,[[-.355,.057,.061],[-.32,.067,.067],[-.285,.062,.067],[-.246,.068,.071],[-.17,.072,.075],[-.033,.081,.09],[.032,.063,.076],[.067,.033,.045],[.074,0,0]])
  tailor(lower,wool,[[-.281,.056,.058],[-.251,.058,.059],[-.198,.053,.062],[-.066,.069,.073],[.007,.067,.07],[.043,.053,.06]])
  tailor(lower,trim,[[-.274,.057,.059],[-.248,.06,.061]])
  ball(glove,leather,0,.022,0,.038,.065,.052)
  for(let k=0;k<4;k++){
    const finger=ball(glove,leather,-s*.009,-.028,-.032+k*.022,.017,.044-k*.002,.014)
    finger.rotation.z=-s*.3
  }
  ball(glove,leather,-s*.027,.009,-.039,.018,.04,.02)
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
  winterCoat(torso)
  portrait(head)
  const limbs=[-1,1].map(s=>({s,...makeLeg(root),...makeArm(root,s)}))
  const start=new V(),end=new V(),pole=new V()
  const mix=T.MathUtils.lerp
  const footPoint=new V()
  const hem=group(root)
  tailor(hem,wool,[[0,.229,.159],[.013,.227,.158],[.144,.199,.136],[.218,.19,.134]])
  tailor(hem,trim,[[.008,.23,.16],[.013,.229,.16]])
  hem.position.y=.712
  const delta=[0,0]
  function update(time:number,phase:number,moving:number,sitting:number,hand:T.Vector3|null,look:number,travel=0,ground?:(x:number,z:number)=>number) {
    const sit=sitting
    const walk=moving*(1-sit)
    hem.position.y=.717-.01*Math.cos(phase*2)*walk-.187*sit
    hem.scale.y=1-.963*sit
    hem.rotation.z=.035*walk*Math.cos(phase)
    hem.rotation.x=-.041*walk
    const shift=Math.sin(phase)*.022*walk
    const breath=.0032*Math.sin(2.1*time)*(1-moving)
    const hips=mix(.924-.021*Math.cos(2*phase)*walk,.563,sit)
    torso.position.set(shift,hips+breath,-.012*sit)
    torso.rotation.set(-.049*walk-.106*sit,.105*walk*Math.cos(phase)+look*.09,shift*.74)
    torso.scale.y=1-.132*sit
    head.position.set(shift,hips+.726+breath-.089*sit,-.029-.052*sit-.023*walk)
    head.rotation.set(-.078*sit+.014*Math.sin(time*1.5),look,.009*Math.sin(time*1.7))
    if(hand)root.updateWorldMatrix(true,false)
    for(const {s,thigh,calf,shoe,upper,lower,glove} of limbs){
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
      shoe.position.copy(end)
      shoe.rotation.set(-lift*.28*walk,-s*.081+travel*.26,0)
      start.set(.214*s,.476,0).multiply(torso.scale).applyQuaternion(torso.quaternion).add(torso.position)
      if(s>0 && hand) {
        root.worldToLocal(end.copy(hand))
      }else{
        end.set(s*mix(.263,.198,sit)+shift,mix(hips-.155,.833,sit)+.047*walk,
          mix(-.066-.232*s*Math.cos(phase)*walk,-.519,sit))
      }
      bend(upper,lower,start,end,pole.set(s*(.46-.25*sit),-.74-.62*sit,.97-.72*sit),.32,.347,.753)
      glove.position.copy(end)
      glove.quaternion.copy(lower.quaternion)
      if(sit>0)glove.rotateY(sit*s*1.32)
    }
  }
  update(0,0,0,0,null,0)
  return {root,head,update}
}
