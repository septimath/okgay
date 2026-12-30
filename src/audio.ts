import * as T from 'three'

type Surface='powder'|'path'|'entry'|'floor'
type Bus={input:GainNode,pan:StereoPannerNode,gain:GainNode,send:GainNode,low:BiquadFilterNode,
  x:number,y:number,z:number,expires:number,metal:boolean}
const tau=Math.PI*2
const clamp=(a:number)=>Math.min(1,Math.max(0,a))
const rnd=()=>Math.random()*2-1
function ramp(a:AudioParam,v:number,now:number,t=.055){a.setTargetAtTime(v,now,t)}

// Inharmonic modes of a suspended plate. Close pairs beat together after the felt impact.
// Build this PCM once; each strike gets a separate read head, preserving earlier tails.
function bronze(ctx:AudioContext){
  const sr=ctx.sampleRate
  const b=ctx.createBuffer(1,Math.ceil(sr*8.25),sr),out=b.getChannelData(0)
  const modes=[
    // frequency, amplitude, rise time, decay time to 1/e
    [84.2,.092,.054,1.46],[116.4,.179,.046,1.64],[117.24,.09,.095,1.47],
    [173.5,.117,.084,1.42],[177.2,.059,.135,1.1],[239.8,.093,.067,1.09],
    [262.7,.082,.018,1.03],[326.2,.074,.028,.88],[373.8,.059,.006,.71],
    [456,.066,.017,.91],[458.4,.046,.032,.82],[594.8,.05,.007,.71],
    [654.5,.043,.004,.74],[738.3,.043,.005,.55],[941.7,.038,.003,.53],
    [1119.4,.032,.002,.47],[1324.8,.029,.002,.32],[1617,.027,.0015,.27],
    [1886,.026,.001,.23],[2311,.022,.001,.22],[2762,.017,.001,.17],
    [3291,.012,.0006,.14],[4129,.009,.0007,.115]
  ]
  for(const [hz,amp,attack,tail] of modes){
    const w=tau*hz/sr,c=2*Math.cos(w)
    const decay=Math.exp(-1/(tail*sr)),rise=Math.exp(-1/(attack*sr))
    const count=Math.min(out.length,Math.ceil(tail*sr*7.1))
    let u=-Math.sin(w),v=0,loud=amp,pressure=1
    for(let i=0;i<count;i++){
      out[i]+=v*loud*(1-pressure)
      const q=c*v-u
      u=v;v=q;loud*=decay;pressure*=rise
    }
  }
  for(let i=0;i<out.length;i++)out[i]*=Math.min(1,(out.length-i)/(.38*sr))
  return b
}
function room(ctx:AudioContext){
  const b=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*1.45),ctx.sampleRate)
  for(let c=0;c<2;c++){
    const d=b.getChannelData(c)
    for(let i=0;i<d.length;i++){
      const t=i/ctx.sampleRate
      d[i]=t<.012?0:rnd()*Math.exp(-5.3*t)
    }
    for(const t of [.014,.019,.027,.046])d[Math.floor(ctx.sampleRate*(t+rnd()*.0015))]+=3.4
  }
  return b
}
function build(ctx:AudioContext){
  const master=ctx.createGain(),ambient=ctx.createGain(),effects=ctx.createGain()
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-9;limiter.ratio.value=7;limiter.knee.value=6
  ambient.connect(master)
  effects.connect(master)
  master.connect(limiter).connect(ctx.destination)
  master.gain.value=0
  const reverb=ctx.createConvolver()
  reverb.buffer=room(ctx)
  reverb.connect(effects)
  const noise=ctx.createBuffer(1,ctx.sampleRate*7,ctx.sampleRate)
  const wave=noise.getChannelData(0)
  for(let i=0;i<wave.length;i++)wave[i]=rnd()
  const metal=bronze(ctx)
  function filter(type:BiquadFilterType,hz:number,q:number){
    const f=ctx.createBiquadFilter()
    f.type=type;f.frequency.value=hz;f.Q.value=q
    return f
  }
  function oscillator(freq:number){
    const o=ctx.createOscillator()
    o.frequency.value=freq
    return o
  }
  function hissing(){
    const src=ctx.createBufferSource()
    src.buffer=noise;src.loop=true
    return src
  }
  // Two decorrelated bands in the canopy, a distant low rumble and a desk fan.
  function ambience(hz:number,q:number,pan:number){
    const n=hissing(),f=filter('bandpass',hz,q),level=ctx.createGain(),p=ctx.createStereoPanner()
    p.pan.value=pan
    level.gain.value=0
    n.connect(f).connect(level).connect(p).connect(ambient)
    n.start(0,Math.random()*6)
    return {level:level.gain,freq:f.frequency}
  }
  const left=ambience(480,1.2,-.77),right=ambience(690,1.4,.77),city=ambience(103,.8,0)
  const fan=ambience(1042,.73,-.23)
  const equipment=ctx.createGain()
  equipment.gain.value=0
  equipment.connect(ambient)
  for(const hz of [49.95,99.94,151.6]){
    const o=oscillator(hz)
    o.connect(equipment);o.start()
  }
  const sources=new Set<Bus>()
  let roomFactor=0,sealed=0
  const eye=new T.Vector3(),ear=new T.Vector3(1,0,0)
  function position(b:Bus,instant=false){
    const x=b.x-eye.x,y=b.y-eye.y,z=b.z-eye.z
    const d=Math.hypot(x,y,z)
    const pan=(x*ear.x+y*ear.y+z*ear.z)/Math.max(.6,d)
    const loss=b.metal?sealed:0, t=ctx.currentTime
    const set=(p:AudioParam,v:number)=>instant?p.value=v:ramp(p,v,t)
    set(b.pan.pan,Math.min(.95,Math.max(-.95,pan)))
    set(b.low.frequency,14500*(1-loss)+430*loss)
    set(b.gain.gain,(1-.56*loss)/(1+.34*Math.max(0,d-1.1)))
    set(b.send.gain,.018+.29*roomFactor+.08*loss)
  }
  function space(x:number,y:number,z:number,life:number,metal=false){
    const b:Bus={input:ctx.createGain(),pan:ctx.createStereoPanner(),gain:ctx.createGain(),
      send:ctx.createGain(),low:filter('lowpass',14500,.65),x,y,z,metal,expires:ctx.currentTime+life}
    b.input.connect(b.low).connect(b.gain).connect(b.pan).connect(effects)
    b.pan.connect(b.send).connect(reverb)
    position(b,true);sources.add(b)
    return b.input
  }
  function transient(bus:AudioNode,src:OscillatorNode|AudioBufferSourceNode,
    delay:number,len:number,level:number,f:BiquadFilterNode|undefined,attack=.006){
    const t=ctx.currentTime+delay,env=ctx.createGain()
    env.gain.value=0
    env.gain.setValueAtTime(0,t)
    env.gain.linearRampToValueAtTime(level,t+attack)
    env.gain.exponentialRampToValueAtTime(.00001,t+len)
    if(f)src.connect(f).connect(env)
    else src.connect(env)
    env.connect(bus)
    if('buffer' in src)src.start(t,Math.random()*6)
    else src.start(t)
    src.stop(t+len+.01)
  }
  function grain(bus:AudioNode,delay:number,duration:number,level:number,hz:number,q=.78,attack=.006){
    transient(bus,hissing(),delay,duration,level,filter('bandpass',hz,q),attack)
  }
  function tap(bus:AudioNode,delay:number,len:number,level:number,from:number,to:number){
    const n=oscillator(from)
    n.frequency.exponentialRampToValueAtTime(to,ctx.currentTime+delay+len*.71)
    transient(bus,n,delay,len,level,undefined,.0022)
  }
  function step(surface:Surface,x:number,z:number){
    const snow=surface==='powder'||surface==='path'
    const soft=surface==='powder',entry=surface==='entry'
    const bus=space(x,eye.y-1.53,z,.65)
    const m=.94+rnd()*.145
    tap(bus,.004,.144,m*(snow?.038:.056),m*(entry?147:102),50)
    grain(bus,0,.255,.28*m,(entry?316:190)*m,.87)
    if(snow){
      const len=soft?.395:.218
      grain(bus,.012,len,.227,710*m,.79,.017)
      grain(bus,.024,len,.113,(soft?1540:2600)*m,1.3,.028)
      for(let i=0;i<5;i++)grain(bus,Math.random()*.113,.034+Math.random()*.069,
        (soft?.052:.085)*(.86+rnd()*.21),1900+Math.random()*3750,2)
    }else{
      grain(bus,.07,.213,.097,entry?2272:780,.88,.019)
      tap(bus,.076,.126,.018,182*m,90)
    }
    // Wool brushing as the arm swings past the coat.
    grain(bus,.123,.258,.023,1364*m,.76,.044)
  }
  function door(x:number,z:number){
    const bus=space(x,1.05,z,1.12)
    grain(bus,0,.114,.32,1780,1.38)
    tap(bus,.009,.106,.059,595,228)
    grain(bus,.049,.21,.39,375)
    grain(bus,.151,.55,.049,1120,1.12,.084)
    tap(bus,.678,.258,.081,121,66)
    grain(bus,.664,.244,.42,260)
  }
  function seat(){
    grain(effects,0,.54,.092,789,.67,.079)
    grain(effects,.163,.46,.116,320,.94,.032)
    grain(effects,.19,.364,.109,490+36*rnd(),10,.05)
    tap(effects,.238,.24,.031,96,73)
  }
  function spin(){
    const bus=space(0,.95,0,4.85)
    grain(bus,.098,.124,.098,1520,1.05)
    tap(bus,.148,.08,.031,356,124)
    const f=filter('bandpass',1750,2.1)
    const d=ctx.currentTime
    f.frequency.setValueAtTime(723,d)
    f.frequency.linearRampToValueAtTime(2340,d+.39)
    f.frequency.exponentialRampToValueAtTime(304,d+4.37)
    const src=hissing(),gain=ctx.createGain()
    gain.gain.setValueAtTime(0,d)
    gain.gain.linearRampToValueAtTime(.091,d+.39)
    gain.gain.linearRampToValueAtTime(0,d+4.38)
    src.connect(f).connect(gain).connect(bus)
    src.start(d);src.stop(d+4.48)
    tap(bus,4.42,.093,.012,297,153)
  }
  function gong(){
    const bus=space(2.853,1.17,0,8.6,true)
    const n=ctx.createBufferSource()
    n.buffer=metal
    n.playbackRate.value=1+rnd()*.002
    n.connect(bus);n.start()
    grain(bus,0,.169,.295,992,1.08,.002)
    tap(bus,0,.145,.086,198,73)
  }
  function update(camera:T.Camera,wind:number,indoor:number,office:number,doorOpen:number,volumes:number[]){
    const t=ctx.currentTime
    camera.getWorldPosition(eye)
    ear.setFromMatrixColumn(camera.matrixWorld,0).normalize()
    roomFactor=indoor
    sealed=office*(1-doorOpen)
    const gust=.72+.15*Math.sin(t*.55)+.094*Math.cos(t*.882)+.047*Math.sin(1.97*t)
    const outdoors=(1-.945*indoor)*(1-.63*office)
    const air=(.046+.27*wind)*gust*outdoors
    ramp(left.level,air,t,.21);ramp(right.level,air*.91,t,.26)
    ramp(left.freq,295+wind*548+gust*180,t,.33)
    ramp(right.freq,540+wind*652-gust*147,t,.28)
    ramp(city.level,.119*outdoors,t,.35)
    ramp(fan.level,.026*indoor+.038*office,t,.18)
    ramp(equipment.gain,.00165*indoor+.0021*office,t,.2)
    ramp(master.gain,clamp(volumes[0]??1),t)
    ramp(ambient.gain,clamp(volumes[1]??1),t)
    ramp(effects.gain,clamp(volumes[2]??1),t)
    for(const b of sources){
      if(t>b.expires){
        b.pan.disconnect();b.send.disconnect();sources.delete(b)
      }else position(b)
    }
  }
  return {step,door,seat,gong,spin,update}
}

export function createAudio(){
  let ctx:AudioContext|undefined
  let engine:ReturnType<typeof build>|undefined
  function resume(){
    if(!window.AudioContext)return
    ctx??=new AudioContext({latencyHint:'interactive'})
    if(ctx.state!=='running')void ctx.resume().catch(()=>{})
    engine??=build(ctx)
  }
  return {resume,
    pause:()=>{if(ctx)void ctx.suspend().catch(()=>{})},
    step:(s:Surface,x:number,z:number)=>engine?.step(s,x,z),
    door:(x:number,z:number)=>engine?.door(x,z),
    seat:()=>engine?.seat(),
    gong:()=>engine?.gong(),
    spin:()=>engine?.spin(),
    update:(...args:Parameters<ReturnType<typeof build>['update']>)=>engine?.update(...args)
  }
}
