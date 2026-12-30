import * as THREE from "three";

const $ = id => document.getElementById(id);
const ui = {
  game:$("game"), hud:$("hud"), start:$("startScreen"), upgrade:$("upgradeScreen"), over:$("gameOverScreen"),
  loading:$("loading"), hpLabel:$("hpLabel"),hpBar:$("hpBar"),xpLabel:$("xpLabel"),xpBar:$("xpBar"),
  level:$("levelLabel"),wave:$("waveLabel"),enemy:$("enemyLabel"),kills:$("killLabel"),
  weapon:$("weaponLabel"),weaponIcon:$("weaponIcon"),weaponLevel:$("weaponLevel"),toast:$("toast"),
  mobile:$("mobileControls"),options:$("upgradeOptions"),final:$("finalStats")
};
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090d14);
scene.fog = new THREE.FogExp2(0x090d14,.026);
const camera = new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.1,160);
camera.position.set(0,23,27);
const renderer = new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;
ui.game.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x9bb5d1,0x21150e,2.0));
const moon = new THREE.DirectionalLight(0xaac5e8,2.1); moon.position.set(-12,22,9); moon.castShadow=true; moon.shadow.mapSize.set(2048,2048); moon.shadow.camera.left=-22;moon.shadow.camera.right=22;moon.shadow.camera.top=22;moon.shadow.camera.bottom=-22;scene.add(moon);
const fireLight = new THREE.PointLight(0xff6b25,38,28,2); fireLight.position.set(0,4,0);scene.add(fireLight);
const warm = new THREE.PointLight(0xff9a45,22,24,2);warm.position.set(9,5,-8);scene.add(warm);

const mat=(color,rough=.75,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
const stone=mat(0x343943,.9),darkStone=mat(0x171c25,.9),gold=mat(0xb77a39,.35,.75),steel=mat(0x65717e,.28,.85),black=mat(0x101722,.55,.45),glow=new THREE.MeshStandardMaterial({color:0xff7a28,emissive:0xff4a10,emissiveIntensity:2.4,roughness:.3});
const floorMat=mat(0x252a32,.95);
const ground=new THREE.Mesh(new THREE.CircleGeometry(18,96),floorMat);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const outer=new THREE.Mesh(new THREE.RingGeometry(17.7,18.2,96),gold);outer.rotation.x=-Math.PI/2;outer.position.y=.03;scene.add(outer);
const innerRing=new THREE.Mesh(new THREE.RingGeometry(11.7,11.85,96),mat(0x55505a,.6,.4));innerRing.rotation.x=-Math.PI/2;innerRing.position.y=.025;scene.add(innerRing);
// Stone floor segments and radial seams
for(let i=0;i<32;i++){const a=i/32*Math.PI*2;const g=new THREE.BoxGeometry(.08,.035,11.5);const m=new THREE.Mesh(g,mat(0x55515a));const r=5.9;m.position.set(Math.cos(a)*r,.04,Math.sin(a)*r);m.rotation.y=-a;scene.add(m);}
for(let i=0;i<14;i++){const a=i/14*Math.PI*2,x=Math.cos(a)*17.3,z=Math.sin(a)*17.3;const pillar=new THREE.Group();pillar.position.set(x,0,z);pillar.rotation.y=-a;scene.add(pillar);
 const base=new THREE.Mesh(new THREE.CylinderGeometry(.9,1.1,.45,8),darkStone);base.position.y=.23;base.castShadow=true;pillar.add(base);
 const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.52,.7,4.3,8),stone);shaft.position.y=2.55;shaft.castShadow=true;pillar.add(shaft);
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.78,.6,.48,8),gold);cap.position.y=4.95;pillar.add(cap);
 const flame=new THREE.Mesh(new THREE.ConeGeometry(.32,.95,8),glow);flame.position.y=5.65;pillar.add(flame);
 const l=new THREE.PointLight(0xff6a22,18,9,2);l.position.set(0,5.8,0);pillar.add(l);
}
for(let i=0;i<65;i++){const a=Math.random()*Math.PI*2,r=12+Math.random()*5.2;const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.2+Math.random()*.5,0),i%3?stone:darkStone);rock.position.set(Math.cos(a)*r,.15,Math.sin(a)*r);rock.scale.y=.5+Math.random();rock.rotation.set(Math.random(),Math.random(),Math.random());rock.castShadow=true;scene.add(rock);}
const grid=new THREE.GridHelper(36,36,0x4a3a2d,0x292b31);grid.position.y=.055;grid.material.transparent=true;grid.material.opacity=.16;scene.add(grid);

