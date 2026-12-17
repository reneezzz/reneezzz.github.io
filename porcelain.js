import * as T from 'three';

// Project the photograph onto a vessel measured in the image's own pixel
// coordinates. Its original shadow and backdrop aren't geometry or decals.
const unit=274;
const elevation=.133;
const scaleY=unit*Math.cos(elevation);
const ring=(r,y)=>new T.Vector2(r/unit,(835-y)/scaleY);
export const photoAngle=elevation;

export async function loadPorcelain(){
  const image=new Image();
  image.src='renee-cup.png';
  await image.decode();
  return image
}

function profile(){
  const points=[ring(0,835),ring(116,835)];
  function arc(count,x,y,u,v,r,h){
    const curve=new T.CubicBezierCurve(points.at(-1),ring(x,y),ring(u,v),ring(r,h));
    points.push(...curve.getPoints(count).slice(1))
  }
  // The raised foot, belly, rounded-over lip, then the inside wall.
  arc(14,131,835,139,830,139,819);
  arc(12,139,811,139,806,149,799);
  arc(42,264,716,307,575,301,426);
  arc(18,300.6,415,296,409,287,409);
  arc(18,278,409,273,414,273,426);
  arc(25,274,567,238,710,139,768);
  arc(10,101,790,56,790,0,790);
  return new T.LatheGeometry(points,256)
}

function grip(){
  // Match the top and bottom joins separately. Vary the thickness towards
  // each join so the ceramic widens gently into the wall.
  const curve=new T.CurvePath();
  const point=(x,y)=>new T.Vector3((x-544.5)/unit,(835-y)/scaleY,0);
  let previous=point(805,492);
  function arc(a,b,c,d,x,y){
    const end=point(x,y);
    curve.add(new T.CubicBezierCurve3(previous,point(a,b),point(c,d),end));
    previous=end
  }
  arc(843,488,879,484,918,498);
  arc(962,514,985,548,984,589);
  arc(983,657,917,699,848,706);
  arc(815,710,777,710,733,710);
  const path=new T.CatmullRomCurve3(curve.getSpacedPoints(80));
  const geo=new T.TubeGeometry(path,160,32/unit,64);
  const {position:p,normal:n,uv}=geo.attributes;
  for(let i=0;i<p.count;i++){
    const t=uv.getX(i);
    const flare=(12*Math.exp(-((t/.068)**2))+5*Math.exp(-(((1-t)/.083)**2)))/unit;
    p.setXYZ(i,p.getX(i)+n.getX(i)*flare,p.getY(i)+n.getY(i)*flare,p.getZ(i)+n.getZ(i)*flare)
  }
  return geo
}

export function stoneware(scene,image){
  const photo=new T.Texture(image);
  photo.needsUpdate=true;
  photo.anisotropy=4;
  const mat=new T.ShaderMaterial({
    uniforms:{reference:{value:photo},handle:{value:false},photoAngle:{value:photoAngle}},
    vertexShader:`
      varying vec3 P;
      varying vec3 N;
      void main(){
        P=position;
        N=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D reference;
      uniform bool handle;
      uniform float photoAngle;
      varying vec3 P;
      varying vec3 N;
      vec3 samplePhoto(vec2 p){
        return texture2D(reference,vec2(p.x,1254.-p.y)/1254.).rgb;
      }
      float sqr(float a){return a*a;}
      float boxLight(vec3 r,vec3 axis,vec2 extent){
        vec3 X=normalize(cross(vec3(0.,1.,0.),axis));
        vec3 Y=cross(axis,X);
        vec2 d=abs(vec2(dot(X,r),dot(Y,r)))/extent;
        return smoothstep(.45,.94,dot(r,axis))*exp(-sqr(d.x*d.x)-sqr(d.y));
      }
      void main(){
        vec3 n=normalize(N);
        vec3 eye=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
        vec3 ref=vec3(0.,sin(photoAngle),cos(photoAngle));
        // Keep the original clay, lettering, small pores and glints locked
        // to the actual wall as the camera circles above the cup.
        vec2 px=vec2(544.5+274.*P.x,835.-274.*(P.y*ref.z-P.z*ref.y));
        vec3 side=samplePhoto(px);
        float seen=smoothstep(.03,.24,dot(n,ref));
        if(!handle&&P.x>.64&&P.y<1.42&&P.y>.32){
          float joint=smoothstep(.90,1.02,P.x)*(1.-smoothstep(.10,.16,abs(P.y-1.26)))+
                      smoothstep(.65,.78,P.x)*(1.-smoothstep(.09,.13,abs(P.y-.46)));
          seen=max(seen,joint*step(0.,P.z));
        }
        float top=smoothstep(.15,.92,eye.y);
        float lip=smoothstep(1.475,1.552,P.y);
        float inside=handle?0.:smoothstep(.10,.62,-dot(n.xz,P.xz));
        seen*=1.-max(lip,handle?1.:inside)*top;
        if(!handle){
          // The front lip occludes part of the inner wall in the source.
          float nearRim=418.+.103*sqrt(max(0.,74529.-sqr(px.x-544.5)));
          seen*=1.-inside*max(smoothstep(-.43,.03,P.z),smoothstep(nearRim-9.,nearRim,px.y));
        }
        // For surfaces hidden in the original view, borrow fine mottling
        // from a clean swatch below the signature. Mirror to avoid seams.
        vec2 tile=vec2((P.x+.11*P.y)*.95,(P.z+.32*P.y)*2.65);
        vec2 swatch=vec2(392.,617.)+abs(fract(tile*.5)*2.-1.)*vec2(289.,102.);
        vec3 grain=samplePhoto(swatch);
        vec3 local=.25*(samplePhoto(swatch+vec2(6.,3.))+samplePhoto(swatch-vec2(6.,3.))+
                      samplePhoto(swatch+vec2(3.,-5.))+samplePhoto(swatch-vec2(3.,-5.)));
        float h=dot(grain-local,vec3(.3,.5,.2));
        vec3 L=normalize(vec3(-.86,1.2,.58));
        float wrap=.49+.48*dot(n,L);
        vec3 glaze=mix(vec3(.65,.45,.37),vec3(.996,.861,.808),smoothstep(.07,1.,wrap));
        glaze+=.012-.029*P.x+1.15*h;
        glaze-=inside*vec3(.075,.133,.15);
        glaze-=.055*(1.-smoothstep(.0,.27,P.y));
        // Two broad studio reflections underneath fine glaze highlights.
        vec3 R=reflect(-eye,normalize(n+h*vec3(1.13,-.43,1.39)));
        float wide=boxLight(R,normalize(vec3(-.84,.94,.52)),vec2(.65,.36));
        float narrow=boxLight(R,normalize(vec3(-.64,.93,.27)),vec2(.41,.095));
        float fill=boxLight(R,normalize(vec3(.56,1.,-.37)),vec2(.33,.18));
        glaze=mix(glaze,vec3(1.,.982,.965),min(.92,.32*wide+.61*narrow+.46*fill));
        vec3 colour=mix(glaze,side,seen);
        gl_FragColor=vec4(colour,1.);
      }`
  });
  const body=new T.Mesh(profile(),mat);
  const handleMat=mat.clone();
  handleMat.uniforms.reference.value=photo;
  handleMat.uniforms.handle.value=true;
  scene.add(body,new T.Mesh(grip(),handleMat))
}
