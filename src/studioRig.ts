import * as T from 'three'
import {surface} from './textures'
import { ball, box, cable, group, material, mesh, paint, ring, rod, tau, xyz, type V } from './studioMesh'

const dark = material(0x262630,.44,.34)
dark.emissive.set(0x0b0d12)
const brass = material(0xffbe69,.185,.82)
const nickel = material(0xc9d8e5,.24,.8)
const velvet = new T.MeshPhysicalMaterial({
  color:0x211720,roughness:.935,sheen:.55,sheenColor:0x493141,sheenRoughness:.56
})
const berry = new T.MeshPhysicalMaterial({
  color:0x9d0613,metalness:.54,roughness:.18,clearcoat:1,clearcoatRoughness:.09
})
const fir = material(0x102916,.92)
const spark = new T.MeshBasicMaterial({color:new T.Color(10.2,4.85,1.53)})
const soft = new T.MeshBasicMaterial({color:new T.Color(5.6,4.7,3.58)})
const crystal = new T.MeshPhysicalMaterial({
  color:0xd5e0ee,flatShading:true,metalness:.73,roughness:.083,
  clearcoat:1,clearcoatRoughness:.087,emissive:0x1a1311
})
const goldGlass = material(0xe4a049,.155,.88)
const lampAngles=[-.77,.77,Math.PI-.77,Math.PI+.77]

// The small bulbs are below the resolution of a filtered environment map.
// Retain their highlights on polished curved surfaces as the camera moves.
for(const metal of [brass,berry,goldGlass]){
  metal.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 bounce=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float angle=atan(bounce.x,bounce.z);
      float bulbs=pow(max(0.,cos(12.*angle)),14.);
      float height=exp(-pow(abs(bounce.y-.38)*15.,2.));
      float strip=pow(abs(cos(3.*angle+.44)),24.)*smoothstep(-.15,.75,bounce.y);
      outgoingLight+=mix(diffuseColor.rgb,vec3(1.,.81,.58),.57)*
        (bulbs*height*3.4 + strip*.69 + .13*smoothstep(.24,.92,bounce.y));
      #include <opaque_fragment>
    `)
  }
}

// Approximate the ring of candle lights seen through the tiny cut facets.
// Works in both mirrors without a second scene capture for transmission.
crystal.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 sight=normalize(vViewPosition);
    vec3 bent=inverseTransformDirection(refract(-sight,normal,.65),viewMatrix);
    float az=atan(bent.x,bent.z);
    float rim=pow(1.-clamp(dot(normal,sight),0.,1.),2.4);
    float warmth=pow(abs(cos(11.*az+5.*bent.y)),7.);
    float glint=pow(abs(sin(7.*az-3.*bent.y)),26.);
    outgoingLight=outgoingLight*.63+vec3(.95,.63,.32)*warmth*.47+
      vec3(.64,.77,.92)*(.064+rim*.58+glint*1.34);
    #include <opaque_fragment>
  `)
}