// Hero model: stylized layered armored warrior, built from detailed meshes.
function limb(parent,geo,material,x,y,z){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;}
const hero=new THREE.Group();scene.add(hero);
const body=new THREE.Group();hero.add(body);
limb(body,new THREE.CylinderGeometry(.48,.62,1.05,8),black,0,1.55,0);
limb(body,new THREE.SphereGeometry(.57,12,10),steel,0,2.05,0).scale.set(1,.48,.72);
limb(body,new THREE.BoxGeometry(1.12,.16,.72),gold,0,1.98,.03);
limb(body,new THREE.SphereGeometry(.31,12,10),black,0,2.62,0);
const helmet=limb(body,new THREE.SphereGeometry(.43,14,12),steel,0,2.88,0);helmet.scale.set(.85,1.12,.9);
limb(body,new THREE.BoxGeometry(.5,.11,.08),glow,0,2.88,.39);
for(const s of [-1,1]){
 const pa=limb(body,new THREE.SphereGeometry(.25,10,8),black,s*.68,2.02,0);pa.scale.set(.75,1.25,.8);
 limb(body,new THREE.CylinderGeometry(.14,.18,.72,8),steel,s*.72,1.48,0);
 limb(body,new THREE.CylinderGeometry(.2,.24,.72,8),black,s*.34,.65,0);
 limb(body,new THREE.BoxGeometry(.38,.22,.62),steel,s*.34,.25,.04);
 const shoulder=limb(body,new THREE.SphereGeometry(.32,10,8),gold,s*.72,2.13,0);shoulder.scale.set(1,.65,1);
}
const cape=limb(body,new THREE.ConeGeometry(.62,1.7,5),mat(0x351b1d),0,1.35,-.52);cape.rotation.x=Math.PI;
const sword=new THREE.Group();hero.add(sword);sword.position.set(.9,1.5,.12);sword.rotation.z=-.2;
limb(sword,new THREE.BoxGeometry(.12,1.35,.13),steel,0,.78,0);
limb(sword,new THREE.BoxGeometry(.2,.09,.17),glow,0,1.38,0);
limb(sword,new THREE.BoxGeometry(.52,.12,.16),gold,0,.13,0);
limb(sword,new THREE.CylinderGeometry(.07,.08,.38,8),mat(0x39251b),0,-.1,0);
const heroShadow=new THREE.Mesh(new THREE.CircleGeometry(1.15,24),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.35}));heroShadow.rotation.x=-Math.PI/2;heroShadow.position.y=.06;hero.add(heroShadow);
hero.position.set(0,0,0);

// Weapon visuals are attached/detached as player upgrades.
let weapon="sword",weaponTier=1;
function setWeapon(w){weapon=w;weaponTier=w==="sword"?1:w==="axe"?2:3;while(sword.children.length)sword.remove(sword.children[0]);
 if(w==="sword"){limb(sword,new THREE.BoxGeometry(.12,1.35,.13),steel,0,.78,0);limb(sword,new THREE.BoxGeometry(.2,.09,.17),glow,0,1.38,0);limb(sword,new THREE.BoxGeometry(.52,.12,.16),gold,0,.13,0);limb(sword,new THREE.CylinderGeometry(.07,.08,.38,8),mat(0x39251b),0,-.1,0);ui.weapon.textContent="السيف";ui.weaponIcon.textContent="⚔";}
 if(w==="axe"){limb(sword,new THREE.CylinderGeometry(.07,.09,1.65,8),mat(0x493321),0,.65,0);limb(sword,new THREE.BoxGeometry(.16,.7,.16),gold,.08,1.2,0);const blade=limb(sword,new THREE.ConeGeometry(.48,.85,4),steel,.38,1.15,0);blade.rotation.z=-Math.PI/2;ui.weapon.textContent="الفأس";ui.weaponIcon.textContent="🪓";}
 if(w==="bow"){limb(sword,new THREE.TorusGeometry(.53,.055,8,20,Math.PI),gold,0,.72,0);limb(sword,new THREE.BoxGeometry(.05,1.08,.05),glow,0,.72,0);ui.weapon.textContent="القوس";ui.weaponIcon.textContent="🏹";}
 ui.weaponLevel.textContent=["","I","II","III"][weaponTier];}
setWeapon("sword");

