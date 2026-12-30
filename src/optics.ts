import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

const vertexShader=`varying vec2 coord;
void main() {coord=uv;gl_Position=vec4(position.xy,0.,1.);}`

/** Resolve the main camera once. The two mirrors and the broadcast monitor never enter this chain. */
export function createOptics(renderer:T.WebGLRenderer) {
  const supported=renderer.extensions.has('EXT_color_buffer_float')
  const hdr=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType, depthTexture:new T.DepthTexture(1,1),samples:2})
  hdr.texture.name='PlayerHDR'
  const glow=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const pixel=new T.Vector2(), screen=new T.Vector2()
  const uniforms={
    light:{value:hdr.texture}, pixel:{value:pixel}, depthMap:{value:hdr.depthTexture},
    haze:{value:glow.texture}, indoor:{value:0}, nearFar:{value:new T.Vector2()}, quality:{value:1}
  }
  const bright=new FullScreenQuad(new T.ShaderMaterial({uniforms,vertexShader,depthTest:false,depthWrite:false,
    fragmentShader:`varying vec2 coord;
    uniform sampler2D light;
    uniform vec2 pixel;
    void main(){
      vec3 v=vec3(0.);
      for(int i=-1;i<=1;i++){
        for(int j=-1;j<=1;j++){
          vec3 s=textureLod(light,coord+vec2(i,j)*pixel*1.4,0.).rgb;
          v+=min(max(s-.73,vec3(0.)),vec3(16.));
        }
      }
      gl_FragColor=vec4(v/9.,1.);
    }`}))
  const finalPass=new FullScreenQuad(new T.ShaderMaterial({uniforms,vertexShader,depthTest:false,depthWrite:false,
    fragmentShader:`
    varying vec2 coord;
    uniform sampler2D light,depthMap,haze;
    uniform vec2 pixel,nearFar;
    uniform float indoor,quality;
    float distanceAt(vec2 p) {
      float d=textureLod(depthMap,p,0.).r;
      return nearFar.x/(1.-d*(1.-nearFar.x/nearFar.y));
    }
    float horizon(float d,float gap){
      return smoothstep(.0018,.024,d/max(.15,gap))*(1.-smoothstep(.07,.18,d));
    }
    // Opposite samples cancel the slope of a continuous surface.
    float contact(){
      float center=distanceAt(coord);
      if(center>18.)return 1.;
      float sum=0.;
      float radius=max(.001,min(.033,.03/center));
      float count=quality>1.?7.:4.;
      for(int i=0;i<7;i++){
        if(float(i)>=count)break;
        float a=float(i)*2.39996;
        vec2 offset=vec2(cos(a)*pixel.x/pixel.y,sin(a))*radius*(.17+.82*float(i)/(count-1.));
        float a0=center-distanceAt(coord+offset);
        float a1=center-distanceAt(coord-offset);
        float edge=smoothstep(.0015,.018,a0+a1);
        sum+=edge*(horizon(a0,center)+horizon(a1,center));
      }
      return max(.46,1.-.588*sum/count);
    }
    vec3 halo(float level){
      vec2 t=pixel*exp2(level)*2.8;
      return .25*(textureLod(haze,coord+t,level).rgb+textureLod(haze,coord-t,level).rgb+
       textureLod(haze,coord+t*vec2(1.,-1.),level).rgb+textureLod(haze,coord+t*vec2(-1.,1.),level).rgb);
    }
    void main(){
      vec3 c=texture2D(light,coord).rgb;
      if(quality>1.||indoor>.05)c*=contact();
      vec3 bloom=quality>1.?halo(0.)*.155+halo(1.2)*.16+halo(2.6)*.22+halo(4.)*.17:
       textureLod(haze,coord,1.25).rgb*.26+textureLod(haze,coord,3.2).rgb*.22+textureLod(haze,coord,5.).rgb*.17;
      vec2 uv=coord-.5;
      float vignette=1.-.56*dot(uv,uv);
      c+=bloom*vec3(1.,.91,.8);
      c*=vignette;
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      vec3 v=gl_FragColor.rgb;
      float l=dot(v,vec3(.21,.72,.07));
      gl_FragColor.rgb=vec3(.00125,.0014,.0019)+max(vec3(0.),mix(vec3(l),v,1.035)*mix(1.,1.03,indoor));
      #include <colorspace_fragment>
    }`}))
  function draw(scene:T.Scene,camera:T.PerspectiveCamera,inside:number,q:number){
    if(!supported||q===0){renderer.render(scene,camera);return}
    renderer.getDrawingBufferSize(screen)
    if(hdr.width!==screen.x||hdr.height!==screen.y||uniforms.quality.value!==q){
      hdr.samples=q>1?4:2
      hdr.setSize(screen.x,screen.y)
      glow.setSize(Math.ceil(screen.x*.25),Math.ceil(screen.y*.25))
      pixel.set(1/screen.x,1/screen.y)
    }
    uniforms.indoor.value=inside;uniforms.quality.value=q
    uniforms.nearFar.value.set(camera.near,camera.far)
    renderer.setRenderTarget(hdr);renderer.render(scene,camera)
    renderer.setRenderTarget(glow);bright.render(renderer)
    renderer.setRenderTarget(null);finalPass.render(renderer)
  }
  return draw
}

// Thin strip softboxes, warm practicals and dark gaps make different metals
// legible at grazing angles. Used only as an indirect light source.
export function studioProbe(pmrem:T.PMREMGenerator){
  const room=new T.Scene()
  room.background=new T.Color(.011,.008,.014)
  function softbox(x:number,y:number,z:number,w:number,h:number,r:number,g:number,b:number){
    const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(r,g,b)}))
    p.position.set(x,y,z);p.lookAt(0,0,0);room.add(p)
  }
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,x=Math.sin(a)*4,z=Math.cos(a)*4
    softbox(x,1.7,z,.135,1.94,6,3.15,1.28)
    softbox(x,3.8,z,.42,.23,17,13,9)
    if(i%4===1)softbox(x,.18,z,.25,1.05,3.7,4.84,7)
  }
  softbox(0,3.8,1,2.6,1.7,5,4.2,3.8)
  softbox(-1,-2.7,-1,6,5,.065,.04,.033)
  const env=pmrem.fromScene(room,.025,.1,15,{size:256}).texture
  room.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}})
  return env
}
