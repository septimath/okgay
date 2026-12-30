import * as T from 'three'
import {V,pi,print,place} from './form'
import {inHouse} from './collision'
import type {Settings} from './ui'
const {lerp,smoothstep,damp}=T.MathUtils
const C=T.Color
const moments=[
  [0,   0x0b132f,0x465378,0x7998dd,.17,.29,1],
  [420, 0x192348,0x72647d,0x8da9e7,.19,.42,.94],
  [540, 0x698bc0,0xffb69b,0xb7d1ff,2.28,1.05,.38],
  [780, 0x447cc2,0xe5f4ff,0xc9e3ff,2.89,1.4,.04],
  [910, 0x4465a3,0xffc494,0xbfd6ff,1.94,1.13,.22],
  [980, 0x122656,0xd4947c,0x719be3,.44,.49,.92],
  [1050,0x101e3e,0x4d587c,0x84aaff,.23,.38,1],
  [1350,0x051026,0x22365c,0x4d72bd,.09,.23,1],
  [1440,0x0b132f,0x465378,0x7998dd,.17,.29,1]]
function particles(scene:T.Scene,lights:T.Vector3[]){
  const total=42000
  const geo=new T.BufferGeometry()
  let rand=349901
  const seeds=Float32Array.from({length:total*3},()=>((rand=Math.imul(rand,1664525)+1013904223)>>>0)/4294967296)
  geo.setAttribute('position',new T.BufferAttribute(seeds,3))
  const uniforms={eye:{value:new V()},t:{value:0},drift:{value:new T.Vector2()},pixels:{value:720},night:{value:0},lamps:{value:lights.slice(0,5)}}
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
    vertexShader:`
    uniform vec3 eye, lamps[5];
    uniform float t,pixels,night;
    uniform vec2 drift;
    varying float intensity,warmth;
    void main(){
      float seed=fract(position.x*17.2+position.z*35.1);
      float s=.71+seed*.92;
      float sway=sin(position.y*58.+t*(.51+position.x));
      vec3 p=position*vec3(34.,16.,34.);
      p.xz+=drift*(.76+.47*seed)+vec2(sway,cos(t*.87+seed*25.))*.31;
      p.y-=t*s;
      vec3 size=vec3(34.,16.,34.);
      p=mod(p-eye+size*.5,size)-size*.5+eye;
      vec4 view=modelViewMatrix*vec4(p,1.);
      float d=distance(eye,p);
      intensity=(1.-smoothstep(11.,17.,d))*smoothstep(.25,1.2,d)*(1.-smoothstep(6.,8.,abs(p.y-eye.y)));
      if((length(p.xz)<3.85 && p.y<5.55) || (abs(p.x)<1.47 && p.z>=3. && p.z<5.13 && p.y<3.55) ||
        (abs(p.x)<2.64 && p.z< -2.32 && p.z> -7.48 && p.y<3.03)) intensity=0.;
      warmth=0.;
      for(int i=0;i<5;i++)warmth=max(warmth,1.-smoothstep(.35,4.6,distance(p,lamps[i])));
      warmth*=night;
      warmth=max(warmth,(1.-smoothstep(.48,3.4,distance(p,vec3(0.,1.93,5.1))))*night);
      intensity*=.57+seed*.31-.11*night+warmth*.52;
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp(pixels*.016*s/max(-view.z,.15),1.74,12.);
    }`,
    fragmentShader:`
    varying float intensity,warmth;
    void main(){
      float alpha=(1.-smoothstep(.1,.5,length(gl_PointCoord-.5)))*intensity;
      if(alpha<.01)discard;
      gl_FragColor=vec4(mix(vec3(.79,.87,1.),vec3(1.,.84,.62),warmth),alpha);
    }`})
  const flakes=new T.Points(geo,material);flakes.frustumCulled=false;scene.add(flakes)
  return {flakes,uniforms,update(dt:number,snow:number,wind:number,q:number,angle:number){
    uniforms.t.value+=dt
    uniforms.drift.value.x+=Math.sin(angle)*wind*dt*4.4
    uniforms.drift.value.y+=Math.cos(angle)*wind*dt*4.4
    geo.setDrawRange(0,Math.floor([14800,25800,35000,total][q]*snow))
  }}
}

