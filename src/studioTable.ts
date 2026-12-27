import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ball, box, cable, group, label, material, mesh, paint, ring, rod, tau, xyz, type V } from './studioMesh'

const h = 0.76
const lacquer = material(0x351a17, .24, .14)
const ebony = material(0x151317, .27, .18)
const red = material(0xc11019, .2, .32)
const brass = material(0xeab264, .25, .78)
const steel = material(0xc4d7e8, .21, .8)
const gold = material(0xffcf72, .2, .58)
const seam = material(0x615459, .53)
const ivory = material(0xe9ddc4, .82)
const stationery = material(0xf4f1e7, .74)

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

// An original small brass carousel on the central spindle. Its axle is local +Y.
function spinner(parent: T.Group, shadow: T.Material) {
  const spindle = group(parent, [0,h,0])
  label(spindle, shadow, .34, .34, [0,.0008,0])
  const turn = (m: T.Material, profile: [number, number][]) =>
    mesh(spindle, new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)), 64), m)
  turn(ebony, [[.073,.001],[.073,.009],[.064,.015],[.016,.015]])
  turn(red, [[.068,.009],[.067,.018],[.052,.026],[.038,.03],[.023,.045],[.018,.053]])
  ring(spindle, gold, [0,.018,0], .065,.002)
  rod(spindle, brass, [0,.012,0],[0,.271,0], .012, 24)
  turn(red, [[.015,.055],[.039,.06],[.068,.071],[.089,.088],[.097,.101],[.098,.112],[.01,.112]])
  for(const [r,y] of [[.03,.057],[.057,.065],[.076,.077],[.092,.094],[.098,.107],[.098,.113]])
    ring(spindle, gold, [0,y,0], r,.002)
  const glass = material(0xc1daed,.1,.3)
  glass.transparent = true
  glass.opacity = .2
  glass.depthWrite = false
  turn(glass, [[.097,.112],[.098,.124],[.092,.15],[.077,.176],[.053,.192],[.024,.202],[.012,.202]])
  turn(brass, [[.016,.102],[.036,.146],[.03,.178],[.034,.195],[.028,.21],[.017,.214]])
  for(let i=0;i<10;i++){
    const a = tau*i/10
    const p = group(spindle,[0,0,0],a)
    rod(p,gold,[0,.113,.064],[0,.166,.064],.0016)
    ball(p, i%2 ? red : gold, [0,.14,.064],.012).scale.set(1,1.25,.7)
    ball(p, gold,[0,.159,.064],.0035)
    cable(p, brass,[[0,.114,.097],[0,.15,.091],[0,.181,.071],[0,.203,.022]],.0011,8)
  }
  turn(red, [[.029,.205],[.031,.209],[.026,.215],[.013,.217],[.011,.242]])
  ring(spindle, gold, [0,.21,0],.03,.0018)
  turn(red, [[.012,.239],[.029,.246],[.036,.255],[.036,.26],[.029,.269],[.017,.273],[0,.274]])
  ring(spindle, brass, [0,.256,0],.036,.0015)
  const pointer = group(spindle, [0,.051,0], -.77)
  box(pointer, gold,[.014,.005,.33],[0,0,.074],.002)
  box(pointer, red,[.009,.005,.33],[0,.001,.074])
  box(pointer, brass,[.033,.011,.049],[0,0,-.092],.004)
  const tip = new T.Shape()
  tip.moveTo(-.027,-.204)
  tip.lineTo(0,-.285)
  tip.lineTo(.027,-.204)
  tip.lineTo(0,-.22)
  tip.closePath()
  mesh(pointer,new T.ExtrudeGeometry(tip,{depth:.004,bevelSize:.001,bevelThickness:.001,bevelSegments:1}),red).rotation.x=-Math.PI/2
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
      c.beginPath()
      c.moveTo(22,21); c.lineTo(256,107); c.lineTo(490,21); c.stroke()
      c.font='bold 46px Georgia'
      c.textAlign='center'
      c.fillStyle='#25222c'
      c.fillText(city,256,221)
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
    box(divider,brass,[.007,.003,.512],[0,.0014,.402])
    box(divider,gold,[.002,.002,.49],[0,.0024,.402])
    for(const s of [-1,1]){
      rod(p, gold,[.022*s,.003,.314],[0,.003,.357],.003)
      rod(p, gold,[.022*s,.003,.314],[0,.003,.325],.003)
    }
    if (i===0) {
      box(p,brass,[.166,.004,.166],[0,.002,.503])
      label(p,thirteenth,.16,.16,[0,.0045,.503])
      continue
    }
    const letter = group(p, [0,0,.509+.003*Math.sin(i*46)],.016*Math.cos(i*16))
    label(letter,contact,.184,.126,[.002,.0005,.002])
    box(letter,ivory,[.178,.003,.117],[0,.002,0])
    const plane = label(letter,paper,.178,.117,[0,.0037,0])
    const uv = plane.geometry.attributes.uv
    for(let j=0;j<uv.count;j++) {
      const u = (512*((i-1)%2) + 4 + 504*uv.getX(j))/1024
      const v = 1-(336*Math.floor((i-1)/2) + 4 + 328*(1-uv.getY(j)))/2048
      uv.setXY(j,u,v)
    }
    for(const s of [-1,1]) rod(letter, ivory,[.083*s,.004,-.05],[0,.004,-.022],.0008,4)
  }
}

