// A repeatable mix of clay, tiny flecks and shallow pinholes. The name
// and the stoneware share the same surface, with no specular CSS stripe.
import {surface} from './art.js';
function makeSlip(){
  const el=surface(512),c=el.getContext('2d'),img=c.createImageData(512,512);
  let n=41;
  const rand=()=> (n=n*16807%2147483647)/2147483647;
  const clouds=surface(512),ctx=clouds.getContext('2d');
  ctx.fillStyle='#808080';ctx.fillRect(0,0,512,512);
  for(const size of [8,32,96]){
    const grain=surface(size),g=grain.getContext('2d');
    for(let i=0;i<size*size;i++){
      const v=rand()*255;
      g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(i%size,Math.floor(i/size),1,1)
    }
    ctx.globalAlpha=.19;ctx.drawImage(grain,0,0,512,512)
  }
  const noise=ctx.getImageData(0,0,512,512).data;
  for(let i=0;i<img.data.length;i+=4){
    const v=128+(noise[i]-128)*.52+(rand()+rand()-1)*67;
    img.data[i]=img.data[i+1]=img.data[i+2]=v;img.data[i+3]=255
  }
  c.putImageData(img,0,0);
  for(let i=0;i<1800;i++){
    const x=rand()*512,y=rand()*512,r=.42+rand()**4*1.92;
    c.beginPath();c.arc(x+.38,y+.73,r,0,7);c.fillStyle='#fffc';c.fill();
    c.beginPath();c.ellipse(x,y,r,.8*r,rand()*3,0,7);c.fillStyle=rand()<.33?'#181818da':'#4a4a4aba';c.fill()
  }
  return el
}
export const slip=makeSlip();
export function ceramicType(){
  const grain=surface(512),ctx=grain.getContext('2d');
  ctx.drawImage(slip,0,0);
  const pixels=ctx.getImageData(0,0,512,512),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
    const v=d[i]-128;
    d[i]=v>0?255:100;d[i+1]=v>0?241:46;d[i+2]=v>0?226:37;
    d[i+3]=Math.abs(v)*1.25;
  }
  ctx.putImageData(pixels,0,0);
  grain.toBlob(blob=>{
    if(!blob)return;
    const url=URL.createObjectURL(blob);
    document.querySelector('.hello h1').style.setProperty('--ceramic-grain','url('+url+')')
  });
}
