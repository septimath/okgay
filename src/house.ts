import * as T from 'three'
import { workshop, type Finish, type Point, type Workshop } from './houseMesh'
import { fitOut } from './houseFittings'

const ivory=0xfff3de, trim=0xe9d7bb, vermilion=0xba4435, green=0x287263
const walnut=0x603a2d, iron=0x34414b, brass=0xd7a460, snow=0xf4fbff
const pi=Math.PI, half=pi/2

// Профиль архивольта из четырёх полос, с отдельными нормалями на сгибах.
// В круглой части координата X откладывается по дуге радиуса 3,50 м.
function arch(w:Workshop, x:number, y:number, z:number, r:number, outer:number,
  depth:number, color:number, angle=0, wrapped=false) {
  const edges=[[r,z],[outer,z],[outer,z-depth],[r,z-depth]]
  const p:number[]=[], idx:number[]=[]
  for(let j=0;j<4;j++) {
    const start=p.length/3
    for(let i=0;i<=48;i++) {
      const a=pi*i/48
      for(const k of [j,(j+1)%4]){
        const [radius,d]=edges[k]
        p.push(x+radius*Math.cos(a),y+radius*Math.sin(a),d)
      }
      const m=start+2*i
      if(i>0) idx.push(m-2,m-1,m, m,m-1,m+1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setIndex(idx)
  w.add(geo,color,'lime',angle,wrapped)
}

function rotunda(w:Workshop) {
  const {add,box}=w
  const bay=pi*3.5/4
  const cut=3.5*Math.asin(.624/3.32)
  // Нижний ряд стены прерывается с обеих сторон на ширину дверей.
  for(const a of [half,-half]) {
    const span=pi*3.5-2*cut
    box(vermilion,0,1.49,3.376,span,3.38,.112,'lime',a,true)
    box(0x2b242a,0,1.74,3.315,span,3.56,.013,'fabric',a,true)
    for(const [y,h,r,c] of [[.01,.26,3.49,0x918982],[.18,.11,3.476,trim],[.253,.048,3.52,ivory]])
      box(c,0,y,(3.38+r)/2,span,h,r-3.38,'lime',a,true)
  }
  for(const a of [0,pi]) {
    box(vermilion,0,2.71,3.376,2*cut+.014,.956,.112,'lime',a,true)
    box(0x2b242a,0,2.88,3.315,2*cut+.014,1.292,.013,'fabric',a,true)
  }
  for(let i=0;i<8;i++) {
    const a=i*pi/4, column=a+pi/8
    if(i!==0 && i!==4) {
      arch(w,0,1.945,3.518,.949,1.144,.099,ivory,a,true)
      arch(w,0,1.945,3.539,1.113,1.155,.034,trim,a,true)
      arch(w,0,1.945,3.479,.913,.956,.07,trim,a,true)
      arch(w,0,1.945,3.55,.949,.979,.037,0xfff9eb,a,true)
      for(const side of [-1,1]) {
        const reveal=side*.95
        box(trim,reveal,1.085,3.458,.073,1.73,.082,'lime',a,true)
        box(ivory,reveal+side*.08,1.07,3.486,.168,1.75,.094,'lime',a,true)
      }
    }
    // Пилястра на стыке двух арок. Два яруса капители, база и капельник.
    const pier=(c:number,y:number,h:number,width:number,r:number,finish:'lime'|'snow'='lime')=>
      box(c,0,y,(3.416+r)/2,width,h,r-3.416,finish,column,true)
    pier(0xf0e2cc,1.106,1.65,bay-1.926,3.497)
    pier(ivory,1.132,1.454,.531,3.544)
    pier(trim,.342,.144,.683,3.578)
    pier(ivory,.451,.075,.613,3.558)
    pier(0xaea397,.134,.201,.779,3.591)
    pier(ivory,1.898,.129,.827,3.591)
    pier(0xd9c9b4,1.793,.076,.616,3.562)
    pier(0xfffaec,1.988,.056,.912,3.636)
    pier(trim,2.046,.072,.39,3.55)
    pier(snow,2.036,.041,.909,3.625,'snow')
    pier(snow,.273,.047,.726,3.594,'snow')
    if(i===2 || i===6) {
      // Тёмная светозащита непосредственно за стеклом. Рисунок фрамуги
      // остаётся частью геометрии при взгляде вдоль фасада.
      box(0x221f25,0,1.108,3.449,1.76,1.671,.032,'fabric',a,true)
      arch(w,0,1.941,3.468,.001,.881,.031,0x252630,a,true)
      box(0x9bb3c5,0,1.108,3.475,1.68,1.645,.009,'glass',a,true)
      arch(w,0,1.941,3.51,.81,.88,.057,walnut,a,true)
      for(let k=-2;k<=2;k++)
        box(walnut,k*.41,1.108,3.502,k%2===0?.066:.031,1.668,.061,'enamel',a,true)
      for(const y of [.319,.89,1.42,1.95])
        box(walnut,0,y,3.501,1.678,.057,.067,'enamel',a,true)
      for(let k=1;k<=5;k++) {
        const g=new T.BoxGeometry(.811,.029,.027)
        g.translate(.405,0,0).rotateZ(k*pi/6).translate(0,1.944,3.493)
        add(g,walnut,'enamel',a,true)
      }
      box(ivory,0,.291,3.536,1.832,.071,.196,'lime',a,true)
      box(snow,0,.347,3.574,1.76,.061,.124,'snow',a,true)
    }
  }
  // Карниз и скрытый объём над потолком.
  const lathe=(c:number,profile:number[][],finish:'lime'|'enamel'|'snow')=>{
    const points=profile.map(([r,y])=>new T.Vector2(r,y))
    add(new T.LatheGeometry(points,192),c,finish)
  }
  lathe(0xefded2,[[3.31,3.159],[3.482,3.159],[3.51,3.216],[3.51,3.367],[3.48,3.378],[3.48,3.579],[3.32,3.579],[3.31,3.159]],'lime')
  lathe(trim,[[3.41,3.104],[3.547,3.126],[3.589,3.18],[3.589,3.224],[3.49,3.224]],'lime')
  lathe(ivory,[[3.41,3.293],[3.54,3.293],[3.54,3.339],[3.64,3.397],[3.654,3.477],[3.751,3.491],[3.755,3.579],[3.41,3.579]],'lime')
  lathe(0xd3c6b4,[[3.483,3.373],[3.639,3.373],[3.639,3.398],[3.48,3.398]],'lime')
  lathe(green,[[3.49,3.573],[3.788,3.571],[3.823,3.626],[3.801,3.672],[3.487,3.672]],'enamel')
  lathe(snow,[[3.675,3.651],[3.807,3.651],[3.847,3.68],[3.827,3.727],[3.757,3.755],[3.627,3.758],[3.568,3.708]],'snow')
  const roof=(r:number)=>3.639+1.24*(1-(r/3.79)**2.12)
  const profile=Array.from({length:39},(_,i)=>{
    const r=3.796*(1-i/38)
    return [r,roof(r)]
  })
  lathe(green,profile,'enamel')
  for(let i=0;i<44;i++) {
    const a=2*pi*i/44
    const curve:Point[]=Array.from({length:9},(_,j)=>{
      const r=.17+3.6*j/8
      return [Math.sin(a)*r,roof(r)+.009,Math.cos(a)*r]
    })
    w.wire(0x275b53,curve,.014,'enamel',12)
  }
  // С наветренной стороны снег тоньше, фальц частично открыт.
  const drift=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),160)
  const position=drift.getAttribute('position')
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i), z=position.getZ(i)
    const r=Math.hypot(x,z), a=Math.atan2(x,z)
    const d=.087-.04*r+.041*Math.sin(a*6+r)+.049*Math.sin(3*a+r*2)+.007*Math.cos(a*26)
    position.setY(i,position.getY(i)+.112*Math.max(0,1-r)+d*Math.min(1,r))
  }
  drift.computeVertexNormals()
  add(drift,snow,'snow')
  w.rod(green,[0,4.91,0],[0,5.02,0],.249,'enamel',40,.135)
  w.rod(iron,[0,5.0,0],[0,5.56,0],.069,'enamel',20,.018)
  w.oval(brass,0,5.23,0,.102,.126,.102)
  w.oval(brass,0,5.592,0,.042,.061,.042)
  w.rod(0x272329,[0,3.52,0],[0,3.66,0],3.34,'fabric',144)
  w.rod(0x514451,[0,-.176,0],[0,0,0],3.37,'fabric',144)
  w.flush('Павильон','shell')
}


