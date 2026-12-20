import * as THREE from 'three';
import './style.css';

const root = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb8bd);
scene.fog = new THREE.Fog(0x9bb8bd, 24, 75);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 120);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
root.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd8f1ff, 0x52615a, 2.0));
const sun = new THREE.DirectionalLight(0xffedcf, 2.2);
sun.position.set(-12, 24, 10); sun.castShadow = true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);

const mat = (color, roughness=.85) => new THREE.MeshStandardMaterial({color, roughness});
const materials = {
  floor:mat(0x9a8f7c), wall:mat(0xe0d8c8), dark:mat(0x26383a), teal:mat(0x4e9d8a),
  road:mat(0x39464b), pavement:mat(0xb4b6a9), grass:mat(0x71916e), glass: new THREE.MeshStandardMaterial({color:0x7caeb4,roughness:.25,metalness:.15}),
  fly:mat(0x292d31), wing:new THREE.MeshStandardMaterial({color:0xc6e6e8,transparent:true,opacity:.65,roughness:.3})
};
function box(parent, name, x,y,z, sx,sy,sz, material, cast=true){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);
  mesh.name=name; mesh.position.set(x,y,z); mesh.castShadow=cast; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}
function plane(parent,x,z,sx,sz,material){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(sx,sz),material);m.rotation.x=-Math.PI/2;m.position.set(x,0,z);m.receiveShadow=true;parent.add(m);return m;
}

const world = new THREE.Group(); scene.add(world);
plane(world,0,0,100,100,materials.grass);
// City road and sidewalks
box(world,'road',0,.015,0,13,.03,90,materials.road,false);
box(world,'sidewalk-left',-8,.04,0,3,.08,90,materials.pavement,false);
box(world,'sidewalk-right',8,.04,0,3,.08,90,materials.pavement,false);
for(let z=-42;z<45;z+=5){box(world,'road-mark',0,.04,z, .16,.02,2.2,mat(0xe5dfb8),false);}
function building(x,z,w,d,h,color,label){
  const g=new THREE.Group();g.position.set(x,0,z);world.add(g);
  box(g,label,0,h/2,0,w,h,d,mat(color));
  for(let y=1.5;y<h-1;y+=2.3)for(let xx=-w/2+1;xx<w/2-0.5;xx+=2){
    box(g,'window',xx,y,d/2+.012,.85,1.15,.035,materials.glass,false);
  }
  box(g,'roof',0,h+.1,0,w+.25,.2,d+.25,materials.dark);
  return g;
}
building(-14,-12,10,10,13,0xb7a995,'apartment-block');
building(15,-15,11,10,17,0x9eafa9,'office-block');
building(-15,15,9,11,10,0xd0bba0,'residential');
building(15,15,10,10,12,0xa7b9bd,'shop-building');
// Shop facade
const shop=building(0,-25,7,5,4,0x3e7468,'shop');
box(shop,'shop-sign',0,3.5,2.54,4.8,.7,.12,mat(0x173d38));
box(shop,'shop-door',0,1.25,2.56,1.15,2.4,.08,materials.dark);
box(world,'park-bench',-10,.5,5,2.4,.6,.7,mat(0x735c45));
for(const [x,z] of [[-11,-5],[11,7],[-11,27],[11,-31]]){
 const trunk= new THREE.Mesh(new THREE.CylinderGeometry(.22,.32,2.2,7),mat(0x70513b));trunk.position.set(x,1.1,z);trunk.castShadow=true;world.add(trunk);
 const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.4,1),mat(0x4d7958));crown.position.set(x,2.9,z);crown.castShadow=true;world.add(crown);
}

// Mira's apartment interior, built as an accessible room at the start.
const apartment = new THREE.Group(); scene.add(apartment); apartment.position.set(0,0,0);
plane(apartment,0,0,12,12,materials.floor);
box(apartment,'back-wall',0,1.6,-6,12,3.2,.2,materials.wall);
box(apartment,'left-wall',-6,1.6,0,.2,3.2,12,materials.wall);
box(apartment,'right-wall',6,1.6,0,.2,3.2,12,materials.wall);
box(apartment,'bed',-3,.45,-3,2.7,.7,2.1,mat(0x536d78));
box(apartment,'pillow',-3,.86,-3.7,1.2,.18,.6,mat(0xe4e2d7));
box(apartment,'table',2,.75,-2,2,.12,1.2,mat(0x785b40));
box(apartment,'table-leg-a',1.2,.35,-2.4,.12,.7,.12,materials.dark);
box(apartment,'table-leg-b',2.8,.35,-2.4,.12,.7,.12,materials.dark);
box(apartment,'fridge',4,1.1,3,1.2,2.2,1.1,mat(0xd7e0df));
box(apartment,'door',0,1.2,5.85,1.4,2.4,.12,mat(0x795c42));
const apartmentLight=new THREE.PointLight(0xffdca8,28,18);apartmentLight.position.set(0,2.8,0);apartment.add(apartmentLight);

