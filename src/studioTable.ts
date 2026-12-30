import * as T from 'three'
import {carousel} from './carousel'
import {surface} from './textures'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { batch, ball, box, cable, group, label, material, mesh, paint, ring, rod, tau, xyz, type V } from './studioMesh'

const h = 0.76
const lacquer = material(0x351a17, .24, .14)
const ebony = material(0x151317, .27, .18)
const red = material(0xc11019, .2, .32)
const brass = material(0xeab264, .25, .78)
const steel = material(0xc4d7e8, .21, .8)
const gold = material(0xffcf72, .2, .58)
const seam = material(0x615459, .53)
const ivory = material(0xe9ddc4, .82)
const stationery = material(0xfffbee,.78,0,paint(768,512,c=>{
  c.fillStyle='#fffaf1';c.fillRect(0,0,768,512)
  c.fillStyle='#781c22';c.fillRect(0,43,768,5)
  c.font='22px Georgia';c.fillText('Д   Е   К   А   Б   Р   Ь',38,94)
  c.font='italic 20px Georgia';c.fillText('Москва',641,94)
  for(let y=123;y<490;y+=36){
    c.fillStyle='#a39c91';c.fillRect(34,y,700,1.6)
  }
  c.fillStyle='#aca592'
  for(let x=51;x<741;x+=60){c.beginPath();c.arc(x,24,7,0,tau);c.fill()}
}))
const binder=material(0x571c22,.48,.15)
const wax=material(0xb20d18,.29,.18)
const linework=material(0xd6c4a4,.83)
const piping=material(0x41363a,.34,.08)
const casing=material(0x25171a,.23,.43)
const chairInset=material(0x40363b,.34)


function softShadow() {
  return new T.MeshBasicMaterial({map: paint(64,64, c => {
    const gradient = c.createRadialGradient(32,32,1,32,32,32)
    gradient.addColorStop(0,'#000c')
    gradient.addColorStop(.54,'#0008')
    gradient.addColorStop(1,'#0000')
    c.fillStyle = gradient
    c.fillRect(0,0,64,64)
  }), transparent:true, depthWrite:false})
}

function envelopes(parent:T.Group) {
  const cities = ['Казань','Тула','Пермь','Уфа','Омск','Псков','Калуга','Самара','Тверь','Вологда','Томск','Иркутск']
  const paper = material(0xf4f1df,.85,0,paint(1024,2048,c=>{
    cities.forEach((city,i)=>{
      c.save()
      c.translate((i%2)*512,Math.floor(i/2)*336)
      c.fillStyle='#fcfcf5'
      c.fillRect(0,0,512,336)
      c.strokeStyle='#c8b995'
      c.lineWidth=2
      c.strokeRect(22,21,468,294)
      c.strokeRect(28,27,456,282)
      for(const x of [28,484]){
        c.beginPath();c.moveTo(x,310);c.lineTo(174+(x-28)*.354,87);c.stroke()
      }
      c.fillStyle='#f1e9d8'
      c.beginPath();c.moveTo(24,24);c.lineTo(256,114);c.lineTo(488,24);c.closePath();c.fill()
      c.lineWidth=3
      c.beginPath()
      c.moveTo(22,21); c.lineTo(256,107); c.lineTo(490,21); c.stroke()
      c.font='bold 52px Georgia'
      c.textAlign='center'
      c.fillStyle='#fcfcf5';c.fillRect(114,148,284,89);c.fillStyle='#25222c';c.fillText(city,256,211)
      c.fillStyle='#904734'
      c.font='22px Georgia'
      c.fillText('Д Е К А Б Р Ь',256,272)
      c.beginPath()
      c.arc(256,103,18,0,tau)
      c.fill()
      c.restore()
    })
  }))
  const thirteenth = material(0xffffff,.54,0,paint(256,256,c=>{
    c.fillStyle='#70161e'; c.fillRect(0,0,256,256)
    c.strokeStyle='#eac68d'; c.lineWidth=4; c.strokeRect(10,10,236,236)
    c.fillStyle='#f3dba9'; c.font='bold 148px Georgia'; c.textAlign='center'
    c.fillText('13',128,166)
    c.font='23px Georgia'; c.fillText('С Е К Т О Р',128,209)
  }))
  const contact = new T.MeshBasicMaterial({transparent:true,opacity:.58,depthWrite:false,color:0x090405})
  for (let i=0;i<13;i++) {
    const a = i*tau/13
    const p = group(parent,[0,h,0],a)
    const divider = group(p,[0,0,0],-tau/26)
    box(divider,brass,[.008,.003,.512],[0,.00155,.402])
    for(const z of [.161,.638]){
      const pin=box(divider,gold,[.014,.003,.014],[0,.003,z])
      pin.rotation.y=Math.PI/4
      ball(divider,red,[0,.004,z],.004,8).scale.y=.65
    }
    box(divider,gold,[.002,.002,.49],[0,.0024,.402])
    for(const s of [-1,1]){
      rod(p, gold,[.022*s,.003,.314],[0,.003,.357],.003)
      rod(p, gold,[.022*s,.003,.314],[0,.003,.325],.003)
    }
    ball(p,gold,[0,.003,.299],.005,8).scale.y=.55
    if (i===0) {
      box(p,brass,[.166,.004,.166],[0,.002,.503])
      label(p,thirteenth,.16,.16,[0,.0045,.503])
      for(const x of [-.077,.077])for(const z of [-.077,.077])
        ball(p,gold,[x,.004,.503+z],.0035,8).scale.y=.63
      continue
    }
    const letter = group(p, [0,0,.504+.009*Math.sin(i*46)],.045*Math.cos(i*16))
    label(letter,contact,.184,.126,[.002,.0005,.002])
    box(letter,ivory,[.178,.003,.117],[0,.002,0])
    const plane = label(letter,paper,.178,.117,[0,.0037,0])
    const uv = plane.geometry.attributes.uv
    for(let j=0;j<uv.count;j++) {
      const u = (512*((i-1)%2) + 4 + 504*uv.getX(j))/1024
      const v = 1-(336*Math.floor((i-1)/2) + 4 + 328*(1-uv.getY(j)))/2048
      uv.setXY(j,u,v)
    }
    for(const s of [-1,1]){
      rod(letter,linework,[.081*s,.0042,-.05],[0,.0042,-.021],.0009,4)
      rod(letter,stationery,[.081*s,.0049,-.051],[0,.0049,-.022],.00076,4)
    }
    ball(letter,wax,[0,.0045,-.022],.0096).scale.set(1.1,.27,1)
    ring(letter,wax,[0,.0067,-.022],.0077,.0011,16)
    for(let j=0;j<4;j++){
      const stamp=group(letter,[0,.0071,-.022],j*tau/8)
      rod(stamp,gold,[0,0,-.0051],[0,0,.0051],.00059,4)
    }
  }
}

