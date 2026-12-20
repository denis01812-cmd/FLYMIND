import * as THREE from 'three';
import './style.css';

// FLYMIND observation simulation: Mira is an autonomous fruit fly.
// The current behavior controller is a documented game-AI approximation,
// not a live FlyWire neural-network runtime.
const root = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa9c4c8);
scene.fog = new THREE.Fog(0xa9c4c8, 22, 85);
const camera = new THREE.PerspectiveCamera(64, innerWidth / innerHeight, 0.025, 140);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
root.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe4f6ff, 0x536251, 2.0));
const sun = new THREE.DirectionalLight(0xffedcf, 2.25);
sun.position.set(-12, 24, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(1024,1024);
scene.add(sun);

const mat = (color, roughness=.86) => new THREE.MeshStandardMaterial({color, roughness});
const M = {
  floor:mat(0x9a8f7c), wall:mat(0xe3dccc), dark:mat(0x26383a),
  road:mat(0x39464b), pavement:mat(0xb9b9aa), grass:mat(0x71916e),
  glass:new THREE.MeshStandardMaterial({color:0x7caeb4,roughness:.25,metalness:.12}),
  fly:mat(0x292d31), eye:mat(0x9e344b,.32),
  wing:new THREE.MeshStandardMaterial({color:0xc6e6e8,transparent:true,opacity:.66,roughness:.3})
};
function box(parent,name,x,y,z,sx,sy,sz,material,cast=true){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);
  mesh.name=name; mesh.position.set(x,y,z); mesh.castShadow=cast; mesh.receiveShadow=true;
  parent.add(mesh); return mesh;
}
function floor(parent,x,z,sx,sz,material){
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(sx,sz),material);
  mesh.rotation.x=-Math.PI/2; mesh.position.set(x,0,z); mesh.receiveShadow=true; parent.add(mesh);
}
function cylinder(parent,x,y,z,r1,r2,h,material){
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,8),material);
  mesh.position.set(x,y,z); mesh.castShadow=true; parent.add(mesh); return mesh;
}

const city = new THREE.Group(); scene.add(city);
floor(city,0,0,110,110,M.grass);
box(city,'road',0,.015,0,13,.03,90,M.road,false);
box(city,'sidewalk-left',-8,.04,0,3,.08,90,M.pavement,false);
box(city,'sidewalk-right',8,.04,0,3,.08,90,M.pavement,false);
for(let z=-42;z<45;z+=5) box(city,'road-mark',0,.04,z,.16,.02,2.2,mat(0xe5dfb8),false);
function building(x,z,w,d,h,color,label){
  const g=new THREE.Group(); g.position.set(x,0,z); city.add(g);
  box(g,label,0,h/2,0,w,h,d,mat(color));
  for(let y=1.5;y<h-1;y+=2.3) for(let xx=-w/2+1;xx<w/2-.5;xx+=2)
    box(g,'window',xx,y,d/2+.012,.85,1.15,.035,M.glass,false);
  box(g,'roof',0,h+.1,0,w+.25,.2,d+.25,M.dark);
  return g;
}
building(-14,-12,10,10,13,0xb7a995,'apartment-block');
building(15,-15,11,10,17,0x9eafa9,'office-block');
building(-15,15,9,11,10,0xd0bba0,'residential');
building(15,15,10,10,12,0xa7b9bd,'shop-building');
const shop=building(0,-25,7,5,4,0x3e7468,'shop');
box(shop,'shop-sign',0,3.5,2.54,4.8,.7,.12,mat(0x173d38));
box(shop,'shop-door',0,1.25,2.56,1.15,2.4,.08,M.dark);
box(city,'park-bench',-10,.5,5,2.4,.6,.7,mat(0x735c45));
for(const [x,z] of [[-11,-5],[11,7],[-11,27],[11,-31]]){
  cylinder(city,x,1.1,z,.32,.22,2.2,mat(0x70513b));
  const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.4,1),mat(0x4d7958));
  crown.position.set(x,2.9,z); crown.castShadow=true; city.add(crown);
}