// Player character: stylised fruit fly, with body, head, eyes and wings.
const mira=new THREE.Group();scene.add(mira);
const body=new THREE.Mesh(new THREE.SphereGeometry(.38,16,12),materials.fly);body.scale.set(.65,1.25,1);body.position.y=.85;mira.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(.29,16,12),mat(0x34383a));head.position.set(0,1.35,.22);mira.add(head);
const eyeMat=mat(0x9c3449,.35);
for(const x of [-.2,.2]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.12,12,10),eyeMat);eye.position.set(x,1.42,.43);mira.add(eye);}
for(const x of [-.36,.36]){const wing=new THREE.Mesh(new THREE.SphereGeometry(.16,12,8),materials.wing);wing.scale.set(.65,.12,1.8);wing.position.set(x,1.05,-.1);mira.add(wing);}
const legs=new THREE.Group();mira.add(legs);
for(let i=0;i<3;i++)for(const side of [-1,1]){
 const leg=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.72,6),materials.fly);
 leg.rotation.z=side*.8;leg.position.set(side*.3,.35,(i-1)*.25);legs.add(leg);
}
mira.position.set(0,0,1.8);

const state={money:1000,hunger:72,energy:86,age:18,day:1,clock:8*60,location:'КВАРТИРА МИРЫ',near:null,inside:true};
const keys=new Set();let yaw=0,pitch=-.12;let pointerLocked=false;
const moneyEl=document.querySelector('#money'),hungerEl=document.querySelector('#hunger'),energyEl=document.querySelector('#energy'),ageEl=document.querySelector('#age');
const locationEl=document.querySelector('#location'),panel=document.querySelector('#interaction'),toastEl=document.querySelector('#toast');
function money(n){return Math.round(n).toLocaleString('ru-RU')+' ₽';}
function updateHud(){moneyEl.textContent=money(state.money);hungerEl.textContent=Math.round(state.hunger)+'%';energyEl.textContent=Math.round(state.energy)+'%';ageEl.textContent=state.age+' лет';locationEl.textContent=state.location;}
let toastTimer;
function toast(s){toastEl.textContent=s;toastEl.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove('show'),2300);}
function openPanel(title,description,actions){
 panel.innerHTML='<b>'+title+'</b><p>'+description+'</p>'+actions.map((a,i)=>'<button class="action-button" data-action="'+i+'" '+(a.disabled?'disabled':'')+'>'+a.label+'</button>').join('');
 panel.classList.remove('hidden');panel.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>{const a=actions[Number(b.dataset.action)];a.run();}));
}
function closePanel(){panel.classList.add('hidden');}
function buyFood(label,cost,food){
 if(state.money<cost){toast('Не хватает денег. Нужно '+money(cost));return;}
 state.money-=cost;state.hunger=Math.min(100,state.hunger+food);updateHud();toast('Куплено: '+label+' · сытость +'+food+'%');
}
function interact(target){
 if(target==='fridge')openPanel('Холодильник','Пока он почти пуст. Можно перекусить тем, что осталось.',[
  {label:'Съесть остатки · бесплатно (+8%)',run:()=>{state.hunger=Math.min(100,state.hunger+8);updateHud();toast('Небольшой перекус.');}},
  {label:'Закрыть',run:closePanel}
 ]);
 if(target==='shop')openPanel('Магазин у дома','Цены учебные, покупки меняют баланс и сытость.',[
  {label:'Яблоко · 85 ₽ <span class="price">+14% сытости</span>',run:()=>buyFood('яблоко',85,14)},
  {label:'Банан · 110 ₽ <span class="price">+20% сытости</span>',run:()=>buyFood('банан',110,20)},
  {label:'Виноград · 145 ₽ <span class="price">+24% сытости</span>',run:()=>buyFood('виноград',145,24)},
  {label:'Назад',run:closePanel}
 ]);
 if(target==='bed')openPanel('Кровать','Отдых восстанавливает энергию и продвигает время.',[
  {label:'Поспать 4 часа',run:()=>{state.energy=Math.min(100,state.energy+42);state.clock=(state.clock+240)%1440;state.hunger=Math.max(0,state.hunger-8);updateHud();closePanel();toast('Ты отдохнула. Энергия восстановлена.');}},
  {label:'Назад',run:closePanel}
 ]);
 if(target==='job')openPanel('Объявление о работе','Кафе ищет помощницу. Смена занимает 4 игровых часа.',[
  {label:'Отработать смену · получить 650 ₽',run:()=>{if(state.energy<25){toast('Слишком мало энергии для смены.');return;}state.money+=650;state.energy=Math.max(0,state.energy-28);state.hunger=Math.max(0,state.hunger-16);state.clock=(state.clock+240)%1440;updateHud();closePanel();toast('Смена завершена: +650 ₽.');}},
  {label:'Назад',run:closePanel}
 ]);
}
const interactables=[
 {name:'bed',pos:new THREE.Vector3(-3,0,-3),radius:2.2},
 {name:'fridge',pos:new THREE.Vector3(4,0,3),radius:2},
 {name:'shop',pos:new THREE.Vector3(0,0,-25),radius:5},
 {name:'job',pos:new THREE.Vector3(15,0,15),radius:7}
];
let apartmentMode=true;
function setLocation(){
 if(apartmentMode && mira.position.z>6){apartmentMode=false;apartment.visible=false;world.visible=true;toast('Ты вышла из дома. Город открыт для исследования.');}
 else if(!apartmentMode && mira.position.z<5.5 && Math.abs(mira.position.x)<6){apartmentMode=true;world.visible=false;apartment.visible=true;toast('Ты вернулась в квартиру.');}
 state.inside=apartmentMode;state.location=apartmentMode?'КВАРТИРА МИРЫ':'УЛИЦЫ ГОРОДА';
}
function nearest(){let best=null,dist=Infinity;for(const o of interactables){const d=mira.position.distanceTo(o.pos);if(d<o.radius&&d<dist){best=o;dist=d;}}return best;}
function startWorld(){world.visible=true;apartment.visible=false;mira.position.set(0,0,1.8);state.location='УЛИЦЫ ГОРОДА';}
function enterApartment(){apartment.visible=true;world.visible=false;mira.position.set(0,0,1.8);state.location='КВАРТИРА МИРЫ';}
document.addEventListener('keydown',e=>{keys.add(e.code);if(e.code==='KeyE'&&!panel.classList.contains('hidden'))return;if(e.code==='KeyE'){if(state.inside){const o=nearest();if(o)interact(o.name);}else{const o=nearest();if(o)interact(o.name);}}if(e.code==='Escape')closePanel();});
document.addEventListener('keyup',e=>keys.delete(e.code));
renderer.domElement.addEventListener('click',()=>{if(!panel.classList.contains('hidden'))return;renderer.domElement.requestPointerLock?.();});
document.addEventListener('pointerlockchange',()=>{pointerLocked=document.pointerLockElement===renderer.domElement;});
document.addEventListener('mousemove',e=>{if(!pointerLocked)return;yaw-=e.movementX*.0025;pitch=Math.max(-.65,Math.min(.45,pitch-e.movementY*.0018));});
document.querySelector('#closeHelp').addEventListener('click',()=>document.querySelector('#help').classList.add('hidden'));
function update(dt){
 const speed=(keys.has('ShiftLeft')?7:4.4)*dt;
 const forward=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0);
 const side=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0);
 const dir=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));
 const right=new THREE.Vector3(dir.z,0,-dir.x);
 if(forward||side){const move=dir.multiplyScalar(-forward).add(right.multiplyScalar(side)).normalize().multiplyScalar(speed);mira.position.add(move);mira.rotation.y=Math.atan2(move.x,move.z);state.energy=Math.max(0,state.energy-dt*.22);}
 mira.position.x=THREE.MathUtils.clamp(mira.position.x,-42,42);mira.position.z=THREE.MathUtils.clamp(mira.position.z,-42,42);
 state.hunger=Math.max(0,state.hunger-dt*.035);
 if(state.hunger<20&&Math.random()<dt*.1)state.energy=Math.max(0,state.energy-.2);
 const target=new THREE.Vector3(mira.position.x+Math.sin(yaw)*-5, mira.position.y+3.2-pitch*2, mira.position.z+Math.cos(yaw)*-5);
 camera.position.lerp(target,1-Math.exp(-7*dt));
 camera.lookAt(mira.position.x,mira.position.y+1,mira.position.z);
 const active=nearest();if(active&&panel.classList.contains('hidden')){toastEl.textContent='E — '+({bed:'лечь спать',fridge:'открыть холодильник',shop:'зайти в магазин',job:'узнать о работе'}[active.name]);toastEl.classList.add('show');}else if(panel.classList.contains('hidden'))toastEl.classList.remove('show');
 setLocation();
 updateHud();
}
let previous=performance.now();
function loop(now){const dt=Math.min((now-previous)/1000,.05);previous=now;update(dt);renderer.render(scene,camera);requestAnimationFrame(loop);}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
enterApartment();
requestAnimationFrame(loop);
