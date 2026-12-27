import * as T from 'three'

const {min,max,abs,sin,cos,sqrt,hypot,floor,exp}=Math
export function randomSource(seed:number){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
}
const rng=randomSource(982)
const field=Float32Array.from({length:65536},()=>rng()*2-1)
function s(t:number){return t*t*(3-2*t)}
function fade(a:number,b:number,x:number){return s(min(1,max(0,(x-a)/(b-a))))}
function noise(x:number,z:number,mask=255){
  const i=floor(x),j=floor(z),u=s(x-i),v=s(z-j)
  const l=i&mask,r=(i+1)&mask,t=(j&mask)<<8,b=((j+1)&mask)<<8
  return (field[t+l]*(1-u)+field[t+r]*u)*(1-v)+(field[b+l]*(1-u)+field[b+r]*u)*v
}

// Signed distance to the ploughed edge. The main walk joins a side circuit and a lower alley.
export function pathEdge(x:number,z:number){
  const t=max(0,z-5)
  const bend=-3.4*fade(7,18,z)+.94*sin(t*.54)*fade(0,4,t)+.47*sin(t*.29)*fade(3,9,t)
  const main=max(abs(x-bend)-1.16-.12*cos(t),4.5-z,z-29-.23*x)
  const loop=abs(hypot(x+.32*sin(.6*z),z)-9.18-.22*cos(.55*x+.38*z))-.74
  const lower=max(abs(z-28-2*sin(.21*x))-1.29,abs(x)-24)
  const outer=abs(hypot(x*.95,z*.76)-22-1.2*sin(x*.2))-.77
  const side=max(abs(x-6.1-1.6*sin(z*.27))-.62,-18-z,z-16)
  const upper=max(abs(z+13+2.8*sin(x*.16))-.8,abs(x)-19)
  const service=max(abs(x)-.83,z+7.1,-13-z)
  return min(main,loop,lower,outer,side,upper,service)+.13*noise(x*.69,z*.68)+.06*noise(3*x,3*z)
}
export function path(x:number,z:number){return pathEdge(x,z)<0}
function wall(x:number,z:number){
  return min(hypot(x,z)-3.5,max(abs(x)-1.25,z-4.85,3-z),max(abs(x)-2.4,-7.2-z,z+3))
}
function surface(x:number,z:number,d:number,w:number){
  if(w<=0)return -.045
  const broad=noise(.09*x,.09*z), r=hypot(x*.88,z)
  const slope=-2.86*fade(4.95,29,z+x*.23+1.35*broad)
  const ravine=-3.90*fade(4.1,23,-x-.28*z+2*broad)
  const far=.95*sin(.135*x+.1*z)+1.36*cos(.15*z)+.75*noise(.042*x,.042*z)
  const earth=slope+ravine+fade(5,23,r)*(.7*broad+.55*sin(.24*x-.09*z))+
    fade(18,41,r)*far+fade(25,65,r)*(2.4+1.5*broad)
  const close=fade(34,16,r)
  const berm=exp(-((d-.25)**2)/.087)*(.119+.036*noise(4*x,4*z)+.045*noise(x,z))
  const loose=fade(-.18,.32,d)
  const snow=.105*loose+berm+noise(2*x,2*z)*(.008+.017*loose)*close+
    noise(.53*x,.53*z)*(.014+.056*loose)+noise(6*x,6*z)*.009*close
  return -.045+fade(0,1.23,w)*earth+fade(.13,.9,w)*snow
}

