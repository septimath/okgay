import * as T from 'three'
import { box, cable, group, material, mesh, rod, tau, xyz, type V } from './studioMesh'

const yaw=-2.30
const [x,,z]=xyz(yaw,2.86,0)
export const cameraObstacle={x,z,r:.36}

const carbon=material(0x1b1c24,.48,.12)
const graphite=material(0x43434c,.33,.46)
const alloy=material(0xb9c9d2,.26,.82)
const rubber=material(0x0c0c11,.76)
const accent=material(0xba2b19,.34,.35)
const glass=material(0x27405c,.09,.68)
glass.emissive.setRGB(.002,.009,.023)
const ready=new T.MeshBasicMaterial({color:new T.Color(.08,3.72,2.24)})
const tally=new T.MeshBasicMaterial({color:new T.Color(3.9,.018,.006)})

function tripod(p:T.Group){
  // Split upper rails, adjustable clamps and a folding floor spreader.
  for(const i of [-1,0,1]){
    const leg=group(p,[0,0,0],i*1.103+(i===0?Math.PI:0))
    const radius=i?.294:.285
    const reach=(y:number)=>radius-(radius-.051)*(y-.036)/1.203
    const pt=(y:number,x=0):V=>[x,y,reach(y)]
    rod(leg,rubber,[0,.004,radius],[0,.028,radius],.032,12,.024)
    rod(leg,alloy,pt(.022),pt(.095),.01)
    rod(leg,carbon,pt(.058),pt(.737),.019,12)
    rod(leg,alloy,pt(.137),pt(.566),.01955,12)
    for(const s of [-1,1])rod(leg,graphite,pt(.605,s*.017),pt(1.246,s*.017),.012,10)
    for(const y of [.111,.591,.734,1.227]){
      box(leg,carbon,[.068,.045,.056],pt(y)).rotation.x=-.194
      rod(leg,alloy,pt(y,-.037),pt(y,.037),.007,6)
    }
    box(leg,accent,[.035,.021,.012],[0,.59,reach(.59)+.029]).rotation.x=-.194
    box(leg,graphite,[.019,.029,reach(.117)],[0,.117,reach(.117)/2])
    box(leg,rubber,[.025,.034,.08],[0,.117,.136])
  }
  rod(p,carbon,[0,.094,0],[0,.142,0],.039,10)
  for(const [m,lo,hi,a,b] of [
    [graphite,1.212,1.258,.042,.084],[carbon,1.253,1.291,.091,.091],
    [accent,1.286,1.293,.092,.092],[graphite,1.292,1.313,.092,.073],
    [carbon,1.31,1.339,.069,.069],[rubber,1.337,1.351,.058,.077]
  ] as const)rod(p,m,[0,lo,0],[0,hi,0],a,20,b)
  rod(p,carbon,[-.077,1.363,0],[.077,1.363,0],.056,18)
  for(const s of [-1,1]){
    rod(p,graphite,[s*.077,1.363,0],[s*.09,1.363,0],.043,14)
    rod(p,alloy,[s*.09,1.363,0],[s*.094,1.363,0],.028,14)
    rod(p,rubber,[s*.094,1.363,0],[s*.108,1.363,0],.025,12)
    box(p,carbon,[.021,.081,.061],[s*.055,1.385,0])
  }
  rod(p,graphite,[.102,1.359,0],[.226,1.284,.107],.01)
  rod(p,carbon,[.212,1.293,.096],[.304,1.225,.167],.018,10)
}

function lens(p:T.Group){
  const barrel=(m:T.Material,start:number,end:number,r:number,r2=r)=>
    rod(p,m,[0,0,start],[0,0,end],r,28,r2)
  barrel(graphite,-.045,-.182,.063,.07)
  barrel(alloy,-.063,-.078,.068)
  barrel(rubber,-.08,-.103,.069)
  barrel(accent,-.104,-.109,.069)
  barrel(carbon,-.114,-.145,.072)
  barrel(alloy,-.151,-.155,.071)
  for(let i=0;i<36;i++){
    const ridges=group(p,[0,0,0],tau*i/36)
    box(ridges,graphite,[.006,.003,.027],[0,.072,-.13])
    if(i%3===0)box(ridges,alloy,[.0025,.003,.01],[0,.069,-.093])
  }
  // Four flared blades around the front element. The hood is hollow.
  box(p,carbon,[.193,.163,.027],[0,0,-.178],.008)
  for(const s of [-1,1]){
    box(p,graphite,[.229,.006,.139],[0,s*.092,-.253]).rotation.x=.18*s
    box(p,carbon,[.006,.198,.137],[s*.106,0,-.253]).rotation.y=-.16*s
    box(p,rubber,[.233,.008,.009],[0,s*.104,-.321])
    box(p,rubber,[.008,.211,.009],[s*.117,0,-.321])
  }
  barrel(rubber,-.19,-.201,.076)
  barrel(alloy,-.201,-.203,.072)
  barrel(graphite,-.203,-.207,.069)
  barrel(rubber,-.207,-.21,.066)
  barrel(glass,-.21,-.212,.062)
  barrel(carbon,-.212,-.213,.045)
  barrel(glass,-.213,-.215,.041)
  barrel(rubber,-.215,-.217,.025)
  const coat=mesh(p,new T.SphereGeometry(.127,24,5,0,tau,0,.522),glass,[0,0,-.099])
  coat.rotation.x=-Math.PI/2
  // Keep the central iris visible behind the curved, coated surface.
  const film=glass.clone()
  film.transparent=true;film.depthWrite=false;film.opacity=.39
  coat.material=film
}

