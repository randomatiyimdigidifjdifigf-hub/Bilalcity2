import * as THREE from 'three';

const app=document.querySelector('#game');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x7a8179); scene.fog=new THREE.FogExp2(0x7a8179,.012);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,500); camera.position.set(0,7,14);
const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; app.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xb8c4c7,0x3a3024,2.1)); const sun=new THREE.DirectionalLight(0xffd8a0,2.5); sun.position.set(-30,40,20); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);

const mat=(c,r=.8)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:c>0x777777?.25:0});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),mat(0x56513c,.95)); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);

function box(w,h,d,x,y,z,material){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m}
function cylinder(r,h,x,y,z,m){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,10),m);o.position.set(x,y,z);o.castShadow=true;scene.add(o);return o}
// village road and houses
for(let i=0;i<4;i++){const x=i%2?-28:28,z=-32+i*20;box(18,12,14,x,6,z,mat(0x8a795f));box(20,1,16,x,12,z,mat(0x3d342b));for(let j=-5;j<=5;j+=5)box(.15,3,.12,x+j,7,z+7.05,mat(0x241e18));}
box(42,.08,7,0,.05,-4,mat(0x655c46)); box(38,.08,5,0,.06,10,mat(0x70654e));
// forge
box(12,7,9,-18,3.5,-2,mat(0x68584a)); box(13,1,10,-18,7.5,-2,mat(0x302820)); cylinder(.8,10,-23,5,-2,mat(0x24211d));
// props
for(let i=0;i<12;i++){const x=-12+(i%4)*7,z=-12+Math.floor(i/4)*14;cylinder(.18,2,x,1,z,mat(0x4c351f));}

const bilal=new THREE.Group(); scene.add(bilal);
const skin=mat(0x9b6a4d,.85),tunic=mat(0x5c4937,.95),hair=mat(0x241914,.9),boot=mat(0x2c2119,.9);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.72,1.8,6,10),tunic);torso.position.y=2.1;torso.castShadow=true;bilal.add(torso);
for(const sx of [-.62,.62]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.28,1.55,5,8),boot);leg.position.set(sx,.65,0);leg.castShadow=true;bilal.add(leg)}
for(const sx of [-1.05,1.05]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.22,1.35,5,8),tunic);arm.position.set(sx,2.05,0);arm.rotation.z=sx>0?-0.18:.18;arm.castShadow=true;bilal.add(arm)}
const head=new THREE.Mesh(new THREE.SphereGeometry(.72,20,14),skin);head.scale.set(.86,1.08,.88);head.position.y=3.72;head.castShadow=true;bilal.add(head);
const hairMesh=new THREE.Mesh(new THREE.SphereGeometry(.75,16,8,0,Math.PI*2,0,Math.PI*.58),hair);hairMesh.position.set(0,3.95,.02);hairMesh.scale.set(.9,.65,.9);bilal.add(hairMesh);
for(const sx of [-.22,.22]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.06,8,6),mat(0x30291d));eye.position.set(sx,3.78,.66);bilal.add(eye)}
const sword=new THREE.Mesh(new THREE.BoxGeometry(.09,1.9,.08),mat(0x77786f,.35));sword.position.set(.95,1.6,.15);sword.rotation.z=-.18;bilal.add(sword);

function npc(x,z,name,cloth=0x5d4c3e){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.55,1.55,5,8),mat(cloth));body.position.y=1.75;body.castShadow=true;g.add(body);const h=new THREE.Mesh(new THREE.SphereGeometry(.55,14,10),skin);h.position.y=3.05;h.castShadow=true;g.add(h);g.position.set(x,0,z);g.userData.name=name;scene.add(g);return g}
const veysel=npc(-13,-1,'Veysel Kalfa',0x6c6049); const kaya=npc(16,-8,'Kaya',0x423a31); const muhtar=npc(-5,-20,'Muhtar',0x756951);