// Enemies
const enemies=[],orbs=[],projectiles=[],effects=[];
function makeEnemy(type,boss=false){const g=new THREE.Group();const color=type==="fly"?0x6d8b9d:type==="brute"?0x7c3430:0x55754a;const skin=mat(color,.8);const eye=new THREE.MeshStandardMaterial({color:0xff3d25,emissive:0xff1700,emissiveIntensity:2});
 const scale=boss?1.75:type==="brute"?1.28:type==="fly"?.78:.92;
 const core=limb(g,new THREE.SphereGeometry(.48,12,10),skin,0,1.05,0);core.scale.set(.8,1.25,.65);
 limb(g,new THREE.SphereGeometry(.32,10,8),skin,0,1.72,0);
 for(const s of [-1,1]){limb(g,new THREE.ConeGeometry(.13,.55,6),gold,s*.22,2.05,-.04).rotation.z=s*.4;limb(g,new THREE.SphereGeometry(.075,8,8),eye,s*.13,1.76,.27);
  limb(g,new THREE.CylinderGeometry(.12,.16,.72,7),skin,s*.48,.85,0).rotation.z=s*.35;
  limb(g,new THREE.CylinderGeometry(.13,.18,.68,7),skin,s*.22,.3,0).rotation.z=-s*.12;}
 if(type==="fly"){const wingMat=new THREE.MeshStandardMaterial({color:0x34475c,transparent:true,opacity:.8,side:THREE.DoubleSide});for(const s of [-1,1]){const wing=limb(g,new THREE.ConeGeometry(.55,1.25,3),wingMat,s*.65,1.35,0);wing.rotation.z=s*-.9;}}
 if(type==="brute"){for(let i=0;i<5;i++){const spike=limb(g,new THREE.ConeGeometry(.14,.5,5),gold,(Math.random()-.5)*.7,1.75+Math.random()*.3,-.3);spike.rotation.x=-.5;}}
 g.scale.setScalar(scale);g.userData={type,boss,hp:boss?28:type==="brute"?9:type==="fly"?4:5,maxHp:boss?28:type==="brute"?9:type==="fly"?4:5,speed:boss?1.05:type==="fly"?2.1:type==="brute"?.75:1.35,hit:0,phase:Math.random()*6};scene.add(g);return g;}
function spawnEnemy(){const wave=state.wave;const a=Math.random()*Math.PI*2,r=15.5;const type=wave>=3&&Math.random()<.24?"fly":wave>=2&&Math.random()<.25?"brute":"grunt";const e=makeEnemy(type);e.position.set(Math.cos(a)*r,0,Math.sin(a)*r);enemies.push(e);}
function spawnBoss(){const e=makeEnemy("brute",true);e.position.set(-14,0,-12);enemies.push(e);notify("ظهر حارس الحلبة!");}
function dropOrb(pos){const o=new THREE.Mesh(new THREE.IcosahedronGeometry(.18,1),new THREE.MeshStandardMaterial({color:0x4bcaff,emissive:0x138edb,emissiveIntensity:2}));o.position.copy(pos);o.position.y=.45;scene.add(o);orbs.push(o);}
function burst(pos,color=0xff792e){const m=new THREE.Mesh(new THREE.SphereGeometry(.18,8,8),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9}));m.position.copy(pos);scene.add(m);effects.push({mesh:m,t:0});}
function notify(msg){ui.toast.textContent=msg;ui.toast.classList.add("show");clearTimeout(notify.timer);notify.timer=setTimeout(()=>ui.toast.classList.remove("show"),1700);}

const state={running:false,paused:false,hp:100,maxHp:100,xp:0,nextXp:30,level:1,wave:1,kills:0,damage:1,move:5.2,attackRate:.48,lastAttack:0,dash:0,lastDash:0,spawnTimer:0,waveTimer:0,invuln:0};
const keys={};let joy={x:0,y:0,active:false};let last=performance.now(),elapsed=0;
function updateHud(){ui.hpLabel.textContent=`${Math.ceil(state.hp)} / ${state.maxHp}`;ui.hpBar.style.width=`${Math.max(0,state.hp/state.maxHp*100)}%`;ui.xpLabel.textContent=`${state.xp} / ${state.nextXp}`;ui.xpBar.style.width=`${state.xp/state.nextXp*100}%`;ui.level.textContent=state.level;ui.wave.textContent=String(state.wave).padStart(2,"0");ui.enemy.textContent=`الأعداء: ${enemies.length}`;ui.kills.textContent=state.kills;}
function gainXp(n){state.xp+=n;if(state.xp>=state.nextXp){state.xp-=state.nextXp;state.level++;state.nextXp=Math.round(state.nextXp*1.28+8);showUpgrades();}updateHud();}
function showUpgrades(){state.running=false;ui.upgrade.classList.remove("hidden");const choices=[
 ["✦","قوة الضرب","زيادة ضرر الهجوم بنسبة 25%",()=>state.damage*=1.25],
 ["♥","درع الحياة","استعادة 35 نقطة صحة وزيادة الحد الأقصى 10",()=>{state.maxHp+=10;state.hp=Math.min(state.maxHp,state.hp+35);}],
 ["➤","خطوات أسرع","زيادة سرعة الحركة بنسبة 15%",()=>state.move*=1.15],
 ["⚡","هجوم أسرع","تقليل وقت الانتظار بين الضربات",()=>state.attackRate=Math.max(.2,state.attackRate*.82)],
 ["◈","طاقة إضافية","زيادة نطاق الهجوم",()=>state.range=(state.range||3.2)+.55]
 ].sort(()=>Math.random()-.5).slice(0,3);
 ui.options.innerHTML="";choices.forEach(c=>{const b=document.createElement("button");b.className="upgrade-option";b.innerHTML=`<strong>${c[0]}</strong>${c[1]}<small>${c[2]}</small>`;b.onclick=()=>{c[3]();ui.upgrade.classList.add("hidden");state.running=true;notify("تم اعتماد التطوير");updateHud();};ui.options.appendChild(b);});}