function velvetPanels(model:T.Group) {
  // Weave normal uses its own linear texture, independent of the vertex-baked
  // shadow in each pleat. Indexing faces inward avoids an extra backside pass.
  Object.assign(velvet,surface('fabric'))
  velvet.normalScale.set(.43,.43)
  velvet.vertexColors=true
  // Warm indirect light falling on the exposed nap of each pleat.
  velvet.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(.62,.46,.48);
      #include <opaque_fragment>
    `)
  }
  const hem = material(0x281c29,.78)
  for(const side of [0,Math.PI]){
    const geo = new T.PlaneGeometry(1,1,380,16)
    const pos=geo.attributes.position, uv=geo.attributes.uv
    const tints = []
    const edge: V[] = []
    for(let i=0;i<pos.count;i++){
      const u = uv.getX(i), v = uv.getY(i)
      const hang = (1-v)**2
      const phase = tau*(34*u+.107*Math.sin(u*52+v*.76)+.084*Math.sin(u*46-v*1.33)+
        .114*hang*Math.cos(26*u+v*6)+.052*Math.sin(135*u+2*v))
      const a = side+.223 + u*(Math.PI-.446)
      const wave = Math.cos(phase)
      const radius = 3.202 + (.062+.012*Math.sin(u*34)+.009*v)*wave +
        .014*Math.cos(phase*2.036)+.007*Math.cos(u*17+v) -
        .032*hang*Math.sin(phase*.56+v*21)-.019*Math.max(0,1-6*v)
      const y = .025 + v*3.1 + (1-v)*(.013*wave+.008*Math.sin(u*65))
      const at=xyz(a,radius,y)
      pos.setXYZ(i,...at)
      uv.setXY(i,u*19,v*7)
      const warm = lampAngles.reduce((sum,angle)=>sum+
        Math.exp(-25*(1-Math.cos(a-angle))-((y-2.41)**2)*.93),0)
      const under = Math.exp(-((y-(2.75+.116*Math.cos(12*a)))**2)*36)
      const rim = Math.pow(Math.max(0,Math.sin(8*a+.3)),5)*Math.exp(-((v-.61)**2)*8)
      const shade = (.71-.51*wave)*(.69-.27*Math.cos(v*tau))*(.28+.72*Math.min(1,y*3.5))
      const wash = warm*2.76 + under*.95 + rim*1.3
      tints.push(shade*(1+wash),shade*(1+wash*.48),shade*(1+wash*.29))
      if(v===0) edge.push(at)
    }
    // Plane normals point out of the rotunda by default.
    const idx = geo.index!
    for(let i=0;i<idx.count;i+=3){
      const b=idx.getX(i+1)
      idx.setX(i+1,idx.getX(i+2))
      idx.setX(i+2,b)
    }
    geo.computeVertexNormals()
    geo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
    mesh(model,geo,velvet)
    cable(model,hem,edge,.009,265)
    for(const end of [edge[0],edge[edge.length-1]]){
      rod(model,hem,end,[end[0],3.13,end[2]],.027)
    }
  }
  ring(model,dark,[0,3.1,0],3.2,.055,120)
  ring(model,brass,[0,3.04,0],3.15,.013,120)
}

function haloMaterial() {
  return new T.MeshBasicMaterial({map:paint(64,64,c=>{
    const r=c.createRadialGradient(32,32,0,32,32,32)
    r.addColorStop(0,'#ffe4b1d6')
    r.addColorStop(.23,'#ffb66166')
    r.addColorStop(.6,'#ff943714')
    r.addColorStop(1,'#ff943700')
    c.fillStyle=r
    c.fillRect(0,0,64,64)
  }), transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
}

// Cut drops with a short shoulder, a broad waist and a long bottom facet.
function drop(p:T.Group, at:V, size:number) {
  const section=[[0,-2.56],[1,-.54],[.93,.2],[.36,1.54],[.07,1.82],[0,1.82]]
  const path=section.map(([x,y])=>new T.Vector2(size*x,size*y))
  mesh(p,new T.LatheGeometry(path,7),crystal,at)
}

function beads(p:T.Group, start:V, end:V, sag:number, count:number) {
  // Each stone is faceted. The centres follow a shallow hanging arc.
  const a=new T.Vector3(...start), b=new T.Vector3(...end)
  const c=a.clone().lerp(b,.5)
  c.y-=sag
  cable(p,brass,[start,[c.x,c.y,c.z],end],.0015,5)
  for(let i=1;i<count;i++){
    const t=i/count
    const v=a.clone().lerp(b,t)
    v.y-=sag*4*t*(1-t)
    const r=.008+.004*Math.sin(t*Math.PI)
    mesh(p,new T.OctahedronGeometry(r),crystal,[v.x,v.y,v.z])
  }
}

// Light fixtures stay above standing head height. Leave the gong wall free.
function lamps(model:T.Group, glow:T.Material) {
  for(const a of lampAngles){
    const p=group(model, xyz(a,2.79,2.38),a)
    rod(p,brass,[0,-.061,0],[0,.83,0],.013)
    for (const y of [.05,.127,.32,.51]) ball(p,brass,[0,y,0],.038)
    rod(p,brass,[0,.737,0],[0,.805,0],.034,14,.12)
    rod(p,brass,[0,-.024,0],[0,.047,0],.03,14,.089)
    rod(p,brass,[0,.29,0],[0,.303,0],.133,16,.139)
    rod(p,crystal,[0,.129,0],[0,.265,0],.04,10,.023)
    rod(p,crystal,[0,.355,0],[0,.492,0],.035,10,.018)
    ring(p,brass,[0,.298,0],.139,.009,22)
    for(let j=0;j<6;j++){
      const arm=group(p,[0,0,0],tau*j/6)
      cable(arm,brass,[[0,.07,0],[0,.025,.08],[0,0,.174],[0,.04,.224],[0,.105,.224]],.009,9)
      beads(arm,[0,.3,.14],[0,.108,.224],.023,10)
      beads(arm,[0,.516,.027],[0,.301,.134],.047,11)
      beads(arm,[0,.08,.224],xyz(tau/6,.224,.08),.068,12)
      rod(arm,brass,[0,.084,.224],[0,.111,.224],.012,10,.043)
      rod(arm,crystal,[0,.111,.224],[0,.166,.224],.016)
      rod(arm,brass,[0,.164,.224],[0,.179,.224],.018)
      ball(arm,spark,[0,.205,.224],.02,8).scale.y=1.84
      mesh(arm,new T.PlaneGeometry(.184,.184),glow,[0,.205,.224])
      rod(arm,brass,[0,.002,.168],[0,-.038,.168],.0026,5)
      mesh(arm,new T.OctahedronGeometry(.01),crystal,[0,-.022,.168])
      drop(arm,[0,-.075,.168],.021)
      drop(arm,xyz(tau/12,.194,-.018),.016)
      drop(arm,xyz(tau/12,.133,.26),.017)
    }
    drop(p,[0,-.096,0],.038)
  }
}

// One cutout per curved sprig. Five differently oriented sprigs make a
// tuft with a readable silhouette even when seen from directly underneath.
function foliage(){
  let seed=1787
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  const map=paint(384,192,c=>{
    function stem(x:number,y:number,u:number,v:number,w:number,color:string){
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
      c.lineWidth=w;c.strokeStyle=color;c.stroke()
    }
    c.lineCap='round'
    const greens=['#1e4530','#294832','#345d42','#4a704d','#729663','#73885b','#455c3c']
    stem(0,96,329,96,7,'#41321c')
    for(const side of [-1,1]){
      for(let i=0;i<8;i++){
        const x0=2+36*i+5*rand(), y0=96+side*rand()*6
        const dx=43+rand()*23, dy=side*(29+rand()*20)*(1-i*.068)
        stem(x0,y0,x0+dx,y0+dy,4,greens[0])
        for(let j=0;j<26;j++){
          const t=j/25, x=x0+t*dx, y=y0+t*dy, f=1-t*.39
          const a=Math.atan2(dy,dx)+side*(rand()-.42)*1.77
          const length=(31+rand()*29)*f
          const color=greens[Math.floor(rand()*greens.length)]
          stem(x,y,x+length*Math.cos(a),y+length*Math.sin(a),2.45+rand()*2.6,color)
        }
      }
    }
    for(let i=0;i<95;i++){
      const x=rand()*313
      stem(x,96,x+34+rand()*31,96+57*(rand()-.5),2.8,greens[i%greens.length])
    }
  })
  return new T.MeshLambertMaterial({map,alphaTest:.28,side:T.DoubleSide,
    emissive:0xffffff,emissiveMap:map,emissiveIntensity:.41})
}

function festive(model:T.Group, glow:T.Material) {
  // Shallow scallops of winter greenery, ornaments, lamp strings above doors.
  const pos = (a:number,r:number) => xyz(a,r,2.79+.116*Math.cos(12*a))
  const tip = (a:number) => 2.978+.017*Math.sin(57*a)
  const rise = (a:number) => .046*Math.sin(74*a)
  const needles=foliage()
  for(let i=0;i<12;i++){
    const knots = Array.from({length:9},(_,k)=>pos(tau*(i+k/8)/12,3.115))
    cable(model,fir,knots,.035,12)
    const wire = Array.from({length:12},(_,k)=>{
      const a=tau*(i+k/11)/12
      return xyz(a,tip(a)+.018,pos(a,3.115)[1]+rise(a))
    })
    cable(model,fir,wire,.003,18)
    for(let j=0;j<22;j++){
      const a=tau*(i+j/22)/12
      const y=pos(a,3.115)[1]
      const branch=group(model,[0,y,0],a)
      for(let k=0;k<5;k++){
        const d=.193+.037*Math.sin(a*317+k*3.3)
        const geometry=new T.PlaneGeometry(d,.119,2,1)
        const pos=geometry.attributes.position
        for(let n=0;n<pos.count;n++){
          const t=n%3
          pos.setXYZ(n,d*t*.5,pos.getY(n),t===1?-.026:0)
        }
        geometry.computeVertexNormals()
        const frond=mesh(branch,geometry,needles,[0,0,3.112])
        frond.rotation.set(Math.sin(k*1.44+a*98)*1.11,
          .32+.29*Math.cos(a*281+k*4.1),
          (k-2)*.292+.17*Math.sin(a*526+k)-.26*Math.sin(12*a),'ZYX')
      }
      if(j%5===0){
        const r = .041+.014*Math.sin(a*9)
        const depth=2.974+.02*Math.sin(97*a)
        const y=-.088+.032*Math.sin(25*a)
        rod(branch,brass,[0,.017,3.058],[0,y,depth],.0022,5)
        rod(branch,brass,[0,y,depth],[0,y+.013,depth],.013,8,.009)
        ball(branch,(i+j)%3===1?berry:goldGlass,[0,y-r*.93,depth],r,12)
      }
      if(j%2===0) {
        const point: V = [0,rise(a),tip(a)]
        rod(branch,fir,[0,point[1],3.091],point,.008,5)
        ball(branch,spark,point,.011,6).scale.z=1.5
        mesh(branch,new T.PlaneGeometry(.13,.13),glow,point)
      }
    }
  }
}

function grid(model:T.Group) {
  for(const r of [1.76,1.83,2.49,2.55]){
    ring(model,dark,[0,3.218,0],r,.029,96)
  }
  ring(model,nickel,[0,3.24,0],1.739,.014,96)
  for(let i=0;i<16;i++){
    const a = tau*i/16
    const fixed=group(model,[0,0,0],a)
    rod(fixed, dark,[0,3.23,1.775],[0,3.245,3.26],.025)
    rod(fixed, dark,[0,3.23,2.46],[0,3.52,2.46],.021)
    rod(fixed, nickel,[0,3.269,.17],[0,3.269,1.736],.006,6)
    rod(fixed, dark,[0,3.25,.17],[0,3.25,1.736],.012,6)
    const projector = group(fixed,[0,3.044,2.17])
    projector.rotation.x = -.67
    box(projector,dark,[.186,.282,.204],[0,.025,0],.018)
    for(const s of [-1,1]){
      box(projector,dark,[.018,.237,.033],[s*.118,.12,0])
      rod(projector,nickel,[s*.089,.04,0],[s*.134,.04,0],.017)
      box(projector,dark,[.012,.123,.175],[s*.116,-.21,0]).rotation.z=s*.33
    }
    box(projector,dark,[.236,.018,.034],[0,.231,0])
    rod(projector,dark,[0,-.164,0],[0,-.106,0],.091,16)
    rod(projector,i%4===3?nickel:soft,[0,-.169,0],[0,-.164,0],.069,16)
    ring(projector,nickel,[0,-.162,0],.081,.004,20)
    for(let j=0;j<4;j++){
      box(projector,nickel,[.133,.006,.008],[0,.11-.025*j,.102])
    }
    cable(fixed,dark,[[0,3.14,2.061],[.08,3.193,2.034],[.17,3.147,2.34],[.324,3.205,2.51]],.008,9)
  }
  rod(model,dark,[0,3.198,0],[0,3.36,0],.197,32)
  rod(model,nickel,[0,3.192,0],[0,3.201,0],.143,32)
  rod(model,dark,[0,3.098,0],[0,3.197,0],.062,24)
  for(const y of [3.107,3.142,3.166])ring(model,nickel,[0,y,0],.062,.003,24)
  for(let i=0;i<6;i++){
    const mount=group(model,[0,0,0],tau*(i+.5)/6)
    cable(mount,dark,[[0,3.207,1.773],[0,3.235,1.133],[0,3.195,1.061],[0,2.311,1.06]],.004,18)
    rod(mount,dark,[0,2.312,1.06],[0,2.166,1.06],.014,10)
    for(const y of [2.297,2.184]) ring(mount,nickel,[0,y,1.06],.015,.0025,10)
    ball(mount,dark,[0,2.157,1.06],.026).scale.y=1.45
  }
}

export function buildRig(model:T.Group){
  const glow=haloMaterial()
  velvetPanels(model)
  lamps(model,glow)
  festive(model,glow)
  grid(model)
}