// Apartment with a real gap in the front wall for the fly to pass through.
const home = new THREE.Group(); scene.add(home);
floor(home,0,0,12,12,M.floor);
box(home,'back-wall',0,1.6,-6,12,3.2,.2,M.wall);
box(home,'left-wall',-6,1.6,0,.2,3.2,12,M.wall);
box(home,'right-wall',6,1.6,0,.2,3.2,12,M.wall);
box(home,'front-wall-left',-4,1.6,6,4,3.2,.2,M.wall);
box(home,'front-wall-right',4,1.6,6,4,3.2,.2,M.wall);
box(home,'bed',-3,.45,-3,2.7,.7,2.1,mat(0x536d78));
box(home,'pillow',-3,.86,-3.7,1.2,.18,.6,mat(0xe4e2d7));
box(home,'table',2,.75,-2,2,.12,1.2,mat(0x785b40));
for(const [x,z] of [[1.2,-2.4],[2.8,-2.4],[1.2,-1.6],[2.8,-1.6]])
  box(home,'table-leg',x,.35,z,.12,.7,.12,M.dark);
box(home,'fridge',4,1.1,3,1.2,2.2,1.1,mat(0xd7e0df));
const lamp=new THREE.PointLight(0xffdca8,26,18); lamp.position.set(0,2.8,0); home.add(lamp);

// A small fruit fly, not a human-sized avatar.
const mira = new THREE.Group(); scene.add(mira);
const abdomen=new THREE.Mesh(new THREE.SphereGeometry(.38,16,12),M.fly);
abdomen.scale.set(.65,1.25,1); abdomen.position.y=.85; mira.add(abdomen);
const flyHead=new THREE.Mesh(new THREE.SphereGeometry(.29,16,12),M.fly);
flyHead.position.set(0,1.35,.22); mira.add(flyHead);
for(const x of [-.2,.2]){
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.12,12,10),M.eye);
  eye.position.set(x,1.42,.43); mira.add(eye);
}
const wings=[];
for(const x of [-.36,.36]){
  const wing=new THREE.Mesh(new THREE.SphereGeometry(.16,12,8),M.wing);
  wing.scale.set(.65,.12,1.8); wing.position.set(x,1.05,-.1); mira.add(wing); wings.push(wing);
}
for(let i=0;i<3;i++) for(const side of [-1,1]){
  const leg=cylinder(mira,side*.3,.35,(i-1)*.25,.025,.035,.72,M.fly);
  leg.rotation.z=side*.8;
}
mira.scale.setScalar(.085);
mira.position.set(0,.25,1.8);

// People are roughly human-sized, so Mira is visibly a tiny fly beside them.
const people=[];
function makePerson(parent,name,x,z,shirtColor,route){
  const person=new THREE.Group(); person.position.set(x,0,z); parent.add(person);
  const shirt=mat(shirtColor), trousers=mat(0x39485b), skin=mat(0xd8ae8e), shoes=mat(0x252a30);
  box(person,'torso',0,1.02,0,.48,.72,.27,shirt);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.19,12,10),skin);
  head.position.set(0,1.55,0); head.castShadow=true; person.add(head);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(.195,12,8),mat(0x49372e));
  hair.scale.set(1,.55,1); hair.position.set(0,1.68,-.015); person.add(hair);
  const armL=box(person,'left-arm',-.32,1.04,0,.13,.64,.14,skin);
  const armR=box(person,'right-arm',.32,1.04,0,.13,.64,.14,skin);
  const legL=box(person,'left-leg',-.14,.43,0,.16,.58,.19,trousers);
  const legR=box(person,'right-leg',.14,.43,0,.16,.58,.19,trousers);
  box(person,'left-shoe',-.14,.12,.045,.2,.12,.32,shoes);
  box(person,'right-shoe',.14,.12,.045,.2,.12,.32,shoes);
  person.userData={name,route:route||[],routeIndex:0,wait:Math.random()*3,legs:[legL,legR],arms:[armL,armR],phase:Math.random()*6};
  people.push(person);
  return person;
}
const mother=makePerson(home,'Мама Миры',-4,0,0x8d718f,[[-4,0],[-3,1],[-4,2]]);
makePerson(home,'Папа Миры',4,-4,0x577f9d,[[4,-4],[3,-3],[4,-2]]);
makePerson(city,'Прохожий',-3,-2,0x577f9d,[[-3,-2],[-3,4],[-3,8],[-3,4]]);
makePerson(city,'Соседка',3,4,0xa36d83,[[3,4],[3,9],[4,11],[3,4]]);
makePerson(city,'Курьер',-4,13,0xd39b43,[[-4,13],[-2,13],[-2,17],[-4,17]]);
makePerson(city,'Продавец',2,-21,0x578d77,[[2,-21],[3,-21],[3,-22],[2,-22]]);
makePerson(city,'Студент',11,-27,0x6b78a7,[[11,-27],[11,-20],[12,-18],[11,-27]]);
makePerson(city,'Рабочий',-12,30,0x967b55,[[-12,30],[-10,30],[-10,34],[-12,34]]);