function attack(){if(!state.running||performance.now()/1000-state.lastAttack<state.attackRate)return;state.lastAttack=performance.now()/1000;
 sword.rotation.x=-.8;sword.rotation.z=-.8;setTimeout(()=>{sword.rotation.x=0;sword.rotation.z=-.2;},130);
 const range=state.range||3.2;let hit=0;
 if(weapon==="bow"){let target=null,dist=18;for(const e of enemies){const d=hero.position.distanceTo(e.position);if(d<dist){dist=d;target=e;}}if(target){damageEnemy(target,state.damage*1.8);}}
 else for(const e of [...enemies]){const d=hero.position.distanceTo(e.position);if(d<range){damageEnemy(e,state.damage*(weapon==="axe"?2.2:1));hit++;}}
 if(hit>0)burst(hero.position.clone().add(new THREE.Vector3(0,1,0)),0xffa34b);
}
function damageEnemy(e,d){e.userData.hp-=d;e.userData.hit=.16;e.scale.multiplyScalar(1.025);burst(e.position.clone().add(new THREE.Vector3(0,1,0)));if(e.userData.hp<=0){const idx=enemies.indexOf(e);if(idx>=0)enemies.splice(idx,1);scene.remove(e);state.kills++;dropOrb(e.position);if(e.userData.boss){gainXp(35);notify("سقط حارس الحلبة!");}else gainXp(e.userData.type==="brute"?8:4);updateHud();}}
function hurt(n){if(state.invuln>0)return;state.hp-=n;state.invuln=.55;hero.traverse(o=>{if(o.isMesh&&o.material&&o.material.emissive)o.material.emissive.setHex(0x661100);});if(state.hp<=0)endGame();updateHud();}
function endGame(){state.running=false;ui.hud.classList.add("hidden");ui.weaponHud.classList.add("hidden");ui.mobile.classList.add("hidden");ui.final.textContent=`وصلت إلى الموجة ${state.wave} وهزمت ${state.kills} وحشاً.`;ui.over.classList.remove("hidden");}
function reset(){for(const e of enemies)scene.remove(e);for(const o of orbs)scene.remove(o);for(const p of projectiles)scene.remove(p);enemies.length=0;orbs.length=0;projectiles.length=0;Object.assign(state,{running:true,hp:100,maxHp:100,xp:0,nextXp:30,level:1,wave:1,kills:0,damage:1,move:5.2,attackRate:.48,lastAttack:0,dash:0,lastDash:0,spawnTimer:0,waveTimer:0,invuln:0});hero.position.set(0,0,0);setWeapon("sword");ui.start.classList.add("hidden");ui.over.classList.add("hidden");ui.hud.classList.remove("hidden");ui.weaponHud.classList.remove("hidden");if(innerWidth<800)ui.mobile.classList.remove("hidden");updateHud();notify("استعد... بدأت الموجة الأولى");}
function dash(){const t=performance.now()/1000;if(t-state.lastDash<2.2||!state.running)return;state.lastDash=t;state.dash=.22;hero.scale.set(1.18,1,1.18);setTimeout(()=>hero.scale.set(1,1,1),220);}
function movePlayer(dt){let x=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x,z=(keys.KeyS?1:0)-(keys.KeyW?1:0)+joy.y;const len=Math.hypot(x,z);if(len>1){x/=len;z/=len;}if(len>.05){hero.position.x+=x*state.move*dt*(state.dash>0?3.2:1);hero.position.z+=z*state.move*dt*(state.dash>0?3.2:1);hero.rotation.y=Math.atan2(x,z);body.position.y=Math.sin(elapsed*11)*.045;}else body.position.y=Math.sin(elapsed*2)*.018;hero.position.x=THREE.MathUtils.clamp(hero.position.x,-15.7,15.7);hero.position.z=THREE.MathUtils.clamp(hero.position.z,-15.7,15.7);if(state.dash>0)state.dash-=dt;}
function updateEnemies(dt){for(const e of [...enemies]){const to=hero.position.clone().sub(e.position);const d=to.length();if(d>.001){to.normalize();e.position.addScaledVector(to,e.userData.speed*dt);e.rotation.y=Math.atan2(to.x,to.z);}e.position.y=e.userData.type==="fly"?1.7+Math.sin(elapsed*4+e.userData.phase)*.28:Math.sin(elapsed*5+e.userData.phase)*.035;if(e.userData.hit>0){e.userData.hit-=dt;e.position.addScaledVector(to,-dt*1.8);}if(d<1.45)hurt(e.userData.boss?18: e.userData.type==="brute"?15:8);}}
function updateOrbs(dt){for(let i=orbs.length-1;i>=0;i--){const o=orbs[i];o.rotation.y+=dt*2;o.position.y=.45+Math.sin(elapsed*4+i)*.12;const d=o.position.distanceTo(hero.position.clone().add(new THREE.Vector3(0,.5,0)));if(d<1.5){scene.remove(o);orbs.splice(i,1);gainXp(5);}}}
function updateEffects(dt){for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.t+=dt;e.mesh.scale.setScalar(1+e.t*5);e.mesh.material.opacity=1-e.t*3;if(e.t>.34){scene.remove(e.mesh);effects.splice(i,1);}}}
function updateCamera(dt){const target=new THREE.Vector3(hero.position.x,0,hero.position.z);const desired=new THREE.Vector3(target.x,22,target.z+27);camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(target.x,0,target.z);}
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.04);last=now;elapsed+=dt;
 if(state.running){movePlayer(dt);updateEnemies(dt);updateOrbs(dt);updateEffects(dt);updateCamera(dt);state.invuln=Math.max(0,state.invuln-dt);state.spawnTimer+=dt;state.waveTimer+=dt;if(state.spawnTimer>Math.max(.55,2.3-state.wave*.12)&&enemies.length<Math.min(7+state.wave*2,22)){spawnEnemy();state.spawnTimer=0;}if(state.waveTimer>32){state.wave++;state.waveTimer=0;notify(`بدأت الموجة ${state.wave}`);if(state.wave%3===0)spawnBoss();}if(state.wave===2&&weapon==="sword"&&state.level>=3)setWeapon("axe");if(state.wave>=4&&weapon==="axe"&&state.level>=6)setWeapon("bow");}
 renderer.render(scene,camera);}
