import * as T from 'three'
import {ball,box,cyl,line,ring,mesh,mat,ink,steel,gold,leather,glow,pi,group,bake,place,print,V} from './form'
import {officeSeat} from './collision'

export function buildOffice(scene:T.Scene){
  const room=group(scene),p=group(room,1.15,0,-6.65)
  const desk=group(p),walnut=mat(0x805036,.54),pad=mat(0x273137),paper=mat(0xdcd2bb),red=mat(0xbf4230)
  for(const s of [-1,1]){
    box(desk,ink,s*.964,.36,0,.045,.72,.69,.015)
    box(desk,steel,s*.964,.36,0,.05,.011,.695)
  }
  box(desk,ink,0,.59,-.33,1.93,.22,.04)
  box(desk,ink,0,.73,0,2.14,.055,.8,.015)
  box(desk,walnut,0,.762,0,2.133,.024,.794,.011)
  box(desk,pad,0,.777,.121,1.05,.005,.485,.002)
  // Sound-absorbing ribs and a track for the work light.
  for(let j=0;j<38;j++)box(desk,j%2?walnut:leather,-3.29+j*.115,1.285,-.413,.1,2.57,.034)
  for(const h of [1.86,2.48])box(desk,ink,-.58,h,-.345,3.22,.04,.14)
  for(let j=0;j<9;j++){
    const x=-1.88+j*.062
    box(desk,j%4===0?pad:leather,x,2.04,-.33,.059,.32,.168,.006)
    box(desk,paper,x,2.085,-.239,.039,.122,.004)
  }
  // Live confidence monitor
  box(desk,ink,0,.79,-.185,.39,.026,.21,.012)
  box(desk,ink,0,.99,-.244,.07,.42,.047,.014)
  box(desk,ink,0,1.122,-.19,.717,.433,.064,.016)
  box(desk,steel,0,.92,-.153,.55,.005,.005)
  const green=glow(0x70ffe5)
  ball(desk,green,.332,.926,-.152,.004)
  const panel=place(p,new T.Mesh(new T.PlaneGeometry(.68,.3825),new T.MeshBasicMaterial({toneMapped:false})),0,1.13,-.156)
  const clock=print(512,128,c=>{
    c.fillStyle='#0c1113';c.fillRect(0,0,512,128);c.fillStyle='#ff563a';c.font='bold 82px monospace';c.fillText('19:51:23',55,91)
  })
  box(desk,ink,.605,.858,-.14,.326,.096,.11,.009)
  box(desk,new T.MeshBasicMaterial({map:clock}),.605,.859,-.083,.314,.084,.006)
  const sheet=print(768,1024,c=>{
    c.fillStyle='#fffdf2';c.fillRect(0,0,768,1024)
    c.fillStyle='#22232a';c.font='bold 39px Georgia';c.fillText('Зимняя серия',70,94)
    c.font='26px Georgia';['Проверка связи','Общий план зала','Открытие эфира','Музыкальная пауза','Финальный план'].forEach((a,i)=>{
      c.fillText('0'+(i+1)+'      '+a,70,205+i*134)
      c.fillRect(65,234+i*134,630,2)
    })
    c.fillStyle='#984333';c.font='italic 28px Georgia';c.fillText('Сверить время!',418,279)
  })
  const f=group(desk,-.08,.785,.158);f.rotation.y=.12
  box(f,leather,0,0,0,.301,.009,.362,.004)
  box(f,paper,0,.006,0,.246,.003,.328).rotation.y=-.1
  const face=mesh(f,new T.PlaneGeometry(.24,.32),mat(0xfaf7f1,.7,0,{map:sheet}),0,.009,0)
  face.rotation.x=-pi/2
  cyl(f,gold,.16,.012,0,.005,.162,.005,6).rotation.x=pi/2
  cyl(f,ink,.16,.012,-.087,0,.016,.005).rotation.x=-pi/2
  box(desk,ink,.384,.808,.207,.248,.058,.168,.015)
  for(let j=0;j<5;j++)for(let k=0;k<2;k++){
    box(desk,j===4?red:steel,.301+.042*j,.84,.17+k*.054,.033,.012,.039,.005)
    ball(desk,j===2?green:ink,.301+.042*j,.84,.124,.004)
  }
  // Broadcast mic, spring mount, flexible lead
  cyl(desk,ink,-.4,.793,.045,.111,.025)
  cyl(desk,steel,-.4,.965,.045,.012,.34)
  line(desk,ink,.016,[-.4,1.12,.045],[-.375,1.15,.105],[-.273,1.09,.239])
  line(desk,ink,.004,[-.246,1.07,.2],[-.37,1,.14],[-.404,.97,.042],[-.4,.806,-.18],[-.3,.782,-.39],[0,.52,-.407])
  const mic=group(desk,-.247,1.076,.266);mic.rotation.y=.47;mic.rotation.x=-.3
  cyl(mic,steel,0,0,0,.037,.151).rotation.x=pi/2
  for(let j=-3;j<4;j++)ring(mic,ink,0,0,j*.014,.037,.003)
  ring(mic,ink,0,0,0,.062,.006)
  ball(mic,leather,0,0,.086,.054,.054,.076)
  line(desk,ink,.012,[-.9,.81,.2],[-.93,.913,.086],[-.826,.967,-.01],[-.68,.891,.057],[-.666,.82,.19])
  for(const s of [-1,1]){
    ball(desk,ink,-.785+s*.104,.827,.2,.045,.051,.071)
    ball(desk,leather,-.785+s*.067,.827,.2,.023,.043,.065)
  }
  line(desk,ink,.004,[-.92,.816,.214],[-.982,.79,.254],[-.98,.782,-.39],[-.9,.51,-.404])
  const glass=mat(0xd4effa,.1,.1,{transparent:true,opacity:.35})
  cyl(desk,glass,.789,.84,.145,.042,.13,.035)
  cyl(desk,glass,.789,.816,.145,.039,.084,.034)
  ring(desk,glass,.789,.905,.145,.042,.002).rotation.x=pi/2
  cyl(desk,ink,-.859,.793,-.203,.092,.025)
  line(desk,gold,.009,[-.859,.803,-.203],[-.908,1.24,-.21],[-.89,1.49,-.157],[-.649,1.534,-.06])
  cyl(desk,pad,-.631,1.49,-.06,.066,.136,.144)
  cyl(desk,glow(0xffedbd),-.631,1.421,-.06,.133,.008)
  bake(desk)
  // Light count stays constant when the closed room is culled.
  const deskLight=place(p,new T.PointLight(0xffd296,1.85,2.33,1.55),-.585,1.346,-.01)
  scene.attach(deskLight)
  const chair=group(room,officeSeat.x,0,officeSeat.z)
  box(chair,leather,0,.412,0,.506,.096,.484,.046)
  box(chair,leather,0,.737,.222,.481,.568,.092,.044).rotation.x=.108
  for(const s of [-1,1]) {
    box(chair,ink,s*.26,.503,0,.028,.27,.03)
    box(chair,leather,s*.26,.647,0,.061,.04,.29,.018)
  }
  cyl(chair,steel,0,.24,0,.039,.275)
  cyl(chair,ink,0,.179,0,.052,.16)
  for(let j=0;j<5;j++){
    const a=group(chair);a.rotation.y=2*pi*j/5
    box(a,steel,0,.096,.132,.043,.031,.28,.013).rotation.x=.127
    cyl(a,ink,0,.044,.258,.044,.04).rotation.z=pi/2
  }
  bake(chair)
  const camera=new T.PerspectiveCamera(76,16/9,.044,12)
  camera.layers.enable(1);camera.position.set(1.56,2.55,-2.08);camera.lookAt(0,.84,.12)
  const rt=new T.WebGLRenderTarget(640,360)
  panel.material.map=rt.texture
  let prev=-100,quality=-1
  function monitor(renderer:T.WebGLRenderer,time:number,q:number,mirror:T.Object3D){
    if(time-prev<1/[5,7,10,12][q])return
    if(q!==quality){quality=q;rt.setSize([384,512,640,960][q],[216,288,360,540][q])}
    prev=time
    const c=clock.image.getContext('2d')!
    c.fillStyle='#0c1113';c.fillRect(0,0,512,128);c.fillStyle='#ff563a'
    c.fillText(new Date(71503000+time*1000).toISOString().slice(11,19),55,91);clock.needsUpdate=true
    const v=mirror.visible
    mirror.visible=panel.visible=false
    renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null)
    mirror.visible=v;panel.visible=true
  }
  return {room,chair,monitor}
}