// Отсекаем пристройки точно по кривой стене. Карнизы, кровля и потолок
// входят в толщу стены на несколько сантиметров, не выступая в студию.
function abut(w:Workshop,c:number,y:number,z:number,width:number,height:number,depth:number,finish:Finish) {
  const g=new T.BoxGeometry(width,height,depth,64,1,1)
  g.translate(0,y,z)
  const p=g.getAttribute('position')
  for(let i=0;i<p.count;i++){
    const edge=Math.sqrt(3.355**2-p.getX(i)**2)
    p.setZ(i,Math.sign(z)*Math.max(edge,Math.abs(p.getZ(i))))
  }
  w.add(g,c,finish)
}

function entrance(w:Workshop) {
  const {box,oval,rod,add}=w
  for(const s of [-1,1]) {
    box(vermilion,.936*s,1.364,4.801,.628,3.105,.111)
    // Стены с откосами по обе стороны от световых проёмов.
    for(const [y,h,z,d] of [[.425,1.19,3.98,1.684],[2.591,.643,3.98,1.684],[1.646,1.255,3.453,.626],[1.646,1.255,4.677,.294]])
      box(vermilion,1.176*s,y,z,.148,h,d)
    for(const z of [3.76,4.53]) {
      box(walnut,1.184*s,1.644,z,.171,1.366,.078,'enamel')
      box(ivory,1.259*s,1.644,z,.043,1.412,.089)
    }
    for(const y of [1.02,2.272]) {
      box(walnut,1.172*s,y,4.146,.17,.083,.844,'enamel')
      box(ivory,1.266*s,y,4.146,.135,.1,.878)
    }
    box(snow,1.303*s,1.083,4.146,.092,.047,.847,'snow')
    box(0x9facb5,1.182*s,1.648,4.146,.01,1.221,.77,'glass')
    box(walnut,1.19*s,1.648,4.146,.077,1.182,.039,'enamel')
    box(walnut,1.19*s,1.941,4.146,.077,.034,.709,'enamel')
    for(const [y,h,r,t] of [[.028,.271,.493,.202],[.225,.136,.436,.17],[1.244,1.933,.328,.14],[2.201,.091,.414,.198],[2.277,.058,.448,.234]]) {
      box(y<.15 ? 0x9c9081 : ivory,1.027*s,y,4.84,r,h,t)
    }
    box(trim,1.222*s,1.275,4.669,.127,2.081,.336)
    box(0x948f86,1.24*s,.087,3.998,.135,.298,1.729)
    box(ivory,1.255*s,.266,3.998,.148,.057,1.729)
    box(snow,1.28*s,.308,4.081,.095,.045,1.576,'snow')
    // Настенный фонарь. Шляпка, лепестки каркаса и рассеиватель.
    const x=s*1.024
    box(iron,x,1.824,4.941,.103,.277,.061,'enamel')
    rod(iron,[x,1.729,4.971],[x,1.729,5.072],.026)
    rod(iron,[x,1.729,5.072],[x,1.825,5.072],.016)
    rod(iron,[x,1.794,5.072],[x,1.84,5.072],.054,'metal',6,.098)
    rod(0xffd195,[x,1.839,5.072],[x,2.065,5.072],.079,'bulb',6,.114)
    for(let k=0;k<6;k++) {
      const a=pi*k/3
      rod(iron,[x+Math.sin(a)*.08,1.838,5.072+Math.cos(a)*.08],
        [x+Math.sin(a)*.118,2.067,5.072+Math.cos(a)*.118],.009,'enamel',6)
    }
    rod(iron,[x,2.06,5.072],[x,2.157,5.072],.157,'metal',6,.019)
    oval(brass,x,2.168,5.072,.026,.035,.026)
    box(trim,.719*s,1.13,4.862,.177,2.246,.086)
    box(ivory,.762*s,1.133,4.902,.089,2.274,.046)
  }
  box(vermilion,0,2.568,4.803,1.26,.674,.11)
  // Веерная фрамуга.
  arch(w,0,2.236,4.913,.608,.746,.077,ivory)
  arch(w,0,2.236,4.932,.734,.774,.065,trim)
  arch(w,0,2.236,4.892,.547,.612,.043,walnut)
  const fan=new T.CircleGeometry(.55,40,0,pi)
  add(fan.translate(0,2.236,4.87),0xffc482,'bulb')
  for(let k=1;k<8;k++) {
    const a=pi*k/8
    rod(walnut,[0,2.241,4.902],[.561*Math.cos(a),2.241+.561*Math.sin(a),4.902],.014,'enamel')
  }
  oval(brass,0,2.258,4.917,.073,.068,.014)
  box(0x544944,0,-.101,4.118,2.42,.199,1.93)
  box(0x817d78,0,-.042,5.024,2.506,.077,.495)
  box(0xd1c7b8,0,-.026,5.245,2.51,.048,.062)
  abut(w,0x473936,2.723,3.984,2.225,.322,1.705,'fabric')
  abut(w,trim,2.867,4.029,2.615,.099,1.858,'lime')
  abut(w,ivory,2.981,4.028,2.711,.14,1.977,'lime')
  abut(w,green,3.074,4.014,2.821,.077,2.112,'enamel')
  abut(w,snow,3.155,4.014,2.843,.097,2.132,'snow')
  for(let i=0;i<15;i++)
    oval(snow,1.324-i*.19,3.163,5.042,.184,.067+.022*Math.sin(4*i),.088,'snow')
  for(const x of [-1.316,-1.24,-1.207,.997,1.037])
    rod(0xdfeeff,[x,3.137,5.054],[x,3.02+Math.cos(54*x)*.06,5.054],.015,'glass',7,.0016)
  box(0x664f3c,0,2.541,4.155,.496,.046,.312,'enamel')
  box(0xffd5ac,0,2.516,4.155,.45,.023,.256,'bulb')
  w.flush('Тамбур','wing')
}

