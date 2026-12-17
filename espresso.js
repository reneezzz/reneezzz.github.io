// Crema is painted once, then carried along curved paths inside the pill.
// Sample the original field at every step so repeated stirring won't blur it.
export function espressoButton(link,reduced){
  const canvas=link.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const {width:w,height:h}=canvas;
  const frame=ctx.createImageData(w,h),pixels=frame.data;
  let seed=142;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const grid=Float32Array.from({length:65536},()=>rand()-.5);
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y);
    const k=(i&255)+((j&255)<<8);
    let f=x-i,g=y-j;
    f=f*f*(3-2*f);g=g*g*(3-2*g);
    const b=(k&65280)|((i+1)&255);
    return (grid[k]*(1-f)+grid[b]*f)*(1-g)
          +(grid[(k+256)&65535]*(1-f)+grid[(b+256)&65535]*f)*g
  }

  // Warm crema cut through with thin, broken caramel streaks.
  const size=320,brew=new Float32Array(size*size);
  for(let i=0;i<brew.length;i++){
    const x=(i%size)/43,y=Math.floor(i/size)/41;
    const u=x+noise(x,y)*.57,v=y+noise(x+23,y)*.78;
    const layer=noise(u*.88,v*1.53)+.34*noise(u*2,v*3)+.11*noise(u*5,v*7);
    const ribbon=Math.exp(-Math.abs(layer-.11)*25);
    brew[i]=layer*.79+ribbon*.32+.13*noise(x*13,y*15)+.07*(rand()-.5)
  }
  const paths=new Float32Array(w*h*7);
  for(let i=0;i<w*h;i++){
    const x=(i%w+.5-w/2),y=Math.floor(i/w)+.5-h/2;
    // Two off-centre eddies, with a slow current connecting them.
    const dx=x+(x<0?139:-133),dy=y+(x<0?9:-11);
    const intensity=Math.exp(-((dx*.88)**2+dy*dy)/2570);
    const edge=Math.hypot(Math.max(0,Math.abs(x)-(w-h)/2),y)/(h/2);
    const k=i*7;
    paths[k]=dx;paths[k+1]=dy;
    paths[k+2]=(x<0?3.9:-3.4)*intensity;
    const twist=Math.hypot(x*.44,y)*.012+noise(x/80,y/44)*.52;
    paths[k+3]=Math.cos(twist);
    paths[k+6]=Math.sin(twist);
    paths[k+4]=Math.max(0,Math.min(1,(edge-.6)*2.7));
    paths[k+5]=(rand()-.5)*10;
    pixels[i*4+3]=255
  }
  // Crema collects in small clusters at the edge of the liquid.
  for(let i=0;i<2200;i++){
    const cx=rand()*w,cy=rand()*h,r=.58+rand()**5*2.7;
    const edge=Math.hypot(Math.max(0,Math.abs(cx-w/2)-(w-h)/2),cy-h/2)/(h/2);
    if(edge<.65+rand()*.27||edge>.99)continue;
    for(let j=Math.floor(cy-r);j<=cy+r;j++)for(let k=Math.floor(cx-r);k<=cx+r;k++){
      const a=(k-cx)/r,b=(j-cy)/r;
      if(a*a+b*b<1)paths[(j*w+k)*7+5]=a*a+b*b<.65?-35-42*(a+b):28
    }
  }

  function draw(phase){
    const left=1+.37*Math.sin(phase*2),right=1+.42*Math.sin(phase*2+.75);
    const c=Math.cos(phase),s=Math.sin(phase);
    for(let i=0,k=0;i<pixels.length;i+=4,k+=7){
      const dx=paths[k],dy=paths[k+1],eddy=paths[k+2],rim=paths[k+4],grain=paths[k+5];
      const swirl=eddy*(eddy>0?left:right);
      const co=Math.cos(swirl),si=Math.sin(swirl);
      const u=((eddy>0?-139:133)+dx*co-dy*si)*.49;
      const v=(eddy>0?-9:11)+dx*si+dy*co;
      const a=paths[k+3]*c+paths[k+6]*s,b=paths[k+6]*c-paths[k+3]*s;
      const x=160+u*a-v*b,y=160+u*b+v*a;
      const f=x-(x|0),g=y-(y|0),j=(x|0)+(y|0)*size;
      const value=(brew[j]*(1-f)+brew[j+1]*f)*(1-g)+(brew[j+size]*(1-f)+brew[j+size+1]*f)*g;
      const shade=Math.min(1,Math.max(0,.42+value*1.38));
      const gold=rim*(.39+.61*shade);
      pixels[i]=88+75*shade+45*gold+grain;
      pixels[i+1]=39+47*shade+50*gold+grain;
      pixels[i+2]=21+18*shade+34*gold+grain*.7
    }
    ctx.putImageData(frame,0,0)
  }
  let phase=0,speed=0,last=0,request=0,hover=false,focus=false;
  draw(phase);
  function tick(now){
    const dt=Math.max(0,Math.min(.05,(now-last)/1000));
    last=now;
    const moving=hover||focus;
    const target=moving ? .98 : 0;
    speed+=(target-speed)*(1-Math.exp(-dt*(moving?9:5)));
    phase=(phase+dt*speed)%(Math.PI*2);
    draw(phase);
    request=moving||speed>.015?requestAnimationFrame(tick):0
  }
  function update(){
    if(reduced.matches){
      cancelAnimationFrame(request);request=speed=0
    }else if(!request&&(hover||focus)){
      last=performance.now();request=requestAnimationFrame(tick)
    }
  }
  link.addEventListener('pointerenter',event=>{hover=event.pointerType!=='touch';update()});
  link.addEventListener('pointerleave',()=>{hover=false;update()});
  link.addEventListener('focus',()=>{focus=link.matches(':focus-visible');update()});
  link.addEventListener('blur',()=>{focus=false;update()});
  reduced.addEventListener('change',update)
}
