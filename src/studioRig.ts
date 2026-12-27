import * as T from 'three'
import { ball, box, cable, group, material, mesh, paint, ring, rod, tau, xyz, type V } from './studioMesh'

const dark = material(0x191920,.44,.34)
const brass = material(0xe7b36f,.24,.73)
const nickel = material(0xc9d8e5,.24,.8)
const velvet = material(0x31223a,.88)
const berry = material(0xa9132a,.2,.37)
const fir = material(0x194333,.83)
const spark = new T.MeshBasicMaterial({color:new T.Color(6.2,3.08,1.1)})
const soft = new T.MeshBasicMaterial({color:new T.Color(3.8,3.4,3.05)})
const crystal = material(0xe6d2bd,.13,.55)

function velvetPanels(model:T.Group) {
  // Weave normal uses its own linear texture, independent of the vertex-baked
  // shadow in each pleat. Indexing faces inward avoids an extra backside pass.
  const nap = paint(128,128, c => {
    for(let i=0;i<128;i++) for(let j=0;j<128;j++){
      const v = Math.round(118+39*Math.cos(i*94+j*917)+24*Math.sin(j*215))
      c.fillStyle='rgb('+v+','+v+','+v+')'
      c.fillRect(i,j,1,1)
    }
  })
  nap.colorSpace = T.NoColorSpace
  nap.wrapS = nap.wrapT = T.RepeatWrapping
  velvet.bumpMap=nap
  velvet.bumpScale=.0009
  velvet.vertexColors=true
  const hem = material(0x281c29,.78)
  for(const side of [0,Math.PI]){
    const geo = new T.PlaneGeometry(1,1,384,15)
    const pos=geo.attributes.position, uv=geo.attributes.uv
    const tints = []
    const edge: V[] = []
    for(let i=0;i<pos.count;i++){
      const u = uv.getX(i), v = uv.getY(i)
      const phase = tau*(33*u+.036*Math.sin(u*66+v*3)+.042*Math.sin(u*42+v*2))
      const a = side+.223 + u*(Math.PI-.446)
      const wave = Math.cos(phase)
      const radius = 3.215 + .058*wave + .014*Math.cos(phase*2.07) + .009*Math.cos(u*17+v)
      const y = .023 + v*3.1 + (1-v)*(.009*wave+.008*Math.sin(u*65))
      const at=xyz(a,radius,y)
      pos.setXYZ(i,...at)
      uv.setXY(i,u*32,v*12)
      const wash = Math.pow(Math.max(0, Math.sin(8*a)),6) * (1-v)*1.4
      const shade = (.82-.46*wave)*(.85-.21*Math.cos(v*tau))
      tints.push(shade+wash,shade+wash*.48,shade+wash*.37)
      if(v===0) edge.push(at)
    }
    // Plane normals point out of the rotunda by default.
    const idx = geo.index!
    for(let i=0;i<idx.count;i+=3){
      const b=idx.getX(i+1)
      idx.setX(i+1,idx.getX(i+2))
      idx.setX(i+2,b)
    }
    geo.computeVertexNormals()
    geo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
    mesh(model,geo,velvet)
    cable(model,hem,edge,.009,384)
    for(const end of [edge[0],edge[edge.length-1]]){
      rod(model,hem,end,[end[0],3.13,end[2]],.027)
    }
  }
  ring(model,dark,[0,3.1,0],3.2,.055,120)
  ring(model,brass,[0,3.04,0],3.15,.013,120)
}

