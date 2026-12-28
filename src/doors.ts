import * as T from 'three'
import {bake,box,cyl,group,mat,ink,gold} from './form'
import {doorNames,doorPlanes,leaf,gap,type Point,type Segment} from './collision'
export function buildDoors(scene:T.Scene,colliders:Segment[]){
  const wood=mat(0x49221a,.46),stain=mat(0x602d1b,.44),trim=mat(0x794330,.38),black=mat(0x24232a),rim=mat(0x39343a)
  return doorPlanes.map((z,i)=>{
    const p=group(scene,-.59,0,z)
    p.name=doorNames[i]
    const m=i?black:wood,rail=i?rim:trim
    box(p,m,.584,1.11,0,1.16,2.206,.071,.005)
    box(p,ink,1.158,1.11,0,.008,2.18,.076)
    for(const side of [-1,1]){
      for(const [h,y] of [[.62,.435],[1.15,1.48]]){
        for(const x of [.332,.837]){
          box(p,rail,x,y,side*.041,.433,h,.022,.008)
          box(p,m,x,y,side*.052,.404,h-.032,.021,.01)
          box(p,i?black:stain,x,y,side*.064,.359,h-.08,.022,.011)
        }
      }
      for(const y of [.2,1.11,2])cyl(p,gold,0,y,side*.04,.014,.12)
      box(p,gold,1.065,1.01,side*.054,.072,.245,.032,.01)
      for(const y of [.91,1.11])cyl(p,ink,1.065,y,side*.071,.004,.007).rotation.x=1.57
      cyl(p,gold,1.065,1.06,side*.1,.02,.08).rotation.x=1.57
      box(p,gold,1.002,1.06,side*.14,.17,.035,.037,.016)
      cyl(p,ink,1.065,.977,side*.073,.011,.009).rotation.x=1.57
    }
    bake(p)
    return {p,i,t:0,target:0,stalled:false,
      update(dt:number,player:Point){
        if(this.t===this.target){this.stalled=false;return}
        const next=this.t+Math.sign(this.target-this.t)*Math.min(dt*1.42,Math.abs(this.target-this.t))
        const l=leaf(i,next)
        this.stalled=gap(player.x,player.z,l)<.249&&gap(player.x,player.z,l)<gap(player.x,player.z,colliders[i])
        if(this.stalled)return
        this.t=next;colliders[i]=l
        p.rotation.y=(i?1:-1)*this.t*1.55
      }}
  })
}