let keys={},stamina=100,hp=100,money=84,objectivePhase=0,carryingKese=false,dialogueOpen=false,block=false;
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='e')interact();if(e.key.toLowerCase()==='q')observe();if(e.key.toLowerCase()==='m')openPanel('map');if(e.key.toLowerCase()==='i')openPanel('inv');if(e.key.toLowerCase()==='j')openPanel('rec');if(e.key==='Escape')closePanels();if(e.key===' ')bilal.position.y=bilal.position.y});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
let targetRot=0;

function prompt(text){const p=document.querySelector('#prompt');p.textContent=text;p.style.display='block'}function hidePrompt(){document.querySelector('#prompt').style.display='none'}
function toast(text){const t=document.querySelector('#toast');t.textContent=text;t.style.display='block';clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.style.display='none',2200)}
function speak(name,text,choices){const d=document.querySelector('#dialogue');d.style.display='block';d.innerHTML=`<b>${name}</b><br>${text}<div class="choices">${choices.map((c,i)=>`<button>${c}</button>`).join('')}</div>`;d.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{d.style.display='none';dialogueOpen=false;if(i===0)choice(name)});dialogueOpen=true}
function choice(name){if(name==='Veysel Kalfa'){toast('Antrenman tamamlandı · +itibar');objectivePhase=1;document.querySelector('#objective').textContent='Tavernanın arkasındaki evi ara';} if(name==='Kaya'){toast('Muhatırın sırrına ulaşıldı');objectivePhase=2;document.querySelector('#objective').textContent='Şehre git ve muhbir bul';} }

function interact(){if(dialogueOpen)return;const pos=bilal.position;for(const n of [veysel,kaya,muhtar])if(pos.distanceTo(n.position)<4){if(n===veysel)speak('Veysel Kalfa','“Gücünle vuruyorsun, o yüzden demir seni yoruyor. Çekiç düşerken işini yapsın, sen sadece yön ver.”',['Dersi dinle','Yürüyüp git']);if(n===kaya)speak('Kaya','“Söz verdin Muhtar. Toprak senin adına kalacaktı, karşılığında sessiz kalacaktın.”',['Kanıtları dinle','Yüzleşme']);if(n===muhtar)speak('Muhtar','“Köylü aç Kaya… ne verecek?”',['Uyar','Sessiz ol']);return}if(pos.x>35||pos.z>25){if(objectivePhase>=1){objectivePhase=3;document.querySelector('#objective').textContent='Mahzende Kaya’yı durdur';toast('Bölüm 3 · Büyük Şehir')}}else{carryingKese=true;objectivePhase=Math.max(objectivePhase,2);document.querySelector('#objective').textContent='Mühürlü keseyi Veysel’e götür';toast('Mühürlü kese alındı')}}
function observe(){if(stamina<12)return;stamina-=12;toast('Gözlem: iki nöbetçi · ılık iz · keskin koku')}
function attack(){if(stamina<15||dialogueOpen)return;stamina-=15;bilal.rotation.y+=.12;swordSwing=true;toast('Hafif vuruş'); setTimeout(()=>swordSwing=false,180)}
let swordSwing=false;

document.querySelector('#hit').onclick=attack;document.querySelector('#block').onpointerdown=()=>block=true;document.querySelector('#block').onpointerup=()=>block=false;document.querySelector('#interact').onclick=interact;document.querySelector('#observe').onclick=observe;

