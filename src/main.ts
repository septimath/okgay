import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {createPark} from './park'
import {createStudio} from './studio'
import {createHouse} from './house'
import {createAvatar} from './avatar'
import {createAudio} from './audio'
import {createUi,loadSettings} from './ui'
import {buildCollision,inHouse,officeSeat,type Seat} from './collision'
import {buildDoors} from './doors'
import {buildGong,buildOffice,gongSpot} from './props'
import {climate,footprints} from './climate'

const {sin,cos,PI,hypot,abs,min,max}=Math
const {smoothstep,damp,lerp,clamp}=T.MathUtils
function boot(){
 const canvas=document.querySelector('canvas')!
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 renderer.toneMapping=T.AgXToneMapping
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(62,1,.025,170)
 const env=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer)
 scene.environment=pmrem.fromScene(env,.04).texture;pmrem.dispose();env.dispose()
 const s=loadSettings(),audio=createAudio(),park=createPark(scene),house=createHouse(scene),studio=createStudio(scene)
 const office=buildOffice(scene),gong=buildGong(scene),avatar=createAvatar(scene)
 const seats=[...studio.seats,officeSeat],world=buildCollision(seats,park.trunks),doors=buildDoors(scene,world.doors)
 const weather=climate(scene,renderer,park.lamps,s),tracks=footprints(scene,park.height)
 const keys=new Set<string>()
 const spawn={x:-3.4,z:18,yaw:-.255,pitch:.087}
 const p={...spawn},exit={x:0,z:0},prev={x:p.x,z:p.z}
 let third=false,zoom=2.58,dist=0,time=0,phase=0,walk=0,body=p.yaw,sit=0,seated:Seat|null=null,rising=false
 let strike=-1,lastHit=-100,hits=0,hand=new T.Vector3(),y=park.height(p.x,p.z)
 const direction=(a:number,b:number)=>Math.atan2(sin(b-a),cos(b-a))
 function reset(){
   Object.assign(p,spawn);Object.assign(prev,p);body=p.yaw;third=false;seated=null;sit=0;rising=false;strike=-1;y=park.height(p.x,p.z)
 }
 function resize(){
   const ratio=min(devicePixelRatio,[.76,1,1.25,1.6][s.quality],[720,900,1080,1440][s.quality]/innerHeight)
   renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false)
   camera.aspect=innerWidth/innerHeight;camera.fov=s.fov;camera.updateProjectionMatrix()
 }
 let hadLock=false
 function lock(){try{canvas.requestPointerLock()?.catch(()=>{})}catch{}}
 const ui=createUi(s,()=>{canvas.focus();audio.resume();lock()},reset,resize)
 function pause(){if(!ui.active)return;keys.clear();ui.pause();audio.pause();if(document.pointerLockElement)document.exitPointerLock()}
 addEventListener('blur',pause);addEventListener('resize',resize)
 document.addEventListener('pointerlockchange',()=>{
   if(!document.pointerLockElement&&hadLock)pause()
   hadLock=!!document.pointerLockElement
 })
 canvas.onclick=()=>{if(ui.active&&!document.pointerLockElement)lock()}
 addEventListener('mousemove',e=>{
   if(!ui.active||(!document.pointerLockElement&&!(e.buttons&1)))return
   p.yaw-=e.movementX*.000023*s.sens
   p.pitch=clamp(p.pitch-e.movementY*.000023*s.sens*(s.invert?-1:1),-1.49,1.47)
 })
 addEventListener('wheel',e=>{if(ui.active)zoom=clamp(zoom+e.deltaY*.002,.62,4.2)})
 addEventListener('keyup',e=>keys.delete(e.code))
 let focus='',label=''
 function aim(){
   if(seated){focus='';label='E  ·  Встать';return}
   if(strike>=0){label=focus='';return}
   let best=10,choice='',caption=''
   function test(id:string,text:string,x:number,z:number,reach:number,threshold=.31){
     const dx=x-p.x,dz=z-p.z,d=hypot(dx,dz),dot=-(dx*sin(p.yaw)+dz*cos(p.yaw))/(d||1)
     if(d>reach||dot<threshold||!world.visible(p,{x,z}))return
     const weight=d*.42-dot-(focus===id?.09:0)
     if(weight<best){best=weight;choice=id;caption=text}
   }
   doors.forEach((door,i)=>{
     const l=world.doors[i]
     test('d'+i,door.stalled?'Отойти от двери':door.target?'Закрыть дверь':'Открыть дверь',lerp(l.x,l.u,.73),lerp(l.z,l.v,.73),1.6,.03)
   })
   for(const seat of seats)test(seat.id,'Сесть',seat.x,seat.z,1.36)
   test('gong','Ударить в гонг',2.63,0,1.32)
   focus=choice;label=choice?'E  ·  '+caption:''
 }
 function action(){
   if(strike>=0)return
   if(seated){if(sit>=1){rising=true;audio.seat()}return}
   aim()
   if(focus.startsWith('d')){
     const d=doors[Number(focus[1])];d.target=1-d.target;audio.door(0,d.p.position.z)
   }else if(focus==='gong'){
     strike=0;Object.assign(exit,{x:p.x,z:p.z})
   }else if(focus){
     seated=seats.find(a=>a.id===focus)!;exit.x=p.x;exit.z=p.z;audio.seat()
   }
 }
 addEventListener('keydown',e=>{
   if(e.repeat)return
   if(e.code==='Escape'){if(ui.active)pause();else if(ui.paused)ui.play();else ui.intro();return}
   if(!ui.active)return
   keys.add(e.code)
   if(e.code==='KeyV')third=!third
   if(e.code==='KeyH')ui.toggle()
   if(e.code==='KeyE')action()
 })
 const k=(code:string)=>+keys.has(code)
 function step(dt:number){
   time+=dt;prev.x=p.x;prev.z=p.z
   doors.forEach(d=>d.update(dt,p))
   let moving=false
   if(seated){
     const a=seated
     sit=clamp(sit+dt*(rising?-1.68:1.48),0,1)
     const w=smoothstep(sit,0,.82)
     p.x=lerp(exit.x,a.x,w);p.z=lerp(exit.z,a.z,w)
     if(!rising&&sit<1){p.yaw+=direction(p.yaw,a.yaw)*dt*9;p.pitch=damp(p.pitch,a===officeSeat?-.155:-.364,8,dt)}
     if(!sit){seated=null;rising=false}
   }else if(strike>=0){
     const prevT=strike;strike+=dt
     const v=smoothstep(strike,0,.28)
     p.x=lerp(exit.x,gongSpot.x,v);p.z=lerp(exit.z,0,v)
     if(strike<.4){p.yaw+=direction(p.yaw,-PI/2)*dt*14;p.pitch=damp(p.pitch,-.49,14,dt)}
     if(strike>=.855&&prevT<.855){audio.gong();lastHit=time;hits++}
     if(strike>=1.64)strike=-1
   }else{
     const f=k('KeyW')-k('KeyS'),r=k('KeyD')-k('KeyA')
     const speed=k('ShiftLeft')||k('ShiftRight')?2.6:1.45
     const d=speed*dt/(hypot(f,r)||1)
     if(f||r)world.slide(p,d*(r*cos(p.yaw)-f*sin(p.yaw)),d*(-f*cos(p.yaw)-r*sin(p.yaw)))
     const moved=hypot(p.x-prev.x,p.z-prev.z)
     moving=moved>.001
     const old=Math.floor(phase/PI)
     phase+=moved*PI/.6
     if(old!==Math.floor(phase/PI)){
       const side=old%2?-1:1,a=Math.atan2(prev.x-p.x,prev.z-p.z)
       const x=p.x+.104*side*cos(a)-.235*sin(a),z=p.z-.104*side*sin(a)-.235*cos(a)
       const path=park.path(x,z)
       tracks.step(x,z,a,side,path)
       audio.step(inHouse(x,z)?z>3.34?'entry':'floor':path?'path':'powder',x,z)
     }
   }
   body+=direction(body,seated?seated.yaw:p.yaw)*min(1,dt*16)
   walk=damp(walk,+moving,13,dt)
   y=damp(y,inHouse(p.x,p.z)?0:park.height(p.x,p.z),19,dt)
 }
 function draw(dt:number,alpha:number){
   const x=lerp(prev.x,p.x,alpha),z=lerp(prev.z,p.z,alpha)
   const inside=inHouse(x,z),inOffice=inside&&z< -4.97,studioView=inside&&z<3.39&&z> -3.39
   const exterior=!studioView||doors[1].t>.01||doors[2].t>.01
   const seatedWeight=smoothstep(sit,.25,1)
   avatar.root.position.set(x,y,z);avatar.root.rotation.y=body
   const grip=gong.animate(max(0,strike),time-lastHit)
   hand.set(.27,.79,-.07).applyAxisAngle(new T.Vector3(0,1,0),body).add(avatar.root.position)
   hand.lerp(grip,smoothstep(strike,0,.33)-smoothstep(strike,1.32,1.63))
   avatar.update(time,phase,walk,seatedWeight,strike<0?null:hand,clamp(direction(body,p.yaw),-1.15,1.15))
   const eye=y+1.65-.45*seatedWeight-(s.bob?.016*walk*cos(2*phase):0)
   camera.rotation.set(p.pitch,p.yaw,0,'YXZ')
   const back=new T.Vector3(0,0,1).applyQuaternion(camera.quaternion)
   let maxD=0
   if(third){
     for(let d=.06;d<=zoom;d+=.06){
       const u=x+d*back.x,v=z+d*back.z,h=eye+d*(back.y+.13)
       if(world.blocked(u,v,.145,true)||h<(inside?.25:park.height(u,v)+.2)||(inside&&h>(studioView?3.06:2.42)))break
       maxD=d
     }
   }
   dist=min(maxD,damp(dist,maxD,9,dt))
   camera.position.set(x,eye,z)
   if(dist>.31){camera.layers.enable(1);camera.position.addScaledVector(back,dist);camera.position.y+=dist*.13}
   else{camera.layers.disable(1);camera.position.x-=sin(p.yaw)*.11;camera.position.z-=cos(p.yaw)*.11}
   studio.root.visible=inside||doors[1].t>0||doors[2].t>0
   gong.base.visible=studio.root.visible
   park.root.visible=exterior
   weather.update(camera,dt,inside,exterior)
   const w=weather.state
   park.update(time,w.night,w.wind,s.quality);house.update(w.night,doors[0].t)
   studio.update(time,s.quality);tracks.age(dt,w.snow,s.quality)
   if(inOffice||inside&&z< -3.38&&doors[3].t>0)office.monitor(renderer,time,s.quality,studio.mirror)
   audio.update(camera,w.wind,w.indoor,+inOffice,doors[3].t,[s.volume/100,s.ambient/100,s.actions/100])
   aim();ui.show(label);renderer.render(scene,camera)
 }
 let accum=0,then=performance.now()
 function frame(now:number){
   const dt=min(.1,max(0,(now-then)/1000));then=now
   if(ui.active){
     accum+=dt
     while(accum>=1/90){step(1/90);accum-=1/90}
   }else if(!ui.paused)time+=dt
   draw(ui.paused?0:dt,accum*90)
   requestAnimationFrame(frame)
 }
 if(location.hostname==='127.0.0.1'&&location.hash==='#check')Object.assign(window,{qa:{p,prev,s,keys,step,draw,action,doors,seats,world,weather,camera,renderer,reset,get state(){return {focus,label,hits,sit,third,strike,time}}}})
 frame(then)
}
try{boot()}catch(e){console.error(e);document.querySelector('#ui')!.innerHTML='<div id="loading">Не удалось запустить 3D-сцену. Проверьте поддержку WebGL 2 и аппаратное ускорение браузера.</div>'}