// Food is represented by visible objects the fly can smell and approach.
const foodSources=[];
function addFood(parent,name,x,y,z,color,nutrition){
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(.2,12,10),mat(color,.5));
  mesh.position.set(x,y,z); mesh.scale.set(1,.8,1); mesh.castShadow=true; parent.add(mesh);
  const leaf=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),mat(0x53844c));
  leaf.position.set(x,y+.16,z); mesh.add(leaf);
  const item={name,mesh,pos:new THREE.Vector3(x,y,z),nutrition,active:true,respawn:0,parent};
  foodSources.push(item); return item;
}
addFood(home,'Фрукты на столе',2,.98,-2,0xc9574c,28);
addFood(home,'Крошки у холодильника',3.3,.18,2,0xd2ae67,18);
addFood(city,'Упавшее яблоко',-1,.22,-22,0xb9493e,32);
addFood(city,'Кусочек сладкого фрукта',8,.22,-7,0xe5ad4d,25);
addFood(city,'Крошки возле кафе',-8,.18,17,0xc7a66c,16);
const perchHome=new THREE.Vector3(-3,.55,-3);
const perchCity=new THREE.Vector3(-10,1.1,5);

const state={money:1000,satiety:72,energy:86,age:18,day:1,location:'КВАРТИРА',behavior:'осматривается',paused:false};
let apartmentMode=true, currentGoal=null, goalKind='explore', goalTimer=0, brainTimer=0, flyYaw=0;
let observerYaw=0, observerPitch=.18, observerDistance=4.1, dragging=false,lastX=0,lastY=0;
currentGoal=new THREE.Vector3(0,.45,7.3); goalKind='exit'; goalTimer=15; state.behavior='летит к выходу';
const ageEl=document.querySelector('#age'),moneyEl=document.querySelector('#money');
const hungerEl=document.querySelector('#hunger'),energyEl=document.querySelector('#energy');
const locationEl=document.querySelector('#location'),behaviorEl=document.querySelector('#behavior');
const toastEl=document.querySelector('#toast'),panel=document.querySelector('#interaction');
const peopleEl=document.querySelector('#people-count');
function money(n){return Math.round(n).toLocaleString('ru-RU')+' ₽';}
function updateHud(){
  ageEl.textContent=state.age+' лет'; moneyEl.textContent=money(state.money);
  hungerEl.textContent=Math.round(state.satiety)+'%'; energyEl.textContent=Math.round(state.energy)+'%';
  locationEl.textContent=state.location; behaviorEl.textContent=state.paused?'ПОВЕДЕНИЕ НА ПАУЗЕ':'МИРА: '+state.behavior.toUpperCase();
  peopleEl.textContent=people.length+' жителей';
}
let toastTimer;
function toast(message){
  toastEl.textContent=message; toastEl.classList.add('show');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>toastEl.classList.remove('show'),2600);
}
function openPanel(title,description){
  panel.innerHTML='<b>'+title+'</b><p>'+description+'</p><button class="action-button" id="panel-close">Понятно</button>';
  panel.classList.remove('hidden');
  document.querySelector('#panel-close').addEventListener('click',()=>panel.classList.add('hidden'));
}
document.querySelector('#closeHelp').addEventListener('click',()=>document.querySelector('#help').classList.add('hidden'));
document.addEventListener('keydown',event=>{
  if(event.code==='KeyP'){
    state.paused=!state.paused;
    toast(state.paused?'Мира остановилась. Нажми P, чтобы продолжить.':'Мира снова исследует мир.');
    updateHud();
  }
  if(event.code==='Escape') panel.classList.add('hidden');
  if(event.code==='KeyI') openPanel('Наблюдение за Мирой','Ты не управляешь мухой. Она сама выбирает цели по голоду, энергии и любопытству. Клавиша P ставит её поведение на паузу; мышью можно вращать камеру.');
});
const canvas=renderer.domElement;
canvas.addEventListener('pointerdown',event=>{dragging=true;lastX=event.clientX;lastY=event.clientY;});
window.addEventListener('pointerup',()=>dragging=false);
window.addEventListener('pointermove',event=>{
  if(!dragging)return;
  observerYaw-=(event.clientX-lastX)*.006;
  observerPitch=THREE.MathUtils.clamp(observerPitch+(event.clientY-lastY)*.003,-.25,.8);
  lastX=event.clientX;lastY=event.clientY;
});
canvas.addEventListener('wheel',event=>{
  observerDistance=THREE.MathUtils.clamp(observerDistance+event.deltaY*.003,1.1,11);
},{passive:true});