export const gongSpot={x:2.09,z:0,yaw:-Math.PI/2}
export function buildGong(scene:T.Scene){
  const base=group(scene,2.853,0,0);base.rotation.y=-pi/2
  const stand=group(base),ebony=mat(0x361b14,.39)
  for(const s of [-1,1]){
    const x=.528*s
    box(stand,ebony,x,.89,0,.066,1.73,.065,.012)
    box(stand,ebony,x,.059,0,.111,.115,.427,.023)
    for(const y of [.175,1.62,1.69])box(stand,gold,x,y,0,.078,.034,.079,.007)
    ball(stand,gold,x,1.85,0,.043,.069,.043)
    line(stand,ink,.007,[s*.241,1.748,0],[s*.16,1.425,.034],[s*.15,1.389,-.043],[s*.234,1.75,-.03])
  }
  box(stand,ebony,0,1.763,0,1.253,.083,.088,.014)
  box(stand,ebony,0,.445,0,1.1,.059,.066,.009)
  box(stand,gold,.523,1.001,.085,.072,.023,.15,.009)
  bake(stand)
  const pivot=group(base,0,1.719,0),disk=group(pivot,0,-.55,0)
  const brass=mat(0xb78038,.39,.79),edge=mat(0x583215,.52,.68),shiny=mat(0xedb251,.26,.84)
  cyl(disk,edge,0,0,-.016,.405,.054,.403,96).rotation.x=pi/2
  cyl(disk,brass,0,0,.013,.363,.013,.37,96).rotation.x=pi/2
  ball(disk,edge,0,0,.023,.113,.113,.049)
  for(const r of [.112,.146,.325,.349,.398])ring(disk,shiny,0,0,.021,r,.004)
  for(let i=0;i<29;i++)ring(disk,i%3===0?shiny:brass,0,0,.019,.149+.006*i,.0018)
  bake(disk)
  const stick=group(base)
  cyl(stick,ebony,0,.081,0,.016,.468)
  cyl(stick,gold,0,.237,0,.02,.021)
  ball(stick,leather,0,.302,0,.066,.074,.066)
  ring(stick,redFelt,0,.302,0,.065,.006).rotation.x=pi/2
  bake(stick)
  const rest=new V(.513,1.133,.173),strike=new V(.022,1.114,.435),up=new V(.295,1.064,.486)
  const hand=new V()
  function animate(t:number,elapsed:number){
    pivot.rotation.x=elapsed<0?0:.068*Math.sin(elapsed*25)*Math.exp(-elapsed*3.6)
    const f=T.MathUtils.smoothstep
    const pull=f(t,.32,.71)-f(t,.99,1.35),swing=f(t,.715,.855)-f(t,.855,1.078)
    stick.position.copy(rest).lerp(up,pull).lerp(strike,swing)
    stick.rotation.set(-swing*1.39,0,(.42*pull-.15*swing)*(1-swing))
    return stick.getWorldPosition(hand)
  }
  animate(0,-1)
  return {base,animate}
}
const redFelt=mat(0x912f22)