function haloMaterial() {
  return new T.MeshBasicMaterial({map:paint(64,64,c=>{
    const r=c.createRadialGradient(32,32,0,32,32,32)
    r.addColorStop(0,'#ffe4b1d6')
    r.addColorStop(.23,'#ffb66166')
    r.addColorStop(.6,'#ff943714')
    r.addColorStop(1,'#ff943700')
    c.fillStyle=r
    c.fillRect(0,0,64,64)
  }), transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
}

// Light fixtures stay above standing head height. Leave the gong wall free.
function lamps(model:T.Group, glow:T.Material) {
  for(const a of [-.77,.77,Math.PI-.77,Math.PI+.77]){
    const p=group(model, xyz(a,2.79,2.38),a)
    rod(p,brass,[0,.06,0],[0,.83,0],.014)
    for (const y of [.05,.127,.32,.51]) ball(p,brass,[0,y,0],.042)
    ring(p,brass,[0,.298,0],.139,.009,22)
    for(let j=0;j<6;j++){
      const arm=group(p,[0,0,0],tau*j/6)
      cable(arm,brass,[[0,.07,0],[0,.025,.08],[0,0,.174],[0,.04,.224],[0,.105,.224]],.009,9)
      cable(arm,nickel,[[0,.3,.14],[0,.19,.18],[0,.144,.224]],.003,6)
      rod(arm,brass,[0,.084,.224],[0,.111,.224],.012,10,.043)
      rod(arm,crystal,[0,.111,.224],[0,.185,.224],.014)
      ball(arm,spark,[0,.207,.224],.022).scale.y=1.72
      mesh(arm,new T.PlaneGeometry(.24,.24),glow,[0,.208,.224])
      for (const [z,y] of [[.168,.002],[.139,.298]]){
        rod(arm,brass,[0,y,z],[0,y-.053,z],.002,5)
        mesh(arm,new T.OctahedronGeometry(.022),crystal,[0,y-.07,z]).scale.y=2.2
      }
    }
    ball(p,crystal,[0,-.03,0],.049,12).scale.y=1.26
  }
}

function festive(model:T.Group, glow:T.Material) {
  // Shallow scallops of winter greenery, ornaments, lamp strings above doors.
  const pos = (a:number,r:number) => xyz(a,r,2.79+.116*Math.cos(12*a))
  for(let i=0;i<12;i++){
    const knots = Array.from({length:9},(_,k)=>pos(tau*(i+k/8)/12,3.115))
    cable(model,fir,knots,.043,14)
    for(let j=0;j<22;j++){
      const a=tau*(i+j/22)/12
      const y=pos(a,3.115)[1]
      const branch=group(model,[0,y,0],a)
      for(let k=0;k<3;k++){
        const dy=(k-1)*.08 + .026*Math.sin(867*a)
        rod(branch,fir,[0,0,3.118],[.13,dy,3.069+.053*Math.sin(a*61+k*2)],.024,4,.001)
      }
      if(j%5===0){
        const r = .036+.014*Math.sin(a*9)
        rod(branch,brass,[0,.017,3.04],[0,-.037,3.04],.006)
        ball(branch,(i+j)%3===1?berry:brass,[0,-.036-r,3.04],r)
      }
      if(j%2===0) {
        const point: V = [0,.041*Math.sin(74*a),3.018]
        ball(branch,spark,point,.011,6)
        mesh(branch,new T.PlaneGeometry(.13,.13),glow,point)
      }
    }
  }
}

function grid(model:T.Group) {
  for(const r of [1.76,1.83,2.49,2.55]){
    ring(model,dark,[0,3.218,0],r,.029,96)
  }
  ring(model,nickel,[0,3.24,0],1.739,.014,96)
  for(let i=0;i<16;i++){
    const a = tau*i/16
    const fixed=group(model,[0,0,0],a)
    rod(fixed, dark,[0,3.23,1.775],[0,3.245,3.26],.025)
    rod(fixed, dark,[0,3.23,2.46],[0,3.52,2.46],.021)
    rod(fixed, nickel,[0,3.269,.17],[0,3.269,1.736],.006,6)
    rod(fixed, dark,[0,3.25,.17],[0,3.25,1.736],.012,6)
    const projector = group(fixed,[0,3.044,2.17])
    projector.rotation.x = -.67
    box(projector,dark,[.186,.282,.204],[0,.025,0],.018)
    for(const s of [-1,1]){
      box(projector,dark,[.018,.237,.033],[s*.118,.12,0])
      rod(projector,nickel,[s*.089,.04,0],[s*.134,.04,0],.017)
      box(projector,dark,[.012,.123,.175],[s*.116,-.21,0]).rotation.z=s*.33
    }
    box(projector,dark,[.236,.018,.034],[0,.231,0])
    rod(projector,dark,[0,-.164,0],[0,-.106,0],.091,16)
    rod(projector,i%4===3?nickel:soft,[0,-.169,0],[0,-.164,0],.069,16)
    ring(projector,nickel,[0,-.162,0],.081,.004,20)
    for(let j=0;j<4;j++){
      box(projector,nickel,[.133,.006,.008],[0,.11-.025*j,.102])
    }
    cable(fixed,dark,[[0,3.14,2.061],[.08,3.193,2.034],[.17,3.147,2.34],[.324,3.205,2.51]],.008,9)
  }
  rod(model,dark,[0,3.198,0],[0,3.36,0],.197,32)
  rod(model,nickel,[0,3.192,0],[0,3.201,0],.143,32)
  rod(model,dark,[0,3.098,0],[0,3.197,0],.062,24)
  for(const y of [3.107,3.142,3.166])ring(model,nickel,[0,y,0],.062,.003,24)
  for(let i=0;i<6;i++){
    const mount=group(model,[0,0,0],tau*(i+.5)/6)
    cable(mount,dark,[[0,3.207,1.773],[0,3.235,1.133],[0,3.195,1.061],[0,2.311,1.06]],.004,18)
    rod(mount,dark,[0,2.312,1.06],[0,2.166,1.06],.014,10)
    for(const y of [2.297,2.184]) ring(mount,nickel,[0,y,1.06],.015,.0025,10)
    ball(mount,dark,[0,2.157,1.06],.026).scale.y=1.45
  }
}

export function buildRig(model:T.Group){
  const glow=haloMaterial()
  velvetPanels(model)
  lamps(model,glow)
  festive(model,glow)
  grid(model)
}