function body(p:T.Group){
  box(p,graphite,[.172,.173,.213],[0,.01,.046],.012)
  box(p,carbon,[.16,.15,.036],[0,.008,.168],.006)
  box(p,carbon,[.16,.032,.21],[0,-.086,.024],.006)
  box(p,alloy,[.13,.009,.206],[0,-.105,.024])
  for(const s of [-1,1]){
    const side=group(p,[.087*s,.01,.037],s*Math.PI/2)
    box(side,carbon,[.184,.139,.017],[0,0,0],.005)
    box(side,graphite,[.097,.061,.009],[.024,.023,.012])
    for(let j=0;j<9;j++)box(side,rubber,[.006,.044,.005],[j*.01-.016,.023,.016])
    for(const u of [-.081,.081])for(const v of [-.057,.057])
      rod(side,alloy,[u,v,.008],[u,v,.01],.0034,6)
    for(let i=0;i<3;i++){
      const x=-.06+i*.043
      rod(side,alloy,[x,-.036,.008],[x,-.036,.014],.013,10)
      rod(side,graphite,[x,-.036,.014],[x,-.036,.022],.011,10)
      box(side,alloy,[.002,.006,.001],[x,-.031,.022])
    }
    box(side,ready,[.017,.005,.003],[.062,-.035,.009])
    box(side,accent,[.014,.005,.003],[.062,-.045,.009])
    for(let j=0;j<6;j++)box(p,rubber,[.033,.006,.005],[s*.046,.045-j*.014,.187])
  }
  // Servo, rail pair and focus controls under the lens.
  for(const s of [-1,1])rod(p,alloy,[.046*s,-.089,.04],[.046*s,-.089,-.218],.006)
  box(p,graphite,[.066,.093,.102],[.094,-.014,-.111],.009)
  rod(p,carbon,[.114,-.019,-.107],[.146,-.019,-.107],.033,14)
  rod(p,alloy,[.146,-.019,-.107],[.149,-.019,-.107],.022,16)
  rod(p,rubber,[.149,-.019,-.107],[.155,-.019,-.107],.018,12)
  cable(p,rubber,[[.102,-.052,-.105],[.114,-.124,-.053],[.119,-.115,.059],[.105,-.046,.117]],.004,13)
  // Pivoting electronic finder with eyecup, tally window and locking shoe.
  for(const z of [-.04,.112])box(p,graphite,[.035,.043,.032],[0,.116,z])
  box(p,carbon,[.041,.035,.207],[0,.136,.032],.008)
  rod(p,alloy,[-.142,.13,-.029],[.035,.13,-.029],.01,10)
  box(p,graphite,[.106,.091,.122],[-.12,.138,.023],.009)
  box(p,rubber,[.067,.029,.012],[-.12,.151,-.039])
  box(p,tally,[.042,.013,.006],[-.12,.151,-.046])
  for(const [a,b,r,r2,m] of [[.077,.112,.046,.026,carbon],[.112,.15,.025,.025,graphite],[.15,.179,.023,.038,rubber]] as const)
    rod(p,m,[-.12,.138,a],[-.12,.138,b],r,14,r2)
  rod(p,glass,[-.12,.138,.178],[-.12,.138,.181],.023,16)
  cable(p,rubber,[[-.164,.121,.047],[-.198,.102,.052],[-.162,.036,.078],[-.101,.049,.065]],.004,11)
}

export function buildCamera(model:T.Group):void{
  const mount=group(model,[x,0,z],yaw)
  tripod(mount)
  const unit=group(mount,[0,1.52,0])
  unit.rotation.x=-.157
  body(unit)
  lens(unit)
  for(const s of [-1,1]){
    rod(unit,alloy,[.024*s,.004,.179],[.024*s,.004,.2],.011,10)
    cable(mount,rubber,[[.024*s,1.56,.19],[.061*s,1.47,.191],[.109*s,1.332,.123],
      [.083*s,1.171,.056],[.178*s,.691,.091],[.251*s,.243,.132],
      [.277*s,.035,.16],[.201*s,.011,.189],[.064*s,.01,.201]],.005,24)
  }
}