function changeScene(){
  if(apartmentMode && mira.position.z>6.4){
    apartmentMode=false;home.visible=false;city.visible=true;
    toast('Мира вылетела на улицу. Вокруг ходят люди.');
  }else if(!apartmentMode && mira.position.z<5.4 && Math.abs(mira.position.x)<6){
    apartmentMode=true;city.visible=false;home.visible=true;
    toast('Мира вернулась домой.');
  }
  state.location=apartmentMode?'ДОМ МИРЫ':'УЛИЦА ГОРОДА';
}
function activeFood(){
  return foodSources.filter(item=>item.active && (apartmentMode ? item.parent===home : item.parent===city));
}
function chooseGoal(){
  const foods=activeFood();
  if(state.satiety<48 && foods.length){
    foods.sort((a,b)=>mira.position.distanceTo(a.pos)-mira.position.distanceTo(b.pos));
    currentGoal=foods[0].pos.clone(); goalKind='food'; state.behavior='ищет еду'; return;
  }
  if(state.energy<24){
    currentGoal=(apartmentMode?perchHome:perchCity).clone();
    goalKind='rest'; state.behavior='ищет место для отдыха'; return;
  }
  if(apartmentMode){
    const homeStops=[
      new THREE.Vector3(-4,.45,-4),new THREE.Vector3(2,.45,-2),
      new THREE.Vector3(4,.35,2.5),new THREE.Vector3(0,.45,7.3)
    ];
    // Usually leaves home to explore the street, then returns periodically.
    const next=homeStops[Math.floor(Math.random()*homeStops.length)];
    currentGoal=next.clone();goalKind=next.z>6?'exit':'explore';
    state.behavior=goalKind==='exit'?'летит к выходу':'исследует квартиру';
  }else{
    const streetStops=[
      new THREE.Vector3(-8,.55,-3),new THREE.Vector3(9,.55,4),
      new THREE.Vector3(-10,.55,20),new THREE.Vector3(2,.55,-21),
      new THREE.Vector3(11,.55,-27),new THREE.Vector3(0,.55,4.8)
    ];
    const next=streetStops[Math.floor(Math.random()*streetStops.length)];
    currentGoal=next.clone();goalKind=next.z<5.4&&Math.abs(next.x)<6?'home':'explore';
    state.behavior=goalKind==='home'?'возвращается домой':'исследует улицу';
  }
  goalTimer=0;
}
function updatePeople(dt){
  for(const person of people){
    const data=person.userData, route=data.route;
    if(!route.length)continue;
    data.wait-=dt;
    if(data.wait<=0){
      const dest=route[data.routeIndex];
      const target=new THREE.Vector3(dest[0],0,dest[1]);
      const delta=target.clone().sub(person.position);
      if(delta.length()<.25){data.routeIndex=(data.routeIndex+1)%route.length;data.wait=.7+Math.random()*1.8;}
      else{
        delta.normalize();person.position.addScaledVector(delta,dt*.65);
        person.rotation.y=Math.atan2(delta.x,delta.z);
        data.phase+=dt*7;
        data.legs[0].rotation.x=Math.sin(data.phase)*.45;
        data.legs[1].rotation.x=-Math.sin(data.phase)*.45;
        data.arms[0].rotation.x=-Math.sin(data.phase)*.3;
        data.arms[1].rotation.x=Math.sin(data.phase)*.3;
      }
    }
  }
}
function updateFood(dt){
  for(const item of foodSources){
    if(!item.active){
      item.respawn-=dt;
      if(item.respawn<=0){item.active=true;item.mesh.visible=true;}
    }
  }
}
function updateFly(dt){
  if(state.paused)return;
  state.satiety=Math.max(0,state.satiety-dt*.12);
  if(!currentGoal || goalTimer<=0)chooseGoal();
  goalTimer-=dt;
  const target=currentGoal.clone();
  const delta=target.sub(mira.position);
  const distance=delta.length();
  if(distance>.13){
    delta.normalize();
    const speed=state.energy<18?.25:1.05;
    mira.position.addScaledVector(delta,Math.min(distance,speed*dt));
    flyYaw=Math.atan2(delta.x,delta.z);
    mira.rotation.y=flyYaw;
    state.energy=Math.max(0,state.energy-dt*.035);
    wings.forEach((wing,index)=>{wing.rotation.z=Math.sin(performance.now()*.055+index*Math.PI)*.48;});
  }else{
    if(goalKind==='food'){
      const item=activeFood().sort((a,b)=>mira.position.distanceTo(a.pos)-mira.position.distanceTo(b.pos))[0];
      if(item && mira.position.distanceTo(item.pos)<.8){
        state.satiety=Math.min(100,state.satiety+item.nutrition);
        item.active=false;item.mesh.visible=false;item.respawn=38;
        toast('Мира поела: '+item.name+'. Сытость +'+item.nutrition+'%.');
      }
      currentGoal=null;goalTimer=0;
    }else if(goalKind==='rest'){
      state.behavior='отдыхает';state.energy=Math.min(100,state.energy+dt*3);
      if(state.energy>92){currentGoal=null;goalTimer=0;}
    }else{
      state.energy=Math.min(100,state.energy+dt*.15);
      if(goalKind==='exit' || goalKind==='home')changeScene();
      currentGoal=null;goalTimer=1.3+Math.random()*2.2;
    }
  }
  changeScene();
}
function updateCamera(dt){
  const offset=new THREE.Vector3(
    Math.sin(observerYaw)*observerDistance,
    .28+observerPitch*observerDistance,
    Math.cos(observerYaw)*observerDistance
  );
  const desired=mira.position.clone().add(offset);
  camera.position.lerp(desired,1-Math.exp(-5*dt));
  camera.lookAt(mira.position.x,mira.position.y+.06,mira.position.z);
}
function loop(now){
  const dt=Math.min((now-(loop.last||now))/1000,.05);loop.last=now;
  updatePeople(dt);updateFood(dt);updateFly(dt);updateCamera(dt);updateHud();
  renderer.render(scene,camera);requestAnimationFrame(loop);
}
home.visible=true;city.visible=false;
window.addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});
toast('Мира сама выбирает, куда лететь. Наблюдай за ней.');
requestAnimationFrame(loop);