function cushion(g:T.Group, mat:T.Material, size:V, at:V, back=false) {
  const geo = new RoundedBoxGeometry(...size, size[0]<.12?3:5, .043)
  const pos = geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    if(back){
      pos.setX(i,x*(.97-.33*y))
      pos.setZ(i,z - x*x*.94 + y*.13 + .016*Math.sin(y*11))
    } else {
      pos.setY(i,y + .25*x*x + .009*Math.cos(z*15))
    }
  }
  // RoundedBoxGeometry shares positions by value only. Average face normals
  // at the UV splits, keeping the upholstery highlight continuous.
  geo.computeVertexNormals()
  const lookup=new Map<string,T.Vector3>(),n=geo.attributes.normal
  const keys:string[]=[]
  for(let i=0;i<pos.count;i++){
    const key=[pos.getX(i),pos.getY(i),pos.getZ(i)].map(x=>Math.round(x*1e5)).join(',')
    keys.push(key)
    if(!lookup.has(key))lookup.set(key,new T.Vector3())
    lookup.get(key)!.add(new T.Vector3().fromBufferAttribute(n,i))
  }
  keys.forEach((k,i)=>{const v=lookup.get(k)!.normalize();n.setXYZ(i,v.x,v.y,v.z)})
  mesh(g,geo,mat,at)
}

