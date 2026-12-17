import * as T from 'three';

// The pivot lives at the very tip of the spout so the milk stream stays
// attached while the pitcher rocks back and forth.
const lip=.54, bottom=.686, tip=.24, top=.79, lift=.066;
function radius(y){return lip+(bottom-lip)*(top-y)/1.54}
function outline(){
  const line=[[0,-.8],[.63,-.8],[.65,-.797],[.672,-.787],[.683,-.772],[bottom,-.75]];
  for(let j=1;j<=40;j++){
    const y=1.54*j/40-.75;
    line.push([radius(y),y])
  }
  for(let i=1;i<=10;i++){
    const a=i*Math.PI/10;
    line.push([lip-.012+.012*Math.cos(a),top+.012*Math.sin(a)])
  }
  for(let j=1;j<=40;j++){
    const y=top-1.54*j/40;
    line.push([radius(y)-.024,y])
  }
  line.push([.64,-.77],[0,-.77]);
  const body=new T.LatheGeometry(line.map(([x,y])=>new T.Vector2(x,y)),160);
  const pos=body.attributes.position;
  for(let i=0;i<pos.count;i++){
    let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    if(x<0&&y>.22){
      const f=(y-.22)/(top-.22),weight=Math.exp(-Math.pow(Math.abs(z)/(.26-.11*f),1.75))*f*f;
      pos.setXYZ(i,x-tip*weight,y+lift*weight,z)
    }
  }
  body.computeVertexNormals();
  return body
}

// A bent ribbon of stainless steel with softly rounded edges.
function grip(){
  const path=new T.CatmullRomCurve3([[.54,.55],[.75,.54],[.84,.513],[.874,.45],
    [.895,.25],[.917,-.14],[.918,-.283],[.88,-.346],[.63,-.37]].map(([x,y])=>new T.Vector3(x,y,0)));
  const band=new T.Shape();
  // Along this planar sweep the first axis is the depth of the strip.
  // Only its thin edge faces the viewer in profile.
  const w=.068,d=.009,r=.005;
  band.moveTo(-w,-d+r);band.quadraticCurveTo(-w,-d,-w+r,-d);band.lineTo(w-r,-d);
  band.quadraticCurveTo(w,-d,w,-d+r);band.lineTo(w,d-r);band.quadraticCurveTo(w,d,w-r,d);
  band.lineTo(-w+r,d);band.quadraticCurveTo(-w,d,-w,d-r);band.closePath();
  return new T.ExtrudeGeometry(band,{steps:88,curveSegments:5,bevelEnabled:false,extrudePath:path})
}

// A small script R cut into the curved wall, readable at the pouring angle.
function makersMark(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const c=canvas.getContext('2d');
  c.fillStyle='#000';c.fillRect(0,0,256,256);
  c.strokeStyle='#fff';c.lineCap='round';c.lineJoin='round';c.lineWidth=13;
  c.stroke(new Path2D('M55 99 C61 46 213 14 200 85 C193 120 144 135 104 130 M126 68 Q100 147 66 209 M104 130 C146 133 143 223 211 195'));
  const texture=new T.CanvasTexture(canvas);
  texture.anisotropy=4;
  return texture
}
export function milkJug(scene){
  const group=new T.Group();scene.add(group);
  // A wide softbox running down the brushed surface, with no hard
  // changes of slope along the tapered wall.
  const steel=new T.ShaderMaterial({
    uniforms:{mark:{value:makersMark()}},
    side:T.DoubleSide,
    vertexShader:`
      varying vec3 n;
      varying vec3 local;
      varying vec3 vn;
      void main(){
        local=position;
        n=normal;
        vn=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D mark;
      varying vec3 n;
      varying vec3 local;
      varying vec3 vn;
      float light(float d,float r){return exp(-d*d/(r*r));}
      void main(){
        vec3 N=normalize(n);
        vec3 V=normalize(vn);
        float a=atan(N.x,N.z);
        float brushed=fract(sin(dot(floor(local.xy*vec2(11.,730.)),vec2(23.896,3.71)))*365.23);
        float h=local.y;
        float l=.705+.25*light(a+.51,.44)-.235*light(a+.04,.22)
          +.165*light(a-.72,.48)-.17*light(a-1.30,.18)+.18*light(a+1.39,.1);
        l+=.025*(brushed-.5)+.052*h;
        vec3 col=vec3(l-.015,l,l+.012);
        col+=vec3(.068,.015,-.044)*light(a-.74,.45);
        col+=.16*light(V.z,.12);
        if(dot(local.xz,N.xz)<0.) col=col*.63+vec3(.05,.033,.028);
        col=mix(col,vec3(.8,.795,.79)+.17*V.y,smoothstep(.3,.97,abs(N.y)));
        col+=.20*light(h-.786,.009)+.06*light(h+.76,.024);
        col*=.925;
        // Etching breaks up the polished reflection. Light catches only
        // the bottom edge of each recessed stroke.
        vec2 uv=vec2(-h-.31,atan(local.x,local.z)*.65+.25)/.232+.5;
        if(local.z>.35&&all(lessThan(abs(uv-.5),vec2(.5)))){
          float cut=texture2D(mark,uv).r;
          vec2 bevel=vec2(.014,-.023);
          float glint=texture2D(mark,uv-bevel).r-texture2D(mark,uv+bevel).r;
          col=col*(1.-.34*cut)+.19*glint;
        }
        gl_FragColor=vec4(col,1.);
      }`
  });
  const shell=new T.Mesh(outline(),steel);
  const handle=new T.Mesh(grip(),new T.MeshStandardMaterial({color:0xc3c7cc,metalness:.74,roughness:.26,envMapIntensity:1.12}));
  group.add(shell,handle);
  for(const m of group.children)m.position.set(lip+tip,-top-lift,0);
  const cream=new T.MeshStandardMaterial({color:0xfff9ea,roughness:.54,envMapIntensity:.45});
  const flow=new T.Mesh(new T.CylinderGeometry(1,1,1,24,24),cream);
  const splash=new T.Mesh(new T.SphereGeometry(1,28,16),cream);
  scene.add(flow,splash);
  return {group,flow,splash}
}
