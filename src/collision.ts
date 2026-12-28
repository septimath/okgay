export type Point={x:number,z:number}
export type Disk=Point&{r:number}
export type Segment=Point&{u:number,v:number,r:number}
export type Seat=Point&{yaw:number,id:string}
export const officeSeat:Seat={x:1.15,z:-5.92,yaw:0,id:'host'}
export const doorPlanes=[4.85,3.38,-3.38,-4.98]
export const doorNames=['entrance','hall','backstage','office']
export function leaf(i:number,t:number):Segment{
  const a=t*1.55
  return {x:-.59,z:doorPlanes[i],u:-.59+1.16*Math.cos(a),v:doorPlanes[i]+(i?-1:1)*1.16*Math.sin(a),r:.042}
}
export function gap(x:number,z:number,s:Segment){
  const dx=s.u-s.x,dz=s.v-s.z
  const t=Math.min(1,Math.max(0,((x-s.x)*dx+(z-s.z)*dz)/(dx*dx+dz*dz)))
  return Math.hypot(x-s.x-dx*t,z-s.z-dz*t)-s.r
}
export const inHouse=(x:number,z:number)=> x*x+z*z<3.43**2 || (Math.abs(x)<1.25&&z>=3&&z<4.85)||(Math.abs(x)<2.4&&z<-2.42&&z>-7.2)
export function buildCollision(seats:Seat[],trees:Disk[]){
  const walls:Segment[]=[]
  function wall(x:number,z:number,u:number,v:number,r=.085){walls.push({x,z,u,v,r})}
  for(let side of [-1,1]){
    const a=Math.asin(.595/3.4)
    for(let j=0;j<40;j++){
      const m=a+(Math.PI-2*a)*j/40,n=a+(Math.PI-2*a)*(j+1)/40
      wall(side*3.4*Math.sin(m),3.4*Math.cos(m),side*3.4*Math.sin(n),3.4*Math.cos(n),.16)
    }
    wall(1.2*side,3.11,1.2*side,4.85)
    wall(.59*side,4.85,1.2*side,4.85)
    wall(2.35*side,-3.02,2.35*side,-7.15)
    wall(2.35*side,-3.04,1.55*side,-3.04)
    wall(.59*side,-4.98,2.35*side,-4.98)
    wall(1.93*side,-3,1.93*side,-4.65,.38)
  }
  wall(-2.35,-7.15,2.35,-7.15)
  wall(.44,-6.65,1.93,-6.65,.39)
  wall(2.86,-.6,2.86,.6,.19)
  const disks:Disk[]=[{x:0,z:0,r:1.045},...seats.map(s=>({...s,r:.35}))]
  const doors=doorPlanes.map((_,i)=>leaf(i,0))
  function blocked(x:number,z:number,r=.238,view=false,skip?:Point){
    if(Math.abs(x)>34.9||Math.abs(z)>44.9)return true
    if(x*x+z*z<67){
      if(!view)for(const d of disks)if((!skip||d.x!==skip.x||d.z!==skip.z)&&(x-d.x)**2+(z-d.z)**2<(r+d.r)**2)return true
      for(const w of walls){
        if(view&&w.z===-6.65)continue
        if(gap(x,z,w)<r)return true
      }
      for(const w of doors)if(gap(x,z,w)<r)return true
    }
    for(const t of trees)if((x-t.x)**2+(z-t.z)**2<(r+t.r)**2)return true
    return false
  }
  function visible(a:Point,b:Point){
    const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.04)
    for(let k=1;k<n-3;k++)if(blocked(a.x+(b.x-a.x)*k/n,a.z+(b.z-a.z)*k/n,.008,true))return false
    return true
  }
  function slide(p:Point,x:number,z:number){
    if(!blocked(p.x+x,p.z+z)){p.x+=x;p.z+=z;return}
    // Prefer the nearest legal tangent to retain motion along arcs and jambs.
    for(const angle of [.28,.58,.92,1.26,1.48])for(const sign of [1,-1]){
      const c=Math.cos(angle),s=Math.sin(angle)*sign
      const u=p.x+c*(x*c-z*s),v=p.z+c*(z*c+x*s)
      if(!blocked(u,v)){p.x=u;p.z=v;return}
    }
  }
  // Reserve a path on one side of the chair. Ignore only the seat being moved.
  function clearPath(points:Point[],exclude?:Seat){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.035)
      for(let j=1;j<=n;j++)if(blocked(a.x+(b.x-a.x)*j/n,a.z+(b.z-a.z)*j/n,.229,false,exclude))return false
    }
    return true
  }
  function seatingRoute(start:Point,s:Seat){
    const c=Math.cos(s.yaw),b=Math.sin(s.yaw)
    const sign=Math.sign((start.x-s.x)*c-(start.z-s.z)*b)||1
    const out=(start.x-s.x)*b+(start.z-s.z)*c
    for(const side of [sign,-sign]){
      const offset=(u:number,v:number)=>({x:s.x+side*u*c+b*v,z:s.z-side*u*b+c*v})
      const route=[{x:start.x,z:start.z},offset(.51,Math.min(.55,Math.max(.06,out))),offset(.47,.015),offset(.04,.01),s]
      if(clearPath(route,s))return route
    }
    return null
  }
  return {doors,blocked,visible,slide,clearPath,seatingRoute}
}
