import * as T from 'three';
import {surface} from './art.js';

// Flow, pores and bubbles stay anchored to the surface as the camera moves.
export function microfoam(){
  const size=768,el=surface(size),ctx=el.getContext('2d');
  const data=ctx.createImageData(size,size);
  let seed=111;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const grid=Float32Array.from({length:65536},()=>rand()-.5);
  function noise(x,y){
    const u=x|0,v=y|0,i=u+v*256;
    let f=x-u,g=y-v;
    f=f*f*(3-2*f);g=g*g*(3-2*g);
    return (grid[i]*(1-f)+grid[i+1]*f)*(1-g)+(grid[i+256]*(1-f)+grid[i+257]*f)*g
  }
  for(let y=0,k=0;y<size;y++)for(let x=0;x<size;x++,k+=4){
    const u=x/size,v=y/size;
    data.data[k]=128+127*noise(7*u,8*v)+53*noise(21*u,25*v)+22*noise(u*64,v*64)+11*noise(u*173,v*180);
    data.data[k+1]=128+122*noise(9*u+42,10*v)+59*noise(28*u,20*v+53)+26*noise(u*78,v*81)+11*noise(u*201,v*212);
    data.data[k+2]=128+49*noise(u*121,v*147)+(rand()-.5)*55;
    data.data[k+3]=255
  }
  // Pinholes with a dark lower edge and a glint at the opposite side.
  for(let i=0;i<15400;i++){
    const theta=rand()*2*Math.PI;
    const r=384*(i<3200?1-rand()**2*.12:Math.sqrt(rand()));
    const x=384+r*Math.cos(theta),y=384+r*Math.sin(theta);
    const radius=.55+rand()**5*(r>322?5.6:2.8);
    for(let j=Math.floor(y-radius);j<=y+radius;j++)for(let l=Math.floor(x-radius);l<=x+radius;l++){
      if(l<0||j<0||l>=size||j>=size)continue;
      const a=(l-x)/radius,b=(j-y)/radius,d=Math.hypot(a,b);
      if(d>1)continue;
      const idx=4*(l+j*size)+2;
      data.data[idx]=128-58*(1-d)-65*Math.exp(-((d-.77)**2)*33)
        +174*Math.exp(-((a+.32)**2+(b+.38)**2)*10)+49*(a+b)
    }
  }
  ctx.putImageData(data,0,0);
  const map=new T.CanvasTexture(el);
  return map
}

export function cremaMaterial(pattern){
  return new T.ShaderMaterial({
    uniforms:{coffee:{value:pattern},detail:{value:microfoam()},contact:{value:new T.Vector3()},progress:{value:0}},
    vertexShader:`
      varying vec2 st;
      varying vec3 N;
      void main(){
        st=uv; N=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D coffee;
      uniform sampler2D detail;
      uniform vec3 contact;
      uniform float progress;
      varying vec2 st;
      varying vec3 N;
      void main(){
        vec2 p=st-.5;
        float r=length(p)*2.;
        vec3 grain=texture2D(detail,st).rgb-.5;
        float d=length(p-contact.xy);
        float wave=contact.z*sin(134.*d-progress*47.)*exp(-d*11.);
        float gather=sin(progress*3.14159);
        vec2 drift=vec2(p.y,-p.x)*(.03+.035*gather)*sin(21.*r+4.*p.y+progress);
        vec2 q=st+(grain.rg*(.051+.028*gather)+drift+wave*p*.035)*(1.-smoothstep(.80,.99,r));
        // Multiple depths of diffusion keep a creamy core and a feathery border.
        vec2 a=vec2(.0023,.0015),b=vec2(-a.y,a.x);
        vec3 raw=texture2D(coffee,q).rgb;
        vec3 nearMilk=.25*(texture2D(coffee,q+a).rgb+texture2D(coffee,q-a).rgb+
                            texture2D(coffee,q+b).rgb+texture2D(coffee,q-b).rgb);
        vec3 veil=.25*(texture2D(coffee,q+a*3.).rgb+texture2D(coffee,q-a*3.).rgb+
                         texture2D(coffee,q+b*3.).rgb+texture2D(coffee,q-b*3.).rgb);
        vec3 col=mix(mix(nearMilk,raw,.28),veil,.38);
        float white=smoothstep(.29,.82,col.g);
        float edge=nearMilk.g-veil.g;
        float glint=clamp(.24-p.x*.47+p.y*.28+grain.g*.25,0.,1.);
        col=mix(col,vec3(.99,.937,.818),white*.47);
        col*=.94+grain.r*.11+grain.g*.10+(glint-.3)*.24;
        col+=edge*.075+wave*.15;
        float grazing=1.-abs(normalize(N).z);
        col=mix(col,vec3(1.,.90,.79),.16*grazing*grazing);
        col*=1.-.38*smoothstep(.907,1.,r);
        col+=grain.b*(.18+.34*white)*(.45+.55*smoothstep(.01,.2,col.g))+.13*smoothstep(.985,.999,r);
        gl_FragColor=vec4(clamp(col,0.,1.),1.);
        #include <colorspace_fragment>
      }`
  })
}