function tuftedBack(g:T.Group,leather:T.Material){
  const panel=new T.PlaneGeometry(.452,.51,58,64)
  const pos=panel.attributes.position
  const colors:number[]=[]
  const studs:V[]=[]
  for(let row=-1;row<=1;row++)for(let k=-2;k<=2;k++){
    if((k+row)%2===0)studs.push([k*.053,.072+row*.049,0])
  }
  function skin(x:number,y:number){
    const lift=.135-.66*x*x+y*.13+.014*Math.sin(y*11)
    const edge=Math.max(Math.abs(x)/.226,Math.abs(y)/.255)
    let crease=0
    for(const [a,b] of studs){
      const u=x-a,v=y-b,r2=u*u+v*v
      const fold=Math.abs(Math.abs(u*.93)-Math.abs(v))
      crease+=Math.exp(-r2*1840)*.018+.0088*Math.exp(-fold*fold*29040-r2*718)
    }
    return {z:lift+crease+.082*T.MathUtils.smoothstep(edge,.79,1),crease}
  }
  for(let i=0;i<pos.count;i++){
    const x=-pos.getX(i),y=pos.getY(i)
    const {z,crease}=skin(x,y)
    pos.setXYZ(i,x*(.97-.33*y),.746+y,z)
    const tone=Math.max(.2,1.12-31*crease)
    colors.push(tone,tone,tone)
  }
  panel.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  panel.computeVertexNormals()
  const pressing=leather.clone()
  pressing.vertexColors=true
  mesh(g,panel,pressing)
  for(const [x,y] of studs){
    ball(g,chairInset,[x*(.97-.33*y),.746+y,skin(x,y).z-.0125],.0108,12).scale.z=.62
  }
  // Separate, softly crowned headrest and bolster seam.
  const rest=group(g,[0,1.047,.241])
  rest.rotation.x=.103
  box(rest,leather,[.478,.151,.15],[0,0,0],.055)
  for(const s of [-1,1]){
    cable(rest,piping,[[s*.234,-.04,.02],[s*.238,0,.02],[s*.223,.057,.02],[s*.19,.075,.02],[s*.09,.075,.02],[0,.075,.02]],.0029,15)
    const rail=group(g,[s*.262,.617,.005])
    box(rail,casing,[.036,.037,.398],[0,0,0],.011)
    box(rail,leather,[.051,.03,.388],[0,.019,0],.014)
    box(rail,steel,[.006,.006,.348],[s*.018,-.009,0],.002)
    cable(rail,casing,[[0,0,-.169],[s*.002,-.027,-.191],[s*.001,-.164,-.154],[-s*.026,-.244,-.143],[-s*.091,-.252,-.128]],.014,12)
    ball(rail,brass,[s*.018,-.005,.161],.0068,8)
  }
}

function chair(g:T.Group, leather:T.Material, shadow:T.Material) {
  label(g,shadow,1.04,.96,[0,.009,0])
  rod(g,ebony,[0,.096,0],[0,.356,0],.043,16)
  rod(g,steel,[0,.147,0],[0,.329,0],.044,18)
  ring(g,brass,[0,.159,0],.043,.005,18)
  for(let j=0;j<5;j++){
    const leg = group(g,[0,0,0],tau*j/5)
    box(leg, ebony, [.049,.035,.291], [0,.091,.149],.012).rotation.x=.16
    box(leg, steel, [.038,.006,.254], [0,.109,.155],.002).rotation.x=.16
    rod(leg,steel,[0,.025,.272],[0,.07,.272],.012)
    for(const x of [-.023,.005]){
      rod(leg, ebony,[x,.03,.272],[x+.018,.03,.272],.03,10)
    }
    label(leg,shadow,.152,.148,[0,.008,.272])
  }
  box(g, ebony,[.425,.062,.422],[0,.35,0],.026)
  cushion(g,leather,[.502,.092,.482],[0,.408,0])
  cushion(g,leather,[.508,.59,.08],[0,.746,.263],true)
  tuftedBack(g,leather)
  cushion(g,casing,[.486,.55,.046],[0,.745,.294],true)
  for(const s of [-1,1]){
    const x = s*.165
    cable(g,casing,[[x,.321,.008],[x,.318,.21],[x,.377,.238],[x,.594,.233],[x,.785,.263]],.019,12)
    cable(g,brass,[[x,.315,.202],[x,.354,.247],[x,.558,.25],[x,.747,.277]],.0035,12)
    for(const y of [.526,.731]){
      const z=y<.6?.248:.277
      rod(g,brass,[x,y,z-.014],[x,y,z+.003],.011,12)
      box(g,ebony,[.011,.0018,.002],[x,y,z+.004])
    }
    const edge:V[]=[[0,.417,-.241],[s*.201,.423,-.24],[s*.241,.431,-.228],[s*.251,.439,-.179],[s*.251,.439,.159],[s*.232,.428,.23],[s*.178,.418,.241],[0,.408,.24]]
    cable(g,piping,edge,.0034,22)
    cable(g,seam,edge.map(([x,y,z]):V=>[x,y-.006,z]),.0014,22)
    const rim:V[]=[]
    for(let j=0;j<=14;j++){
      const y=-.269+.54*j/14
      const x=s*.254*(.97-.33*y)
      rim.push([x,.746+y,.263-.254*.254*.94+y*.13+.016*Math.sin(y*11)])
    }
    rim.push([s*.211,1.034,.246],[s*.175,1.041,.258],[s*.091,1.041,.263],[0,1.041,.264])
    cable(g,piping,rim,.0038,32)
    cable(g,seam,rim.map(([x,y,z]):V=>[x,y,z+.006]),.0014,32)
  }
  rod(g,steel,[.1,.316,-.05],[.247,.274,-.016],.006)
  box(g,ebony,[.065,.024,.04],[.249,.274,-.016],.01)
}

