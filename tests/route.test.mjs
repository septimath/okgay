import test from 'node:test'
import assert from 'node:assert/strict'
import {buildCollision, doorNames, doorPlanes, gap, leaf, officeSeat} from '../src/collision.ts'

// Same layout as buildTable in studioTable.ts. The movement tests need no canvas or GPU.
const chairs=Array.from({length:6},(_,i)=>{
  const a=-(i+.5)*Math.PI/3
  return {id:'hall_0'+(i+1),x:1.43*Math.sin(a),z:1.43*Math.cos(a),yaw:a+.017*Math.cos(i*73)}
})
const seats=[...chairs,officeSeat]
function world(){
  const w=buildCollision(seats,[{x:-5.15,z:12.7,r:.14},{x:.57,z:13,r:.439}])
  for(let i=0;i<w.doors.length;i++)w.doors[i]=leaf(i,1)
  return w
}
function walk(w,route){
  const p={...route[0]}
  assert(!w.blocked(p.x,p.z))
  for(const q of route.slice(1)){
    const n=Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/.018)
    const dx=(q.x-p.x)/n,dz=(q.z-p.z)/n
    for(let i=0;i<n;i++){
      w.slide(p,dx,dz)
      assert(!w.blocked(p.x,p.z))
    }
    assert(Math.hypot(p.x-q.x,p.z-q.z)<1e-6,`Путь прервался в (${p.x}, ${p.z}), ожидалось (${q.x}, ${q.z})`)
  }
}
for(const [i,z] of doorPlanes.entries()){
  test(`Дверь ${doorNames[i]} перекрывает весь проём с обеих сторон, поворачивается и открывает проход`,()=>{
    const w=world()
    w.doors[i]=leaf(i,0)
    for(let j=-11;j<=11;j++)assert(w.blocked(j*.05,z))
    assert(!w.visible({x:0,z:z+.5},{x:0,z:z-.5}))
    for(const sign of [-1,1]){
      const p={x:0,z:z+sign*.64}
      for(let k=0;k<75;k++)w.slide(p,0,-sign*.014)
      assert((p.z-z)*sign>.238)
    }
    const hinge=leaf(i,0)
    for(let j=1;j<=60;j++){
      const moving=leaf(i,j/60)
      assert.equal(moving.x,hinge.x)
      assert.equal(moving.z,hinge.z)
      assert(Math.abs(Math.hypot(moving.u-hinge.x,moving.v-hinge.z)-1.16)<1e-8)
      w.doors[i]=moving
      assert(w.blocked(moving.u,moving.v))
    }
    assert(gap(0,z,w.doors[i])>.25)
    assert(w.visible({x:0,z:z+.5},{x:0,z:z-.5}))
    const route=[{x:0,z:z+.5},{x:0,z:z-.5}]
    walk(w,route)
    walk(w,route.reverse())
  })
}

function arc(from,to){
  return Array.from({length:61},(_,i)=>{
    const a=from+i/60*(to-from)
    return {x:2.12*Math.sin(a),z:2.12*Math.cos(a)}
  })
}
test('С дорожки через зал мимо гонга в авторскую и обратно',()=>{
  const w=world()
  const route=[{x:-3.4,z:18},{x:0,z:5.65},...arc(0,Math.PI),{x:0,z:-5.92},{x:.46,z:-5.92}]
  walk(w,route)
  walk(w,route.reverse())
  assert(w.blocked(0,0))
  assert(w.blocked(2.86,0))
  assert(w.blocked(-5.15,12.7))
})
for(const [i,s] of seats.entries()){
  test(`${s.id} · подход и выход без пересечения другой мебели`,()=>{
    const w=world()
    const a=-(i+.5)*Math.PI/3
    const route=i===6?[{x:0,z:-3.12},{x:0,z:-5.92},{x:.46,z:-5.92}]:
      i<3?arc(-Math.PI,a):arc(0,a+Math.PI*2)
    walk(w,route)
    const approach=route.at(-1)
    assert(w.visible(approach,s))
    assert(w.blocked(s.x,s.z))
    for(let j=0;j<=50;j++){
      const x=approach.x+(s.x-approach.x)*j/50
      const z=approach.z+(s.z-approach.z)*j/50
      assert(!w.blocked(x,z,.238,false,s))
    }
    walk(w,route.reverse())
  })
}
