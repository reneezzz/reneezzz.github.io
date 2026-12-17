import {menu,paint,coffee} from './art.js';
import {createScene} from './scene.js';
import {loadPorcelain} from './porcelain.js';
import {espressoButton} from './espresso.js';
const cup=document.querySelector('.cup');
let canvas=cup.querySelector('canvas');
const again=document.querySelector('#again'),choice=document.querySelector('#choice');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let bag=[],current,render,animation;
function drawFlat(kind,time){
  paint(kind,Math.min(1,Math.max(0,(time-.85)/2)));
  canvas.width=1120;canvas.height=1000;
  const c=canvas.getContext('2d');
  c.translate(485,510);
  c.shadowColor='#663d303d';c.shadowBlur=55;c.shadowOffsetY=30;c.shadowOffsetX=25;
  c.lineWidth=66;c.strokeStyle='#ebb3a0';c.beginPath();c.ellipse(413,0,148,75,0,0,7);c.stroke();
  c.fillStyle='#f1b6a4';c.beginPath();c.arc(0,0,375,0,7);c.fill();
  c.shadowColor='transparent';c.lineWidth=11;c.strokeStyle='#ffded0';c.stroke();
  c.beginPath();c.arc(0,0,341,0,7);c.clip();c.drawImage(coffee,-341,-341,682,682);
}
function pour(){
  if(!bag.length){
    bag=[...menu];
    for(let i=bag.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [bag[i],bag[j]]=[bag[j],bag[i]]
    }
    if(bag.at(-1)===current)bag.reverse();
    // A shared project link can choose the first pour only.
    if(!current){
      const id=new URLSearchParams(location.search).get('project');
      const index=bag.findIndex(item=>item[0]===id);
      if(index>=0)bag.push(...bag.splice(index,1))
    }
  }
  current=bag.pop();
  const [id,title,shape]=current;
  const keyboardReplay=again.matches(':focus-visible');
  document.querySelector('.bar').classList.add('busy');
  again.hidden=true;
  again.disabled=true;
  cup.href=choice.href='#'+id;
  cup.setAttribute('aria-label',shape+' latte art. View '+title);
  const start=performance.now();
  function frame(now){
    const t=reduced.matches?4.3:Math.max(0,(now-start)/1000);
    render(shape,t);
    if(t<4.24){animation=requestAnimationFrame(frame);return}
    choice.textContent=title+' ↘';
    document.querySelector('.bar').classList.remove('busy');
    again.disabled=false;
    again.hidden=false;
    if(keyboardReplay&&document.activeElement===document.body)again.focus({preventScroll:true})
  }
  cancelAnimationFrame(animation);animation=requestAnimationFrame(frame)
}
async function init(){
  try{render=createScene(canvas,await loadPorcelain())}
  catch(err){
    console.warn(err);
    const replacement=canvas.cloneNode(false);
    replacement.removeAttribute('style');
    canvas.replaceWith(replacement);
    canvas=replacement;render=drawFlat
  }
  again.addEventListener('click',pour);
  pour();
}
init();
for(const button of document.querySelectorAll('.espresso'))espressoButton(button,reduced);
