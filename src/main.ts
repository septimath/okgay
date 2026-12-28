import * as T from 'three'
import {loadSurfaces} from './textures'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {createPark} from './park'
import {createStudio} from './studio'
import {createHouse} from './house'
import {createAvatar} from './avatar'
import {createAudio} from './audio'
import {createUi,loadSettings} from './ui'
import {buildCollision,inHouse,officeSeat,type Point,type Seat} from './collision'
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
 const spawn={x:-3.4,z:18,yaw:-.145,pitch:.087}
 const p={...spawn},exit={x:0,z:0},prev={x:p.x,z:p.z}
 let travel=0,route:Point[]=[],movingChair:T.Group|undefined
 const ground=(x:number,z:number)=>inHouse(x,z)?0:park.height(x,z)
 let third=false,zoom=2.97,dist=0,time=0,phase=0,walk=0,body=p.yaw,sit=0,seated:Seat|null=null,rising=false
 let gesture=-1,handle=0,face=1
 let strike=-1,lastHit=-100,hits=0,hand=new T.Vector3(),y=park.height(p.x,p.z)
 const direction=(a:number,b:number)=>Math.atan2(sin(b-a),cos(b-a))
 function reset(){
   if(seated&&movingChair)movingChair.position.set(seated.x,0,seated.z)
   gesture=-1;walk=0;travel=0;dist=0;Object.assign(p,spawn);Object.assign(prev,p);body=p.yaw;third=false;seated=null;sit=0;rising=false;strike=-1;y=park.height(p.x,p.z)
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
   if(seated){focus='';label=sit===1?'E  ·  Встать':'';return}
   if(strike>=0){label=focus='';return}
   let best=10,choice='',caption=''
   function test(id:string,text:string,x:number,z:number,reach:number,threshold=.31){
     const dx=x-p.x,dz=z-p.z,d=hypot(dx,dz),dot=-(dx*sin(p.yaw)+dz*cos(p.yaw))/(d||1)
     if(d>reach||dot<threshold||!world.visible(p,{x,z}))return
     const target=seats.find(a=>a.id===id)
     if(target&&!world.seatingRoute(p,target))return
     if(id==='gong'&&!world.clearPath([p,gongSpot]))return
     const weight=d*.42-dot-(focus===id?.09:0)
     if(weight<best){best=weight;choice=id;caption=text}
   }
   doors.forEach((door,i)=>{
     const l=world.doors[i]
     test('d'+i,door.target?'Закрыть дверь':'Открыть дверь',lerp(l.x,l.u,.73),lerp(l.z,l.v,.73),1.6,.03)
   })
   for(const seat of seats)test(seat.id,'Сесть',seat.x,seat.z,1.36)
   test('gong','Ударить в гонг',2.63,0,1.32)
   const stalled=doors.some(d=>d.stalled)
   focus=choice;label=stalled?'Отступите, чтобы дверь открылась или закрылась':choice?'E  ·  '+caption:''
 }
 function action(){
   if(strike>=0)return
   if(seated){
     if(sit>=1&&!rising){
       if(!world.clearPath(route,seated)){
         const a=seated
         for(const side of [0,.79,-.79,1.55,-1.55]){
           const target={x:a.x+.72*sin(a.yaw+side),z:a.z+.72*cos(a.yaw+side)}
           const path=world.seatingRoute(target,a)
           if(!world.blocked(target.x,target.z)&&path){route=path;break}
         }
       }
       if(world.clearPath(route,seated)){rising=true;audio.seat()}
     }
     return
   }
   aim()
   if(focus.startsWith('d')){
     const d=doors[Number(focus[1])];handle=d.i;gesture=0
     face=Math.sign(d.p.worldToLocal(new T.Vector3(p.x,1,p.z)).z)||1
     d.target=1-d.target;audio.door(0,d.p.position.z)
   }else if(focus==='gong'){
     strike=0;Object.assign(exit,{x:p.x,z:p.z})
   }else if(focus){
     const seat=seats.find(a=>a.id===focus)!
     const path=world.seatingRoute(p,seat)
     if(!path)return
     seated=seat;route=path;audio.seat()
     movingChair=seat===officeSeat?office.chair:studio.seats3d[studio.seats.indexOf(seat)]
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
   if(gesture>=0){gesture+=dt;if(gesture>.75)gesture=-1}
   doors.forEach(d=>{if(handle!==d.i||gesture<0||gesture>=.105)d.update(dt,p)})
   let moving=false
   if(seated){
     const a=seated
     sit=clamp(sit+dt*(rising?-1.00:.88),0,1)
     const cursor=Math.min(3.9999,smoothstep(sit,0,.94)*4)
     const j=Math.floor(cursor)
     p.x=lerp(route[j].x,route[j+1].x,cursor-j)
     p.z=lerp(route[j].z,route[j+1].z,cursor-j)
     const roll=(smoothstep(sit,.17,.49)-smoothstep(sit,.72,1))*(a===officeSeat?.31:.397)
     movingChair!.position.set(a.x+roll*sin(a.yaw),0,a.z+roll*cos(a.yaw))
     if(!rising&&sit<1){p.yaw+=direction(p.yaw,a.yaw)*dt*9;p.pitch=damp(p.pitch,a===officeSeat?-.155:-.364,8,dt)}
     if(!sit){seated=null;rising=false;movingChair=undefined}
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
     if(moving){
       const angle=direction(body,Math.atan2(prev.x-p.x,prev.z-p.z))
       travel=abs(angle)>PI/2?angle-Math.sign(angle)*PI:angle
     }
     const old=Math.floor(phase/PI)
     phase+=moved*PI/.6
     if(old!==Math.floor(phase/PI)){
       const side=old%2?1:-1,a=Math.atan2(prev.x-p.x,prev.z-p.z)
       const x=p.x+.104*side*cos(a)-.235*sin(a),z=p.z-.104*side*sin(a)-.235*cos(a)
       const path=park.path(x,z)
       tracks.step(x,z,a,side,path)
       audio.step(inHouse(x,z)?z>3.34?'entry':'floor':path?'path':'powder',x,z)
     }
   }
   if(seated||strike>=0){
     const d=hypot(p.x-prev.x,p.z-prev.z)
     moving=d>.003
     phase+=d*PI/.6
   }
   body+=direction(body,seated?seated.yaw:p.yaw)*min(1,dt*16)
   walk=damp(walk,+moving,13,dt)
   y=damp(y,ground(p.x,p.z),23,dt)
 }
 function draw(dt:number,alpha:number){
   const x=lerp(prev.x,p.x,alpha),z=lerp(prev.z,p.z,alpha)
   const inside=inHouse(x,z),inOffice=inside&&z< -4.97,studioView=inside&&z<3.39&&z> -3.39
   const exterior=!studioView||doors[1].t>.01||doors[2].t>.01
   const seatedWeight=smoothstep(sit,.595,.927)
   avatar.root.position.set(x,y,z);avatar.root.rotation.y=body
   const grip=gong.animate(max(0,strike),time-lastHit)
   hand.set(.27,.79,-.07).applyAxisAngle(new T.Vector3(0,1,0),body).add(avatar.root.position)
   hand.lerp(grip,smoothstep(strike,0,.33)-smoothstep(strike,1.32,1.63))
   if(strike<0&&gesture>=0){
     const h=doors[handle].p.localToWorld(new T.Vector3(.993,1.06,.138*face))
     hand.lerp(h,smoothstep(gesture,0,.17)-smoothstep(gesture,.41,.74))
   }
   avatar.update(time,phase,walk,seatedWeight,strike<0&&gesture<0?null:hand,clamp(direction(body,p.yaw),-1.15,1.15),travel*walk,inside?undefined:ground)
   const eye=y+1.65-.45*seatedWeight-(s.bob?.016*walk*cos(2*phase):0)
   const orbit=third?clamp(p.pitch-.152,-1.35,1.16):p.pitch
   const back=new T.Vector3(sin(p.yaw)*cos(orbit),-sin(orbit),cos(p.yaw)*cos(orbit))
   let maxD=0
   function eyePosition(d:number){
     const w=smoothstep(d,.4,2)
     const shoulder=(.225-.12*seatedWeight)*smoothstep(d,0,.6)
     return camera.position.set(x+shoulder*cos(p.yaw),eye-w*(.58-.32*seatedWeight),z-shoulder*sin(p.yaw)).addScaledVector(back,d)
   }
   if(third){
     for(let d=.045;d<=zoom;d+=.045){
       const {x:u,z:v,y:h}=eyePosition(d)
       if(world.blocked(u,v,.138,true)||h<ground(u,v)+.21||inHouse(u,v)&&h>(hypot(u,v)<3.33?3.04:2.41))break
       if(h<1.31&&seats.some(a=>a!==seated&&hypot(u-a.x,v-a.z)<.34))break
       if(h<1.08&&hypot(u,v)<1.1||h<1.58&&u>.12&&u<2.22&&v<-6.24&&v>-7.1)break
       maxD=d
     }
   }
   dist=min(maxD,damp(dist,maxD,10,dt))
   camera.rotation.set(dist>.39?orbit:p.pitch,p.yaw,0,'YXZ')
   if(dist>.39){camera.layers.enable(1);eyePosition(dist)}
   else{
     camera.position.set(x,eye,z)
     camera.layers.disable(1)
     camera.position.x-=sin(p.yaw)*.123;camera.position.z-=cos(p.yaw)*.123
   }
   studio.root.visible=inside||doors[1].t>0||doors[2].t>0
   gong.base.visible=studio.root.visible
   park.root.visible=exterior
   weather.update(camera,dt,inside,exterior,ui.paused)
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
loadSurfaces().then(boot).catch(e=>{console.error(e);document.querySelector('#ui')!.innerHTML='<div id="loading">Не удалось запустить 3D-сцену. Проверьте поддержку WebGL 2 и аппаратное ускорение браузера.</div>'})
