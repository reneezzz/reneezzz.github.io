import * as T from 'three';
import {surface,coffee,paint} from './art.js';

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
  return mesh(parent,geo,mat)
}
function tube(parent,points,r,mat){
  const path=new T.CatmullRomCurve3(points.map(p=>v(...p)));
  return mesh(parent,new T.TubeGeometry(path,56,r,20),mat)
}
function cupModel(scene){
  const glaze=surface(1024),g=glaze.getContext('2d');
  g.fillStyle='#e8b5aa';g.fillRect(0,0,1024,1024);
  for(let i=0;i<8800;i++){
    g.fillStyle=i%2?'#86432835':'#fff9d933';
    g.beginPath();g.arc(Math.random()*1024,Math.random()*1024,Math.random()*1.35,0,7);g.fill()
  }
  const pink=new T.MeshPhysicalMaterial({map:texture(glaze),roughness:.27,clearcoat:.35,clearcoatRoughness:.14,envMapIntensity:.45});
  const cup=lathe(scene,[[0,0],[.4,.015],[.47,.028],[.51,.11],[.66,.22],[.84,.415],[.98,.67],[1.06,.93],[1.093,1.2],[1.10,1.42],[1.075,1.47],[1.037,1.469],[1.01,1.43],[1,1.08],[.91,.72],[.7,.44],[.4,.26],[0,.23]],pink);
  const uv=cup.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*3);
  pink.map.wrapS=T.RepeatWrapping;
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
  const liquid=mesh(scene,new T.CircleGeometry(1.019,128),new T.MeshBasicMaterial({map:foam}));
  liquid.rotation.x=-Math.PI/2;
  const shade=surface(512),c=shade.getContext('2d'),a=c.createRadialGradient(256,256,0,256,256,256);
  [[0,.43],[.24,.32],[.42,.13],[.68,.045],[1,0]].forEach(([p,k])=>a.addColorStop(p,'rgba(92,51,30,'+k+')'));
  c.fillStyle=a;c.fillRect(0,0,512,512);
  const shadow=mesh(scene,new T.PlaneGeometry(3.55,3.36),new T.MeshBasicMaterial({map:texture(shade),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.set(.19,-.005,.07);
  return {liquid,shadow,foam}
}
function milkJug(scene){
  const group=new T.Group();scene.add(group);
  const steel=new T.MeshStandardMaterial({color:0xe4e2e0,metalness:.93,roughness:.145,side:T.DoubleSide,envMapIntensity:1.12});
  const jug=lathe(group,[[0,-.465],[.33,-.465],[.395,-.45],[.415,-.42],[.41,-.23],[.35,.07],[.315,.43],[.319,.466],[.308,.468],[.299,.32]],steel,88);
  const p=jug.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const tip=step(.04,.46,y)*Math.exp(-95*z*z)*step(0,-.23,x);
    p.setXYZ(i,x-.174*tip,y+.05*tip,z)
  }
  jug.geometry.computeVertexNormals();
  tube(group,[[.31,.37,0],[.57,.35,0],[.63,.27,0],[.63,-.19,0],[.56,-.26,0],[.405,-.26,0]],.049,steel);
  for(const m of group.children){m.position.set(.49,-.515,0)}
  const cream=new T.MeshStandardMaterial({color:0xfff7e2,roughness:.41});
  const flow=mesh(scene,new T.CylinderGeometry(1,1,1,20,18),cream);
  const splash=mesh(scene,new T.SphereGeometry(1,24,14),cream);
  return {group,flow,splash}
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
  function resize(){
    const width=Math.min(1060,Math.round((canvas.clientWidth||550)*Math.max(1.5,window.devicePixelRatio)));
    renderer.setSize(width,Math.round(width/1.12),false)
  }
  resize();
  renderer.compile(scene,cam);
  let lastPaint='';
  return function render(kind,seconds){
    const t=Math.min(1,Math.max(0,(seconds-.85)/2));
    const turn=step(2.91,4.14,seconds);
    const angle=.22+turn*(Math.PI/2-.22);
    const focus=1.10+.24*turn;
    cam.position.set(.265,focus+Math.sin(angle)*8,Math.cos(angle)*8);
    cam.lookAt(.265,focus,0);
    cam.zoom=.93+.23*turn;
    cam.updateProjectionMatrix();
    shadow.position.x= .15+turn*.06;
    liquid.position.y=1.24+.143*t;
    const frame=kind+Math.round(t*55);
    if(lastPaint!==frame){
      paint(kind,t);foam.needsUpdate=true;lastPaint=frame
    }
    const enter=step(.28,.92,seconds),leave=step(2.77,3.26,seconds);
    const off=1-enter+leave;
    group.visible=off<1;
    group.rotation.z=.27+.81*(1-off);
    const path=Math.sin(t*33)*Math.sin(Math.PI*t);
    const x=.09+path*.23+off*1.33,z=-.20+.63*t*t;
    const y=2.055-.25*Math.sin(Math.PI*t)+off*1.29;
    group.position.set(x,y,z);
    flow.visible=splash.visible=t>0&&t<1;
    if(flow.visible){
      const h=y-liquid.position.y, width=.049*Math.min(step(0,.06,t),step(1,.93,t));
      flow.scale.set(width,h+.04,width);
      flow.position.set(x,y-h/2,z);
      const pos=flow.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        const f=.5-pos.getY(i),a=i%21*Math.PI/10,rad=1-.24*f+.54*f**8;
        pos.setX(i,Math.sin(a)*rad+f**2*(path-.45));
        pos.setZ(i,Math.cos(a)*rad)
      }
      pos.needsUpdate=true;
      splash.position.set(x+width*(path-.45),liquid.position.y,z);
      splash.scale.set(width*2.9,width*.74,width*2.2)
    }
    renderer.render(scene,cam)
  }
}
