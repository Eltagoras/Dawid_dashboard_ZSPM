import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const opt=new URLSearchParams(location.search);
document.body.classList.toggle('clear',opt.has('transparent'));
const scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,6,-6,.1,80);
const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
const canvas=renderer.domElement;
document.body.append(canvas);
canvas.tabIndex=0;
canvas.setAttribute('aria-label','ZSPM. Przeciągnij, by obrócić. Spacja pauzuje ruch. K kolejka, L światło, C kot, B chłopak, A aparat, 1–4 kolory, Home widok początkowy.');
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const model=(await new GLTFLoader().loadAsync('./zspm.glb')).scene;
scene.add(model);
const get=name=>{const o=model.getObjectByName(name);if(!o)throw Error('Brak '+name);return o};
model.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});
scene.add(new T.HemisphereLight(0xfffaff,0xb8b1ff,1.66));
function light(x,y,z,c,p){
 const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);scene.add(l);return l;
}
const key=light(-5,10,5,0xffedde,1.85);
key.castShadow=true;key.shadow.mapSize.set(1024,1024);
Object.assign(key.shadow.camera,{left:-10,right:10,bottom:-10,top:10,near:.1,far:35});key.shadow.normalBias=.019;key.shadow.bias=-.0003;key.shadow.radius=3;
light(3,6,-6,0xc0e1ff,2);
const lamp=get('Lamp'),glow=new T.PointLight(0xffab37,4,4);
lamp.add(glow);glow.position.y=1.48;
let bulb;lamp.traverse(o=>{if(o.isMesh&&o.material.name==='ffe68d')bulb=o.material});
function illuminate(on){glow.intensity=on?4:0;bulb.emissive.set(on?0xff7705:0);bulb.color.set(on?0xffcd48:0x9c9ebd)}
illuminate(true);
const V=T.Vector3,pi=Math.PI,S=Math.sin,C=Math.cos;
const rail=new T.CatmullRomCurve3(Array.from({length:200},(_,i)=>{
 const a=i*pi/100,p=x=>Math.sign(x)*Math.abs(x)**.63;
 return new V(6.11*p(C(a)),.416,2.43*p(S(a)));
}),true);
rail.arcLengthDivisions=1200;
const length=rail.getLength(),cars=[get('Engine'),get('Trailer')];
const link=new T.Mesh(new T.CylinderGeometry(.035,.035,1),new T.MeshStandardMaterial({color:0x301c45}));scene.add(link);
// Contact shadows on the platform. No reference bitmap is loaded at runtime.
const soft=document.createElement('canvas');soft.width=soft.height=128;
const ctx=soft.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64);
gradient.addColorStop(0,'rgba(8,3,44,.68)');gradient.addColorStop(.58,'rgba(8,3,44,.33)');gradient.addColorStop(1,'rgba(8,3,44,0)');
ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(soft),transparent:true,depthWrite:false});
function contact(p,x,y,z,w,h){
 const o=new T.Mesh(new T.PlaneGeometry(w,h),shadowMat);o.rotation.x=-pi/2;o.position.set(x,y,z);o.raycast=()=>{};p.add(o)
}
for(const [x,z,w,h] of [[-5.4,4.45,2.8,1.43],[-4.1,5,1.1,.91],[-3.23,4.28,2.1,2.5],[-1,4.55,3.8,1.7],[1.21,4.89,2,1.12],[4.5,4.5,4.5,2.6]])contact(scene,x,.008,z,w,h);
for(const x of [-3.72,-1.33,1.06,3.62])contact(scene,x,.578,-.17,4.15,2.55);
for(const car of cars)contact(car,0,.023,0,2.22,1.17);
light(-3,3,9,0xffe8dd,1.04);
const steam=Array.from({length:5},()=>{const p=new T.Mesh(new T.SphereGeometry(1,14,9),new T.MeshStandardMaterial({color:0xfff1dc}));cars[0].add(p);return p});
function ride(u,t){
 cars.forEach((car,i)=>{const a=(1+u-i*1.61/length)%1;car.position.copy(rail.getPointAt(a));const v=rail.getTangentAt(a);car.rotation.y=Math.atan2(v.z,-v.x)});
 const v=cars[1].position.clone().sub(cars[0].position);
 link.position.copy(cars[0].position).addScaledVector(v,.5);link.position.y+=.287;link.scale.y=v.length();link.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());
 steam.forEach((p,i)=>{let a=(t*.76+i/5)%1;p.position.set(-.55+.81*a,1.24+.64*a+.09*S(a*5),0);p.scale.setScalar(.145*S(pi*a)**.65)});
}
const actions=new Map(),movingLetters=[],inks=['#18b8ee','#f21779','#ffbf0b','#423347'];
let t=0,now=0,dist=.256,rolling=true,kick=-8,wave=-8,print=-8,visible=true;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let paused=reduce;
const faces=new T.MeshStandardMaterial({color:inks[2],roughness:.48});
for(const ch of 'ZSPM'){
 const p=get('Letter'+ch);p.traverse(o=>{if(o.isMesh&&o.material.name==='ffbf0b')o.material=faces});
 const obj={p,start:-5,base:p.position.y};movingLetters.push(obj);
 actions.set(p,()=>{obj.start=now;if(ch==='Z')print=now});
}
for(let i=0;i<4;i++)actions.set(get('Ink'+i),()=>faces.color.set(inks[i]));
for(const name of ['Cat','Pipe','Yarn'])actions.set(get(name),()=>{if(now-kick>2.65)kick=now});
actions.set(lamp,()=>illuminate(!glow.intensity));
actions.set(get('Boy'),()=>wave=now);
actions.set(get('Photo'),()=>{if(!reduce)document.querySelector('#flash').animate([{opacity:.7},{opacity:0}],{duration:380})});
for(let car of cars)actions.set(car,()=>{if(paused){paused=false;rolling=true}else rolling=!rolling});
const [head,eyes,hand,left,right,kitty,tail,paw,yarn,paper,lever]=['Head','Eyes','Wave','LegL','LegR','CatHead','Tail','Paw','Yarn','Paper','Lever'].map(get);
const ray=new T.Raycaster();
function pick(e){
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera);
 let o=ray.intersectObject(model,true).find(h=>h.object.visible)?.object;
 while(o&&!actions.has(o))o=o.parent;
 return o;
}
let yaw=-.32,tilt=.558,drag;
function resize(){
 const a=innerWidth/Math.max(1,innerHeight),h=Math.max(10.85,16/a);
 Object.assign(camera,{left:-h*a/2,right:h*a/2,top:h/2,bottom:-h/2});camera.updateProjectionMatrix();
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(innerWidth,innerHeight);
}
addEventListener('resize',resize);resize();
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,tilt];canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{
 if(!drag){canvas.style.cursor=pick(e)?'pointer':'grab';return}
 yaw=T.MathUtils.clamp(drag[2]-(e.clientX-drag[0])*1.55/innerWidth,-.76,.66);
 tilt=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])/innerHeight,.32,.71);
};
canvas.onpointercancel=()=>drag=null;
canvas.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<7)actions.get(pick(e))?.();drag=null};
addEventListener('keydown',e=>{
 const name={k:'Engine',l:'Lamp',b:'Boy',c:'Cat',a:'Photo',1:'Ink0',2:'Ink1',3:'Ink2',4:'Ink3',z:'LetterZ'}[e.key.toLowerCase()];
 if(name)actions.get(get(name))();
 if(e.code==='Space'){e.preventDefault();paused=!paused}
 if(e.key==='Home'){yaw=-.32;tilt=.558}
});
new IntersectionObserver(es=>visible=es[0].isIntersecting).observe(canvas);
let last=0;
function frame(ms){
 requestAnimationFrame(frame);
 const dt=Math.min(.09,(ms-last)/1000);if(dt<.031)return;last=ms;
 if(!visible||document.hidden)return;
 now+=dt;
 if(!paused){t+=dt;if(rolling)dist=(dist+dt/19)%1}
 ride(dist,t);
 head.rotation.y=-.44+.34*C(t*1.29);head.rotation.x=-.1+.055*S(t*1.38);
 eyes.scale.y=t%4.5>4.35?.09:1;
 hand.rotation.z=-.42+.47*S((now-wave<2?now:t)*10)*(now-wave<2||t%9>7?1:.1);
 left.rotation.x=-.39+.23*C(t*2.9);right.rotation.x=-.51-.25*C(t*2.9);
 const k=now-kick,u=T.MathUtils.clamp((k-1)/1.6,0,1);
 tail.rotation.z=.38*S(t*2);kitty.rotation.y=-.56+.21*S(t*1.33);
 paw.position.z=.48+.25*Math.max(0,1-Math.abs(k-.24)*4);
 yarn.visible=k<.5||k>=1;
 if(k<.5)yarn.position.set(-4.06+k*1.29,.34,5);
 else yarn.position.set(-3.75-.31*u-.62*S(pi*u),.31+.8*S(pi*u),3.64+1.36*u);
 yarn.rotation.z=6*Math.min(2.6,k);
 for(const l of movingLetters)l.p.position.y=l.base+.28*S(pi*Math.min(1,(now-l.start)/.7));
 const amount=S(pi*Math.min(1,(now-print)/1.5));paper.scale.z=1+.38*amount;lever.rotation.z=-.65*amount;
 const radius=25;camera.position.set(radius*S(yaw)*C(tilt),1.10+radius*S(tilt),1.24+radius*C(yaw)*C(tilt));camera.lookAt(0,1.10,1.24);
 renderer.render(scene,camera);
}
document.querySelector('#status').remove();
if(opt.has('test'))window.inspectScene={get,actions,faces,glow,camera,rail,model,renderer,project(name){const v=new T.Box3().setFromObject(get(name)).getCenter(new V()).project(camera);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]}};
requestAnimationFrame(frame);