export function climate(scene:T.Scene,renderer:T.WebGLRenderer,lamps:T.Vector3[],s:Settings){
  const hemi=place(scene,new T.HemisphereLight(0xabc7fb,0x615769,.7))
  const sun=place(scene,new T.DirectionalLight(0xffd4ae,1))
  sun.shadow.camera.layers.enable(1);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
  Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:.2,far:90})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.0003;sun.shadow.normalBias=.024;sun.shadow.radius=2
  const sky={zenith:{value:new C()},edge:{value:new C()},sunDir:{value:new V()},strength:{value:0}}
  const dome=new T.Mesh(new T.SphereGeometry(125,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:sky,
    vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 zenith,edge,sunDir;
      uniform float strength;
      varying vec3 dir;
      void main(){
        vec3 d=normalize(dir);
        float mu=max(0.,dot(d,sunDir));
        vec3 c=mix(edge,zenith,1.-exp(-max(d.y,0.)*10.));
        c+=vec3(1.,.66,.36)*strength*(pow(mu,28.)*.25+pow(mu,820.)*.44+smoothstep(.99992,.99996,mu)*3.);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}))
  dome.renderOrder=99;scene.add(dome)
  const fog=new T.FogExp2(0x7989aa,.023);scene.fog=fog
  const snow=particles(scene,lamps)
  const state={wind:s.wind*.01,snow:s.snow*.01,fog:s.fog*.01,cloud:s.cloud*.01,night:1,minute:s.minute,indoor:0,azimuth:s.azimuth}
  const temp=new C(),grey=new C(0x8794a7)
  let shadowAge=99,initial=true
  function update(camera:T.Camera,dt:number,indoor:boolean,visible:boolean,instant=false){
    const a=state
    if(s.auto)s.minute=(s.minute+dt*24/s.day)%1440
    const diff=((s.minute-a.minute+2160)%1440)-720
    const k=instant||initial?1:1-Math.exp(-dt*1.95)
    a.minute=(1440+a.minute+diff*k)%1440
    for(const key of ['wind','snow','fog','cloud'] as const)a[key]=lerp(a[key],s[key]*.01,k)
    a.azimuth+=((s.azimuth-a.azimuth+540)%360-180)*k
    a.indoor=instant?+indoor:damp(a.indoor,+indoor,3,dt)
    initial=false
    const i=moments.findIndex(r=>r[0]>a.minute)
    const l=moments[i-1],r=moments[i],w=smoothstep(a.minute,l[0],r[0])
    const value=(j:number)=>lerp(l[j],r[j],w)
    const color=(c:T.Color,j:number)=>c.setHex(l[j]).lerp(temp.setHex(r[j]),w)
    a.night=value(6)
    color(sky.edge.value,2).lerp(grey,a.cloud*.23)
    color(sky.zenith.value,1).lerp(grey,a.cloud*(1-.8*a.night)*.58)
    const az=(a.minute-740)/1440*pi*2
    sky.sunDir.value.set(Math.sin(az),.09+.29*Math.max(0,Math.cos(az*2)),Math.cos(az)).normalize()
    sky.strength.value=(1-a.night)*(1-a.cloud)
    dome.visible=visible
    dome.position.copy(camera.position)
    // Preserve the last sun depth map through enclosed shots.
    if(visible&&!sun.shadow.autoUpdate){sun.shadow.needsUpdate=true;shadowAge=99}
    sun.shadow.autoUpdate=visible
    color(hemi.color,3)
    hemi.intensity=lerp(value(5)+a.cloud*.18,.46,a.indoor)
    sun.position.copy(sky.sunDir.value).multiplyScalar(47)
    sun.color.setHex(0xffd4a3).lerp(temp.setHex(0x6196ff),a.night)
    sun.intensity=value(4)*(1-a.cloud*.74)*(1-.92*a.indoor)
    scene.environmentIntensity=.88*a.indoor+(.2-.17*a.night)*(1-a.indoor)
    fog.color.copy(sky.edge.value).lerp(sky.zenith.value,.54+.35*a.night)
    fog.density=(.017+.031*a.fog+.011*a.snow)*(1-.64*a.indoor)
    renderer.toneMappingExposure=(.99+.08*a.night-.08*a.indoor)*s.brightness*.01
    const u=snow.uniforms
    u.eye.value.copy(camera.position);u.night.value=a.night;u.pixels.value=renderer.domElement.height
    snow.flakes.visible=visible;snow.update(dt,a.snow,a.wind,s.quality,a.azimuth*pi/180)
    shadowAge+=dt
    if(instant||shadowAge>[1,.18,.083,.041][s.quality]){
      renderer.shadowMap.needsUpdate=true;shadowAge=0
    }
  }
  return {update,state}
}

export function footprints(scene:T.Scene,getY:(x:number,z:number)=>number){
  const stamp=print(96,192,c=>{
    c.clearRect(0,0,96,192)
    c.beginPath();c.roundRect(16,10,64,105,29);c.roundRect(21,118,54,60,13)
    c.shadowColor='#263754';c.shadowBlur=8;c.fillStyle='#455065';c.fill()
    c.shadowBlur=0;c.clip()
    for(let j=0;j<16;j++){
      c.strokeStyle='#939daa';c.lineWidth=5;c.beginPath();c.moveTo(15,j*12);c.lineTo(52,j*12+9);c.lineTo(82,j*12);c.stroke()
    }
  })
  const n=280,mat=new T.MeshBasicMaterial({map:stamp,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1})
  const base=new T.PlaneGeometry(.161,.334)
  const opacity=new T.InstancedBufferAttribute(new Float32Array(n),1)
  base.setAttribute('strength',opacity)
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float strength;varying float weight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nweight=strength;')
    shader.fragmentShader='varying float weight;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=weight;')
  }
  const pool=new T.InstancedMesh(base,mat,n);pool.frustumCulled=false;pool.count=0;scene.add(pool)
  const o=new T.Object3D(),up=new V(0,1,0)
  let idx=0,wet=0
  function step(x:number,z:number,angle:number,side:number,path:boolean){
    const inside=inHouse(x,z)
    if(!inside)wet=4
    else if(!wet)return
    const y=inside?(z>3.36?.024:.009):getY(x,z)+.012
    o.position.set(x,y,z)
    const normal=inside?up:new V(getY(x-.06,z)-getY(x+.06,z),.12,getY(x,z-.06)-getY(x,z+.06)).normalize()
    o.quaternion.setFromUnitVectors(up,normal)
    o.rotateY(angle+side*.065);o.rotateX(-pi/2);o.scale.x=side
    o.updateMatrix();pool.setMatrixAt(idx,o.matrix);pool.count=Math.min(pool.count+1,n)
    opacity.setX(idx,inside?wet--*.09:path?.29:.52)
    pool.instanceMatrix.needsUpdate=true;opacity.needsUpdate=true;idx=(idx+1)%n
  }
  function age(dt:number,snow:number,quality:number){
    for(let j=0;j<pool.count;j++)opacity.setX(j,Math.max(0,opacity.getX(j)-dt*(snow*.0016+(quality?.00019:.00068))))
    opacity.needsUpdate=true
  }
  return {step,age}
}