function cushion(g:T.Group, mat:T.Material, size:V, at:V, back=false) {
  const geo = new RoundedBoxGeometry(...size, 3, .042)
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
  geo.computeVertexNormals()
  mesh(g,geo,mat,at)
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
  cushion(g,leather,[.508,.59,.099],[0,.746,.213],true)
  for(const s of [-1,1]) {
    const x = s*.189
    cable(g,lacquer,[[x,.327,.008],[x,.319,.22],[x,.388,.267],[x,.608,.255],[x,.802,.252]],.021,10)
    for(const y of [.526,.751]) ball(g,brass,[x,y,.254],.01)
    cable(g,seam,[[s*.24,.425,-.173],[s*.25,.428,.165],[s*.207,.425,.234],[0,.416,.236]],.0023,10)
    cable(g,seam,[[s*.254,.514,.123],[s*.241,.72,.156],[s*.217,.99,.193],[s*.174,1.036,.206],[0,1.04,.25]],.0026,16)
  }
  rod(g,steel,[.1,.316,-.05],[.247,.274,-.016],.006)
  box(g,ebony,[.065,.024,.04],[.249,.274,-.016],.01)
}

export function buildTable(model:T.Group) {
  const shadow = softShadow()
  const leather = material(0x26232b,.42,.08,paint(256,256,c=>{
    for(let i=0;i<65536;i++){
      const shade = 211+Math.round(37*(.5+.5*Math.sin(364*i)*Math.cos(i/9)))
      c.fillStyle='rgb('+shade+','+shade+','+shade+')'
      c.fillRect(i%256,i>>8,1,1)
    }
  }))
  leather.bumpMap=leather.map
  leather.bumpScale=.00045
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
  for(const r of [.131,.146,.651,.662,1.013]) ring(model, brass,[0,h+.001,0],r,.003,96)
  envelopes(model)
  spinner(model,shadow)
  const seats = []
  for(let i=0;i<6;i++) {
    const a = -(i+.5)*tau/6
    const [x,,z] = xyz(a,1.43,0)
    const yaw = a+.017*Math.cos(i*73)
    const id = 'hall_0'+(i+1)
    seats.push({id,x,z,yaw})
    chair(group(model,[x,0,z],yaw),leather,shadow)
    const pad = group(model,xyz(a,.82,h),.08*Math.cos(i*7)+a)
    box(pad,ivory,[.217,.008,.148],[0,.0042,0])
    box(pad,stationery,[.214,.001,.147],[0,.009,0])
    box(pad,red,[.21,.001,.005],[0,.0095,-.065])
    const pen = group(pad,[.14,.005,0],.08*Math.sin(i*6.87))
    rod(pen,ebony,[0,0,-.07],[0,0,.063],.005)
    rod(pen,brass,[0,0,.063],[0,0,.073],.005,10,.0006)
    rod(pen,brass,[0,0,-.026],[0,0,-.021],.0053)
    box(pen,steel,[.003,.003,.037],[0,.005,-.054])
  }
  return seats
}
