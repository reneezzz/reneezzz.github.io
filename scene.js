import * as T from 'three';
import {surface,coffee,paint} from './art.js';
import {stoneware,photoAngle} from './porcelain.js';
import {milkJug} from './pitcher.js';
import {cremaMaterial} from './foam.js';

const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t);
const step=(a,b,t)=>smooth((t-a)/(b-a));
const texture=(canvas,color=true)=>{
  const tex=new T.CanvasTexture(canvas);
  if(color)tex.colorSpace=T.SRGBColorSpace;
  return tex;
};
function studio(){
  const el=surface(512);el.width=1024;
  const c=el.getContext('2d');
  let grad=c.createLinearGradient(0,0,0,512);
  for(const [stop,color] of [[0,'#f8f4f1'],[.42,'#c5b3aa'],[.51,'#46322e'],[.58,'#786455'],[.72,'#f5dfce'],[1,'#c19e86']])grad.addColorStop(stop,color);
  c.fillStyle=grad;c.fillRect(0,0,1024,512);
  for(const [x,y,w,h,col] of [[0,0,1024,84,'white'],[180,80,120,270,'#fff'],[333,75,16,262,'white'],[495,115,85,257,'#1f1611'],[595,92,110,240,'white'],[780,112,24,198,'white'],[899,60,50,266,'#292222']]){
    c.fillStyle=col;c.fillRect(x,y,w,h);
  }
  const env=texture(el);env.mapping=T.EquirectangularReflectionMapping;
  return env
}
function mesh(parent,geo,mat){
  const m=new T.Mesh(geo,mat);parent.add(m);return m
}
function cupModel(scene,image){
  stoneware(scene,image);
  const foam=texture(coffee);foam.generateMipmaps=false;foam.minFilter=T.LinearFilter;
  const liquid=mesh(scene,new T.CircleGeometry(1.004,256),cremaMaterial(foam));
  liquid.rotation.x=-Math.PI/2;
  // Contact shadow under the small foot and a diffuse cast to the right.
  const shade=surface(768),ctx=shade.getContext('2d');
  function penumbra(x,y,w,h,stops){
    ctx.save();ctx.translate(x,y);ctx.scale(w,h);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    for(const [at,opacity] of stops)g.addColorStop(at,'rgba(72,39,18,'+opacity+')');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  penumbra(435,335,262,235,[[0,.51],[.48,.28],[.76,.07],[1,0]]);
  penumbra(330,379,200,163,[[0,.73],[.38,.55],[.6,.16],[1,0]]);
  penumbra(300,385,100,109,[[0,.92],[.69,.8],[.79,.38],[.94,.02],[1,0]]);
  const shadow=mesh(scene,new T.PlaneGeometry(5,4.1),new T.MeshBasicMaterial({map:texture(shade),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.set(.55,-.005,0);
  return {liquid,shadow,foam}
}
export function createScene(canvas,image){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  const scene=new T.Scene();scene.environment=studio();
  const cam=new T.OrthographicCamera(-2,2,1.7857,-1.7857,.1,30);
  const fill=new T.HemisphereLight(0xfffaf6,0xf7d4c8,1.08);
  const key=new T.DirectionalLight(0xfff9f5,1.62);key.position.set(-4,5,4);
  const rim=new T.DirectionalLight(0xffead8,.84);rim.position.set(2,4,-4);
  scene.add(key,fill,rim);
  const {foam,liquid,shadow}=cupModel(scene,image);
  const {group,flow,splash}=milkJug(scene);
  // Expand only the drawing area above and to the right of the cup.
  // The orthographic scale stays fixed throughout the camera orbit.
  const box=canvas.parentElement;
  const intro=box.closest('.intro');
  const left=-2/1.08,bottom=left/1.12;
  let headroom=0,stacked=false,lastPaint='',currentShape,currentTime;
  function resize(){
    const area=box.getBoundingClientRect(),page=intro.getBoundingClientRect();
    const pixelsPerUnit=area.width*1.08/4;
    const width=Math.ceil(page.right-area.left),height=Math.ceil(area.bottom-page.top);
    canvas.style.width=width+'px';canvas.style.height=height+'px';
    cam.left=left;cam.right=left+width/pixelsPerUnit;
    cam.bottom=bottom;cam.top=bottom+height/pixelsPerUnit;
    cam.updateProjectionMatrix();
    headroom=cam.top+1.6;
    stacked=matchMedia('(max-width: 800px)').matches;
    group.scale.setScalar(stacked?.83:.94);
    const dpi=Math.min(1550/Math.max(width,height),Math.max(1.5,window.devicePixelRatio));
    renderer.setSize(Math.round(width*dpi),Math.round(height*dpi),false);
    if(currentShape)render(currentShape,currentTime)
  }
  resize();
  const resizeObserver=new ResizeObserver(resize);
  resizeObserver.observe(box);resizeObserver.observe(intro);
  renderer.compile(scene,cam);
  function render(kind,seconds){
    currentShape=kind;currentTime=seconds;
    const t=Math.min(1,Math.max(0,(seconds-.85)/2));
    const turn=step(2.95,4.24,seconds);
    const initial=photoAngle+.075*step(.35,1.59,seconds);
    const angle=initial+turn*(Math.PI/2-initial);
    const focus=.96+.50*turn;
    cam.position.set(.265,focus+Math.sin(angle)*8,Math.cos(angle)*8);
    cam.lookAt(.265,focus,0);
    shadow.material.opacity=1-.63*turn;
    liquid.position.y=1.383+.092*t;
    const frame=kind+Math.round(t*60);
    if(lastPaint!==frame){
      paint(kind,t);foam.needsUpdate=true;lastPaint=frame
    }

    const enter=step(.04,.84,seconds),leave=step(2.83,3.38,seconds);
    const off=1-enter+leave;
    group.visible=off<1;
    const oscillation=Math.sin(t*Math.PI);
    const path=Math.sin(t*32)*oscillation;
    const x=.04+path*.20+off*(stacked?1.48:.60),z=-.16+.63*t*t;
    const y=2.37-.69*oscillation+off*headroom-(stacked?.16*(1-oscillation):0);
    group.rotation.z=.52+(1-off)*(.65+.32*oscillation)+.06*t;
    group.rotation.y=-.11;
    group.position.set(x,y,z);
    const opening=Math.min(step(0,.055,t),step(1,.945,t));
    flow.visible=splash.visible=opening>0;
    liquid.material.uniforms.progress.value=t;
    liquid.material.uniforms.contact.value.set(x/2,-z/2,opening);
    if(flow.visible){
      const h=y-liquid.position.y,width=(.037+.021*oscillation)*opening;
      flow.scale.set(width,h+.036,width);
      flow.position.set(x,y-h/2,z);
      const pos=flow.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        const f=.5-pos.getY(i),a=i%25*Math.PI/12,rad=1/Math.sqrt(1+1.65*h*f)+.78*f**9;
        pos.setX(i,Math.sin(a)*rad+f*f*(path-.48));
        pos.setZ(i,Math.cos(a)*rad)
      }
      pos.needsUpdate=true;
      flow.geometry.computeVertexNormals();
      splash.position.set(x+width*(path-.48),liquid.position.y,z);
      splash.scale.set(width*2.6,width*.56,width*2.15)
    }
    renderer.render(scene,cam)
  }
  return render
}