function annex(w:Workshop) {
  const {box,oval,rod}=w
  const red=0xa54134,paint=0x9e9182
  // Ряд спереди примыкает к криволинейной стене ротонды.
  for(const s of [-1,1]) {
    box(red,1.921*s,1.284,-3.053,.958,3.022,.131)
    box(paint,1.451*s,1.31,-4.98,1.66,2.62,.105)
    box(0x654f41,1.471*s,.071,-4.98,1.637,.14,.146,'enamel')
    box(0x746054,2.28*s,.062,-5.128,.043,.133,3.997)
    box(0x9e9689,2.344*s,.068,-5.128,.175,.27,4.172)
    box(ivory,2.33*s,.235,-5.128,.229,.071,4.172)
    box(snow,2.409*s,.294,-5.124,.078,.051,4.182,'snow')
    for(const z of [-3.236,-6.987]) box(ivory,2.39*s,1.469,z,.084,2.423,.331)
    box(0xbaad95,.971*s,1.494,-7.204,.16,2.425,.056)
    box(ivory,2.217*s,1.474,-7.204,.35,2.465,.086)
    // Слив, раструб под карнизом, отвод от цоколя и хомуты с крепежом.
    const x=2.024*s
    rod(green,[x,.366,-7.31],[x,2.638,-7.31],.05,'enamel',14)
    rod(green,[x,2.571,-7.31],[x,2.793,-7.31],.057,'enamel',12,.108)
    rod(green,[x,.37,-7.31],[x,.156,-7.455],.052,'enamel',12,.061)
    for(const y of [.389,1.109,1.817,2.588]) {
      rod(iron,[x,y,-7.313],[x,y+.036,-7.313],.063)
      box(iron,x,y+.017,-7.243,.068,.032,.114,'metal')
    }
    box(0x2d302e,.514*s,2.512,-4.122,.042,.069,1.311,'metal')
  }
  box(paint,0,2.425,-4.98,1.26,.39,.105)
  box(red,-2.346,1.308,-5.13,.108,3.003,4.087)
  box(red,0,1.302,-7.146,4.802,3,.108)
  box(0xa8a093,0,.048,-7.208,4.947,.289,.113)
  box(ivory,0,.235,-7.209,4.947,.091,.144)
  box(0x494349,0,-.103,-5.103,4.799,.201,4.181,'fabric')
  abut(w,0x5b514b,2.731,-5.084,4.79,.246,4.327,'lime')
  abut(w,0x907864,2.597,-5.025,4.583,.032,4.168,'fabric')
  abut(w,ivory,2.682,-5.184,4.99,.137,4.26,'lime')
  abut(w,trim,2.766,-5.17,5.112,.049,4.383,'lime')
  abut(w,green,2.826,-5.174,5.197,.09,4.417,'enamel')
  abut(w,snow,2.933,-5.174,5.213,.128,4.424,'snow')
  for(let i=0;i<17;i++)
    oval(snow,-2.487+i*.31,2.965,-7.331,.187,.079+.022*Math.sin(6*i),.099,'snow')
  // Одно настоящее окно офиса. Снаружи и изнутри есть открытый вид.
  for(const [y,h,z,d] of [[.468,1.304,-5.13,4.087],[2.49,.68,-5.13,4.087],[1.633,1.046,-6.97,.34],[1.633,1.046,-4.32,2.475]]) {
    box(red,2.346,y,z,.108,h,d)
    if(z>-6) box(0xb7a48d,2.288,y,z,.01,h,d)
  }
  for(const z of [-6.814,-5.551]) {
    box(ivory,2.33,1.642,z,.243,1.279,.122)
    box(walnut,2.353,1.642,z,.137,1.075,.147,'enamel')
  }
  for(const y of [1.14,2.158]) {
    box(ivory,2.333,y,-6.18,.271,.132,1.398)
    box(walnut,2.338,y,-6.18,.152,.15,1.225,'enamel')
  }
  box(walnut,2.35,1.645,-6.19,.097,.965,.053,'enamel')
  box(0xadc2cd,2.356,1.64,-6.18,.008,1.017,1.185,'glass')
  box(snow,2.438,1.232,-6.18,.089,.059,1.36,'snow')
  // Наружный свет в защитной решётке и распределительный шкаф.
  box(iron,0,2.157,-7.239,.375,.185,.093,'enamel')
  box(0xffe3b1,0,2.157,-7.293,.318,.138,.064,'bulb')
  for(let k=-2;k<=2;k++) box(iron,.069*k,2.157,-7.327,.012,.139,.016,'metal')
  box(0x56625f,-1.406,1.133,-7.31,.604,.744,.236,'enamel')
  box(0x788280,-1.406,1.136,-7.434,.576,.709,.028,'enamel')
  box(snow,-1.406,1.541,-7.31,.616,.064,.254,'snow')
  for(let i=0;i<5;i++) box(iron,-1.431,.845+i*.029,-7.453,.32,.012,.014,'enamel')
  oval(brass,-1.181,1.172,-7.455,.026,.026,.015)
  for(const x of [-1.332,-1.475])
    rod(iron,[x,.121,-7.277],[x,.86,-7.277],.036)
  w.wire(iron,[[-1.416,1.44,-7.277],[-1.416,2.246,-7.277],[-1.348,2.337,-7.277],[-.08,2.337,-7.277],[0,2.222,-7.277]],.014,'enamel')
  w.flush('Пристройка','wing')
}