let panelHTML={};
window.openPanel=type=>{let p=document.querySelector('.panel')||document.createElement('div');p.className='panel';p.style.display='block';if(type==='map'){p.innerHTML=`<h2>KÜTÜK HARİTASI</h2><button class="close btn" onclick="document.querySelector('.panel').style.display='none'">×</button><div class="map"><canvas id="mapCanvas"></canvas><div class="mapmark" style="left:12%;top:70%">Köy</div><div class="mapmark" style="left:63%;top:30%">Surlu Şehir</div><div class="mapmark" style="left:74%;top:68%">Kale Mahzeni</div></div>`;setTimeout(drawMap,20)}else if(type==='inv'){p.innerHTML=`<h2>ENVANTER · 18.4 kg</h2><button class="close btn" onclick="document.querySelector('.panel').style.display='none'">×</button><div class="grid"><div class="slot">Üst<br>Yıpranmış tunik</div><div class="slot">Silah<br>Kısa çelik</div><div class="slot">Kalkan<br>Yıpranmış</div><div class="slot">Akçe<br>${money}</div><div class="slot">Bandaj ×3</div><div class="slot">Ekmeği ×1</div><div class="slot">Kunduz gagası</div><div class="slot">${carryingKese?'Mühürlü kese':'Boş kuşak'}</div></div>`}else{p.innerHTML=`<h2>BİLAL'İN KAYITLARI</h2><button class="close btn" onclick="document.querySelector('.panel').style.display='none'">×</button><div class="grid"><div class="slot">İtibar<br>Köy: Tanınan</div><div class="slot">Şüphe<br>Hafif suç: 1 gün</div><div class="slot">Kaya<br>Düşman</div><div class="slot">Muhtar<br>Gergin anlaşma</div><div class="slot">Amaç<br>${document.querySelector('#objective').textContent}</div><div class="slot">Buluntular<br>${carryingKese?'Mühürlü kese':'Henüz yok'}</div></div>`}if(!p.parentElement)document.body.appendChild(p)}
window.closePanels=()=>{document.querySelectorAll('.panel').forEach(p=>p.style.display='none')};
function drawMap(){const c=document.querySelector('#mapCanvas');if(!c)return;const ctx=c.getContext('2d');c.width=c.clientWidth;c.height=c.clientHeight;ctx.fillStyle='#252a22';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#81745b';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(c.width*.12,c.height*.7);ctx.bezierCurveTo(c.width*.35,c.height*.55,c.width*.5,c.height*.42,c.width*.63,c.height*.3);ctx.stroke();ctx.strokeStyle='#5a3d31';ctx.beginPath();ctx.moveTo(c.width*.63,c.height*.3);ctx.lineTo(c.width*.74,c.height*.68);ctx.stroke();}

let clock=new THREE.Clock();
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);let moving=false;let dx=0,dz=0;if(keys.w||keys.arrowup)dz-=1;if(keys.s||keys.arrowdown)dz+=1;if(keys.a||keys.arrowleft)dx-=1;if(keys.d||keys.arrowright)dx+=1;if(dx||dz){moving=true;const len=Math.hypot(dx,dz);dx/=len;dz/=len;const sprint=keys.shift&&stamina>5;const speed=sprint?10:6;if(sprint)stamina-=12*dt;bilal.position.x+=dx*speed*dt;bilal.position.z+=dz*speed*dt;targetRot=Math.atan2(dx,dz);bilal.rotation.y+=Math.atan2(Math.sin(targetRot-bilal.rotation.y),Math.cos(targetRot-bilal.rotation.y))*min(.15,1);}if(!moving&&!keys.shift)stamina=Math.min(100,stamina+9*dt);bilal.position.x=Math.max(-55,Math.min(55,bilal.position.x));bilal.position.z=Math.max(-55,Math.min(55,bilal.position.z));
 document.querySelector('#st').style.width=stamina+'%';
 let nearest=null,dist=99;for(const n of [veysel,kaya,muhtar]){const d=bilal.position.distanceTo(n.position);if(d<dist){dist=d;nearest=n}}if(dist<4.2)prompt('E · '+nearest.userData.name);else hidePrompt();
 const desired=new THREE.Vector3(bilal.position.x,bilal.position.y+7,bilal.position.z+11);camera.position.lerp(desired,.05);camera.lookAt(bilal.position.x,bilal.position.y+2,bilal.position.z);if(swordSwing)sword.rotation.z=-.18-Math.sin(clock.elapsedTime*35)*.8;
 renderer.render(scene,camera)}
function min(a,b){return a<b?a:b}animate();
