import {Pond} from './simulation.js';
const $=id=>document.getElementById(id);
const canvas=$('pond'),ctx=canvas.getContext('2d'),chart=$('history'),chartCtx=chart.getContext('2d');
let pond=new Pond(),running=true,speed=2,selected=null,last=0,acc=0,frame=0;
const colors={producer:'#c9e39c',grazer:'#e8c17b',decomposer:'#91c9bc'};
function resize(){
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 const cr=chart.getBoundingClientRect();chart.width=Math.round(cr.width*dpr);chart.height=Math.round(cr.height*dpr);chartCtx.setTransform(dpr,0,0,dpr,0,0);draw();
}
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#285d55');g.addColorStop(.55,'#1d514b');g.addColorStop(1,'#153e3d');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 for(let i=0;i<18;i++){const x=(i*137.7+Math.sin(i*8)*18)%w,y=(i*71.3+Math.cos(i*3)*22)%h;ctx.beginPath();ctx.ellipse(x,y,18+(i%4)*8,3,Math.sin(i)*.3,0,Math.PI*2);ctx.fillStyle='#b4d7b0';ctx.globalAlpha=.035;ctx.fill();}ctx.globalAlpha=1;
 pond.organisms.forEach(o=>{
  const x=o.x*w,y=o.y*h,selectedNow=selected===o.id;
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(o.phase)*.18);
  if(o.type==='producer'){ctx.strokeStyle=colors.producer;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,4);ctx.quadraticCurveTo(-3,-2,-1,-o.size*2);ctx.moveTo(0,2);ctx.quadraticCurveTo(5,-2,4,-o.size*1.6);ctx.stroke();ctx.fillStyle=colors.producer;ctx.beginPath();ctx.ellipse(-1,-o.size,2.1,3.8,-.4,0,Math.PI*2);ctx.fill()}
  else if(o.type==='grazer'){ctx.fillStyle=colors.grazer;ctx.beginPath();ctx.ellipse(0,0,o.size*1.3,o.size*.8,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#f8e4b7';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-2,-2);ctx.lineTo(-4,-5);ctx.moveTo(2,-2);ctx.lineTo(4,-5);ctx.stroke()}
  else{ctx.fillStyle=colors.decomposer;ctx.beginPath();ctx.arc(0,0,o.size*.8,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d5eee0';ctx.beginPath();ctx.arc(-1,-1,1.1,0,Math.PI*2);ctx.fill()}
  if(selectedNow){ctx.strokeStyle='#fff4c9';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,o.size+7,0,Math.PI*2);ctx.stroke()}
  ctx.restore();
 });
}
function drawHistory(){
 const w=chart.clientWidth,h=chart.clientHeight;if(!w||!h)return;chartCtx.clearRect(0,0,w,h);
 for(let i=1;i<=3;i++){const y=h*i/4;chartCtx.strokeStyle='#30433c';chartCtx.lineWidth=1;chartCtx.beginPath();chartCtx.moveTo(0,y);chartCtx.lineTo(w,y);chartCtx.stroke()}
 const keys=['producer','grazer','decomposer'],max=Math.max(10,...pond.history.map(v=>v.producer+v.grazer+v.decomposer));
 keys.forEach(key=>{chartCtx.strokeStyle=colors[key];chartCtx.lineWidth=1.8;chartCtx.beginPath();pond.history.forEach((v,i)=>{const x=i/(Math.max(1,pond.history.length-1))*w,y=h-8-v[key]/max*(h-16);i?chartCtx.lineTo(x,y):chartCtx.moveTo(x,y)});chartCtx.stroke()});
}
function inspect(){
 const o=pond.get(selected);
 if(!o){$('inspection').innerHTML='<span class="inspect-symbol">⌖</span><p>Select an organism in the pond to learn its story.</p>';return}
 const names={producer:'Light catcher',grazer:'Gentle grazer',decomposer:'Nutrient keeper'},desc={producer:'Turns sunlight and dissolved nutrients into new living matter.',grazer:'Feeds on nearby producers and moves energy through the food web.',decomposer:'Returns organic matter to the shared nutrient pool.'};
 $('inspection').innerHTML='<div><p class="inspect-title">'+names[o.type]+'</p><p>'+desc[o.type]+'</p><p class="mono">ENERGY '+Math.round(o.energy*100)+'% · AGE '+o.age+' TICKS</p></div>';
}
function update(){
 const c=pond.counts();$('total').textContent=pond.organisms.length;$('producers').textContent=c.producer;$('grazers').textContent=c.grazer;$('decomposers').textContent=c.decomposer;
 const metrics=[['nutrient',pond.nutrients],['clarity',pond.clarity],['sun',pond.sunlight]];
 metrics.forEach(([key,val])=>{$(key+'-value').textContent=Math.round(val*100)+'%';$(key+'-meter').style.width=(val*100)+'%'});
 $('world-seed').textContent='SEED '+pond.seed;$('day-label').textContent='DAY '+String(pond.day).padStart(2,'0');
 $('phase-label').textContent=pond.sunlight>.68?'HIGH SUN':pond.sunlight>.3?'MORNING LIGHT':'LOW LIGHT';
 drawHistory();if(selected&&!pond.get(selected)){selected=null;inspect()}
}
function loop(t){
 if(!last)last=t;const delta=Math.min(.1,(t-last)/1000);last=t;
 if(running){acc+=delta*speed;while(acc>=.08){pond.step();acc-=.08;frame++}if(frame){draw();update();frame=0}}
 requestAnimationFrame(loop);
}
function pick(e){
 const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
 let best=null,dist=.0008;for(const o of pond.organisms){const d=(o.x-x)**2+(o.y-y)**2;if(d<dist){best=o;dist=d}}
 selected=best?.id??null;inspect();draw();
}
canvas.addEventListener('pointerdown',pick);
$('toggle').addEventListener('click',()=>{running=!running;$('toggle').textContent=running?'Ⅱ':'▶';$('toggle').setAttribute('aria-label',running?'Pause simulation':'Resume simulation');$('run-status').textContent=running?'RUNNING':'PAUSED'});
$('step').addEventListener('click',()=>{running=false;$('toggle').textContent='▶';$('toggle').setAttribute('aria-label','Resume simulation');$('run-status').textContent='PAUSED';pond.step();draw();update()});
$('reset').addEventListener('click',()=>{pond=new Pond(pond.seed);selected=null;inspect();draw();update()});
$('new-world').addEventListener('click',()=>{pond=new Pond(Math.floor(Math.random()*1e9));selected=null;inspect();draw();update()});
$('speed').addEventListener('input',e=>{speed=Number(e.target.value);$('speed-value').textContent=speed+'×'});
window.addEventListener('resize',resize);
resize();update();requestAnimationFrame(loop);