/** Два локальных источника и полоса уличного света на коврике. */
export function createHouse(scene:T.Scene) {
  const w=workshop(scene)
  rotunda(w)
  entrance(w)
  annex(w)
  fitOut(w)
  const outside=new T.PointLight(0xffbd78,7.5,4.35,1.86)
  outside.position.set(-.07,2.127,5.604)
  const prep=new T.PointLight(0xffe1c3,3.1,3.38,1.89)
  prep.position.set(0,2.204,-4.081)
  scene.add(outside,prep)

  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')!
  const fade=ctx.createRadialGradient(64,64,0,64,64,64)
  fade.addColorStop(0,'rgba(255,244,197,0.85)')
  fade.addColorStop(.18,'rgba(255,215,150,0.36)')
  fade.addColorStop(.55,'rgba(255,163,79,0.13)')
  fade.addColorStop(1,'rgba(255,125,57,0)')
  ctx.fillStyle=fade
  ctx.fillRect(0,0,128,128)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  const halo=new T.SpriteMaterial({map:texture,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false})
  for(const s of [-1,1]) {
    const lamp=new T.Sprite(halo)
    lamp.position.set(s*1.024,1.961,5.2)
    lamp.scale.setScalar(1.47)
    w.outside.add(lamp)
  }
  const patch=new T.MeshBasicMaterial({
    map:texture,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false
  })
  const spill=new T.Mesh(new T.PlaneGeometry(1,1),patch)
  spill.rotation.x=-half
  w.outside.add(spill)
  function update(night:number, open:number) {
    outside.intensity=2.35+night*6.7
    w.materials.bulb.color.setScalar(.68+night*.49)
    halo.opacity=.1+.68*night
    spill.visible=open>.005
    spill.scale.set(1.29*open,1.53,1)
    spill.position.set(.57*(1-open),.023,4.389)
    patch.opacity=open*(.26+.15*night)
  }
  update(1,0)
  return {update,outer:w.outside}
}

