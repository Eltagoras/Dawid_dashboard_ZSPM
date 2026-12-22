import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
const opt=new URLSearchParams(location.search);
document.body.classList.toggle('clear',opt.has('transparent'));
if(opt.has('transparent'))document.documentElement.style.background='transparent';
const scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,6,-6,.1,80);
const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
renderer.setClearColor(0x000000,0);
const canvas=renderer.domElement;
document.body.append(canvas);
canvas.tabIndex=0;
canvas.setAttribute('aria-label','ZSPM. Przeciągnij, by obrócić. Spacja pauzuje ruch. K kolejka, L światło, C kot, B chłopak, A aparat, 1–4 kolory, Home widok początkowy.');
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const model=(await new GLTFLoader().loadAsync('./zspm.glb?meshy-v2')).scene;
scene.add(model);
const get=name=>{const o=model.getObjectByName(name);if(!o)throw Error('Brak '+name);return o};
model.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});
scene.add(new T.HemisphereLight(0xfffaff,0xb8b1ff,1.39));
function light(x,y,z,c,p){
 const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);scene.add(l);return l;
}
const key=light(-5,10,5,0xffedde,1.58);
key.castShadow=true;key.shadow.mapSize.set(1024,1024);
Object.assign(key.shadow.camera,{left:-10,right:10,bottom:-10,top:10,near:.1,far:35});key.shadow.normalBias=.019;key.shadow.bias=-.0003;key.shadow.radius=3;
light(3,6,-6,0xc0e1ff,2);
const lamp=get('Lamp'),glow=new T.PointLight(0xffab37,4,4);
lamp.add(glow);glow.position.y=1.48;
let bulb;lamp.traverse(o=>{if(o.isMesh&&o.material.name==='Glowing')bulb=o.material});
function illuminate(on){glow.intensity=on?4:0;bulb.emissive.set(on?0xff9d19:0);bulb.emissiveIntensity=.33;bulb.color.set(on?0xffffff:0x9c9ebd)}
illuminate(true);
const V=T.Vector3,pi=Math.PI,S=Math.sin,C=Math.cos;
const rail=new T.CatmullRomCurve3(Array.from({length:200},(_,i)=>{
 const a=i*pi/100,p=x=>Math.sign(x)*Math.abs(x)**.63;
 return new V(6.11*p(C(a)),.126,2.43*p(S(a)));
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
for(const [x,z,w,h,y] of [[-5.92,5.12,2.8,1.43,-.45],[-4.41,5.46,1.1,.91,-.47],[-3.38,4.97,2.1,2.5,-.47],[-.91,5.09,3.8,1.7,-.66],[1.14,5.58,2,1.12,-1.03],[3.93,5.56,4.5,2.6,-.94]])contact(scene,x,y,z,w,h);
light(-3,3,9,0xffe8dd,.83);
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
 const p=get('Letter'+ch);
 // Keep printed and shaded details while tinting the yellow ink.
 p.material.onBeforeCompile=shader=>{
  shader.uniforms.ink={value:faces.color};
  shader.fragmentShader='uniform vec3 ink;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 tex=diffuseColor.rgb;
   float mask=smoothstep(.055,.20,tex.g-tex.b)*(1.-smoothstep(.065,.25,tex.b))*smoothstep(.08,.38,tex.r-tex.b);
   if(distance(ink,vec3(1.,.521,.003))>.035)diffuseColor.rgb=mix(tex,ink*tex.r,mask);
  `);
 };
 const obj={p,start:-5,base:p.position.y};movingLetters.push(obj);
 actions.set(p,()=>{obj.start=now;if(ch==='Z')print=now});
}
for(let i=0;i<4;i++)actions.set(get('Ink'+i),()=>faces.color.set(inks[i]));
for(const name of ['Cat','Pipe','Yarn'])actions.set(get(name),()=>{if(now-kick>2.65)kick=now});
actions.set(lamp,()=>illuminate(!glow.intensity));
actions.set(get('Boy'),()=>wave=now);
actions.set(get('Photo'),()=>{if(!reduce)document.querySelector('#flash').animate([{opacity:.7},{opacity:0}],{duration:380})});
for(let car of cars)actions.set(car,()=>{if(paused){paused=false;rolling=true}else rolling=!rolling});
const yarn=get('Yarn'),sway=morph('Kitten','Sway'),look=morph('Kitten','Look'),press=morph('LetterZ','Print');
function morph(name,key){
 const nodes=[];
 get(name).traverse(o=>{if(o.morphTargetDictionary?.[key]!==undefined)nodes.push(o)});
 if(!nodes.length)throw Error('Missing shape '+key);
 return value=>nodes.forEach(o=>o.morphTargetInfluences[o.morphTargetDictionary[key]]=value);
}
const halfway=morph('Student','Halfway'),greet=morph('Student','Greeting'),swing=morph('Student','Swing'),reach=morph('Kitten','Reach');
const wheels=cars.flatMap(car=>car.children.filter(o=>o.name.includes('Wheel')));
const ray=new T.Raycaster();
function pick(e){
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera);
 let o=ray.intersectObject(model,true).find(h=>h.object.visible)?.object;
 while(o&&!actions.has(o))o=o.parent;
 return o;
}
let yaw=-.29,tilt=.52,drag;
function resize(){
 const a=innerWidth/Math.max(1,innerHeight),h=Math.max(10.85,14.8/a);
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
 if(e.key==='Home'){yaw=-.29;tilt=.52}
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
 for(const wheel of wheels)wheel.rotation.z=dist*length/.19;
 const age=now-wave;
 const lift=.97+T.MathUtils.clamp(Math.min(age/.24,(2-age)/.36),0,1)*(-.09+.12*S(age*14));
 halfway(1-Math.abs(2*lift-1));greet(Math.max(0,2*lift-1));
 swing(.5-.5*C(t*2.9));
 const k=now-kick,u=T.MathUtils.clamp((k-1)/1.6,0,1);
 sway(.5+.5*S(t*2));look(.5+.5*S(t*1.33));
 reach(Math.max(0,1-Math.abs(k-.24)*4));
 yarn.visible=k<.5||k>=1;
 if(k<.5)yarn.position.set(-4.41+k*1.01,-.14,5.46);
 else yarn.position.set(-4.12-.29*u-.18*S(pi*u),-.14+.79*S(pi*u),4.51+.95*u);
 yarn.scale.setScalar(k<.5?1-.85*T.MathUtils.smoothstep(k,.16,.49):.15+.85*T.MathUtils.smoothstep(u,0,.19));
 yarn.rotation.z=6*Math.min(2.6,k);
 for(const l of movingLetters)l.p.position.y=l.base+.28*S(pi*Math.min(1,(now-l.start)/.7));
 const amount=S(pi*Math.min(1,(now-print)/1.5));press(amount);
 const radius=25;camera.position.set(radius*S(yaw)*C(tilt),1.12+radius*S(tilt),1.24+radius*C(yaw)*C(tilt));camera.lookAt(0,1.12,1.24);
 renderer.render(scene,camera);
}
document.querySelector('#status').remove();
if(opt.has('test'))window.inspectScene={get,actions,faces,glow,camera,rail,model,renderer,project(name){const v=new T.Box3().setFromObject(get(name)).getCenter(new V()).project(camera);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]}};
requestAnimationFrame(frame);