requestAnimationFrame(animate);

// Controls
addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="Space"){e.preventDefault();dash();}if(e.code==="Enter"&&!state.running&&ui.start.classList.contains("hidden")&&ui.over.classList.contains("hidden"))attack();});
addEventListener("keyup",e=>keys[e.code]=false);
renderer.domElement.addEventListener("pointerdown",()=>attack());
$("playBtn").onclick=reset;$("retryBtn").onclick=reset;$("attackBtn").addEventListener("pointerdown",e=>{e.preventDefault();attack();});$("dashBtn").addEventListener("pointerdown",e=>{e.preventDefault();dash();});
const joyEl=$("joystick"),knob=$("stickKnob");let joyPointer=null;
joyEl.addEventListener("pointerdown",e=>{joyPointer=e.pointerId;joyEl.setPointerCapture(joyPointer);joy.active=true;updateJoy(e);});
joyEl.addEventListener("pointermove",e=>{if(e.pointerId===joyPointer)updateJoy(e);});
function updateJoy(e){const r=joyEl.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=36,l=Math.hypot(dx,dy),k=Math.min(1,max/(l||1));joy.x=dx*k/max;joy.y=dy*k/max;knob.style.transform=`translate(${dx*k}px,${dy*k}px)`;}
function endJoy(){joyPointer=null;joy.x=joy.y=0;knob.style.transform="translate(0,0)";}joyEl.addEventListener("pointerup",endJoy);joyEl.addEventListener("pointercancel",endJoy);
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));if(innerWidth>=800)ui.mobile.classList.add("hidden");else if(state.running)ui.mobile.classList.remove("hidden");});
ui.loading.classList.add("hidden");
