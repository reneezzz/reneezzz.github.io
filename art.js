// Coordinates are on the milk surface, centered on the cup.
export const menu = [
  ['merry','MERRY','Christmas tree'],
  ['power-play','Choreographing Power Play','tulip'],
  ['position','The Position More Than the Speaker','swan'],
  ['bloomingpath','BloomingPath','sunflower'],
  ['authenticity','Navigating Authenticity','butterfly'],
  ['locus','Locus','sun']
];
const TAU = Math.PI*2;
const clamp = x => Math.min(1,Math.max(0,x));
export function surface(size) {
  const el=document.createElement('canvas');
  el.width=el.height=size;
  return el;
}
const base=surface(768), ctx=base.getContext('2d');
let seed=293;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const pixels=ctx.createImageData(768,768);
for(let i=0;i<768*768;i++){
  const x=(i%768-384)/384,y=(Math.floor(i/768)-384)/384;
  const r=Math.hypot(x,y),a=Math.atan2(y,x);
  const bend=r+.025*Math.sin(5*a+8*r)+.016*Math.sin(3*a-12*r);
  const v=12*Math.sin(27*bend+a*3)+6*Math.sin(93*bend+a*4)+3*Math.cos(233*bend+a*7)
    +18*(rand()-.5)-15*x-6*y-64*clamp((r-.91)*13)+25*Math.exp(-((r-.87)**2)/.003);
  pixels.data.set([172+v,93+v*.94,44+v*.70,255],4*i)
}
ctx.putImageData(pixels,0,0);
for(let i=0;i<8500;i++){
  const a=rand()*TAU,r=380*(1-rand()**4),x=384+r*Math.cos(a),y=384+r*Math.sin(a),s=.4+rand()**5*2.5;
  ctx.beginPath();ctx.arc(x,y,s,0,TAU);
  ctx.fillStyle=rand()>.6?'#60270040':'#ffe7b339';ctx.fill();
}
export const coffee=surface(768);
const c=coffee.getContext('2d');
const milk='#fff6df', foam='#fae3ba', caramel='#c9874b';
function draw(d,col=milk){c.fillStyle=col;c.fill(new Path2D(d))}
function at(x,y,angle,w,h,fn){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);fn();c.restore();
}
function dot(x,y,r,col=milk){
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill();
}
const heart='M0 -38 C-18 -84 -99 -56 -56 5 C-39 29 -12 43 0 64 C13 44 43 29 58 2 C96 -57 18 -82 0 -38Z';
function christmasTree(t){
  // Pour pairs of boughs from the bottom up. Leave thin seams of coffee
  // between tiers, then pull the milk down the centre into the trunk.
  const bough='M-2 -35 C15 -15 31 -9 56 -13 C47 2 17 7 -2 2Z';
  for(let i=0;i<5;i++){
    const s=step(.03+i*.126,.34+i*.126,t);
    const y=48-i*19.5;
    for(const side of [-1,1]){
      const width=(1-i*.18)*side*s;
      at(0,y,.035*Math.cos(i*3),width,(1-.07*i)*s,()=>{
        draw(bough,'#ab612c');
        at(0,-3,0,.99,1,()=>draw(bough,foam));
        draw('M-1 -35 C12 -23 33 -12 53 -15 Q31 -1 -1 -3Z',milk);
        draw('M0 -16 Q22 -6 43 -12 Q26 -3 0 -10Z','#daa15e');
        if(i<4){
          const x=(i+(side===1?1:0))%2?17:32;
          at(x,x===17?-15:-6,0,1/(1-i*.18),1,()=>dot(0,0,2.9,'#9c501f'))
        }
      })
    }
  }
  const star=step(.65,.87,t);
  at(0,-65,-.05,star,star,()=>draw('M0 -13 L3.8 -4 L13 -3 L5.7 3 L8 12 L0 7 L-8 12 L-5.7 3 L-13 -3 L-3.8 -4Z'));
  at(0,-53,0,1,step(.72,1,t),()=>draw('M0 0 C-1 54 -5 94 -5 118 Q-1 121 5 118 Q2 81 0 0'));
  for(const [x,y,r] of [[-41,-37,2.5],[32,-46,1.7],[44,-22,2.7],[-52,-11,1.9],[59,5,1.7],[-62,17,2.4],[27,56,1.9],[-23,59,1.6]]){
    dot(x,y,r*step(.50,.94,t))
  }
}
function sunflower(t){
  // A double whorl of tapered petals around a spiral of coffee seeds.
  for(let tier=0;tier<2;tier++){
    for(let i=0;i<16;i++){
      const angle=TAU*(i+tier*.5)/16+.06*Math.sin(i*17);
      const length=(tier?.89:1)*(.98+.046*Math.sin(23*i+4*tier));
      const progress=step(.04+.32*i/16+tier*.11,.65+.21*i/16+tier*.05,t);
      at(0,0,angle,1,length,()=>{
        at(0,-19,0,Math.sqrt(progress),progress,()=>{
          draw('M-2 7 Q-11 -7 -9 -21 C-8 -37 -3 -42 2 -56 Q4 -48 9 -34 C15 -13 7 0 -2 7',tier?milk:'#efcb94');
          draw('M0 0 Q-5 -19 2 -45 Q-1 -19 3 -8Z',tier?'#e3ba80':'#ca8744')
        })
      })
    }
  }
  const center=step(0,.55,t);
  dot(0,0,25*center,foam);dot(0,0,22.7*center,'#99501f');
  for(let i=0;i<115;i++){
    const a=i*2.39996,r=Math.sqrt(i)*1.92;
    dot(Math.sin(a)*r*center,Math.cos(a)*r*center,(.72+.48*Math.sin(i*.76)**2)*center,i%4===1?milk:'#e6ae64')
  }
}
function step(a,b,x){const k=clamp((x-a)/(b-a));return k*k*(3-2*k)}
function layers(path,n=3){
  for(let j=0;j<n;j++){
    const s=1-j*.086+.013*Math.sin(j*2.8);
    at(0,0,0,s,s,()=>draw(path,[foam,caramel,milk][j%3]))
  }
}
function motif(kind,t){
  const part=(i,n)=>Math.sqrt(clamp((t*n-i)*.78));
  const fan=(count,fn)=>{for(let i=0;i<count;i++)fn(i,part(i,count))};
  switch(kind){
    case 'Christmas tree':
      christmasTree(t);
      break;
    case 'tulip':
      fan(4,(i,s)=>{
        const w=(1-i*.18)*s;
        at(0,23-i*21,0,w,.58*w,()=>layers(heart))
      });
      break;
    case 'swan':
      at(-21,16,-.57,.68,.66,()=>{
        fan(9,(i,s)=>{
          for(const dir of [-1,1]){
            at(0,58-i*12,0,dir*(1-i*.08)*s,s*(1-i*.063),()=>{
              draw('M0 0 Q-4 -10 20 -17 Q62 -28 58 -57 C77 -9 22 -18 0 0',milk)
            })
          }
        });
        at(0,-52,0,.21,.22,()=>draw(heart))
      });
      draw('M-51 29 C-3 62 34 34 27 4 C21 -20 2 -49 27 -59 C44 -69 60 -54 72 -49 Q59 -48 49 -42 C32 -34 35 -58 24 -47 C11 -29 72 10 40 42 Q11 75 -51 29');
      dot(44,-52,2.2,caramel)
      break;
    case 'sunflower':
      sunflower(t);
      break;
    case 'butterfly':
      for(const dir of [-1,1]){
        at(0,3,0,dir,1,()=>{
          layers('M0 5 C100 18 84 -110 10 -26 Q3 -17 0 5',6);
          layers('M0 6 C103 -6 24 111 0 6');
          draw('M1 -8 Q0 -37 20 -47 Q4 -35 1 -8');
          dot(20,-47,2)
        })
      }
      at(0,8,0,.22,.4,()=>draw('M0 0 C-6 -12 -31 -47 -11 -63 Q0 -72 11 -63 C31 -47 6 -12 0 0'));
      break;
    case 'sun':
      fan(14,(i,s)=>at(0,0,TAU*i/14,.48*s,s,()=>draw('M0 -28 Q-18 -44 0 -72 Q22 -48 0 -28')));
      for(const [r,col] of [[28,milk],[25,caramel],[21,milk]])dot(0,0,r,col)
  }
  if(kind==='tulip'){
    at(0,-28,0,1,clamp((t-.68)/.32),()=>draw('M-2 0 Q-6 64 0 77 L1 104 Q5 67 2 0'))
  }
}
export function paint(kind,t){
  c.drawImage(base,0,0);
  if(t<=0)return;
  c.save();c.translate(384,384);c.scale(3.84,3.84);
  const grow=Math.sqrt(clamp(t*1.24)),wave=Math.sin(t*Math.PI);
  c.translate(5*wave*Math.sin(t*36),-14*wave);
  c.scale(grow,grow);
  // Uneven crema folds diffuse outward from the foam.
  for(let i=0;i<8;i++){
    c.beginPath();
    for(let j=0;j<=140;j++){
      const a=i*2.4+t+j*.038;
      const r=68+2.48*i+3*Math.sin(2*a+wave)+2*Math.sin(5*a+i*.18)+wave*3;
      c.lineTo(Math.cos(a)*r,Math.sin(a)*r)
    }
    c.strokeStyle=['#ffe2ac64','#a5602652','#f9db9d7b'][i%3];c.lineWidth=2.3-i*.19;c.stroke()
  }
  motif(kind,t);
  c.restore();
}
