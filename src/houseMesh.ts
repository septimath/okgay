import * as T from 'three'
import {surface} from './textures'

export type Point = [number, number, number]
export type Finish = 'lime' | 'enamel' | 'metal' | 'fabric' | 'snow' | 'glass' | 'bulb' | 'screen'
type Batch = { position: number[], normal: number[], color: number[], uv: number[], index: number[] }
const v = (p: Point) => new T.Vector3(...p)

// Белый шум и плавные пятна без швов на границе тайла. RGB хранит линейные данные.
function grain(woven = false) {
  const n = 256, data = new Uint8Array(n*n*4)
  let state = 715265
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const k = 4*(x+n*y)
    const a = x*Math.PI/128, b = y*Math.PI/128
    const wave = Math.sin(4*a+Math.cos(2*b))*Math.cos(3*b+Math.sin(a))
    const c = woven ? 211 + ((x^y)&1)*17 + 25*random() :
      219 + wave*6 + Math.sin(23*a+6*b)*3 + 26*random()
    data[k]=data[k+1]=data[k+2]=c
    data[k+3]=255
  }
  const tex = new T.DataTexture(data,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.anisotropy=4
  tex.needsUpdate=true
  return tex
}

// Все неподвижные детали разделены на партии по материалу. Цвет задаётся
// вершинам, поэтому несколько десятков оттенков не требуют отдельных вызовов.
export function workshop(scene:T.Scene) {
  const stone=surface('stucco'), weave=grain(true)
  const materials = {
    lime: new T.MeshStandardMaterial({vertexColors:true,...stone,normalScale:new T.Vector2(.48,.48),roughness:.93}),
    fabric: new T.MeshStandardMaterial({vertexColors:true,map:weave,bumpMap:weave,bumpScale:.008,roughness:1}),
    enamel: new T.MeshStandardMaterial({vertexColors:true,metalness:.22,roughness:.43}),
    metal: new T.MeshStandardMaterial({vertexColors:true,metalness:.60,roughness:.29}),
    snow: new T.MeshStandardMaterial({vertexColors:true,roughness:.84,...surface('snow'),normalScale:new T.Vector2(.25,.25)}),
    glass: new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,opacity:.21,roughness:.12,metalness:.34,side:T.DoubleSide}),
    bulb: new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
    screen: new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  }
  const groups=new Map<Finish, Batch>()
  function add(geom:T.BufferGeometry, color:number, finish:Finish, rotation=0, wrapped=false) {
    let b=groups.get(finish)
    if (!b) {
      b={position:[],normal:[],color:[],uv:[],index:[]}
      groups.set(finish,b)
    }
    if(!geom.hasAttribute('normal')) geom.computeVertexNormals()
    const p=geom.getAttribute('position'), n=geom.getAttribute('normal')
    const offset=b.position.length/3, c=new T.Color(color)
    const scale=finish==='fabric' ? 1.45 : .97
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
      const nx=n.getX(i), ny=n.getY(i), nz=n.getZ(i)
      const angle=rotation+(wrapped ? x/3.5 : 0)
      const cs=Math.cos(angle), sn=Math.sin(angle)
      const px=wrapped ? 0 : x
      b.position.push(cs*px+sn*z, y, cs*z-sn*px)
      b.normal.push(cs*nx+sn*nz, ny, cs*nz-sn*nx)
      const ao=finish==='lime' && y<.30 ? .83+.17*Math.max(y,0)/.30 : 1
      b.color.push(c.r*ao,c.g*ao,c.b*ao)
      if(Math.abs(ny)>.66) b.uv.push(x*scale,z*scale)
      else b.uv.push((Math.abs(nx)>.7 ? z : x)*scale,y*scale)
    }
    const idx=geom.getIndex()
    for (let i=0;i<(idx?.count ?? p.count);i++) b.index.push(offset+(idx ? idx.getX(i) : i))
    geom.dispose()
  }
  function box(color:number, x:number,y:number,z:number,w:number,h:number,d:number,
    finish:Finish='lime',angle=0,wrapped=false) {
    const geom=new T.BoxGeometry(w,h,d,wrapped ? Math.ceil(w/.1):1)
    add(geom.translate(x,y,z),color,finish,angle,wrapped)
  }
  function rod(color:number, start:Point,end:Point,r:number,finish:Finish='metal',sides=10,top=r) {
    const a=v(start), b=v(end)
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())
    const g=new T.CylinderGeometry(top,r,a.distanceTo(b),sides)
    const mid=a.lerp(b,.5)
    add(g.applyQuaternion(q).translate(mid.x,mid.y,mid.z),color,finish)
  }
  function oval(color:number,x:number,y:number,z:number,rx:number,ry:number,rz:number,finish:Finish='metal',segs=12) {
    add(new T.SphereGeometry(1,segs,8).scale(rx,ry,rz).translate(x,y,z),color,finish)
  }
  function wire(color:number, path:Point[],r:number,finish:Finish='metal',steps=18) {
    add(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(v)),steps,r,6,false),color,finish)
  }
  const outside=new T.Group()
  outside.name='Наружная отделка и пристройки'
  scene.add(outside)
  function flush(label:string, zone:'shell'|'wing'|'interior'='interior') {
    for(const [key,b] of groups) {
      const geo=new T.BufferGeometry()
      geo.setIndex(b.index)
      for(const k of ['position','normal','color','uv'] as const)
        geo.setAttribute(k,new T.Float32BufferAttribute(b[k],k==='uv'?2:3))
      const mesh=new T.Mesh(geo,materials[key])
      mesh.name=label+' / '+key
      mesh.receiveShadow=mesh.castShadow=!['glass','bulb','screen'].includes(key)
      const hidden=zone==='wing'||(zone==='shell'&&key!=='fabric')
      // The inside wall, floor and ceiling remain in both mirror passes.
      if(zone==='shell'&&key==='fabric')mesh.renderOrder=12
      if(hidden)outside.add(mesh)
      else scene.add(mesh)
    }
    groups.clear()
  }
  return {add,box,rod,oval,wire,flush,materials,outside}
}
export type Workshop=ReturnType<typeof workshop>
