// Map one continuous strip of crema around the pill. Moving along the rim
// keeps the centre quiet and leaves the lettering completely still.
export function espressoButton(link,reduced){
  const canvas=link.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const {width:w,height:h}=canvas;
  const frame=ctx.createImageData(w,h),pixels=frame.data;
  const radius=h/2,straight=w-h,perimeter=straight*2+Math.PI*h;
  const n=w*h,ring=new Float32Array(n),distance=new Float32Array(n),grain=new Float32Array(n);
  let seed=142;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<n;i++){
    const x=i%w+.5-w/2,y=Math.floor(i/w)+.5-radius;
    const dx=Math.max(0,Math.abs(x)-straight/2);
    const d=Math.hypot(dx,y)/radius;
    const along=dx>0?straight/2+radius*Math.atan2(dx,Math.abs(y)):Math.abs(x);
    const arc=along*Math.sign(x);
    ring[i]=((y<0?arc:perimeter/2-arc)/perimeter+1)*2048;
    distance[i]=d;
    grain[i]=(rand()+rand()-1)*8;
    pixels[i*4+3]=255
  }
  // Sparse bubbles stay at the meniscus.
  for(let i=0;i<n/25;i++){
    const cx=rand()*w,cy=rand()*h,r=.65+rand()**5*2.2;
    const edge=distance[Math.floor(cx)+Math.floor(cy)*w];
    if(edge<.74+rand()*.2||edge>.97)continue;
    for(let j=Math.floor(cy-r);j<=cy+r;j++)for(let k=Math.floor(cx-r);k<=cx+r;k++){
      const a=(k-cx)/r,b=(j-cy)/r;
      if(a*a+b*b<1)grain[j*w+k]=a*a+b*b<.65?-27-36*(a+b):20
    }
  }
  // Two softly uneven boundaries, with only fragments of the inner one visible.
  const wave=new Float32Array(2048),body=new Float32Array(2048),foam=new Float32Array(2048);
  for(let i=0;i<2048;i++){
    const a=i*Math.PI/1024;
    wave[i]=.047*Math.sin(a*3)+.021*Math.cos(a*8)+.012*Math.sin(a*21)+.008*Math.cos(a*43);
    body[i]=.54*Math.sin(a*2-.3)+.34*Math.sin(a*5)+.12*Math.cos(a*13);
    foam[i]=.5+.3*Math.sin(a*3+1)+.2*Math.cos(a*7)
  }
  function draw(phase){
    const shift=phase*1024/Math.PI;
    for(let i=0,k=0;i<n;i++,k+=4){
      const r=distance[i],offset=(ring[i]-shift)&2047,slow=(ring[i]-shift+120*r)&2047;
      const edge=r+wave[offset]+.028*body[slow];
      const outer=Math.max(0,1-Math.abs(edge-.83)*17);
      const inner=Math.max(0,1-Math.abs(edge-.705-wave[slow]*.5)*25);
      const lace=(outer*outer+.70*inner*inner)*foam[offset];
      const cream=Math.max(0,1-Math.abs(edge-.85)*3.8);
      const shade=body[slow]*r*20+grain[i]-Math.max(0,r-.92)*360;
      pixels[k]=126+shade+cream*42+lace*68;
      pixels[k+1]=61+shade*.8+cream*30+lace*70;
      pixels[k+2]=30+shade*.58+cream*16+lace*50
    }
    ctx.putImageData(frame,0,0)
  }
  let phase=0,speed=0,last=0,request=0,hover=false,focus=false;
  draw(phase);
  function tick(now){
    if(link.hidden){request=speed=0;hover=focus=false;return}
    const dt=Math.max(0,Math.min(.05,(now-last)/1000));
    last=now;
    const moving=hover||focus;
    const target=moving ? 1.12 : 0;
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
