import * as T from 'three'
import packed from './textures/portrait.bin?url&inline'
import face from './textures/face.webp?inline'
import irises from './textures/eyes.webp?inline'
import {group,mesh,mat} from './form'

const maps=[face,irises].map(url=>{
  const texture=new T.TextureLoader().load(url)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
})
// A compact indexed subset of the MakeHuman mesh. Each point is stored
// in 5-micron steps. All triangles refer to this character's head or eyes.
function shapes(){
  const raw=atob(packed.split(',')[1])
  const bytes=Uint8Array.from(raw,x=>x.charCodeAt(0))
  const a=new Uint16Array(bytes.buffer),p=new Int16Array(bytes.buffer)
  let cursor=0
  function read(){
    const n=a[cursor++],size=a[cursor++]
    const points=new Float32Array(n*3),uv=new Float32Array(n*2)
    for(let i=0;i<n;i++){
      for(let j=0;j<3;j++)points[3*i+j]=p[cursor++]*.000005
      for(let j=0;j<2;j++)uv[2*i+j]=a[cursor++]/65535
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(points,3))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    g.setIndex(new T.BufferAttribute(a.slice(cursor,cursor+size),1))
    cursor+=size
    g.computeVertexNormals()
    return g
  }
  return [read(),read()]
}

export function features(g:T.Group){
  const [faceShape,eyeShape]=shapes()
  const skin=mat(0xfff5ee,.66,0,{map:maps[0],bumpMap:maps[0],bumpScale:.00036})
  skin.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=diffuseColor.rgb*(.086+.092*rim*rim)*vec3(1.,.49,.39);
      #include <opaque_fragment>`)
  }
  const portrait=mesh(g,faceShape,skin,0,0,0)
  // Project the visible cornea onto the iris section of the atlas. The
  // transparent outer shell in the source uses separate material slots.
  const globe=eyeShape.attributes.position, uv=eyeShape.attributes.uv
  for(let i=0;i<globe.count;i++){
    const x=globe.getX(i),y=globe.getY(i)
    const u=.289+(x-Math.sign(x)*.0324)*18.4
    uv.setXY(i,T.MathUtils.clamp(u,.065,.512),T.MathUtils.clamp(.285+(y-.00034)*18.6,.072,.497))
  }
  const eyeMaterial=new T.MeshPhysicalMaterial({color:0xfff8ef,map:maps[1],roughness:.25,clearcoat:1,clearcoatRoughness:.145,
    emissiveMap:maps[1],emissive:0x73675c})
  eyeMaterial.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 v=(vMapUv-vec2(.289,.285))*8.8;
      float spot=1.-smoothstep(0.,.15,length(v-vec2(-.31,.285)));
      float line=1.-smoothstep(0.,.08,length(v-vec2(.26,.36)));
      outgoingLight+=vec3(.93,.93,1.)*(spot+line*.9);
      #include <opaque_fragment>`)
  }
  const gaze=group(g)
  const eyes=mesh(gaze,eyeShape,eyeMaterial,0,0,0)
  eyes.castShadow=false
  const attr=faceShape.attributes.position
  const blink=attr.clone(),expression=attr.clone()
  const {smoothstep}=T.MathUtils
  for(let i=0;i<attr.count;i++){
    const x=Math.abs(attr.getX(i)),y=attr.getY(i),z=attr.getZ(i)
    const lid=1-smoothstep(Math.abs(x-.033),.008,.016)
    if(z<-.082){
      const lift=lid*(1-smoothstep(Math.abs(y),.004,.013))*(smoothstep(y,-.001,.002)*.00026-.00018)
      attr.setY(i,y+lift);blink.setY(i,y+lift)
    }
    const mask=(1-smoothstep(Math.abs(x-.033),.009,.0175))*(1-smoothstep(Math.abs(y),.0039,.013))*smoothstep(-z,.082,.09)
    // Mouth corners, cheeks and nostrils move slightly while breathing.
    const corner=Math.exp(-((x-.024)**2+(y+.074)**2)*5300)*smoothstep(-z,.076,.09)
    const nose=Math.exp(-((x-.014)**2+(y+.044)**2)*11000)*smoothstep(-z,.091,.103)
    expression.setXYZ(i,attr.getX(i)+Math.sign(attr.getX(i))*(corner*.0018+nose*.00046),attr.getY(i)+corner*.0023,z+corner*.0005)
    if(mask>0){
      blink.setY(i,T.MathUtils.lerp(y,-.0013,mask))
      blink.setZ(i,z-mask*.0023)
    }
  }
  faceShape.computeVertexNormals()
  faceShape.morphAttributes.position=[blink,expression]
  portrait.updateMorphTargets()
  // Strands follow the orbital ridge. Use one thin tapered strip per hair,
  // attached to the triangle surface instead of a floating eyebrow card.
  const verts:number[]=[],tone:number[]=[],rays=new T.Raycaster()
  let seed=714
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const cast=(x:number,y:number)=>{
    rays.set(new T.Vector3(x,y,-.18),new T.Vector3(0,0,1))
    return rays.intersectObject(portrait,false)[0]?.point.z
  }
  for(const s of [-1,1]){
    const curve=Array.from({length:19},(_,i)=>{
      const x=.012+.0027*i,y=.015+.006*Math.sin(i*.16)-.003*(i/18)
      return new T.Vector3(x*s,y,cast(x*s,y)??-.086)
    })
    for(let j=0;j<84;j++){
      const f=random()*17,k=Math.floor(f)
      const a=curve[k].clone().lerp(curve[k+1],f-k)
      a.y+=(random()-.58)*.006*(1-f/27)
      const z=cast(a.x,a.y)
      if(z===undefined)continue
      a.z=z-.00047
      const b=a.clone().add(new T.Vector3(s*(.0012+.004*f/17),.0026+.001*random()-.0033*f/17,.0007+.001*f/17))
      const r=.00008+random()*.000135
      verts.push(a.x-r,a.y,a.z,a.x+r,a.y,a.z,b.x,b.y,b.z)
      const l=.022+random()*.046
      for(let j=0;j<3;j++)tone.push(l,l*.52,l*.32)
    }
  }
  // Sparse short hairs follow the head mesh. Sample triangles by area so
  // density stays even across both highly tessellated lips and broad cheeks.
  const index=faceShape.index!,va=new T.Vector3(),vb=va.clone(),vc=va.clone()
  const root=va.clone(),normal=va.clone(),across=va.clone(),down=new T.Vector3(0,-1,0)
  for(let i=0;i<index.count;i+=3){
    va.fromBufferAttribute(attr,index.getX(i))
    vb.fromBufferAttribute(attr,index.getX(i+1)).sub(va)
    vc.fromBufferAttribute(attr,index.getX(i+2)).sub(va)
    normal.crossVectors(vb,vc)
    const count=Math.floor(normal.length()*340000+random())
    normal.normalize()
    across.crossVectors(normal,down).normalize()
    for(let j=0;j<count;j++){
      const r=Math.sqrt(random()),f=random()
      root.copy(va).addScaledVector(vb,r*f).addScaledVector(vc,r*(1-f))
      const {y,z}=root,x=Math.abs(root.x)
      if(y>.032||z>-.008||Math.abs(normal.y)>.97)continue
      const temple=smoothstep(x,.059,.074)*smoothstep(-z,.009,.017)*(1-smoothstep(-z,.023+y*.25,.034+y*.23))*smoothstep(y,-.039,-.013)
      const jaw=(1-smoothstep(y,-.096+9*x*x,-.079+11.1*x*x))*smoothstep(-z,.01,.044)
      const whiskers=(1-smoothstep(x,.015,.031))*(1-smoothstep(Math.abs(y+.062+10*x*x),.002,.0055))*smoothstep(-z,.071,.084)
      const density=Math.max(temple,jaw*.7,whiskers*.74)
      if(density<random())continue
      const length=(.00035+random()*.00125)*(1+temple*1.94)
      const w=.000055+.000077*random()
      const side=(random()-.5)*length*.45
      const dx=across.x*w,dz=across.z*w
      verts.push(root.x-dx,y,z-dz,root.x+dx,y,z+dz,
        root.x+normal.x*length*.51+across.x*side,y-length+normal.y*length*.38,z+normal.z*length*.53+across.z*side)
      const level=.015+.075*random()**2
      for(let j=0;j<3;j++)tone.push(level,level*.58,level*.4)
    }
  }
  const strands=new T.BufferGeometry()
  strands.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  strands.setAttribute('color',new T.Float32BufferAttribute(tone,3))
  strands.computeVertexNormals()
  mesh(g,strands,mat(0xffffff,.82,0,{side:T.DoubleSide,vertexColors:true}),0,0,0)
  let next=2.65
  return (t:number,look:number)=>{
    if(t>next+.2)next=t+2.4+random()*3.6
    const closed=smoothstep(t,next,next+.064)-smoothstep(t,next+.068,next+.176)
    portrait.morphTargetInfluences![0]=closed
    portrait.morphTargetInfluences![1]=.45+.25*Math.sin(.93*t)+.19*Math.cos(t*1.41)
    gaze.position.set(-.00064*Math.sin(look)-.00028*Math.tanh(7*Math.sin(t*1.6)),.00017*Math.cos(1.55*t),.0045*closed)
  }
}
