import * as T from 'three'
import {features} from './portrait'
import {ball,bake,box,cyl,group,ink,line,mat,mesh,pi,print} from './form'

// Horizontal dressmaker's sections in metres, back at +Z. The last element
// offsets the centre, e.g. to shape a chin or the heel of a boot.
type Band = [number,number,number,number?]
type Drape = (a:number,y:number,w:number,d:number)=>[number,number,number]
export function tailor(p:T.Group,m:T.Material,bands:Band[],count=24,shape?:Drape){
  const verts:number[]=[], uv:number[]=[], indices:number[]=[]
  const first=bands[0][0],span=bands.at(-1)![0]-first
  for(let i=0;i<bands.length;i++){
    const [y,w,d,offset=0]=bands[i]
    for(let k=0;k<=count;k++){
      const a=2*pi*k/count
      const [x,h,z]=shape?shape(a,y,w,d):[w*Math.sin(a),y,d*Math.cos(a)]
      verts.push(x,h,z+offset)
      uv.push(k/count,(y-first)/(span||1))
      if(i && k){
        const n=i*(count+1)+k
        indices.push(n-count-2,n-count-1,n,n-count-2,n,n-1)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const n=g.attributes.normal
  for(let i=0;i<n.count;i+=count+1){
    const j=i+count
    const mean=new T.Vector3(n.getX(i)+n.getX(j),n.getY(i)+n.getY(j),n.getZ(i)+n.getZ(j)).normalize()
    n.setXYZ(i,mean.x,mean.y,mean.z)
    n.setXYZ(j,mean.x,mean.y,mean.z)
  }
  return mesh(p,g,m,0,0,0)
}

function weave(knit:boolean){
  const tex=print(256,256,c=>{
    const im=c.createImageData(256,256)
    let seed=1259
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const i=(y*256+x)*4
      const rand=((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
      const v=knit?192+35*Math.sin(x*pi/4)+19*Math.cos(y*pi/4+2.5*Math.abs((x%8)-4))+(rand-.5)*32
        :205+14*Math.cos((x+y)*pi*.5)+(rand-.5)*70
      im.data[i]=im.data[i+1]=im.data[i+2]=v
      im.data[i+3]=255
    }
    c.putImageData(im,0,0)
  })
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.set(knit?5:3,knit?1.9:1.5)
  return tex
}
const felt=weave(false), yarn=weave(true)
function cloth(color:number,knit=false){
  const map=knit?yarn:felt
  const m=new T.MeshPhysicalMaterial({color,map,roughness:.88,bumpMap:map,bumpScale:knit?.0018:.00115,
    sheen:.48,sheenRoughness:.79,sheenColor:new T.Color(color).lerp(new T.Color(0x9cacbd),.28)})
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      float sky=pow(.5+.5*dot(n,normalize(vec3(.62,.69,.41))),2.);
      float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      outgoingLight+=diffuseColor.rgb*(vec3(.13,.145,.2)*(.24+sky)+edge*.17);
      #include <opaque_fragment>`)
  }
  return m
}
export const wool=cloth(0x394968)
export const trim=mat(0x3e506a,.78)
export const trousers=cloth(0x393944)
export const rubber=mat(0x17181c,.8)
export const thread=mat(0xaa8a62,.66)
export const bronze=mat(0xc5a163,.31,.63)
export const hide=mat(0x35272a,.46,.08)
const scarf=cloth(0xb65331,true)
const stripe=cloth(0xe5a466,true), merlot=cloth(0x782219,true)
const hat=cloth(0x393a4b,true)
const fur=mat(0x202536,.82)

export function button(p:T.Group,x:number,y:number,z:number,s:number,r=.013){
  const b=group(p,x,y,z)
  b.rotation.y=s
  cyl(b,ink,0,0,.001,r,.008,r*1.06,16).rotation.x=pi/2
  cyl(b,bronze,0,0,.005,r*.84,.003,r*.88,16).rotation.x=pi/2
  cyl(b,hide,0,0,.007,r*.66,.002,r*.66,14).rotation.x=pi/2
  line(b,thread,.00095,[-.002,0,.009],[0,.0003,.0095],[.002,0,.009])
}

function neckwear(g:T.Group){
  // The coat's stand collar wraps behind the scarf, sloping at the neck.
  tailor(g,fur,[[.455,.128,.105],[.50,.134,.114],[.53,.126,.099],[.535,.09,.084],[.515,.084,.086]],40,
    (a,y,w,d)=>[w*Math.sin(a),y+.038*Math.cos(a),d*Math.cos(a)])
  for(let i=0;i<3;i++){
    const r=.168-i*.015,y=.503+i*.041
    const wrap:Drape=(a,h,w,d)=>{
      const creases=.005*Math.cos(a*6+i)+.002*Math.sin(a*11+h*31)+.003*Math.sin(87*h+2*a)
      return [(w+creases)*Math.sin(a),h+.032*Math.cos(a)+.015*Math.sin(a+i*1.1)+.009*Math.sin(3*a+i*.81),(d+creases)*Math.cos(a)-.012]
    }
    tailor(g,scarf,[[y-.036,r-.049,r-.025],[y-.022,r-.006,r],[y-.006,r,r+.004],
      [y+.014,r-.002,r+.001],[y+.025,r-.012,r-.005],[y+.032,r-.032,r-.016],
      [y+.037,r-.052,r-.041],[y+.031,.057,.058],[y-.013,.054,.057]],80,wrap)
    for(const k of [0,1]){
      const f=y-.015+k*.009
      tailor(g,k===1&&i===1?stripe:merlot,[[f,r+.0005,r+.005],[f+.002,r+.001,r+.006],[f+.003,r+.001,r+.006]],80,wrap)
    }
  }
  // One end tucked down the front, another draped over the left shoulder.
  for(const side of [1,-1]){
    const tail=group(g,-.061*side,side>0?.324:.354,(side>0?.15:.169)*side)
    tail.rotation.set(-side*.041,side>0?-.23:-.17,side*.136)
    const hang:Drape=(a,h,w,d)=>[w*Math.sin(a),h,d*Math.cos(a)+.004*Math.cos(8*Math.sin(a)+h*11)]
    const height=side>0?.246:.199
    tailor(tail,scarf,[[0,.048,.006],[.005,.054,.014],[.063,.055,.016],[.124,.052,.017],
      [height-.028,.055,.02,-.031*side],[height,.041,.011,-.077*side]],36,hang)
    for(const [y,h] of [[.014,.004],[.022,.004],[.036,.01],[.054,.003]]){
      tailor(tail,h>.005?merlot:stripe,[[y,.055,.017],[y+h,.055,.017]],36,hang)
    }
    for(let i=0;i<12;i++){
      const x=-.045+i*.008
      line(tail,i%4===2?merlot:scarf,.0027,[x,.003,0],[x-.002,-.013,.001],[x-.008,-.032+.006*Math.cos(i*17),.004*side])
    }
  }
}

export function winterCoat(g:T.Group){
  const creases:Drape=(a,y,w,d)=>{
    const fold=.0026*Math.cos(8*a+y*13)+.0022*Math.sin(13*a-y*18)+Math.min(0,y)*.033*Math.cos(a*11)
    return [(w+fold)*Math.sin(a),y+.004*Math.cos(a*5+y*13),(d+fold)*Math.cos(a)]
  }
  tailor(g,wool,[
    [-.24,.226,.165],[-.227,.225,.164],[-.17,.221,.161],[-.1,.212,.153],[-.031,.201,.143],[.038,.2,.141],[.081,.195,.138],
    [.152,.183,.134],[.171,.184,.132],[.196,.173,.129],[.207,.177,.129],
    [.245,.173,.129],[.31,.19,.145],[.367,.208,.149],[.441,.214,.145],
    [.478,.218,.137],[.504,.207,.127],[.527,.172,.12],[.553,.115,.098],[.57,.051,.054],[.572,0,0]
  ],48,creases)
  const collar=new T.Group()
  for(const s of [-1,1]){
    line(g,trim,.0025,[s*.134,-.237,.136],[s*.126,-.12,.127],[s*.119,-.02,.114],[s*.103,.153,.112],[s*.111,.321,.119],[s*.147,.472,.102],[s*.138,.53,.074])
    line(g,trim,.0022,[s*.19,.49,.058],[s*.139,.516,.082],[s*.089,.542,.088])
    for(const [y,z] of [[.058,-.133],[.16,-.128],[.259,-.126],[.353,-.14]]){
      button(g,s*.061,y,z,pi-s*.246)
    }
    const pocket=group(g,.152*s,.094,-.083)
    pocket.rotation.set(0,-s*.72,-s*.24)
    box(pocket,fur,0,0,0,.037,.147,.018,.007)
    box(pocket,trim,0,0,-.009,.026,.143,.012,.004)
    line(pocket,wool,.0016,[0,-.064,-.015],[0,0,-.016],[0,.064,-.015])
    const flap=group(collar,.095*s,.408,-.137)
    flap.rotation.set(.062,-s*.4,-s*.44)
    box(flap,trim,0,0,0,.069,.17,.019,.006)
    line(flap,wool,.0017,[s*.027,-.071,-.008],[s*.027,0,-.009],[s*.027,.076,-.008])
  }
  tailor(g,trim,[[-.234,.227,.167],[-.231,.227,.167]],48,creases)
  line(g,trim,.003,[.017,-.237,-.171],[.016,-.119,-.156],[.017,-.02,-.142],[.015,.12,-.138],[.017,.215,-.131],[.018,.39,-.151])
  line(g,trim,.0026,[0,-.24,.16],[0,-.041,.14],[0,.15,.134],[0,.208,.132],[0,.367,.153],[0,.46,.142],[0,.547,.107])
  // Back belt follows the waist, with two stitched borders and horn buttons.
  const belt=group(g,0,.177,0)
  for(let k=-7;k<=7;k++){
    const a=k*.114
    const x=.185*Math.sin(a),z=.143*Math.cos(a)
    const y=.014*(1-Math.cos(a))
    box(belt,wool,x,y,z,.0235,.048,.012,.002).rotation.y=a*.79
    if(Math.abs(k)===6)button(belt,x,y,z+.006,a*.785,.012)
  }
  for(const s of [-1,1]){
    line(belt,trim,.002,[0,s*.02,.15],[.055,s*.02,.143],[.106,s*.02+.002,.124],[.136,s*.02+.004,.1])
    line(belt,trim,.002,[0,s*.02,.15],[-.055,s*.02,.143],[-.106,s*.02+.002,.124],[-.136,s*.02+.004,.1])
  }
  bake(g)
  // Keep the scarf out of the near plane when looking down in first person.
  g.add(collar)
  neckwear(collar)
  bake(collar)
  collar.traverse(o=>o.layers.set(1))

  // The hem is part of the same shell as the back panel. Keep the waist
  // fixed, fold up the tails when seated, and leave space for the stride.
  const cloth: {pos:T.BufferAttribute,src:Float32Array,indices:number[]}[]=[]
  for(const mesh of g.children){
    if(!(mesh instanceof T.Mesh))continue
    const pos:T.BufferAttribute=mesh.geometry.attributes.position
    const indices:number[]=[]
    for(let i=0;i<pos.count;i++)if(pos.getY(i)<0)indices.push(i)
    if(indices.length)cloth.push({pos,src:Float32Array.from(pos.array),indices})
  }
  let previousSit=-1,previousWalk=-1,previousSway=0
  return (sit:number,walk:number,phase:number)=>{
    const sway=walk*Math.cos(phase)*.026
    if(Math.abs(sway-previousSway)+Math.abs(sit-previousSit)+Math.abs(walk-previousWalk)<.0001)return
    previousSit=sit;previousWalk=walk;previousSway=sway
    for(const {pos,src,indices} of cloth){
      for(const i of indices){
        const x=src[3*i],y=src[3*i+1],z=src[3*i+2],weight=-y/.24
        pos.setXYZ(i,x*(1-sit*weight*.24),y*(1-.705*sit),
          z*(1+weight*(.31*walk-.27*sit))-weight*(.021*walk+4*x*sway))
      }
      pos.needsUpdate=true
    }
  }
}

export function portrait(g:T.Group){
  const skin=mat(0xc98c72,.75),stubble=mat(0x422f24,.8),hair=mat(0x251c18,.82)
  tailor(g,skin,[[-.194,.074,.073,.024],[-.137,.062,.069,.019],[-.105,.059,.063,.016],[-.072,.051,.056,.012]],32)
  for(const s of [-1,1]){
    for(let k=0;k<9;k++){
      const x=(.078+.003*Math.sin(k*18))*s
      line(g,k%3?hair:stubble,.0015,[s*.074,.029,-.046+k*.0019],[x,.007,-.032+k*.0014],[x*.966,-.025+.008*Math.cos(3*k),-.025+k*.0009])
    }
  }
  // Nape and irregular tapered locks below the brim.
  tailor(g,hair,[[-.086,.046,.034,.039],[-.052,.066,.04,.052],[-.014,.084,.06,.042],[.036,.08,.062,.04]],32)
  for(let i=-14;i<=14;i++){
    const a=i*.111,b=a+.08,c=b-.05*Math.sin(i*23)
    line(g,i%4?hair:stubble,.0045,[.082*Math.sin(a),.03,.105*Math.cos(a)],
      [.082*Math.sin(b),-.013,.102*Math.cos(b)+.003],
      [.067*Math.sin(c),-.081+.048*Math.abs(Math.sin(a))+.006*Math.sin(i*4),.054*Math.cos(c)+.022])
  }
  const cap:Drape=(a,y,w,d)=>{
    const groove=.00136*Math.cos(a*40+y*13)
    return [(w*.9+groove)*Math.sin(a),y-.034*Math.cos(a)*Math.max(0,1-y*6),(d+groove)*Math.cos(a)+y*.102]
  }
  tailor(g,hat,[[.006,.091,.099],[.032,.102,.108],[.075,.1,.107],[.102,.089,.094],
    [.129,.067,.071],[.143,.04,.047],[.15,.008,.009],[.147,0,0]],120,cap)
  tailor(g,hat,[[.003,.094,.103],[.008,.105,.112],[.014,.106,.113],
    [.054,.106,.112],[.062,.104,.11],[.065,.098,.108]],120,cap)
  const tag=group(g,.059,.053,-.086)
  tag.rotation.y=-.706
  box(tag,hide,0,0,0,.029,.022,.004,.0018)
  for(const s of [-1,1]){
    line(tag,thread,.00042,[-.011,.008*s,-.0023],[0,.008*s,-.0024],[.011,.008*s,-.0023])
    for(let k=0;k<4;k++)box(tag,thread,.011*s,-.006+.004*k,-.0022,.0007,.002,.0006)
  }
  for(let k=0;k<3;k++)line(tag,bronze,.00062,[-.007+k*.004,-.004,-.0023],[-.004+k*.004,.003,-.0023],[-.001+k*.004,-.004,-.0023])
  bake(g)
  const animate=features(g)
  g.traverse(o=>o.layers.set(1))
  return animate
}
