import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export type V = [number, number, number]
export const tau = 2 * Math.PI
export const xyz = (a: number, radius: number, y: number): V =>
  [Math.sin(a) * radius, y, Math.cos(a) * radius]

export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d')!)
  const tex = new T.CanvasTexture(el)
  tex.anisotropy = 4
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function material(color: number, roughness: number, metalness = 0, map?: T.Texture) {
  return new T.MeshStandardMaterial({color, roughness, metalness, map: map ?? null})
}

export function group(parent: T.Object3D, at: V = [0,0,0], angle = 0) {
  const g = new T.Group()
  g.position.set(...at)
  g.rotation.y = angle
  parent.add(g)
  return g
}

export function mesh(parent: T.Object3D, shape: T.BufferGeometry, mat: T.Material, at: V = [0,0,0]) {
  const obj = new T.Mesh(shape, mat)
  obj.position.set(...at)
  parent.add(obj)
  return obj
}

export function box(p: T.Object3D, mat: T.Material, size: V, at: V, round = 0) {
  return mesh(p, round ? new RoundedBoxGeometry(...size, 1, round) : new T.BoxGeometry(...size), mat, at)
}

export function ball(p: T.Object3D, mat: T.Material, at: V, r: number, n = 10) {
  return mesh(p, new T.SphereGeometry(r, n, Math.max(4, Math.round(n/2))), mat, at)
}

export function rod(p: T.Object3D, mat: T.Material, from: V, to: V, r: number, n = 8, top = r) {
  const a = new T.Vector3(...from)
  const b = new T.Vector3(...to)
  const obj = mesh(p, new T.CylinderGeometry(top, r, a.distanceTo(b), n), mat)
  obj.position.lerpVectors(a, b, 0.5)
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0), b.sub(a).normalize())
  return obj
}

export function ring(p: T.Object3D, mat: T.Material, at: V, r: number, tube: number, n = 64) {
  const obj = mesh(p, new T.TorusGeometry(r, tube, 6, n), mat, at)
  obj.rotation.x = -Math.PI / 2
  return obj
}

export function cable(p: T.Object3D, mat: T.Material, points: V[], r: number, n = 18) {
  const curve = new T.CatmullRomCurve3(points.map(x => new T.Vector3(...x)))
  return mesh(p, new T.TubeGeometry(curve, n, r, 5), mat)
}

export function label(p: T.Object3D, mat: T.Material, width: number, depth: number, at: V) {
  const pane = mesh(p, new T.PlaneGeometry(width, depth), mat, at)
  pane.rotation.x = -Math.PI / 2
  return pane
}

// Keep UVs and normals intact while baking static transforms. One draw call per finish.
export function batch(model: T.Group, root: T.Group) {
  model.updateMatrixWorld(true)
  const bins = new Map<T.Material, T.BufferGeometry[]>()
  model.traverse(obj => {
    if (!(obj instanceof T.Mesh)) return
    const g = obj.geometry as T.BufferGeometry
    if (!g.index) g.setIndex(Array.from({length: g.attributes.position.count}, (_, i) => i))
    g.applyMatrix4(obj.matrixWorld)
    if (!bins.has(obj.material)) bins.set(obj.material, [])
    bins.get(obj.material)!.push(g)
  })
  for (const [finish, parts] of bins) {
    const m = mesh(root, mergeGeometries(parts), finish)
    m.receiveShadow = true
    for (const part of parts) part.dispose()
  }
}