export function buildTable(model:T.Group,root:T.Group) {
  const shadow = softShadow()
  const leather = new T.MeshPhysicalMaterial({color:0x514a4b,roughness:.42,metalness:.045,clearcoat:.21,clearcoatRoughness:.3,...surface('seat'),normalScale:new T.Vector2(.18,.18)})
  label(model,shadow,2.84,2.84,[0,.006,0])
  rod(model, ebony,[0,.01,0],[0,.061,0],.533,64,.502)
  rod(model, lacquer,[0,.045,0],[0,.639,0],.414,64,.355)
  for(let i=0;i<36;i++) rod(model, ebony,xyz(tau*i/36,.408,.061),xyz(tau*i/36,.351,.635),.012)
  ring(model,brass,[0,.071,0],.413,.014)
  rod(model, ebony,[0,.583,0],[0,.686,0],.355,64,.935)
  rod(model, lacquer,[0,.681,0],[0,.755,0],1.034,128)
  ring(model, lacquer,[0,.722,0],1.015,.035,128)
  ring(model, brass,[0,.699,0],1.04,.006,128)
  ring(model, gold,[0,.744,0],1.041,.003,128)
  rod(model,ebony,[0,.751,0],[0,.759,0],1.031,128)
  ring(model,steel,[0,.755,0],1.027,.007,128)
  const band=new T.MeshStandardMaterial({color:0xffdead,roughness:.26,metalness:.42,emissive:0xffc579,emissiveIntensity:.62})
  for(const [r,y] of [[1.047,.703],[1.05,.721],[1.047,.739]]){
    ring(model,band,[0,y,0],r,.0038,160)
    ring(model,brass,[0,y-.004,0],r,.0015,160)
  }
  for(const r of [.131,.146,.651,.662,1.013]) ring(model, brass,[0,h+.001,0],r,.003,96)
  envelopes(model)
  const top=carousel(model,root,shadow)
  const seats = []
  const seats3d:T.Group[]=[]
  const frame=new T.Group(),prototype=new T.Group()
  chair(frame,leather,shadow)
  batch(frame,prototype)
  for(let i=0;i<6;i++) {
    const a = -(i+.5)*tau/6
    const [x,,z] = xyz(a,1.43,0)
    const yaw = a+.017*Math.cos(i*73)
    const id = 'hall_0'+(i+1)
    seats.push({id,x,z,yaw})
    const seat=prototype.clone()
    seat.position.set(x,0,z);seat.rotation.y=yaw
    root.add(seat);seats3d.push(seat)
    const pad = group(model,xyz(a,.82,h),.08*Math.cos(i*7)+a)
    label(pad,shadow,.325,.235,[0,.00057,0])
    box(pad,binder,[.226,.003,.158],[0,.002,0],.0014)
    box(pad,ivory,[.217,.005,.148],[0,.0062,0])
    for(let j=0;j<12;j++){
      const x=(j-5.5)*.01672
      cable(pad,brass,[[x,.009,-.066],[x,.015,-.068],[x,.015,-.076],[x,.007,-.079],[x,.002,-.074]],.00093,7)
    }
    box(pad,ivory,[.214,.001,.147],[0,.009,0])
    label(pad,stationery,.214,.147,[0,.0096,0])
    const pen = group(pad,[.142,.0057,.004*Math.cos(4*i)],.15*Math.sin(i*7.1))
    rod(pen,ebony,[0,0,-.07],[0,0,.063],.005)
    rod(pen,brass,[0,0,.063],[0,0,.073],.005,10,.0006)
    rod(pen,brass,[0,0,-.026],[0,0,-.021],.0053)
    rod(pen,lacquer,[0,0,-.071],[0,0,-.024],.00565,12)
    for(const z of [-.069,-.029,.02,.055])rod(pen,gold,[0,0,z],[0,0,z+.00185],.00581,10)
    rod(pen,steel,[0,0,.071],[0,0,.074],.00091)
    cable(pen,brass,[[0,.004,-.067],[0,.007,-.064],[0,.007,-.038],[0,.005,-.036]],.00149,7)
    ball(pen,gold,[0,.006,-.037],.0023)
  }
  return {seats,seats3d,top}
}