function wrap(t:T.Texture){
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipmapLinearFilter
  t.generateMipmaps=true
  t.anisotropy=4
  t.needsUpdate=true
  return t
}
// Physical coverage 2.4 m, with separate small-scale normals and roughness in the green channel.
export function materialMaps(bark=false){
  const N=512, prng=randomSource(bark?157:558)
  const data=new Uint8Array(4*N*N), albedo=new Uint8Array(4*N*N), normal=new Uint8Array(4*N*N)
  const h=new Float32Array(N*N)
  for(let k=0;k<N*N;k++){
    const u=(k%N)/N,v=floor(k/N)/N
    const fleck=prng(), f=noise(8*u,8*v,7), g=noise(32*u,32*v,31), q=noise(128*u,128*v,127)
    const w=u+.012*f+.003*g
    const groove=bark ? .65*noise(64*w,8*v,7)+.4*noise(128*w,32*v,31)+.24*noise(256*w,64*v,63) : 0
    h[k]=bark ? .58*groove+.11*q+.08*fleck : .14*f+.09*g+.052*q+.042*fleck
    const lum=bark ? min(255,max(38,177+105*groove+28*q+16*g+19*fleck)) : min(255,241+9*f+10*g+10*q+11*fleck)
    const p=4*k
    albedo[p]=albedo[p+1]=albedo[p+2]=lum
    albedo[p+3]=255
    data[p+1]=min(255,213+30*g+24*q+18*fleck)
    data[p+3]=255
  }
  for(let k=0;k<N*N;k++){
    const x=k%N, y=k-x, k4=k*4
    const dx=h[y+((x-1)&511)]-h[y+((x+1)&511)]
    const dy=h[(k-N)&262143]-h[(k+N)&262143]
    const l=127/sqrt(.015+dx*dx+dy*dy)
    normal[k4]=128+dx*l;normal[k4+1]=128+dy*l;normal[k4+2]=128+.122*l;normal[k4+3]=255
  }
  const map=wrap(new T.DataTexture(albedo,N,N))
  map.colorSpace=T.SRGBColorSpace
  return {map,normalMap:wrap(new T.DataTexture(normal,N,N)),roughnessMap:wrap(new T.DataTexture(data,N,N))}
}
type Circle={x:number,z:number,r:number}
export function createGround(group:T.Group,trunks:Circle[],lampLocations:number[][],night:{value:number}){
  // Nonuniform step outside the approach. All LODs share vertices at their boundaries.
  const coords:number[]=[0]
  for(let i=0;i<110;){
    i+=i<10?.165:i<19?.32:i<39?.89:i<59?1.85:5
    coords.push(i);coords.unshift(-i)
  }
  const n=coords.length,m=n*n
  const pos=new Float32Array(m*3), rgb=new Float32Array(m*3), uv=new Float32Array(m*2)
  const glow=new Float32Array(m), idx:number[]=[]
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=coords[i], z=coords[j], k=i+j*n
    const d=pathEdge(x,z),w=wall(x,z),y=surface(x,z,d,w)
    pos[k*3]=x;pos[k*3+1]=y;pos[k*3+2]=z
    uv[k*2]=x/2.4;uv[k*2+1]=-z/2.4
    if(i<n-1&&j<n-1)idx.push(k,k+n,k+1,k+n,k+n+1,k+1)
    const cloud=noise(.45*x,.45*z),grain=noise(5.3*x,5.3*z)
    const compact=fade(.15,-.13,d+.032*grain)
    const margin=exp(-((d+.02)**2)/.013)
    const tint=(.94+.024*grain+.075*cloud-compact*(.285+.125*noise(2*x,2*z)+.07*grain)-.11*margin)*
      (.58+.42*fade(0,.77,w))
    rgb[k*3]=tint*(.92+.045*compact)
    rgb[k*3+1]=tint*(.965+.01*compact)
    rgb[k*3+2]=tint
    for(let t=1;t<lampLocations.length;t++){
      const a=lampLocations[t], dist=(x-a[0])**2+(z-a[1])**2
      if(dist<64)glow[k]+=exp(-dist*.113)*(.86+.078*cloud+.086*grain)-.00071
    }
  }
  const index=(val:number)=>{
    let a=0,b=n-1
    while(b-a>1){const mid=(a+b)>>1;if(coords[mid]>val)b=mid;else a=mid}
    return a
  }
  // Match the actual triangle under a foot even on the snow ridge.
  function height(x:number,z:number){
    const i=index(x),j=index(z),k=i+n*j
    const a=(x-coords[i])/(coords[i+1]-coords[i]),b=(z-coords[j])/(coords[j+1]-coords[j])
    const h=(v:number)=>pos[3*v+1]
    return a+b<1?h(k)*(1-a-b)+h(k+1)*a+h(k+n)*b:h(k+n+1)*(a+b-1)+h(k+n)*(1-a)+h(k+1)*(1-b)
  }
  for(const c of trunks){
    const reach=1.8*c.r+.6
    for(let j=index(c.z-reach);j<=index(c.z+reach)+1;j++)for(let i=index(c.x-reach);i<=index(c.x+reach)+1;i++){
      const k=j*n+i,dx=coords[i]-c.x,dz=coords[j]-c.z
      const d=hypot(dx,dz)-c.r
      const ao=.43+.57*fade(-.04,reach*.67,d)
      for(let ch=0;ch<3;ch++)rgb[k*3+ch]*=ao
      pos[k*3+1]+=.092*fade(reach*.53,-.05,d)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(m*3),3))
  geo.setAttribute('color',new T.BufferAttribute(rgb,3))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  geo.setAttribute('glow',new T.BufferAttribute(glow,1))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({vertexColors:true,...materialMaps(),normalScale:new T.Vector2(.24,.24),roughness:.98})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.night=night
    shader.vertexShader='attribute float glow; varying float reflectedLightLevel;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nreflectedLightLevel=glow;')
    shader.fragmentShader='uniform float night; varying float reflectedLightLevel;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(.94,.45,.145)*reflectedLightLevel*night*diffuseColor.rgb;')
  }
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Снежный покров • колея и брустверы'
  mesh.receiveShadow=true
  group.add(mesh)
  return height
}
