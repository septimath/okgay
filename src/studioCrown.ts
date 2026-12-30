import * as T from 'three'
import {group,mesh,ball,box,ring,cable,material,rod,paint,tau,xyz} from './studioMesh'

const chassis=material(0x151721,.29,.32),graphite=material(0x27242a,.37,.3)
const brass=material(0xdfaa5d,.21,.73),bright=material(0xffdd86,.2,.6)
brass.emissive.setRGB(.073,.035,.015)
const glow=new T.MeshBasicMaterial({color:new T.Color(2.5,1.78,1.04)})
const glass=new T.MeshBasicMaterial({color:0x121520})

// Static standby displays. They have no connection to the pointer or any game state.
function idle(){
  const map=paint(1024,640,c=>{
    c.fillStyle='#080a14';c.fillRect(0,0,1024,640)
    c.textAlign='center'
    for(const [i,t] of ['З Н А Т О К И','Т Е Л Е З Р И Т Е Л И'].entries()){
      c.save()
      c.translate(262+i*500,352)
      c.fillStyle='#f9ebdb'
      c.font='bold 30px Georgia'
      c.fillText(t,0,-244)
      c.shadowColor=i?'#94c4ff':'#db7b91';c.shadowBlur=30
      const edge=c.createLinearGradient(-178,-226,186,214)
      for(const [x,rgb] of [[0,'#787781'],[.18,'#ece5db'],[.3,'#857d7c'],[.6,'#faf8e9'],[.83,'#5f616c'],[1,'#ebdfca']] as const)edge.addColorStop(x,rgb)
      c.fillStyle=edge
      c.beginPath();c.roundRect(-186,-193,372,397,46);c.fill()
      c.shadowBlur=0
      const light=c.createLinearGradient(0,-196,0,195)
      light.addColorStop(0,i?'#405477':'#ca3651')
      light.addColorStop(.62,i?'#24304a':'#881830')
      light.addColorStop(1,i?'#141b34':'#420e24')
      c.fillStyle=light
      c.beginPath();c.roundRect(-174,-182,348,374,39);c.fill()
      c.strokeStyle='#ffffff85';c.lineWidth=2;c.stroke()
      c.fillStyle='#ffffff0d';c.beginPath();c.moveTo(-168,-163);c.lineTo(162,-163);c.lineTo(169,-59);c.lineTo(-168,70);c.fill()
      c.fillStyle=edge;c.font='bold 346px Georgia';c.shadowOffsetY=12;c.shadowBlur=12;c.shadowColor='#06040de8'
      c.fillText('0',0,113)
      c.restore()
    }
  })
  return new T.MeshBasicMaterial({map,color:0xc3d2ed})
}

function sidelight(red:boolean){
  // Original winter night graphic for the two lateral panels.
  const map=paint(768,432,c=>{
    const f=c.createRadialGradient(574,92,8,510,145,531)
    f.addColorStop(0,red?'#e99556':'#61a3db')
    f.addColorStop(.24,red?'#96313c':'#12476e')
    f.addColorStop(.64,red?'#3a1326':'#0a1c3a')
    f.addColorStop(1,'#07080f')
    c.fillStyle=f;c.fillRect(0,0,768,432)
    let seed=red?77:814
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
    c.globalCompositeOperation='lighter'
    for(let j=0;j<288;j++){
      const x=rand()*768,y=rand()*432
      c.fillStyle=j%11?'#f8dfbb72':'#ffdee01d'
      c.beginPath();c.arc(x,y,j%11?rand()*2.5:rand()*19,0,tau);c.fill()
    }
    c.translate(343,420)
    c.strokeStyle=red?'#fac47a88':'#98cdf287'
    for(const r of [263,272,289,306,314,388]){
      c.lineWidth=r===272?4:1.4
      c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
    }
    for(let k=0;k<156;k++){
      c.rotate(tau/156)
      c.beginPath();c.moveTo(0,274);c.lineTo(0,k%3?285:303);c.stroke()
    }
  })
  return new T.MeshBasicMaterial({color:0xb9bccd,map})
}

export function buildCrown(model:T.Group){
  const score=idle()
  const fixture=group(model)
  rod(fixture,chassis,[0,2.47,0],[0,3.12,0],.087,24)
  for(const [y,r] of [[2.409,.506],[2.742,.575],[2.86,.62],[2.966,.662]]){
    ring(fixture,chassis,[0,y,0],r,.025,96)
    ring(fixture,brass,[0,y+.009,0],r+.017,.012,96)
    ring(fixture,bright,[0,y+.015,0],r+.021,.0035,96)
  }
  for(let i=0;i<6;i++){
    const a=(i+.5)*tau/6
    const mount=group(fixture,[0,0,0],a)
    rod(mount,chassis,[0,2.67,.497],[0,3.163,.129],.022)
    rod(mount,brass,[0,2.681,.54],[0,2.97,.66],.009)
    cable(mount,graphite,[[0,3.07,.095],[.058,2.982,.214],[.076,2.786,.283],[0,2.632,.437]],.007,8)
    for(const r of [.24,.35,.465]){
      ball(mount,brass,[0,3.27-r*1.26,r],.021,8)
    }
    const screen=group(mount,[0,2.54,.496])
    screen.rotation.x=.365
    box(screen,chassis,[.532,.332,.068],[0,0,0],.015)
    box(screen,glass,[.512,.312,.006],[0,0,.035])
    mesh(screen,new T.PlaneGeometry(.489,.292),score,[0,0,.039])
    for(const s of [-1,1]){
      box(screen,graphite,[.012,.317,.052],[.261*s,0,-.005],.004)
      for(const y of [-.14,.14])rod(screen,brass,[.255*s,y,.033],[.255*s,y,.037],.0035)
    }
    for(const y of [2.834,2.948]){
      rod(mount,chassis,[0,y-.02,.569],[0,y+.022,.559],.037,10)
      ball(mount,glow,[0,y-.019,.571],.026,8).scale.y=.21
    }
  }
  // A recessed instrument housing rather than a solid plate across the light cone.
  rod(fixture,chassis,[0,2.274,0],[0,2.506,0],.145,44,.218)
  for(const [y,r] of [[2.273,.147],[2.348,.171],[2.432,.197]])ring(fixture,brass,[0,y,0],r,.006)
  rod(fixture,graphite,[0,2.214,0],[0,2.29,0],.074,32)
  ring(fixture,bright,[0,2.217,0],.073,.0035)
  ball(fixture,glass,[0,2.207,0],.056).scale.y=.33
  for(const s of [-1,1]){
    const a=s*1.93
    const frame=group(model,xyz(a,2.959,2.126),a+Math.PI)
    frame.rotation.x=.095
    box(frame,chassis,[.978,.606,.101],[0,0,0],.014)
    box(frame,brass,[.984,.604,.046],[0,0,.039],.016)
    box(frame,graphite,[.888,.512,.021],[0,0,.061],.009)
    mesh(frame,new T.PlaneGeometry(.872,.491),sidelight(s>0),[0,0,.072])
    for(const x of [-.32,.32]){
      rod(frame,chassis,[x,.292,0],[x,1.065,.053],.014)
      for(const y of [.32,.968])rod(frame,brass,[x,y,0],[x,y+.036,0],.021)
    }
  }
}
