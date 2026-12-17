import * as T from 'three';
import {surface,coffee,paint} from './art.js';
import {slip} from './porcelain.js';
import {milkJug} from './pitcher.js';
import {cremaMaterial} from './foam.js';

const v=(...args)=>new T.Vector3(...args);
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
function lathe(parent,profile,mat,steps=128){
  const points=new T.SplineCurve(profile.map(([x,y])=>new T.Vector2(x,y))).getPoints(68);
  const geo=new T.LatheGeometry(points,steps);
  // Use distance along the curved profile, so the grain keeps its size
  // across the closely spaced points at the rolled rim.
  const uv=geo.attributes.uv;
  let distance=0;
  for(let i=0;i<points.length;i++){
    if(i)distance+=points[i].distanceTo(points[i-1]);
    for(let j=i;j<uv.count;j+=points.length)uv.setXY(j,uv.getX(j)*3,distance*.45)
  }
  return mesh(parent,geo,mat)
}
function tube(parent,points,r,mat){
  const path=new T.CatmullRomCurve3(points.map(p=>v(...p)));
  const geo=new T.TubeGeometry(path,56,r,20),uv=geo.attributes.uv;
  const length=path.getLength();
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*length*.45,uv.getY(i)*.45*2*Math.PI*r);
  return mesh(parent,geo,mat)
}
function cupModel(scene){
  const glaze=surface(512),g=glaze.getContext('2d');
  g.fillStyle='#e1ada3';g.fillRect(0,0,512,512);
  g.globalCompositeOperation='overlay';g.globalAlpha=.39;g.drawImage(slip,0,0);
  const map=texture(glaze),bumpMap=texture(slip,false);
  for(const tex of [map,bumpMap]){
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.anisotropy=4
  }
  const pink=new T.MeshStandardMaterial({map,bumpMap,bumpScale:.003,roughness:.66,envMapIntensity:.36});
  lathe(scene,[[0,0],[.4,.015],[.47,.028],[.51,.11],[.66,.22],[.84,.415],[.98,.67],[1.06,.93],[1.093,1.2],[1.10,1.42],[1.075,1.47],[1.037,1.469],[1.01,1.43],[1,1.08],[.91,.72],[.7,.44],[.4,.26],[0,.23]],pink);

  tube(scene,[[1.03,1.22,0],[1.29,1.23,0],[1.56,1.1,0],[1.63,.85,0],[1.51,.59,0],[1.24,.44,0],[.76,.414,0]],.116,pink);

  const stamp=surface(1024);stamp.height=280;
  const s=stamp.getContext('2d');
  s.font='500 255px Caveat';s.textAlign='center';s.textBaseline='middle';
  s.fillStyle='#ffe1cc';s.shadowColor='#803921';s.shadowBlur=9;s.shadowOffsetX=6;s.shadowOffsetY=10;
  s.fillText('Renee',512,129);s.shadowBlur=0;s.shadowColor='transparent';
  s.fillStyle='#f7b9a6';s.fillText('Renee',513,133);
  const plaque=new T.PlaneGeometry(1,1,90,20),p=plaque.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=p.getX(i)*1.56,y=.935+p.getY(i)*.445,r=1.073+.198*(y-.93)-.40*(y-.93)**2;
    p.setXYZ(i,Math.sin(a)*r,y,Math.cos(a)*r)
  }
  plaque.computeVertexNormals();
  mesh(scene,plaque,new T.MeshBasicMaterial({map:texture(stamp),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  const foam=texture(coffee);foam.generateMipmaps=false;foam.minFilter=T.LinearFilter;
  const liquid=mesh(scene,new T.CircleGeometry(1.019,128),cremaMaterial(foam));
  liquid.rotation.x=-Math.PI/2;
  const shade=surface(512),c=shade.getContext('2d'),a=c.createRadialGradient(256,256,0,256,256,256);
  [[0,.43],[.24,.32],[.42,.13],[.68,.045],[1,0]].forEach(([p,k])=>a.addColorStop(p,'rgba(92,51,30,'+k+')'));
  c.fillStyle=a;c.fillRect(0,0,512,512);
  const shadow=mesh(scene,new T.PlaneGeometry(3.55,3.36),new T.MeshBasicMaterial({map:texture(shade),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.set(.19,-.005,.07);
  return {liquid,shadow,foam}
}
export function createScene(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  const scene=new T.Scene();scene.environment=studio();
  const cam=new T.OrthographicCamera(-2,2,1.7857,-1.7857,.1,30);
  const fill=new T.HemisphereLight(0xfffaf6,0xf7d4c8,1.08);
  const key=new T.DirectionalLight(0xfff9f5,1.62);key.position.set(-4,5,4);
  const rim=new T.DirectionalLight(0xffead8,.84);rim.position.set(2,4,-4);
  scene.add(key,fill,rim);
  const {foam,liquid,shadow}=cupModel(scene);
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
    const angle=.235+turn*(Math.PI/2-.235);
    const focus=1.025+.35*turn;
    cam.position.set(.265,focus+Math.sin(angle)*8,Math.cos(angle)*8);
    cam.lookAt(.265,focus,0);
    shadow.position.x=.15+turn*.06;
    liquid.position.y=1.24+.143*t;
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
    const y=2.37-.65*oscillation+off*headroom-(stacked?.16*(1-oscillation):0);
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
