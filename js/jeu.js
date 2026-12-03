let GOAL=450,started=false,done=false,money=0,click=.5,auto=0,poseT=0,poseAmp=.5,msg='',msgT=0,lastNear=null;
let dogWalking=false,dogAcc=0,crossing=null,pdOpen=false,T=0,G=0,day=1,clkTxt='',hp=3,invuln=0,launch=null;
const keys={};
const fmt=n=>n.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});
document.getElementById('g').textContent=GOAL;
const spots={
garden:{k:'garden',x:-14,z:-6,t:"ACTION : cueillir de l'herbe 🌿"},
salon:{k:'salon',x:-14,z:7,t:'ACTION : aspirer la poussière 🧹'},
dog:{k:'dog',x:3,z:-14,t:'ACTION : promener le chien 🐕'},
mamie:{k:'mamie',x:-6,z:13.8,t:'ACTION : aider mamie à traverser 👵'},
shop:{k:'shop',x:16,z:-6,t:'🏪 Magasin : achète des améliorations'},
n0:{k:'nb',i:0,x:24,z:4,t:'ACTION : échanger des services avec Marcel 🧓'},
n1:{k:'nb',i:1,x:30,z:4,t:'ACTION : échanger des services avec Rita 😤'},
n2:{k:'nb',i:2,x:24,z:10,t:'ACTION : échanger des services avec Toto 😈'},
n3:{k:'nb',i:3,x:30,z:10,t:'ACTION : échanger des services avec Léa 😇'},
hosp:{k:'hosp',x:-2,z:-18.5,t:'🏥 Hôpital : amène-y les blessés'}};
const items=[
{n:'🧤 Gants de jardinage (+0,25 €/action)',p:8,f:()=>click+=.25},
{n:'🧴 Produits d\'entretien pro (+0,50 €/action)',p:20,f:()=>click+=.5},
{n:'🚲 Vélo d\'occasion (+1 €/action)',p:60,f:()=>click+=1},
{n:'🐕 Abonnement dog-sitting (+0,10 €/s)',p:40,f:()=>auto+=.1},
{n:'🤖 Aspirateur-robot (+0,30 €/s)',p:90,f:()=>auto+=.3},
{n:'📱 Petites annonces (+0,60 €/s)',p:180,f:()=>auto+=.6}];
const hint=document.getElementById('hint'),shop=document.getElementById('shop');
items.forEach(it=>{it.b=document.createElement('button');it.b.onclick=()=>{const n=near();if(money>=it.p&&n&&n.k==='shop'){money-=it.p;it.f();it.p=Math.ceil(it.p*1.4);burst(P.position.x,2.5,P.position.z,0x55efc4,24,6,1);speak(P,'Super achat !',2);upd()}};shop.appendChild(it.b)});

/* ---------- scène ---------- */
const wrap=document.getElementById('w');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x87ceeb);scene.fog=new THREE.Fog(0x87ceeb,40,95);
const cam=new THREE.PerspectiveCamera(55,1.4,.1,220);
const R=new THREE.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(window.devicePixelRatio||1,2));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;wrap.appendChild(R.domElement);
function size(){const w=wrap.clientWidth,h=Math.round(w*.72);R.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
const hemi=new THREE.HemisphereLight(0xbfe3ff,0x5d7a4a,.7);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff4e0,.9);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
{const c=sun.shadow.camera;c.left=-30;c.right=30;c.top=30;c.bottom=-30;c.near=1;c.far=120}
scene.add(sun);scene.add(sun.target);
const M=(c,r)=>new THREE.MeshStandardMaterial({color:c,roughness:r==null?.85:r,metalness:0});
const sh=m=>{m.castShadow=true;m.receiveShadow=true;return m};
function box(w,h,d,c,x,y,z,p){const m=sh(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M(c)));m.position.set(x,y,z);(p||scene).add(m);return m}
function noiseTex(base,n,rep,g0,g1){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,128,128);for(let i=0;i<n;i++){g.fillStyle='rgba('+(Math.random()*40|0)+','+(g0+Math.random()*g1|0)+','+(Math.random()*50|0)+',.35)';g.fillRect(Math.random()*128,Math.random()*128,2,3)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);return t}
function plane(w,d,c,x,y,z,tex){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),tex?new THREE.MeshStandardMaterial({map:tex,roughness:1}):M(c,.95));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m}
function label(text){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,0,256,64);g.fillStyle='#fff';g.font='bold 30px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,128,32);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c)}));s.scale.set(4.2,1.05,1);return s}
function tag(text,x,y,z){const l=label(text);l.position.set(x,y,z);scene.add(l);return l}
function limb(w,h,d,c,px,py,pz,parent,hand){const piv=new THREE.Group();piv.position.set(px,py,pz);const m=sh(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M(c)));m.position.y=-h/2;piv.add(m);if(hand){const hd=sh(new THREE.Mesh(new THREE.SphereGeometry(w*.6,10,8),M(hand,.6)));hd.position.y=-h;piv.add(hd)}parent.add(piv);return piv}
function human(o){const g=new THREE.Group(),skin=o.skin||0xf0c29a;
const torso=box(.95,1.15,.55,o.shirt,0,1.5,0,g);
const head=new THREE.Group();head.position.y=2.42;g.add(head);
head.add(sh(new THREE.Mesh(new THREE.SphereGeometry(.42,18,14),M(skin,.6))));
const hr=sh(new THREE.Mesh(new THREE.SphereGeometry(.45,18,14,0,Math.PI*2,0,Math.PI*.55),M(o.hair)));hr.position.set(0,.05,-.05);head.add(hr);
[-.15,.15].forEach(x=>{const e=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),new THREE.MeshBasicMaterial({color:0x111111}));e.position.set(x,.04,.39);head.add(e)});
const armL=limb(.25,.95,.25,o.shirt,-.62,2.0,0,g,skin),armR=limb(.25,.95,.25,o.shirt,.62,2.0,0,g,skin);
const legL=limb(.3,.95,.3,o.pants,-.24,.95,0,g),legR=limb(.3,.95,.3,o.pants,.24,.95,0,g);
[legL,legR].forEach(l=>{const s=sh(new THREE.Mesh(new THREE.BoxGeometry(.34,.16,.5),M(0x222222)));s.position.set(0,-.88,.08);l.add(s)});
if(o.dress){const d=sh(new THREE.Mesh(new THREE.ConeGeometry(.8,1.3,16),M(o.dress)));d.position.y=1.15;g.add(d)}
return{g,head,torso,armL,armR,legL,legR}}

/* sol, route, décor */
plane(150,150,0x5aa84f,0,0,0,noiseTex('#5aa84f',900,32,100,80));
plane(34,3,0xd9c9a3,0,.02,-6);
plane(9,8,0x3fae5a,-14,.03,-6,noiseTex('#3fae5a',500,3,110,70));
plane(9,6.5,0xe8a0bf,-14,.03,7);
box(5,1.2,1.6,0x7f8c8d,-14,.6,3.2);box(5,1.2,.4,0x6c7a7b,-14,1.5,2.6);box(.5,1,1.6,0x7f8c8d,-16.7,.9,3.2);box(.5,1,1.6,0x7f8c8d,-11.3,.9,3.2);
tag('🌿 Herbe',-14,4.5,-6);tag('🧹 Salon',-14,4.2,3.2);
plane(150,7,0x3d3d3d,0,.02,18);
plane(150,2.6,0xbdbdbd,0,.03,13.4);plane(150,2.6,0xbdbdbd,0,.03,22.6);
for(let i=-15;i<=15;i++)box(2.4,.02,.25,0xffffff,i*5,.05,18);
for(let i=0;i<6;i++)box(2.6,.02,.55,0xffffff,-6,.06,15.3+i*1.2);
const winMats=[],lampMats=[];
function house(x,z,w,d,h,wall,roofc){const g=new THREE.Group();box(w,h,d,wall,0,h/2,0,g);
const m0=Math.max(w,d),r=sh(new THREE.Mesh(new THREE.ConeGeometry(m0*.78,h*.6,4),M(roofc)));r.rotation.y=Math.PI/4;r.position.y=h+h*.3;r.scale.set(w/m0,1,d/m0);g.add(r);
[-1,1].forEach(s=>{const wm=new THREE.MeshStandardMaterial({color:0x9ad0ec,emissive:0xffcc66,emissiveIntensity:0,roughness:.3});winMats.push(wm);const wn=new THREE.Mesh(new THREE.BoxGeometry(1.3,1.3,.12),wm);wn.position.set(s*w*.28,h*.6,d/2+.05);g.add(wn)});
box(1.1,1.9,.14,0x6d4c41,0,.95,d/2+.07,g);g.position.set(x,0,z);scene.add(g)}
[[-32,-31,0xf5e6c8,0xb85c38],[-18,-32,0xe8d5b7,0x7f8c8d],[-4,-31,0xf0d9d0,0xa04030],[10,-32,0xdfe6c8,0x8e5b3a],[24,-31,0xe9dcc3,0x5d6d7e],[36,-30,0xf2e0cf,0xb85c38]].forEach(a=>house(a[0],a[1],8,7,4.5,a[2],a[3]));
function tree(x,z){const t=new THREE.Group();const tr=sh(new THREE.Mesh(new THREE.CylinderGeometry(.3,.45,2.2,8),M(0x6d4c41)));tr.position.y=1.1;t.add(tr);[[0,3.2,1.9],[0,4.6,1.4],[0,5.7,.9]].forEach(a=>{const f=sh(new THREE.Mesh(new THREE.ConeGeometry(a[2],2.2,9),M(0x2e7d4f)));f.position.y=a[1];t.add(f)});t.position.set(x,0,z);scene.add(t);return t}
const trees=[[-20,-10],[-20,-2],[-8,-11],[10,-22],[-10,-22],[22,-18],[-26,8],[34,-14],[-4,6],[28,-4],[6,6],[-30,-6],[-34,10],[36,10]].map(a=>tree(a[0],a[1]));
/* clôture autour de la pelouse */
for(let i=0;i<12;i++){box(.15,1,.15,0xf5f5f5,-18.5+i*.84,.5,-10.5);box(.15,1,.15,0xf5f5f5,-18.5+i*.84,.5,-1.5)}
box(10,.12,.08,0xf5f5f5,-14,.7,-10.5);box(10,.12,.08,0xf5f5f5,-14,.7,-1.5);
/* fleurs */
const flowers=[];
for(let i=0,n=0;n<45&&i<400;i++){const x=(Math.random()-.5)*80,z=-26+Math.random()*50;
 if((z>11&&z<25)||(x>19&&x<35&&z>0&&z<14)||(x>-19&&x<-9&&z>-11&&z<10)||Math.abs(z+6)<2&&Math.abs(x)<18)continue;
 n++;const f=new THREE.Group();const st=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.5,5),M(0x2e7d32));st.position.y=.25;f.add(st);
 const hd=new THREE.Mesh(new THREE.SphereGeometry(.14,8,6),M([0xff6b81,0xffd23f,0xffffff,0xa29bfe,0xff9f43][n%5],.6));hd.position.y=.55;f.add(hd);f.position.set(x,0,z);scene.add(f);flowers.push(f)}
/* lampadaires */
[-24,-8,8,24].forEach(x=>{const g=new THREE.Group();box(.18,4.4,.18,0x37474f,0,2.2,0,g);const lm=new THREE.MeshStandardMaterial({color:0xfff3c4,emissive:0xffe08a,emissiveIntensity:0});lampMats.push(lm);const l=new THREE.Mesh(new THREE.SphereGeometry(.35,10,8),lm);l.position.y=4.5;g.add(l);g.position.set(x,0,12.6);scene.add(g)});
/* nuages */
const clouds=[];for(let i=0;i<7;i++){const g=new THREE.Group();for(let j=0;j<4;j++){const s=new THREE.Mesh(new THREE.SphereGeometry(2.2+Math.random()*1.5,10,8),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.88,fog:false}));s.position.set(j*2.6,Math.random()*.8,Math.random()*1.5);s.scale.y=.6;g.add(s)}g.position.set(-70+i*24,32+Math.random()*8,-35+Math.random()*50);scene.add(g);clouds.push(g)}
/* chien */
const dog=new THREE.Group();
box(1.5,.75,.65,0xb5651d,0,1.0,0,dog);
const dHead=new THREE.Group();dHead.position.set(.95,1.3,0);dog.add(dHead);
box(.6,.58,.58,0xc77b30,0,0,0,dHead);box(.3,.25,.4,0x8d5524,.42,-.12,0,dHead);box(.1,.1,.12,0x111111,.6,-.02,0,dHead);box(.14,.4,.2,0x6d3f10,-.05,.38,.25,dHead);box(.14,.4,.2,0x6d3f10,-.05,.38,-.25,dHead);
const dTail=new THREE.Group();dTail.position.set(-.78,1.2,0);dog.add(dTail);box(.6,.12,.12,0xb5651d,-.3,.12,0,dTail);
const dLegs=[[.55,.25],[.55,-.25],[-.55,.25],[-.55,-.25]].map(a=>limb(.2,.65,.2,0x8b4513,a[0],.65,a[1],dog));
dog.position.set(3,0,-14);scene.add(dog);
box(2.4,1.6,2.2,0x8d6e63,6.5,.8,-15);{const kr=sh(new THREE.Mesh(new THREE.ConeGeometry(2,1,4),M(0xc0392b)));kr.rotation.y=Math.PI/4;kr.position.set(6.5,2.1,-15);scene.add(kr)}
tag('🐕 Chien',3,4,-14);
const leashGeo=new THREE.BufferGeometry();leashGeo.setFromPoints([new THREE.Vector3(),new THREE.Vector3()]);
const leash=new THREE.Line(leashGeo,new THREE.LineBasicMaterial({color:0xe74c3c}));leash.visible=false;leash.frustumCulled=false;scene.add(leash);
/* magasin */
{const s=new THREE.Group();box(6,4,5,0xf4a261,0,2,0,s);
const roof=sh(new THREE.Mesh(new THREE.ConeGeometry(4.9,2.2,4),M(0xc0392b)));roof.rotation.y=Math.PI/4;roof.position.y=5.1;s.add(roof);
box(1.4,2.4,.2,0x5d4037,0,1.2,2.55,s);box(1.4,1.2,.2,0x74b9ff,-2,2.4,2.55,s);box(1.4,1.2,.2,0x74b9ff,2,2.4,2.55,s);box(5,.3,1.2,0x2980b9,0,3.6,3,s);
s.position.set(18.5,0,-6);s.rotation.y=-Math.PI/2;scene.add(s)}
tag('🏪 Magasin',18.5,7.2,-6);
/* mamie */
const MH=human({shirt:0xb39ddb,pants:0x7e57c2,hair:0xeeeeee,dress:0x9575cd});const mamie=MH.g;mamie.scale.setScalar(.92);
{const bun=sh(new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),M(0xeeeeee)));bun.position.set(0,.4,-.25);MH.head.add(bun);
const cane=sh(new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,1.5,8),M(0x6d4c41)));cane.position.set(0,-.6,.15);MH.armR.add(cane)}
mamie.position.set(-6,0,13.8);scene.add(mamie);
const mTag=tag('👵 Mamie',-6,3.7,13.8);
/* voitures */
function car(c){const g=new THREE.Group();box(3.2,.8,1.5,c,0,.75,0,g);box(1.7,.7,1.3,0xb0bec5,-.2,1.45,0,g);
const hl=new THREE.MeshStandardMaterial({color:0xffffee,emissive:0xffee99,emissiveIntensity:.5});[-.5,.5].forEach(z=>{const l=new THREE.Mesh(new THREE.BoxGeometry(.1,.2,.3),hl);l.position.set(1.62,.8,z);g.add(l)});
const wheels=[];[[-1,.78],[1,.78],[-1,-.78],[1,-.78]].forEach(a=>{const p=new THREE.Group();p.position.set(a[0],.38,a[1]);const w=sh(new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.25,14),M(0x1a1a1a)));w.rotation.x=Math.PI/2;p.add(w);g.add(p);wheels.push(p)});
scene.add(g);return{g,wheels}}
const cars=[[0xe74c3c,-30,16.4,1],[0x3498db,25,19.6,-1],[0xf1c40f,18,16.4,1],[0x2ecc71,-12,19.6,-1]].map(a=>{const o=car(a[0]);o.x=a[1];o.z=a[2];o.d=a[3];o.sp=9;o.honk=0;o.g.position.set(o.x,0,o.z);o.g.rotation.y=o.d>0?0:Math.PI;return o});
/* place des voisins */
plane(14,12,0xcfd8dc,27,.025,7);
tag('🤝 Voisins',27,5.2,2.2);
[[27,1.8],[27,12.2]].forEach(a=>{box(3,.15,.8,0x8d6e63,a[0],.55,a[1]);box(3,.8,.12,0x8d6e63,a[0],1,a[1]+(a[1]<7?-.35:.35));box(.15,.5,.6,0x37474f,a[0]-1.2,.25,a[1]);box(.15,.5,.6,0x37474f,a[0]+1.2,.25,a[1])});
const nbs=[
{x:24,z:4,o:{shirt:0x16a085,pants:0x5d4e37,hair:0xcfd8dc},tag:'🧓 Marcel'},
{x:30,z:4,o:{shirt:0xc0392b,pants:0x2c3e50,hair:0x3e2723},tag:'😤 Rita'},
{x:24,z:10,o:{shirt:0x212121,pants:0x37474f,hair:0x111111},tag:'😈 Toto'},
{x:30,z:10,o:{shirt:0xf39c12,pants:0xf39c12,hair:0xd4a017,dress:0xf6c453},tag:'😇 Léa'}];
nbs.forEach(n=>{n.h=human(n.o);n.h.g.position.set(n.x,0,n.z);scene.add(n.h.g);tag(n.tag,n.x,4,n.z);n.mood=null});
/* accessoires pour des personnages plus stylés */
function cap(h,c){const t=sh(new THREE.Mesh(new THREE.SphereGeometry(.47,16,10,0,Math.PI*2,0,Math.PI*.5),M(c)));t.position.y=.1;h.add(t);box(.5,.06,.42,c,0,.12,.5,h)}
function glasses(h,c){[-.17,.17].forEach(x=>{const r=new THREE.Mesh(new THREE.TorusGeometry(.1,.025,6,12),new THREE.MeshBasicMaterial({color:c}));r.position.set(x,.06,.41);h.add(r)});box(.1,.025,.025,c,0,.07,.41,h)}
function ponytail(h,c){const s=sh(new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),M(c)));s.position.set(0,.05,-.5);h.add(s);const t=sh(new THREE.Mesh(new THREE.ConeGeometry(.14,.6,8),M(c)));t.position.set(0,-.3,-.52);t.rotation.x=Math.PI;h.add(t)}
{const hd=nbs.map(n=>n.h.head);
glasses(hd[0],0x333333);const be=sh(new THREE.Mesh(new THREE.SphereGeometry(.4,12,8),M(0x8e2b2b)));be.scale.y=.4;be.position.set(.08,.42,0);hd[0].add(be);box(.3,.06,.06,0xcfd8dc,0,-.12,.41,hd[0]);
ponytail(hd[1],0x3e2723);box(1.05,.2,.7,0x27ae60,0,2.1,0,nbs[1].h.g);
const hood=sh(new THREE.Mesh(new THREE.SphereGeometry(.5,12,10),M(0x212121)));hood.position.set(0,.02,-.14);hd[2].add(hood);box(.55,.12,.05,0x111111,0,.06,.42,hd[2]);
[-.5,.5].forEach(x=>{const p=sh(new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),M(0xd4a017)));p.position.set(x,-.05,-.1);hd[3].add(p)});box(.2,.1,.08,0xe74c3c,0,.46,.1,hd[3]);
glasses(MH.head,0x888888)}
/* joueur */
const PH=human({shirt:0x3498db,pants:0x34495e,hair:0x4e342e});const P=PH.g;P.rotation.order='YXZ';
box(.7,.95,.3,0xe74c3c,0,1.55,-.45,P);
cap(PH.head,0xe74c3c);box(1.05,.2,.7,0xf1c40f,0,2.1,0,P);
const scarfT=limb(.2,1,.07,0xf1c40f,.3,2.05,-.35,P);
const vac=new THREE.Group();box(.7,.45,1,0xc0392b,0,.35,0,vac);box(.1,1.1,.1,0x333333,0,.9,-.4,vac);box(.5,.12,.9,0x2d3436,0,.08,.9,vac);vac.position.set(0,0,1.3);vac.visible=false;P.add(vac);
P.position.set(0,0,0);scene.add(P);
const ring=new THREE.Mesh(new THREE.RingGeometry(3,3.5,40),new THREE.MeshBasicMaterial({color:0xffd23f,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.09;ring.visible=false;scene.add(ring);

/* herbe et poussière */
function mkTuft(){const g=new THREE.Group();for(let i=0;i<6;i++){const c=sh(new THREE.Mesh(new THREE.ConeGeometry(.07,.9,5),M(i%2?0x1e8449:0x27ae60)));c.position.set((Math.random()-.5)*.5,.45,(Math.random()-.5)*.5);c.rotation.z=(Math.random()-.5)*.4;g.add(c)}return g}
function mkDust(){const g=new THREE.Group();const s=sh(new THREE.Mesh(new THREE.SphereGeometry(.5,10,8),M(0x8e8e8e,1)));s.scale.y=.5;s.position.y=.25;g.add(s);const s2=sh(new THREE.Mesh(new THREE.SphereGeometry(.28,8,6),M(0xaaaaaa,1)));s2.position.set(.35,.15,.1);g.add(s2);return g}
function mkList(n,cx,cz,cols,dx,dz,mk,kind){const a=[];for(let i=0;i<n;i++){const m=mk();const x=cx+((i%cols)-(cols-1)/2)*dx,z=cz+(Math.floor(i/cols)-.5)*dz;m.position.set(x,0,z);scene.add(m);a.push({m,x,z,s:'idle',t:0,rt:0,kind})}return a}
const tufts=mkList(8,-14,-6,4,2.2,3.4,mkTuft,'garden');
const dusts=mkList(6,-14,7,3,2.6,2.6,mkDust,'salon');
const allItems=tufts.concat(dusts);
function nearestItem(list){let b=null,d=4.6;list.forEach(it=>{if(it.s!=='idle')return;const q=Math.hypot(it.x-P.position.x,it.z-P.position.z);if(q<d){d=q;b=it}});return b}

/* pièces */
let coins=[];
function coin(){const c=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,.1,16),new THREE.MeshStandardMaterial({color:0xffd23f,emissive:0x886600,transparent:true}));c.rotation.x=Math.PI/2;c.position.set(P.position.x+(Math.random()-.5),3,P.position.z+(Math.random()-.5));scene.add(c);coins.push({m:c,v:3+Math.random()*2,a:1})}
function say(t){msg=t;msgT=2.2}

/* effets : vent, particules, nuit */
let nightF=0,camShake=0,wind=.5,dustT=0;
const leavesN=140,lPos=new Float32Array(leavesN*3),lRnd=[];
for(let i=0;i<leavesN;i++){lPos[i*3]=(Math.random()-.5)*90;lPos[i*3+1]=.5+Math.random()*8;lPos[i*3+2]=-30+Math.random()*65;lRnd.push(.6+Math.random()*.8)}
const lGeo=new THREE.BufferGeometry();lGeo.setAttribute('position',new THREE.BufferAttribute(lPos,3));
const leaves=new THREE.Points(lGeo,new THREE.PointsMaterial({color:0xb6e36a,size:.5,transparent:true,opacity:.9,depthWrite:false}));leaves.frustumCulled=false;scene.add(leaves);
const starN=260,sPos=new Float32Array(starN*3);
for(let i=0;i<starN;i++){const th=Math.random()*Math.PI*2,ph=Math.random()*Math.PI*.45;sPos[i*3]=Math.cos(th)*Math.sin(ph)*160;sPos[i*3+1]=Math.cos(ph)*160;sPos[i*3+2]=Math.sin(th)*Math.sin(ph)*160}
const sGeo=new THREE.BufferGeometry();sGeo.setAttribute('position',new THREE.BufferAttribute(sPos,3));
const stars=new THREE.Points(sGeo,new THREE.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));stars.frustumCulled=false;scene.add(stars);
const ffN=40,ffPos=new Float32Array(ffN*3),ffB=new Float32Array(ffN*3);
for(let i=0;i<ffN;i++){ffB[i*3]=(Math.random()-.5)*60;ffB[i*3+2]=-22+Math.random()*34}
const ffGeo=new THREE.BufferGeometry();ffGeo.setAttribute('position',new THREE.BufferAttribute(ffPos,3));
const fireflies=new THREE.Points(ffGeo,new THREE.PointsMaterial({color:0xfff176,size:.6,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));fireflies.frustumCulled=false;scene.add(fireflies);
const sunD=new THREE.Mesh(new THREE.SphereGeometry(5,16,12),new THREE.MeshBasicMaterial({color:0xfff2b0,fog:false}));scene.add(sunD);
const moonD=new THREE.Mesh(new THREE.SphereGeometry(3.5,16,12),new THREE.MeshBasicMaterial({color:0xe8eeff,fog:false}));scene.add(moonD);
const birds=[];for(let i=0;i<4;i++){const g=new THREE.Group(),wl=new THREE.Group(),wr=new THREE.Group();const m=new THREE.MeshBasicMaterial({color:0x333333});const a=new THREE.Mesh(new THREE.BoxGeometry(.9,.05,.3),m);a.position.x=-.45;wl.add(a);const b=new THREE.Mesh(new THREE.BoxGeometry(.9,.05,.3),m);b.position.x=.45;wr.add(b);g.add(wl);g.add(wr);g.add(new THREE.Mesh(new THREE.BoxGeometry(.3,.12,.5),m));scene.add(g);birds.push({g,wl,wr,r:22+i*5,a:i*1.6,sp:.25+i*.04,y:15+i*2})}
const FXN=500,fxPos=new Float32Array(FXN*3),fxCol=new Float32Array(FXN*3);let fx=[];
for(let i=0;i<FXN;i++)fxPos[i*3+1]=-100;
const fxGeo=new THREE.BufferGeometry();fxGeo.setAttribute('position',new THREE.BufferAttribute(fxPos,3));fxGeo.setAttribute('color',new THREE.BufferAttribute(fxCol,3));
const fxPts=new THREE.Points(fxGeo,new THREE.PointsMaterial({size:.45,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));fxPts.frustumCulled=false;scene.add(fxPts);
function burst(x,y,z,col,n,spd,life,g){const c=new THREE.Color(col);for(let i=0;i<n;i++)fx.push({p:[x,y,z],v:[(Math.random()-.5)*spd,Math.random()*spd*.8+.5,(Math.random()-.5)*spd],l:life*(.6+Math.random()*.4),m:life,c,g:g==null?6:g});if(fx.length>FXN)fx=fx.slice(fx.length-FXN)}
function updFx(dt){fx=fx.filter(q=>q.l>0);fx.forEach((q,i)=>{q.l-=dt;q.v[1]-=q.g*dt;q.p[0]+=q.v[0]*dt;q.p[1]+=q.v[1]*dt;q.p[2]+=q.v[2]*dt;if(q.p[1]<.05){q.p[1]=.05;q.v[1]*=-.3}const a=Math.max(0,q.l/q.m);fxPos[i*3]=q.p[0];fxPos[i*3+1]=q.p[1];fxPos[i*3+2]=q.p[2];fxCol[i*3]=q.c.r*a;fxCol[i*3+1]=q.c.g*a;fxCol[i*3+2]=q.c.b*a});for(let i=fx.length;i<FXN;i++)fxPos[i*3+1]=-100;fxGeo.attributes.position.needsUpdate=true;fxGeo.attributes.color.needsUpdate=true}
const floats=[];
function floatText(t,x,y,z,col){const cv=document.createElement('canvas');cv.width=256;cv.height=96;const g=cv.getContext('2d');g.font='bold 56px sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=8;g.strokeStyle='rgba(0,0,0,.65)';g.strokeText(t,128,48);g.fillStyle=col||'#ffd23f';g.fillText(t,128,48);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthTest:false}));s.renderOrder=11;s.scale.set(3.2,1.2,1);s.position.set(x,y,z);scene.add(s);floats.push({s,t:1.3})}
function updFloats(dt){for(let i=floats.length-1;i>=0;i--){const f=floats[i];f.t-=dt;f.s.position.y+=dt*1.8;f.s.material.opacity=Math.min(1,f.t/.5);if(f.t<=0){scene.remove(f.s);f.s.material.map.dispose();floats.splice(i,1)}}}
function updNature(dt,mv){
wind=Math.max(0,Math.min(1,.45+.35*Math.sin(T*.37)+.25*Math.sin(T*1.3+1)));
for(let i=0;i<leavesN;i++){lPos[i*3]+=(2+wind*10)*lRnd[i]*dt;lPos[i*3+1]+=Math.sin(T*2+i)*dt*.9-dt*.25;lPos[i*3+2]+=Math.sin(T*1.3+i*.7)*dt*1.4;if(lPos[i*3]>46){lPos[i*3]=-46;lPos[i*3+2]=-30+Math.random()*65}if(lPos[i*3+1]<.3)lPos[i*3+1]=7+Math.random()*3}
lGeo.attributes.position.needsUpdate=true;
trees.forEach((t,i)=>{t.rotation.z=Math.sin(T*1.1+i)*.012*(.4+wind*1.6);t.rotation.x=Math.sin(T*.9+i*2)*.01*(.4+wind*1.6)});
flowers.forEach((f,i)=>{f.rotation.z=Math.sin(T*2.2+i)*.1*(.4+wind*1.5)});
scarfT.rotation.x=.25+wind*.8+(mv?.5:0)+Math.sin(T*8)*.12*(wind+.3);
birds.forEach(b=>{b.a+=b.sp*dt;b.g.position.set(Math.cos(b.a)*b.r,b.y+Math.sin(b.a*2)*1.5,-6+Math.sin(b.a)*b.r*.7);b.g.rotation.y=-b.a+Math.PI;const f=Math.sin(T*9+b.a*5)*.6;b.wl.rotation.z=f;b.wr.rotation.z=-f});
stars.material.opacity=nightF;fireflies.material.opacity=nightF;
for(let i=0;i<ffN;i++){ffPos[i*3]=ffB[i*3]+Math.sin(T*.7+i)*1.5;ffPos[i*3+1]=1+Math.abs(Math.sin(T*.9+i*1.3))*2.5;ffPos[i*3+2]=ffB[i*3+2]+Math.cos(T*.6+i)*1.5}
ffGeo.attributes.position.needsUpdate=true;
if(mv){dustT-=dt;if(dustT<=0){dustT=.1;burst(P.position.x,.15,P.position.z,0x6b5d45,2,1.6,.5,1)}}
updFx(dt);updFloats(dt);
if(camShake>0){camShake-=dt*1.6;cam.position.x+=(Math.random()-.5)*camShake*1.5;cam.position.y+=(Math.random()-.5)*camShake*1.5}}
/* tâches réalistes : arracher l'herbe, passer l'aspirateur */
let task=null,basketFill=0;
{const bm=new THREE.Mesh(new THREE.CylinderGeometry(.95,.7,.9,14,1,true),new THREE.MeshStandardMaterial({color:0x8d6e63,roughness:.9,side:THREE.DoubleSide}));bm.position.set(-19.8,.45,-6);bm.castShadow=true;scene.add(bm)}
const bFill=new THREE.Mesh(new THREE.SphereGeometry(.8,10,8),M(0x27ae60));bFill.position.set(-19.8,.4,-6);bFill.scale.set(1,.01,1);scene.add(bFill);
tufts.forEach(it=>{const p=new THREE.Mesh(new THREE.CircleGeometry(.6,12),M(0x6d4c41,1));p.rotation.x=-Math.PI/2;p.position.set(it.x,.045,it.z);p.visible=false;scene.add(p);it.patch=p});
function startTask(kind,it){const dx=P.position.x-it.x,dz=P.position.z-it.z,l=Math.hypot(dx,dz)||1,D=kind==='grass'?2.2:2.3;task={kind,it,ph:'walk',t:0,tx:it.x+dx/l*D,tz:it.z+dz/l*D,s:0};it.s='busy'}
function finishTask(){const it=task.it;it.m.visible=false;it.m.scale.setScalar(1);it.s='gone';it.rt=25;money+=click;coin();
 if(task.kind==='grass'){basketFill=(basketFill+1)%9;bFill.scale.y=Math.max(.01,basketFill/8);burst(-19.8,1.2,-6,0x7bed9f,14,4,.8)}else burst(it.x,.6,it.z,0xcfd8dc,14,4,.8);
 floatText('+'+fmt(click)+' €',P.position.x,3.8,P.position.z,'#ffd23f');P.rotation.x=0;vac.position.z=1.3;task=null;upd()}
function updTask(dt){if(!task)return;const it=task.it;task.t+=dt;
const fxd=Math.sin(P.rotation.y),fzd=Math.cos(P.rotation.y);
if(task.ph==='walk'){const dx=task.tx-P.position.x,dz=task.tz-P.position.z,d=Math.hypot(dx,dz);
 if(d>.15){const s=Math.min(d,6*dt);P.position.x+=dx/d*s;P.position.z+=dz/d*s;P.rotation.y=angTo(P.rotation.y,Math.atan2(dx,dz),dt*12);walkAnim(PH,Math.sin(T*14)*.7);P.position.y=Math.abs(Math.sin(T*14))*.1}
 else{task.ph=task.kind==='grass'?'crouch':'vac';task.t=0}
 return}
P.rotation.y=angTo(P.rotation.y,Math.atan2(it.x-P.position.x,it.z-P.position.z),dt*12);
if(task.kind==='grass'){
 if(task.ph==='crouch'){const k=Math.min(1,task.t/.4);P.rotation.x=k;PH.armR.rotation.x=-1.9*k;PH.armL.rotation.x=-1.2*k;if(k>=1){task.ph='pull';task.t=0}}
 else if(task.ph==='pull'){const k=Math.min(1,task.t/.5);P.rotation.x=1-.15*k;PH.armR.rotation.x=-1.9+.5*k;PH.armL.rotation.x=-1.2;it.m.position.set(it.x,k*.9,it.z);it.m.rotation.z=Math.sin(task.t*60)*.15*(1-k);if(k>=1){burst(it.x,.3,it.z,0x6d4c41,18,5,.7);it.patch.visible=true;task.ph='carry';task.t=0}}
 else if(task.ph==='carry'){const k=Math.min(1,task.t/.35);P.rotation.x=.85*(1-k);PH.armR.rotation.x=-1.4;it.m.rotation.z=0;it.m.position.set(it.x+(P.position.x+fxd*.7-it.x)*k,.9+.4*k,it.z+(P.position.z+fzd*.7-it.z)*k);if(k>=1){task.ph='toss';task.t=0;task.bx=it.m.position.x;task.bz=it.m.position.z}}
 else{const k=Math.min(1,task.t/.6),bx=-19.8,bz=-6;P.rotation.y=angTo(P.rotation.y,Math.atan2(bx-P.position.x,bz-P.position.z),dt*10);PH.armR.rotation.x=-2.3*(1-Math.abs(k-.3));it.m.position.set(task.bx+(bx-task.bx)*k,1.3+Math.sin(k*Math.PI)*2.2-.4*k,task.bz+(bz-task.bz)*k);it.m.scale.setScalar(Math.max(.25,1-k*.6));if(k>=1)finishTask()}
}else{
 const osc=Math.sin(task.t*9)*.55;vac.visible=true;vac.position.z=1.3+osc;vac.rotation.z=Math.sin(T*55)*.02;
 PH.armL.rotation.x=PH.armR.rotation.x=-1+Math.sin(task.t*9)*.15;
 const k=Math.min(1,task.t/1.4);it.m.scale.setScalar(Math.max(.05,1-k*.95));
 task.s-=dt;if(task.s<=0){task.s=.04;const nx=P.position.x+fxd*(2.2+osc),nz=P.position.z+fzd*(2.2+osc);const x0=it.x+(Math.random()-.5)*.8,z0=it.z+(Math.random()-.5)*.8;fx.push({p:[x0,.3,z0],v:[(nx-x0)*3,1.2,(nz-z0)*3],l:.33,m:.33,c:new THREE.Color(0xcfd8dc),g:0})}
 if(k>=1)finishTask()}}
/* hôpital et accident de mamie */
let mState='idle',mLaunch=null,mCool=0;
{const g=new THREE.Group();box(10,5,6,0xf5f5f5,0,2.5,0,g);box(10.4,.4,6.4,0xbdc3c7,0,5.2,0,g);box(1.8,2.6,.2,0x74b9ff,0,1.3,3.05,g);box(.9,1.4,.12,0xe0f7fa,-3,2.6,3.05,g);box(.9,1.4,.12,0xe0f7fa,3,2.6,3.05,g);box(2.2,.6,.1,0xe74c3c,0,4,3.08,g);box(.6,2.2,.1,0xe74c3c,0,4,3.08,g);g.position.set(-2,0,-24);scene.add(g)}
tag('🏥 Hôpital',-2,6.8,-24);
let drive=null,gateO=0;const walls=[];
function wall(x0,x1,z0,z1,gate){walls.push({x0,x1,z0,z1,gate});return box(x1-x0,gate?1.3:1.5,z1-z0,gate?0xc0392b:0xecf0f1,(x0+x1)/2,gate?.65:.75,(z0+z1)/2)}
function wallHit(x,z,r,veh){for(const w of walls){if(w.gate&&veh)continue;if(x>w.x0-r&&x<w.x1+r&&z>w.z0-r&&z<w.z1+r)return true}return false}
wall(-9.2,-5,-19.8,-19.4);wall(1,5.7,-19.8,-19.4);const gateM=wall(-5,1,-19.8,-19.4,true);
wall(-9.2,-8.8,-27.6,-19.4);wall(5.3,5.7,-24.4,-19.4);wall(-9.2,5.7,-27.6,-27.2);
tag('🚶 Petit passage',7.8,2.4,-26);
let pk=null,inH=false,carrying=-1;
function clampX(x){if(pk)return x;if(inV)return Math.max(386,Math.min(504,x));if(inT)return Math.max(297,Math.min(303,x));if(inH)return Math.max(188,Math.min(212,x));return Math.max(-36,Math.min(36,x))}
function clampZ(z){if(pk)return z;if(inV)return Math.max(-69,Math.min(-52.3,z));if(inT)return Math.max(-63,Math.min(-57.2,z));if(inH)return Math.max(-68,Math.min(-52.3,z));return Math.max(-28,Math.min(26,z))}
function tp(x,y,z){P.position.set(x,y,z);cam.position.set(x,11,z+13)}
/* trappe et parcours */
box(2.4,.15,2.4,0x5d4037,-12.5,.08,-25.5);box(2.1,.18,.12,0x3e2723,-12.5,.1,-25.5);box(.5,.12,.18,0xffd23f,-12.5,.2,-25.1);tag('🕳️ Trappe',-12.5,3.2,-25.5);
spots.trap={k:'trap',x:-12.5,z:-25.5,t:'🕳️ ACTION : descendre par la trappe (parcours)'};
const BX=100,BZ=-60,PKD=[[0,0,5,5,0],[6.5,0,3,3,0],[12.5,-1.5,3,3,.6],[18.5,-3,3,3,1.2],[24.5,-3,3,3,.6],[30,-1,3,3,0],[35.5,1.5,3,3,.6],[41,4,3,3,1.2],[46.5,5,3,3,.6],[52.5,5,6,6,0]];
const pkPl=PKD.map((a,i)=>{const p={x:BX,z:BZ-a[0],w:a[2],d:a[3],y:a[4]};box(p.w,.6,p.d,i===PKD.length-1?0x2ecc71:[0xe17055,0x6c5ce7,0x00b894,0xfdcb6e][i%4],p.x,p.y-.3,p.z);return p});
tag('🏃 Parcours',BX,3.5,BZ);tag('🏥 Arrivée',BX,3.5,BZ-52.5);
let ex=false,talk={},cellN=0,cs=0,ct=0,cf=0,inT=false,cellFree=false,bilI=0;
function exitJail(){document.getElementById('jail').style.display='none';done=false;ex=true;talk={};P.visible=true;P.rotation.set(0,0,0);tp(0,0,8);PH.head.children[1].material.color.set(0xbfc5c9);say(`Tu es libre… mais personne ne te reconnaît. Essaie de parler à quelqu'un.`)}
function stranger(n){const isM=n.k==='mamie',key=isM?'mamie':'nb'+n.i,tgt=isM?mamie:nbs[n.i].h.g,c=talk[key]=(talk[key]||0)+1;
 const L=isM?[`Je ne vous connais pas, monsieur… Je préfère traverser seule.`,`Laissez-moi, monsieur ! Je ne vous connais pas !`,`Au secours ! J'appelle la police !`]:[`Désolé, je ne vous connais pas, monsieur.`,`Je vous l'ai dit : vous êtes un inconnu pour moi. Laissez-moi tranquille.`,`Ça suffit ! J'appelle la police !`];
 speak(tgt,L[Math.min(c,3)-1],3,isM?3.4:3.6);
 if(c>=3){ex=false;done=true;for(const k in keys)keys[k]=0;say('🚔 La police arrive…');setTimeout(cellStart,2200)}}
const CM={s:[`😴 Tu dors sur le lit en fer… Zzz…`,`😴 Tu dors encore. Les jours se ressemblent.`,`😴 Tu rêves de ta vie d'avant… mais personne ne s'en souvient.`],t:[`🚽 Tu vas aux toilettes. Il n'y a pas grand-chose d'autre à faire.`,`🚽 Encore les toilettes. La porte grince.`,`🚽 Toilettes… puis retour sur le lit.`],f:[`🍽️ Tu manges la soupe de la prison. Sans goût.`,`🍽️ Du pain dur et de la soupe, encore.`,`🍽️ Un repas de plus. Tu comptes les jours.`]};
function cellStart(){cellN=0;cs=ct=cf=0;cellFree=false;inT=false;document.getElementById('cell').style.display='flex';cellShow(`Tu es dans ta cellule. Tu ne peux faire que trois choses : dormir, aller aux toilettes, manger. Fais chaque chose 3 fois pour être libéré.`)}
function cellDo(k){if(k==='t'){enterToilet();return}const a=CM[k];cellN++;if(k==='s')cs++;else cf++;cellShow(a[((k==='s'?cs:cf)-1)%a.length]);checkFree()}
function checkFree(){if(cs>=3&&ct>=3&&cf>=3&&!cellFree){cellFree=true;setTimeout(billion,1800)}}
plane(8,8,0xdfe6e9,300,.02,-60);
box(8.4,3,.3,0xb2bec3,300,1.5,-64);box(.3,3,8,0xb2bec3,296,1.5,-60);box(.3,3,8,0xb2bec3,304,1.5,-60);
box(1,.6,1.2,0xffffff,300,.3,-62.8);box(.9,.9,.3,0xffffff,300,.9,-63.4);box(.8,.08,.9,0xdfe6e9,300,.64,-62.7);box(1.2,.9,.6,0xffffff,297.6,.45,-63.5);box(1.6,2.4,.15,0x8d6e63,300,1.2,-56.2);
tag('🚽 Toilettes',300,3.8,-62.5);tag('🚪 Cellule',300,3.4,-56.2);
spots.toi={k:'toi',x:300,z:-61.2,t:'🚽 ACTION : utiliser les toilettes'};
spots.door={k:'door',x:300,z:-57.6,t:'🚪 ACTION : retourner dans la cellule'};
function enterToilet(){document.getElementById('cell').style.display='none';inT=true;done=false;for(const k in keys)keys[k]=0;tp(300,0,-58.6);P.rotation.set(0,Math.PI,0);say('🚽 Tu peux te déplacer ici. ACTION près des toilettes pour les utiliser, près de la porte pour revenir.')}
function useToilet(){ct++;cellN++;speak(P,'Ouf… 🚽',2,3.6);floatText('🚽 '+ct+'/3',P.position.x,4,P.position.z,'#74b9ff');burst(300,1,-62.5,0x74b9ff,16,5,.8);say('🚽 Toilettes utilisées ('+ct+'/3).');checkFree()}
function leaveToilet(){inT=false;done=true;for(const k in keys)keys[k]=0;document.getElementById('cell').style.display='flex';cellShow('Tu es de retour dans ta cellule.')}
const BIL=[[`🔓`,`Tu as dormi, mangé et utilisé les toilettes 3 fois chacun : tu es libéré pour bonne conduite !`],[`💰`,`À la sortie, un avocat t'annonce que ta brillante idée a rapporté une fortune : tu deviens milliardaire ! 1 000 000 000 €`],[`🏡`,`Tu retrouves mamie près du passage piéton. Tu lui achètes une magnifique villa avec jardin, ascenseur et passage piéton privé.`],[`👵`,`« Mais… c'est toi, mon petit ! Je t'ai reconnu à ta gentillesse. Merci ! »`],[`💡`,`La confiance se perd vite et se regagne lentement… mais un geste généreux peut tout changer.`]];
function bilShow(){const j=document.getElementById('jail'),s=BIL[bilI],last=bilI===BIL.length-1;j.innerHTML=`<div style="font-size:72px">${s[0]}</div><div>${s[1]}</div><button onclick="${last?'enterVilla()':'bilI++;bilShow()'}">${last?'🏡 Visiter la villa ▶':'Suite ▶'}</button>${last?'<button style="background:#555" onclick="location.reload()">🔁 Rejouer</button>':''}`}
/* villa de mamie */
let inV=false,sl=null,vTalk=0,rich=false;
function vwall(x0,x1,z0,z1,h){walls.push({x0,x1,z0,z1});return box(x1-x0,h,z1-z0,0xfdf2e9,(x0+x1)/2,h/2,(z0+z1)/2)}
function vdiv(x){vwall(x-.2,x+.2,-70,-62,6);vwall(x-.2,x+.2,-58,-50,6);box(.45,1,4,0xd7ccc8,x,.5,-60).visible=false}
plane(30,20,0xf5e6c8,400,.02,-60);plane(8,5,0xc0392b,406,.03,-58);
box(30,6,.4,0xfdf2e9,400,3,-70);box(.4,6,20,0xfdf2e9,385,3,-60);vdiv(415);
box(3,2.5,.12,0x9ad0ec,404,3.2,-69.75);box(3,2.5,.12,0x9ad0ec,410,3.2,-69.75);
box(4,.8,1.4,0x6c5ce7,409,.4,-62);box(4,1.2,.4,0x5b4bd6,409,1,-62.8);box(1.6,.7,1.6,0x8d6e63,406,.35,-58);
for(let i=0;i<8;i++)box(2.4,(i+1)*.5,.75,0xe17055,391,(i+1)*.25,-58-i*.75);
box(3,.3,3,0xfdcb6e,391,3.85,-65.5);
box(9.77,.3,2.4,0x00b894,397,2.1,-65.5).rotation.z=-.4;
[-1.3,1.3].forEach(dz=>box(9.77,.5,.15,0x00796b,397,2.4,-65.5+dz).rotation.z=-.4);
tag('🏡 Villa de mamie',400,7,-66);
/* cuisine */
plane(20,20,0xf1f2f6,425,.02,-60);box(20,6,.4,0xfdf2e9,425,3,-70);box(12,1.2,1.6,0x95a5a6,425,.6,-69);box(1.6,3,1.4,0xecf0f1,418.5,1.5,-68.8);box(4,.9,2.4,0x8d6e63,426,.45,-60);box(.8,.4,.8,0xff9ff3,426,1.1,-60);box(.2,.2,.2,0xe74c3c,426,1.4,-60);tag('🍳 Cuisine',425,6.2,-66);
/* chambre */
plane(20,20,0xe8d5f5,445,.02,-60);box(20,6,.4,0xfdf2e9,445,3,-70);box(4,.8,5,0xffffff,445,.4,-66.5);box(4.1,.3,3.2,0xff7675,445,.9,-65.5);box(4.4,2,.3,0x6d4c41,445,1.2,-69);box(3,4,1,0x8d6e63,451,2,-69.2);tag('🛏️ Chambre',445,6.2,-66);
/* piscine */
plane(30,20,0xdfe6e9,470,.02,-60);box(30,6,.4,0xfdf2e9,470,3,-70);plane(18,8,0x29b6f6,470,.06,-62);box(18.8,.25,.3,0xffffff,470,.12,-66.1);box(18.8,.25,.3,0xffffff,470,.12,-57.9);box(.3,.25,8.4,0xffffff,460.7,.12,-62);box(.3,.25,8.4,0xffffff,479.3,.12,-62);box(1.2,.4,3,0xfdcb6e,464,.3,-54);box(1.2,.4,3,0xfdcb6e,476,.3,-54);tree(483,-68);tag('🏊 Piscine',470,6.2,-66);
/* salle de jeux */
plane(20,20,0x2d3436,495,.02,-60);box(20,6,.4,0x3b3b4f,495,3,-70);box(8,3.5,.2,0x1e272e,495,3.5,-69.7);box(7.4,3,.2,0x74b9ff,495,3.5,-69.6);[490,495,500].forEach((x,i)=>box(1.6,3,1.2,[0xe74c3c,0x3498db,0xf1c40f][i],x,1.5,-66));box(2,.8,2,0xa29bfe,492,.4,-60);box(2,.8,2,0xff9ff3,498,.4,-60);tag('🎮 Salle de jeux',495,6.2,-64);
vdiv(435);vdiv(455);vdiv(485);vwall(504.8,505.2,-70,-50,6);
spots.cook={k:'cook',x:425,z:-58,t:'🍰 ACTION : goûter le gâteau de mamie'};spots.bedr={k:'bedr',x:445,z:-62,t:'😴 ACTION : faire une sieste'};spots.pool={k:'pool',x:470,z:-56,t:'🏊 ACTION : plonger dans la piscine !'};spots.arc={k:'arc',x:495,z:-58,t:'🎮 ACTION : jouer à la console'};
const vgate=new THREE.Group();vgate.visible=false;scene.add(vgate);box(.8,5,.8,0xffd23f,26,2.5,-20,vgate);box(.8,5,.8,0xffd23f,34,2.5,-20,vgate);box(8.8,.8,.8,0xffd23f,30,5.2,-20,vgate);box(7,2.4,.2,0x6c5ce7,30,1.2,-20,vgate);
const vtag=tag('🏡 Villa de mamie',30,7.4,-20);vtag.visible=false;
spots.villaIn={k:'villaIn',x:-999,z:-18,t:'🏡 ACTION : entrer dans la villa de mamie'};
function villaFun(k){const px=P.position.x,pz=P.position.z;
 if(k==='cook'){speak(P,'Miam, délicieux ! 😋',2.5,3.6);floatText('😋',px,4,pz,'#ffd23f');burst(426,1.5,-60,0xff9ff3,16,5,.8)}
 else if(k==='bedr'){speak(P,'Zzz… quelle bonne sieste 😴',3,3.6);floatText('💤',px,4,pz,'#a29bfe')}
 else if(k==='pool'){speak(P,'Plouf !!',2,3.6);floatText('💦',px,4,pz,'#74b9ff');burst(px,.5,pz-3,0x74b9ff,40,8,1,6);burst(px,.5,pz-3,0xffffff,20,6,.8,6)}
 else{const L=['J\'ai battu mamie à la console !','Game over… encore une partie !','Niveau 99 atteint !'];speak(P,L[(Math.random()*3)|0],2.5,3.6);floatText('🎮',px,4,pz,'#55efc4')}}
[400,425,445,470,495].forEach(x=>{spots['vx'+x]={k:'vexit',x,z:-53.2,t:'🚪 ACTION : sortir de la villa'};box(3,.1,1.4,0xffd23f,x,.06,-52.8);tag('🚪 Sortie',x,3.2,-52.8)});
function leaveVilla(){inV=false;sl=null;done=false;for(const k in keys)keys[k]=0;tp(30,0,-16);P.rotation.set(0,0,0);say('🚪 Tu es dehors, milliardaire ! Retourne à la villa quand tu veux.')}tag('🛝 Toboggan',391,7,-65.5);
spots.slide={k:'slide',x:391,z:-56,t:'🛝 ACTION : monter et glisser sur le toboggan !'};
spots.vexit={k:'vexit',x:400,z:-53,t:'🚪 ACTION : sortir de la villa'};
function enterVilla(){document.getElementById('jail').style.display='none';inV=true;rich=true;vgate.visible=true;vtag.visible=true;spots.villaIn.x=30;done=false;for(const k in keys)keys[k]=0;mState='villa';mamie.visible=true;mamie.position.set(408,0,-58);mamie.rotation.set(0,-Math.PI/2,0);P.visible=true;P.rotation.set(0,0,0);tp(400,0,-56);say('🏡 Bienvenue dans ta villa ! ACTION près du toboggan pour glisser.');speak(mamie,'Quelle magnifique villa, mon petit !',3.5,3.4)}
function villaTalk(){const L=['Tu veux faire un tour de toboggan ? Moi, je préfère mon thé 🍵','Merci, tu as bon cœur.','Allez, glisse, mon petit, je te regarde !','Quelle belle maison, vraiment !'];speak(mamie,L[vTalk++%L.length],3,3.4)}
function startSlide(){if(sl)return;sl={t:0};done=true;for(const k in keys)keys[k]=0}
function updVilla(dt){if(!sl)return;sl.t+=dt;const t=sl.t;
 if(t<1.6){const k=t/1.6;P.position.set(391,k*4.2,-57-8.5*k);P.rotation.y=Math.PI;PH.legL.rotation.x=Math.sin(T*14)*.7;PH.legR.rotation.x=-Math.sin(T*14)*.7}
 else if(t<3.1){const k=(t-1.6)/1.5,e=k*k*.5+k*.5;P.position.set(392.5+9*e,4.3-4*e,-65.5);P.rotation.y=Math.PI/2;PH.armL.rotation.x=PH.armR.rotation.x=-2.5;if(!sl.w){sl.w=1;speak(P,'Wiiiiii !!',2,3.6)}}
 else{sl=null;P.position.set(402,0,-65.5);done=false;burst(402,.5,-65.5,0xffd23f,24,7,.9)}}
function billion(){inT=false;done=true;document.getElementById('cell').style.display='none';money=1e9;upd();bilI=0;document.getElementById('jail').style.display='flex';bilShow()}
function cellShow(t){document.getElementById('cell').innerHTML=`<div style="font-size:64px">🛏️🔒</div><div>Cellule — jour ${1+Math.floor(cellN/3)}</div><div style="min-height:70px">${t}</div><div style="font-size:16px">😴 ${cs}/3 · 🚽 ${ct}/3 · 🍽️ ${cf}/3</div><div class="row"><button onclick="cellDo('s')">😴 Faire dodo</button><button onclick="cellDo('t')">🚽 Toilettes</button><button onclick="cellDo('f')">🍽️ Manger</button></div>`+(cellN>=9?`<button style="background:#555" onclick="location.reload()">🔁 Rejouer</button>`:'')}
let jailI=0;
const JAIL=[[`🚨`,`Tu tombes… et la police arrive ! Tu es arrêté pour être entré dans l'hôpital par la trappe sans autorisation.`],[`⛓️`,`En prison, tu retrouves tous tes potes : Marcel 🧓, Rita 😤, Toto 😈 et Léa 😇. Chacun raconte sa bêtise.`],[`⏳`,`20 ans plus tard, tu sors, les cheveux gris. Tu cherches Marcel : « Désolé, on se connaît ? »`],[`👵`,`Tu retrouves mamie près du passage piéton. « Bonjour monsieur, vous voulez bien m'aider à traverser ? » Même elle ne te reconnaît pas.`],[`💡`,`Une seule erreur peut coûter très cher, et la confiance se perd vite. Réfléchis avant d'agir !`]];
function jailShow(){const j=document.getElementById('jail'),s=JAIL[jailI],last=jailI===JAIL.length-1;j.innerHTML=`<div style="font-size:72px">${s[0]}</div><div>${s[1]}</div><button onclick="${last?'exitJail()':'jailI++;jailShow()'}">${last?'Sortir de prison ▶':'Suite ▶'}</button>${last?'<button style="background:#555" onclick="location.reload()">Rejouer</button>':''}`}
function jailStart(){done=true;for(const k in keys)keys[k]=0;jailI=0;document.getElementById('jail').style.display='flex';jailShow()}
function enterPk(){if(mState==='carried'){say('Pose mamie d\'abord : va l\'amener à l\'hôpital en voiture !');return}pk={pl:pkPl,y:0,vy:0,on:true,cur:null};tp(BX,0,BZ);say('🏃 Avance ⬆️ / recule ⬇️, saute avec ACTION ! ⚠️ Une seule chute et c\'est la prison ! Atteins la plateforme verte.');burst(BX,1,BZ,0xffd23f,20,6,.8)}
function pkJump(){if(pk&&pk.on){pk.vy=10;pk.on=false;burst(P.position.x,.2,P.position.z,0xffffff,8,3,.5,1)}}
function updPk(dt){if(!pk)return;const py=pk.y;pk.vy-=26*dt;pk.y+=pk.vy*dt;pk.on=false;
 for(const p of pk.pl){if(Math.abs(P.position.x-p.x)<p.w/2+.3&&Math.abs(P.position.z-p.z)<p.d/2+.3&&pk.vy<=0&&py>=p.y-.15&&pk.y<=p.y){pk.y=p.y;pk.vy=0;pk.on=true;pk.cur=p;break}}
 P.position.y=Math.max(pk.y,-20);
 if(!pk.on){PH.armL.rotation.x=PH.armR.rotation.x=-2.4;PH.legL.rotation.x=.5;PH.legR.rotation.x=-.5}
 if(pk.y<-12){pk=null;P.position.set(0,0,0);jailStart()}
 else if(pk.on&&pk.cur===pk.pl[pk.pl.length-1])enterHosp()}
/* intérieur de l'hôpital */
plane(26,18,0xeaf6ff,200,.02,-60);
box(26,4,.4,0xdfe9f3,200,2,-69);box(.4,4,18,0xdfe9f3,187,2,-60);box(.4,4,18,0xdfe9f3,213,2,-60);
box(.6,2,.1,0xe74c3c,200,3,-68.7);box(2,.6,.1,0xe74c3c,200,3,-68.7);
[196.5,200,203.5].forEach(x=>{box(2.2,.7,3.4,0xffffff,x,.4,-66.5);box(2.2,.2,2.2,0x74b9ff,x,.82,-65.9);box(2.2,.5,.2,0xbdc3c7,x,1,-68)});
[194,206].forEach(x=>box(3,.5,1,0x8d6e63,x,.25,-54));
tag('🛏️ Chambres',200,5,-66);tag('🚪 Sortie',200,3.5,-52.5);
spots.care={k:'care',x:-999,z:-63.5,t:'ACTION : installer le patient sur un lit 🛏️ (+20 €)'};
spots.exitH={k:'exitH',x:200,z:-52.8,t:'🚪 ACTION : sortir de l\'hôpital'};
const pats=[0,1,2].map(i=>{const h=human({shirt:[0xf39c12,0x1abc9c,0xe84393][i],pants:0x636e72,hair:[0x2d3436,0xb2bec3,0x6d4c41][i]});box(.9,.2,.9,0xffffff,0,.14,0,h.head);const x=196.5+i*3.5,z=-56;h.g.position.set(x,0,z);scene.add(h.g);spots['pat'+i]={k:'pat',i,x,z,t:'ACTION : prendre le patient 🤕 par le bras'};return{h,st:'wait',x,z,t:0}});
function enterHosp(){pk=null;inH=true;tp(200,0,-57);P.rotation.y=0;say('🏥 Bienvenue ! Prends un patient (ACTION) et installe-le sur un lit : +20 € chacun');burst(200,2,-57,0x55efc4,30,8,1)}
function leaveHosp(){inH=false;if(carrying>=0){const p=pats[carrying];p.st='wait';p.h.g.position.set(p.x,0,p.z);carrying=-1}tp(-2,0,-17.2);P.rotation.y=Math.PI;say('Tu es ressorti de l\'hôpital.')}
function pickPat(i){if(carrying>=0){say('Un patient à la fois !');return}carrying=i;pats[i].st='follow';speak(pats[i].h.g,'Aïe… merci !',2.5,3.6);say('Emmène-le jusqu\'aux lits 🛏️')}
function carePat(){if(carrying<0)return;const p=pats[carrying],bx=196.5+carrying*3.5;p.st='bed';p.t=0;p.h.g.position.set(bx,.75,-66.4);p.h.g.rotation.set(-Math.PI/2,0,0);carrying=-1;money+=20;floatText('+20 €',P.position.x,4,P.position.z,'#55efc4');burst(bx,1.5,-66,0x55efc4,24,6,1);speak(p.h.g,'Je me sens mieux !',2.5,2.2);upd()}
function updHosp(dt){pats.forEach((p,i)=>{const g=p.h.g,sp=spots['pat'+i];
 if(p.st==='wait'){sp.x=p.x;sp.z=p.z;g.rotation.y=angTo(g.rotation.y,0,dt*3);walkAnim(p.h,0)}
 else{sp.x=-999;
  if(p.st==='follow'){const tx=P.position.x-Math.sin(P.rotation.y)*1.8,tz=P.position.z-Math.cos(P.rotation.y)*1.8,dx=tx-g.position.x,dz=tz-g.position.z;g.position.x+=dx*Math.min(1,dt*5);g.position.z+=dz*Math.min(1,dt*5);g.rotation.y=angTo(g.rotation.y,Math.atan2(P.position.x-g.position.x,P.position.z-g.position.z),dt*8);walkAnim(p.h,Math.hypot(dx,dz)>.15?Math.sin(T*12)*.5:0)}
  else{p.t+=dt;if(p.t>18){p.st='wait';g.rotation.set(0,0,0);g.position.set(p.x,0,p.z)}}}});
 spots.care.x=carrying>=0?200:-999}
const arrows=[],arrowM=new THREE.MeshStandardMaterial({color:0xffd23f,emissive:0xffaa00,emissiveIntensity:.9,roughness:.5});
for(let i=0;i<24;i++){const g=new THREE.Group(),cn=new THREE.Mesh(new THREE.ConeGeometry(.8,2,3),arrowM);cn.rotation.x=Math.PI/2;g.add(cn);g.scale.y=.3;g.visible=false;scene.add(g);arrows.push(g)}
function boardCar(c){drive={c,v:c.sp};c.driven=true;c.honk=0;c.hit=false;invuln=0;dogWalking=false;mamie.visible=false;c.g.rotation.y=c.d>0?0:Math.PI;speak(c.g,'Montez vite !',2.2,2.4);burst(c.x,1.4,c.z,0xffffff,24,8,.7,3);camShake=.4;say(`🚗 Tu conduis ! Suis les flèches jaunes jusqu'à l'hôpital (ACTION = sortir)`)}
function exitCar(arrived){const c=drive.c;c.driven=false;drive=null;P.visible=true;P.rotation.x=0;
 c.z=c.d>0?16.4:19.6;c.x=c.d>0?-48:48;c.sp=9;c.g.position.set(c.x,0,c.z);c.g.rotation.y=c.d>0?0:Math.PI;
 if(arrived){P.position.set(-2,0,-17.2);P.rotation.y=Math.PI}}
function driveStep(dt){const c=drive.c;let dx=(keys.right?1:0)-(keys.left?1:0),dz=(keys.down?1:0)-(keys.up?1:0);
 if(dx||dz){const l=Math.hypot(dx,dz);dx/=l;dz/=l;drive.v+=(15-drive.v)*Math.min(1,dt*3);c.g.rotation.y=angTo(c.g.rotation.y,Math.atan2(-dz,dx),dt*8)}else drive.v+=(0-drive.v)*Math.min(1,dt*4);
 const fx=Math.cos(c.g.rotation.y),fz=-Math.sin(c.g.rotation.y),nx=c.x+fx*drive.v*dt,nz=c.z+fz*drive.v*dt;
 if(!wallHit(nx,c.z,1.1,true))c.x=Math.max(-36,Math.min(36,nx));else drive.v*=.5;
 if(!wallHit(c.x,nz,1.1,true))c.z=Math.max(-28,Math.min(26,nz));else drive.v*=.5;
 c.g.position.set(c.x,0,c.z);c.sp=drive.v;P.position.set(c.x,0,c.z);
 if(mState==='carried'&&c.z<-19.7&&Math.abs(c.x+2)<3.2){hospAct();exitCar(true)}}
function updDrive(dt){
 if(drive)P.visible=false;
 gateO+=((drive?-1.5:0)-gateO)*Math.min(1,dt*5);gateM.position.y=.65+gateO;
 if(!drive){arrows.forEach(a=>a.visible=false);return}
 const c=drive.c,pts=[[c.x,c.z]];if(c.z>-15)pts.push([-2,-14]);pts.push([-2,-22]);
 let s=2.5+(T*4)%3.5,seg=0,acc=0,i=0;
 while(i<arrows.length&&seg<pts.length-1){const a=pts[seg],b=pts[seg+1],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
  while(s<acc+L&&i<arrows.length){const k=(s-acc)/L,ar=arrows[i++];ar.visible=true;ar.position.set(a[0]+(b[0]-a[0])*k,.35,a[1]+(b[1]-a[1])*k);ar.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);s+=3.5}
  acc+=L;seg++}
 for(;i<arrows.length;i++)arrows[i].visible=false}
function aimCar(dir){const lane=cars.filter(c=>c.d===dir);let best=lane[0];lane.forEach(c=>{if(Math.abs(c.x-mamie.position.x)>Math.abs(best.x-mamie.position.x))best=c});best.x=mamie.position.x-best.d*26;best.sp=24;best.hit=true;best.g.position.x=best.x}
function mamieHit(c){crossing=null;mState='down';c.hit=false;invuln=Math.max(invuln,1.5);
 mLaunch={t:0,dur:.9,x0:mamie.position.x,z0:mamie.position.z,x1:mamie.position.x+c.d*6,z1:mamie.position.z<18?14.8:21.2};
 burst(mamie.position.x,1.5,mamie.position.z,0xffffff,50,12,.9,4);camShake=.9;speak(mamie,'Aaaah !!',2,3.4);speak(c.g,'Oups !',2.5,2.4);
 say(`Mamie a été renversée ! Va l'aider (ACTION près d'elle) 🆘`)}
function pickMamie(){mState='carried';dogWalking=false;speak(P,'Je te porte, mamie !',2.5);speak(mamie,`Vite, à l'hôpital…`,3,2.2);say(`🚗 Fonce sur une voiture de la route pour monter dedans et emmener mamie à l'hôpital !`)}
function hospAct(){if(mState==='carried'&&!drive){say('🔒 La grille est fermée à pied ! Arrête une voiture en fonçant dessus, puis suis les flèches 🟡');return}if(mState==='carried'){mState='gone';mamie.visible=false;mCool=30;money+=100;for(let i=0;i<8;i++)burst(P.position.x+(Math.random()-.5)*8,3+Math.random()*4,P.position.z+(Math.random()-.5)*4,[0xffd23f,0xff6b81,0x74b9ff,0x55efc4][i%4],40,9,1.6,3);floatText('+100 €',P.position.x,4.2,P.position.z,'#55efc4');say('Mamie est soignée ! Tu gagnes 100 € 🏥');speak(P,'Courage mamie !',2.5);upd()}else say('🏥 Amène ici les blessés !')}
function updMamie(dt){
 if(mLaunch){mLaunch.t+=dt;const k=Math.min(1,mLaunch.t/mLaunch.dur);mamie.position.x=mLaunch.x0+(mLaunch.x1-mLaunch.x0)*k;mamie.position.z=mLaunch.z0+(mLaunch.z1-mLaunch.z0)*k;mamie.position.y=Math.sin(k*Math.PI)*3.5+.45*k;mamie.rotation.x=-k*Math.PI/2;if(k>=1){mLaunch=null;speak(mamie,`Aïe… ma hanche…`,3,2.2)}}
 else if(mState==='down'){mamie.position.y=.45;mamie.rotation.x=-Math.PI/2}
 else if(mState==='carried'){mamie.visible=!drive;const fxm=Math.sin(P.rotation.y),fzm=Math.cos(P.rotation.y);mamie.position.set(P.position.x+fxm*.9,P.position.y+1.5,P.position.z+fzm*.9);mamie.rotation.x=-Math.PI/2;mamie.rotation.y=P.rotation.y+Math.PI/2;PH.armL.rotation.x=PH.armR.rotation.x=-1.4}
 else if(mState==='gone'){mCool-=dt;if(mCool<=0){mamie.visible=true;mamie.position.set(-6,0,13.8);mamie.rotation.set(0,0,0);mState='idle';speak(mamie,`Bonjour mon petit ! Tu m'aides à traverser ?`,3.5,3.4)}}
 spots.mamie.t=mState==='down'?'ACTION : porter mamie dans tes bras 🆘':'ACTION : aider mamie à traverser 👵';
 spots.hosp.t=mState==='carried'?`🔒 Grille fermée à pied : prends une voiture 🚗`:'🏥 Hôpital : amène-y les blessés';
 if(mState==='carried'||mState==='gone'||mState==='crossing')spots.mamie.x=-999;
 mTag.visible=mState!=='gone';
 if(crossing&&!mLaunch){for(const c of cars){if(c.hit&&Math.abs(c.x-mamie.position.x)<2.2&&Math.abs(c.z-mamie.position.z)<1.5){mamieHit(c);break}}}}
/* bulles de dialogue */
const bubbles=[];
function makeBubble(text){const cv=document.createElement('canvas');const g=cv.getContext('2d');const W=460,fs=32,lh=40,pad=18;g.font='bold '+fs+'px sans-serif';
 const words=text.split(' ');const lines=[];let cur='';words.forEach(w=>{const t=cur?cur+' '+w:w;if(g.measureText(t).width>W-2*pad&&cur){lines.push(cur);cur=w}else cur=t});lines.push(cur);
 const bw=Math.min(W,Math.max(...lines.map(l=>g.measureText(l).width))+2*pad),bh=lines.length*lh+pad*1.4,tail=26;
 cv.width=Math.ceil(bw+8);cv.height=Math.ceil(bh+tail+8);
 const c=cv.getContext('2d');c.font='bold '+fs+'px sans-serif';c.fillStyle='#fff';c.strokeStyle='#333';c.lineWidth=4;
 const x=4,y=4,r=18;
 c.beginPath();c.moveTo(x+r,y);c.lineTo(x+bw-r,y);c.quadraticCurveTo(x+bw,y,x+bw,y+r);c.lineTo(x+bw,y+bh-r);c.quadraticCurveTo(x+bw,y+bh,x+bw-r,y+bh);c.lineTo(x+bw/2+14,y+bh);c.lineTo(x+bw/2,y+bh+tail);c.lineTo(x+bw/2-14,y+bh);c.lineTo(x+r,y+bh);c.quadraticCurveTo(x,y+bh,x,y+bh-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();c.fill();c.stroke();
 c.fillStyle='#222';c.textAlign='center';c.textBaseline='middle';lines.forEach((l,i)=>c.fillText(l,x+bw/2,y+pad*.7+lh*i+lh/2));
 const spr=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthTest:false}));spr.renderOrder=10;spr.center.set(.5,0);spr.scale.set(cv.width/75,cv.height/75,1);return spr}
function speak(tgt,text,secs,off){for(let i=bubbles.length-1;i>=0;i--)if(bubbles[i].tgt===tgt){scene.remove(bubbles[i].spr);bubbles[i].spr.material.map.dispose();bubbles.splice(i,1)}
 const spr=makeBubble(text);scene.add(spr);bubbles.push({spr,tgt,off:off||3.6,t:secs||3})}
function updBubbles(dt){for(let i=bubbles.length-1;i>=0;i--){const b=bubbles[i];b.t-=dt;b.spr.position.set(b.tgt.position.x,b.tgt.position.y+b.off,b.tgt.position.z);b.spr.material.opacity=Math.min(1,b.t/.4);if(b.t<=0){scene.remove(b.spr);b.spr.material.map.dispose();bubbles.splice(i,1)}}}
/* dégâts des voitures */
function hitPlayer(c){hp--;const lost=Math.min(money,2);money-=lost;invuln=3;c.sp=Math.min(18,c.sp+5);dogWalking=false;
 launch={t:0,dur:1.1,x0:P.position.x,z0:P.position.z,x1:Math.max(-35,Math.min(35,P.position.x+c.d*9)),z1:P.position.z<18?12.4:23.6};
 speak(P,'Aïe !!',2.2);burst(P.position.x,1.5,P.position.z,0xffffff,60,12,.9,4);burst(P.position.x,1.5,P.position.z,0xff7675,30,10,.8,4);camShake=.9;if(lost>0)floatText('−'+fmt(lost)+' €',P.position.x,4,P.position.z,'#ff7675');speak(c.g,'Poussez-vous !',2.5,2.4);
 if(hp<=0){const l2=Math.min(money,10);money-=l2;hp=3;launch=null;P.rotation.x=0;P.position.set(0,0,0);say(`Tu es allé chez le médecin : −${fmt(l2)} €. Fais attention aux voitures !`)}
 else say(`🚗 Aïe ! Une voiture t'a renversé : −1 ❤️ et −${fmt(lost)} €. Regarde bien avant de traverser !`);
 upd()}
/* ---------- jeu ---------- */
function near(){let b=null,d=4.5;for(const k in spots){const s=spots[k];const q=Math.hypot(s.x-P.position.x,s.z-P.position.z);if(q<d){d=q;b=s}}return b}
function upd(){
const n=near(),inShop=n&&n.k==='shop';
document.getElementById('m').textContent=fmt(money);
document.getElementById('c').textContent=fmt(click);
document.getElementById('s').textContent=fmt(auto);
document.getElementById('hp').textContent='❤️'.repeat(Math.max(0,hp))+'🖤'.repeat(Math.max(0,3-hp));
document.getElementById('fill').style.width=Math.min(100,money/GOAL*100)+'%';
items.forEach(it=>{it.b.textContent=it.n+' — '+fmt(it.p)+' €';it.b.disabled=!(inShop&&money>=it.p)});
if(money>=GOAL&&!done&&!inV&&!rich){done=true;for(let i=0;i<8;i++)burst(P.position.x+(Math.random()-.5)*10,5+Math.random()*5,P.position.z+(Math.random()-.5)*6,[0xffd23f,0xff6b81,0x74b9ff,0x55efc4][i%4],45,9,1.8,3);document.getElementById('win').style.display='flex'}}
function hintText(){
if(msgT>0)return msg;
if(task)return task.kind==='grass'?`🌿 Tu arraches l'herbe…`:`🧹 Tu passes l'aspirateur…`;
if(pk)return `🏃 Cours avec les boutons et saute avec ACTION pour rejoindre l'hôpital !`;
if(drive)return `🚗 Conduis avec les boutons et suis les flèches jaunes jusqu'à l'hôpital 🏥 · ACTION = sortir`;
if(mState==='carried')return `🚗 Fonce sur une voiture de la route pour emmener mamie !`;
if(crossing)return '👵 Tu aides mamie à traverser…';
if(dogWalking)return '🐕 Promenade : marche avec le chien ! ACTION pour terminer';
const n=near();return n?n.t:'Marche vers 🌿, 🧹, 🐕, 👵, 🤝 ou 🏪'}
function collect(list,amp,lab){
const it=nearestItem(list);
if(!it){say(lab);return}
dogWalking=false;startTask(list===tufts?'grass':'dust',it);return;floatText('+'+fmt(click)+' €',P.position.x,3.8,P.position.z,'#ffd23f');upd()}
function act(){
if(done||!started||crossing||pdOpen||task)return;
if(drive){exitCar(false);return}
if(pk){pkJump();return}
if(dogWalking){dogWalking=false;speak(dog,'Wouf !',2,2.6);say('Promenade terminée ! Bravo 🐕');return}
const n=near();if(!n)return;
if(ex&&(n.k==='nb'||n.k==='mamie')){stranger(n);return}
if(n.k==='mamie'&&mState==='villa'){villaTalk();return}
if(n.k==='garden')collect(tufts,.6,"Plus d'herbe à cueillir… ça repousse !");
else if(n.k==='salon')collect(dusts,.25,'Tout est propre… la poussière revient !');
else if(n.k==='dog'){dogWalking=true;dogAcc=0;speak(dog,'Wouf wouf !',2,2.6);say("C'est parti ! Marche pour gagner de l'argent")}
else if(n.k==='nb')openPD(n.i);
else if(n.k==='hosp'){hospAct()}
else if(n.k==='trap'){enterPk()}
else if(n.k==='toi'){useToilet()}
else if(n.k==='slide'){startSlide()}
else if(n.k==='vexit'){leaveVilla()}
else if(n.k==='villaIn'){enterVilla()}
else if(n.k==='cook'||n.k==='bedr'||n.k==='pool'||n.k==='arc'){villaFun(n.k)}
else if(n.k==='door'){leaveToilet()}
else if(n.k==='pat'){pickPat(n.i)}
else if(n.k==='care'){carePat()}
else if(n.k==='exitH'){leaveHosp()}
else if(n.k==='mamie'&&mState==='down'){pickMamie()}
else if(n.k==='mamie'&&mState==='idle'){
 if(cars.some(c=>Math.abs(c.x-mamie.position.x)<12)){speak(mamie,'Attends, ça roule trop vite !',2.5,3.4);say('Attends que la route soit libre ! 🚗');return}
 const to=mamie.position.z<18?22.2:13.8;crossing={to,dir:to>mamie.position.z?1:-1};mState='crossing';aimCar(crossing.dir);speak(mamie,'Allons-y doucement, mon petit.',2.5,3.4);}
}
document.getElementById('act').addEventListener('pointerdown',e=>{e.preventDefault();act()});
document.querySelectorAll('#pad button').forEach(b=>{
const k=b.dataset.k;
b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=1});
['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>keys[k]=0))});
const MAP={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',z:'up',w:'up',s:'down',q:'left',a:'left',d:'right'};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const m=MAP[e.key];if(pdOpen&&(m||e.key==='Escape')){pdLeave();e.preventDefault();return}if(m){keys[m]=1;e.preventDefault()}if(e.key===' '||e.key==='Enter'){e.preventDefault();act()}});
/* PC ou téléphone : sur PC les messages disent ESPACE au lieu de ACTION */
let onPC=matchMedia('(hover:hover) and (pointer:fine)').matches;
addEventListener('keydown',()=>{onPC=true});
addEventListener('pointerdown',e=>{if(e.pointerType==='touch')onPC=false});
addEventListener('keyup',e=>{const m=MAP[e.key];if(m)keys[m]=0});
setInterval(()=>{if(auto&&!done&&started){money+=auto/5;upd()}},200);

/* ---------- jour et nuit ---------- */
const cDay=new THREE.Color(0x87ceeb),cNight=new THREE.Color(0x0b1228),cDusk=new THREE.Color(0xff9a6a),tmpC=new THREE.Color();
function applyTime(tod){
const ang=tod*Math.PI*2,sy=Math.sin(ang),dl=Math.max(0,Math.min(1,sy*2+.4));
tmpC.copy(cNight).lerp(cDay,dl);tmpC.lerp(cDusk,Math.max(0,1-Math.abs(sy)/.35)*.55);
scene.background.copy(tmpC);scene.fog.color.copy(tmpC);
sun.intensity=.18+.82*dl;hemi.intensity=.3+.45*dl;sun.color.setHex(dl>.3?0xfff4e0:0x8fa8ff);
const e=Math.max(0,1-dl*1.6);winMats.forEach(m=>m.emissiveIntensity=e*1.3);lampMats.forEach(m=>m.emissiveIntensity=e*2);
sun.position.set(P.position.x+Math.cos(ang)*28,Math.max(9,Math.abs(sy)*30+6),P.position.z+14);sun.target.position.copy(P.position);nightF=e;sunD.visible=sy>-.08;sunD.position.set(P.position.x+Math.cos(ang)*100,sy*75+6,P.position.z-90);moonD.visible=sy<.1;moonD.position.set(P.position.x-Math.cos(ang)*100,-sy*75+6,P.position.z-90)}

/* ---------- boucle ---------- */
const clock=new THREE.Clock();
const tmp=new THREE.Vector3();
function angTo(cur,target,rate){let d=target-cur;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return cur+d*Math.min(1,rate)}
function ahead(c,x){const d=(x-c.x)*c.d;return d>-1&&d<9}
function walkAnim(h,sw){h.legL.rotation.x=sw;h.legR.rotation.x=-sw;h.armL.rotation.x=-sw;h.armR.rotation.x=sw}
function loop(){
const dt=Math.min(clock.getDelta(),.05);T+=dt;if(started)G+=dt;
const prevX=P.position.x,prevZ=P.position.z;
let mv=false;
if(drive){mv=false;driveStep(dt)}else if(crossing){
 mamie.position.z+=crossing.dir*2.4*dt;
 mamie.rotation.y=crossing.dir>0?0:Math.PI;
 P.position.x+=(mamie.position.x+1.6-P.position.x)*Math.min(1,dt*6);
 P.position.z+=(mamie.position.z-crossing.dir*.2-P.position.z)*Math.min(1,dt*6);
 P.rotation.y=angTo(P.rotation.y,crossing.dir>0?0:Math.PI,dt*10);mv=true;
 if((crossing.dir>0&&mamie.position.z>=crossing.to)||(crossing.dir<0&&mamie.position.z<=crossing.to)){
  mamie.position.z=crossing.to;crossing=null;mState='idle';money+=click*4;for(let i=0;i<4;i++)coin();floatText('+'+fmt(click*4)+' €',P.position.x,3.8,P.position.z,'#ffd23f');burst(P.position.x,2,P.position.z,0xff9ff3,30,7,1.2);say('Merci mon petit ! 👵 Tu gagnes '+fmt(click*4)+' €');speak(mamie,'Merci mon petit ! Tiens, pour toi.',3,3.4);upd()}
}else if(started&&!done&&!pdOpen&&!launch&&!task){
 let dx=(keys.right?1:0)-(keys.left?1:0),dz=(keys.down?1:0)-(keys.up?1:0);if(pk)dx=0;
 if(dx||dz){mv=true;const l=Math.hypot(dx,dz);dx/=l;dz/=l;
 {const nx=clampX(P.position.x+dx*8*dt);if(!wallHit(nx,P.position.z,.5,false))P.position.x=nx}
 {const nz=clampZ(P.position.z+dz*8*dt);if(!wallHit(P.position.x,nz,.5,false))P.position.z=nz}
 P.rotation.y=angTo(P.rotation.y,Math.atan2(dx,dz),dt*14)}
}
const stepLen=Math.hypot(P.position.x-prevX,P.position.z-prevZ);
/* joueur */
walkAnim(PH,mv?Math.sin(T*14)*.7:0);
if(poseT>0){poseT-=dt;P.rotation.x=Math.sin(Math.max(0,poseT)/.45*Math.PI)*poseAmp;PH.armL.rotation.x=PH.armR.rotation.x=-1.5}else P.rotation.x=0;
P.position.y=mv?Math.abs(Math.sin(T*14))*.1:0;
PH.torso.scale.y=1+Math.sin(T*2)*.012;
const n=near();
vac.visible=!!(n&&n.k==='salon');vac.position.z=1.3+(poseT>0?Math.sin(T*30)*.3:0);updTask(dt);
/* herbe et poussière */
allItems.forEach(it=>{
 if(it.s==='fly'){it.t+=dt/.4;const k=Math.min(1,it.t);
  it.m.position.set(it.x+(P.position.x-it.x)*k,k*1.4,it.z+(P.position.z-it.z)*k);it.m.scale.setScalar(Math.max(.01,1-k));
  if(k>=1){it.m.visible=false;it.s='gone';it.rt=25}}
 else if(it.s==='gone'){it.rt-=dt;if(it.rt<=0){it.s='grow';it.t=0;it.m.position.set(it.x,0,it.z);it.m.rotation.z=0;it.m.scale.setScalar(.01);it.m.visible=true;if(it.patch)it.patch.visible=false}}
 else if(it.s==='grow'){it.t+=dt/.6;it.m.scale.setScalar(Math.max(.01,Math.min(1,it.t)));if(it.t>=1)it.s='idle'}
 else if(it.kind==='garden')it.m.rotation.z=Math.sin(T*1.6+it.x)*.06*(.5+wind*2)});
/* chien */
const pdx=dog.position.x,pdz=dog.position.z;
let tx,tz,rate;
if(dogWalking){const fx=Math.sin(P.rotation.y),fz=Math.cos(P.rotation.y);tx=P.position.x-fx*2.8;tz=P.position.z-fz*2.8;rate=4;
 if(mv){dogAcc+=stepLen;if(dogAcc>=8){dogAcc-=8;money+=click*2;coin();coin();floatText('+'+fmt(click*2)+' €',P.position.x,3.8,P.position.z,'#ffd23f');burst(P.position.x,2,P.position.z,0xffd23f,14,5,.9);upd()}}}
else{tx=spots.dog.x+Math.sin(T*.5)*2;tz=spots.dog.z;rate=2.5}
dog.position.x+=(tx-dog.position.x)*Math.min(1,dt*rate);dog.position.z+=(tz-dog.position.z)*Math.min(1,dt*rate);
const hx=dog.position.x-pdx,hz=dog.position.z-pdz,dsp=Math.hypot(hx,hz)/Math.max(dt,.001);
const dMoving=dsp>.5;
if(Math.hypot(hx,hz)>.002)dog.rotation.y=angTo(dog.rotation.y,Math.atan2(-hz,hx),dt*10);
dLegs.forEach((l,i)=>l.rotation.z=dMoving?Math.sin(T*14+(i===0||i===3?0:Math.PI))*.7:0);
dTail.rotation.y=Math.sin(T*(dogWalking?14:5))*.5;
dHead.rotation.z=dMoving?Math.sin(T*14)*.05:Math.sin(T*2)*.04;
dog.position.y=dMoving?Math.abs(Math.sin(T*14))*.06:0;
leash.visible=dogWalking;
if(dogWalking)leashGeo.setFromPoints([new THREE.Vector3(P.position.x,1.3,P.position.z),new THREE.Vector3(dog.position.x+.9*Math.cos(dog.rotation.y),1.1,dog.position.z-.9*Math.sin(dog.rotation.y))]);
/* mamie */
walkAnim(MH,crossing?Math.sin(T*9)*.45:0);
mamie.position.y=crossing?Math.abs(Math.sin(T*9))*.05:0;
spots.mamie.x=mamie.position.x;spots.mamie.z=mamie.position.z;mTag.position.set(mamie.position.x,3.7,mamie.position.z);
/* voisins */
nbs.forEach((o,i)=>{const h=o.h,ds=Math.hypot(P.position.x-o.x,P.position.z-o.z);
 h.g.rotation.y=angTo(h.g.rotation.y,ds<10?Math.atan2(P.position.x-o.x,P.position.z-o.z):0,dt*4);
 h.torso.scale.y=1+Math.sin(T*2+i)*.015;h.head.rotation.x=Math.sin(T*1.3+i)*.04;
 if(o.mood==='C'){h.armR.rotation.x=-2.7+Math.sin(T*10)*.3;h.armL.rotation.x=0}
 else if(o.mood==='D'){h.armL.rotation.x=h.armR.rotation.x=-1.15}
 else{h.armL.rotation.x=Math.sin(T*1.2+i)*.05;h.armR.rotation.x=-Math.sin(T*1.2+i)*.05}});
/* voitures : elles freinent devant mamie et le joueur */
cars.forEach(c=>{let target=9;
 if(c.driven){c.wheels.forEach(w=>w.rotation.z-=drive.v*dt/.38);return}
 if(c.hit&&!crossing)c.hit=false;if(c.hit)target=24;
 const onRoad=P.position.z>14.2&&P.position.z<21.8&&Math.abs(P.position.z-c.z)<2.2&&ahead(c,P.position.x);
 if(onRoad&&!crossing&&c.honk<=0&&c.sp>3){c.honk=3;speak(c.g,'PIIIIIN !',1.6,2.4)}
 c.boost=onRoad&&!crossing;if(c.boost)target=16;
 c.honk-=dt;
 c.sp+=(target-c.sp)*Math.min(1,dt*(target<c.sp?3.5:(c.boost?5:1.2)));
 c.x+=c.d*c.sp*dt;if(c.x>48)c.x=-48;if(c.x<-48)c.x=48;c.g.position.x=c.x;
 c.wheels.forEach(w=>w.rotation.z-=c.d*c.sp*dt/.38)});
/* nuages */
if(launch){launch.t+=dt;const k=Math.min(1,launch.t/launch.dur);P.position.x=launch.x0+(launch.x1-launch.x0)*k;P.position.z=launch.z0+(launch.z1-launch.z0)*k;P.position.y=Math.sin(k*Math.PI)*5;P.rotation.x=-k*Math.PI*4;if(k>=1){launch=null;P.rotation.x=0;P.position.y=0}}
if(invuln>0){invuln-=dt;P.visible=Math.floor(T*12)%2===0;if(invuln<=0)P.visible=true}
else if(started&&!done&&!crossing&&!pdOpen&&!drive){for(const c of cars){if(c.sp>1.5&&Math.abs(P.position.x-c.x)<2.1&&Math.abs(P.position.z-c.z)<1.3){if(mState==='carried')boardCar(c);else hitPlayer(c);break}}}
updBubbles(dt);
updMamie(dt);updDrive(dt);updPk(dt);updHosp(dt);updVilla(dt);
clouds.forEach(c=>{c.position.x+=dt*(1+wind*3);if(c.position.x>90)c.position.x=-90});
/* heure du jour */
const tod=((G/70)+.05)%1,dNum=1+Math.floor(G/70+.05);
if(dNum!==day){day=dNum;hp=Math.min(3,hp+1);upd();if(day%7===1){money+=10;say("Argent de poche de la semaine : +10 € 💶");upd()}}
applyTime(inV?.25:tod);
const hr=Math.floor((6+tod*24)%24),ct=(Math.sin(tod*Math.PI*2)>-.05?'☀️':'🌙')+' Jour '+day+' · '+(hr<10?'0':'')+hr+'h';
if(ct!==clkTxt){clkTxt=ct;document.getElementById('clk').textContent=ct}
/* anneau, message, pièces */
ring.visible=!!n&&!crossing;if(n)ring.position.set(n.x,.09,n.z);
if(n!==lastNear){lastNear=n;upd()}
if(msgT>0)msgT-=dt;
const h=onPC?hintText().replace(/ACTION/g,'ESPACE'):hintText();if(h!==hint.textContent)hint.textContent=h;
coins.forEach(c=>{c.m.position.y+=c.v*dt;c.v-=4*dt;c.a-=dt*.9;c.m.material.opacity=Math.max(0,c.a);c.m.rotation.z+=dt*8;if(c.a<=0)scene.remove(c.m)});
coins=coins.filter(c=>c.a>0);
const want=tmp.set(P.position.x,drive?15:11,P.position.z+(drive?17:13));
cam.position.lerp(want,Math.min(1,dt*5));cam.lookAt(P.position.x,4,P.position.z);
updNature(dt,mv);R.render(scene,cam);requestAnimationFrame(loop)}

/* ---------- dilemme du prisonnier itéré ---------- */
const NB=[
{n:'Marcel',e:'🧓',s:'tft',sn:'Donnant-donnant',q:{C:`Merci, je te revaudrai ça !`,D:`Ah… je m'en souviendrai.`},d:`Il commence par coopérer, puis il répète exactement ce que tu as fait au tour précédent.`,l:`Marcel te rend la monnaie de ta pièce : c'est le retour d'ascenseur ! Quand tu l'aides, il t'aide ; quand tu le trahis, il te trahit au tour suivant, mais il redevient gentil dès que tu coopères à nouveau. Avec lui, aider tout du long est la meilleure stratégie.`},
{n:'Rita',e:'😤',s:'grudge',sn:'La rancunière',q:{C:`Tu es quelqu'un de bien, toi.`,D:`Tu m'as déçue. Je ne te ferai plus confiance.`,G:`Je n'ai plus confiance en toi, c'est fini.`},d:`Elle coopère tant que tu coopères, mais une seule trahison et elle ne te fait plus jamais confiance.`,l:`La confiance se construit lentement et se perd d'un coup : une seule triche et Rita se ferme pour toujours. Tricher une fois peut rapporter 5 € sur le moment, mais coûte beaucoup sur la durée.`},
{n:'Toto',e:'😈',s:'allD',sn:'Le tricheur',q:{C:`Hé hé, merci pour le coup de main !`,D:`Chacun pour soi, hein.`},d:`Il triche à chaque tour, quoi que tu fasses.`,l:`Contre quelqu'un qui triche toujours, aider ne rapporte rien : ici, la meilleure réponse est de ne plus coopérer. La coopération ne marche qu'avec ceux qui rendent la pareille, d'où l'importance de repérer qui joue le jeu.`},
{n:'Léa',e:'😇',s:'allC',sn:'La toujours gentille',q:{C:`Avec plaisir, on s'entraide !`,D:`Ce n'est pas grave, je t'aide quand même 🙂`},d:`Elle coopère à chaque tour, même si tu la trahis.`,l:`Léa t'aide quoi que tu fasses, donc tricher te rapporte plus dans ce jeu. Mais dans la vraie vie, abuser de la confiance de quelqu'un abîme la relation : à long terme, plus personne ne voudra t'aider.`}];
const SC=[`va partir en week-end : il faut arroser ses plantes`,`a besoin qu'on rentre ses poubelles`,`attend un colis : il faut le garder chez toi`,`voudrait emprunter ton échelle`,`te demande de nourrir son chat pendant deux jours`,`a besoin d'un coup de main pour porter ses courses`];
const PL={C:[`Pas de souci, je m'en occupe !`,`Avec plaisir, c'est normal !`,`Je te rends ce service !`],D:[`Oui oui, bien sûr… 😏`,`Euh… je verrai si j'ai le temps.`,`Désolé, je n'ai pas le temps !`]};
const played=[false,false,false,false];let pd=null,sumShown=false;
const pdEl=document.getElementById('pd'),pdBox=document.getElementById('pdBox');
const em=m=>m==='C'?'🤝':'😈';
function opp(s,h){if(s==='allD')return 'D';if(s==='allC')return 'C';if(s==='tft')return h.length?h[h.length-1]:'C';return h.includes('D')?'D':'C'}
function pay(a,b){return a==='C'&&b==='C'?[3,3]:a==='C'?[0,5]:b==='C'?[5,0]:[1,1]}
function sim(s,a,N){const h=[];let t=0;for(let r=0;r<N;r++){t+=pay(a,opp(s,h))[0];h.push(a)}return t}
function pdTable(){return `<table><tr><th></th><th>Il aide</th><th>Il triche</th></tr><tr><th>Tu aides</th><td>toi 3 € · lui 3 €</td><td>toi 0 € · lui 5 €</td></tr><tr><th>Tu triches</th><td>toi 5 € · lui 0 €</td><td>toi 1 € · lui 1 €</td></tr></table>`}
function pdHist(){return `<div>Toi : <span class='hs'>${pd.mine.map(em).join('')}</span></div><div>${NB[pd.i].n} : <span class='hs'>${pd.theirs.map(em).join('')}</span></div>`}
function pdQuote(){const nb=NB[pd.i];if(!pd.mine.length)return '';return `<div class='say me'><span class='who'>🧒</span><div class='bub'>${pd.myLine}</div></div><div class='say'><span class='who'>${nb.e}</span><div class='bub'>${pd.theirLine}</div></div>`}
function pdLeave(){if(pd&&pd.mine.length&&!pd.ended){money+=pd.you;upd();say('Tu pars avec '+fmt(pd.you)+' € gagnés.')}closePD()}
function openPD(i){dogWalking=false;for(const k in keys)keys[k]=0;pdOpen=true;pd={i,N:9+Math.floor(Math.random()*4),mine:[],theirs:[],you:0,them:0,last:''};pdEl.style.display='flex';pdIntro()}
function closePD(){pdOpen=false;pdEl.style.display='none';pd=null;nbs.forEach(o=>o.mood=null);upd()}
function pdIntro(){const nb=NB[pd.i];pdBox.innerHTML=`<h3>${nb.e} Échange de services avec ${nb.n}</h3><p>${nb.n} habite à côté de chez toi : vous allez vous revoir souvent et vous vous rendez des services. À chaque tour, vous décidez <b>chacun de votre côté</b> : <b>🤝 rendre vraiment le service</b> ou <b>😈 faire semblant</b>.</p>`+pdTable()+`<p style='font-size:13px'>Tu ne sais pas combien il y aura de tours. Observe : que fait ${nb.n} quand tu l'aides ? Et quand tu le trahis ?</p><div class='row'><button onclick='pdPlay()'>Commencer</button><button style='background:#555' onclick='closePD()'>Annuler</button></div>`}
function pdC(){pdChoose('C')}
function pdD(){pdChoose('D')}
function pdNext(){if(!pd)return;if(pd.mine.length>=pd.N)pdEnd();else pdPlay()}
function pdPlay(){const nb=NB[pd.i],r=pd.mine.length;
pdBox.innerHTML=`<h3>${nb.e} ${nb.n} — Tour ${r+1}</h3><div class='sc'>Toi : <b>${fmt(pd.you)} €</b> · ${nb.n} : <b>${fmt(pd.them)} €</b></div><div class='hand'><div class='card back'>?</div><div class='card back'>?</div></div><div class='pot'><div class='slot'>${nb.n}</div><div class='slot'>Toi</div></div><p style='text-align:center;margin:4px 0'>${nb.n} ${SC[r%SC.length]}. Joue une carte !</p><div class='hand'><div class='card' onclick='pdC()'>🤝<small>Aider</small></div><div class='card' onclick='pdD()'>😈<small>Tricher</small></div></div>`+(r?pdQuote()+pdHist():'')+`<div class='row'><button style='background:#555' onclick='pdLeave()'>Quitter</button></div>`}
function pdReveal(a,b,o){const nb=NB[pd.i];
pdBox.innerHTML=`<h3>${nb.e} ${nb.n} — Tour ${pd.mine.length}</h3><div class='sc'>Toi : <b>${fmt(pd.you)} €</b> · ${nb.n} : <b>${fmt(pd.them)} €</b></div><div class='pot'><div class='fc'><div class='fi' id='fiT'><div class='fb'>?</div><div class='ff'>${em(b)}<small>${b==='C'?'Aider':'Tricher'}</small></div></div></div><div class='card mine'>${em(a)}<small>${a==='C'?'Aider':'Tricher'}</small></div></div><p style='text-align:center'>${o}</p>`+pdQuote()+pdHist()+`<div class='row'><button onclick='pdNext()'>${pd.mine.length>=pd.N?'Voir le bilan ▶':'Tour suivant ▶'}</button></div>`;
setTimeout(()=>{const e=document.getElementById('fiT');if(e)e.classList.add('go')},350)}
function pdPlayOld(){const nb=NB[pd.i];const r=pd.mine.length;pdBox.innerHTML=`<h3>${nb.e} ${nb.n} — Tour ${r+1}</h3><div class='sc'>Toi : <b>${fmt(pd.you)} €</b> · ${nb.n} : <b>${fmt(pd.them)} €</b></div>`+pdHist()+pdQuote()+(pd.last?`<p style='font-size:14px'>${pd.last}</p>`:'')+`<p>Cette semaine, ${nb.n} ${SC[r%SC.length]}. Et toi, que fais-tu ?</p><div class='row'><button onclick="pdChoose('C')">🤝 Rendre service</button><button onclick="pdChoose('D')">😈 Faire semblant</button></div><div class='row'><button style='background:#555' onclick='pdLeave()'>Quitter</button></div>`}
function pdChoose(a){const nb=NB[pd.i];const b=opp(nb.s,pd.mine);const r=pay(a,b);pd.mine.push(a);pd.theirs.push(b);pd.you+=r[0];pd.them+=r[1];nbs[pd.i].mood=b;
const o=a==='C'?(b==='C'?`${nb.n} t'a aidé aussi : +3 € pour toi. 😊`:`${nb.n} t'a laissé tomber : 0 € pour toi. 😠`):(b==='C'?`Tu as profité de ${nb.n} : +5 € pour toi. 😏`:`Personne n'a aidé : +1 € pour toi. 😐`);
pd.last=o;pd.myLine=PL[a][Math.floor(Math.random()*3)];let q=nb.q[a];if(nb.s==='grudge'&&a==='D'&&pd.mine.slice(0,-1).includes('D')&&nb.q.G)q=nb.q.G;else if(nb.s==='grudge'&&a==='C'&&pd.mine.slice(0,-1).includes('D')&&nb.q.G)q=nb.q.G;pd.theirLine=q;speak(P,pd.myLine,3.5);speak(nbs[pd.i].h.g,q,4);pdReveal(a,b,o)}
function pdEnd(){const nb=NB[pd.i],N=pd.N;pd.ended=true;money+=pd.you;played[pd.i]=true;for(let i=0;i<5;i++)coin();upd();
let sum='';if(played.every(Boolean)&&!sumShown){sumShown=true;sum=`<p>🏆 <b>À retenir (Axelrod)</b> : dans les célèbres tournois du chercheur Robert Axelrod, dans les années 1980, la stratégie « donnant-donnant » a battu des programmes bien plus compliqués. Elle est <b>gentille</b> (jamais la première à tricher), <b>réactive</b> (elle riposte), <b>indulgente</b> (elle pardonne dès que l'autre coopère) et <b>claire</b> (facile à comprendre). Quand on se revoit souvent, rendre la pareille et s'entraider finit par rapporter à tout le monde : c'est le retour d'ascenseur.</p>`}
pdBox.innerHTML=`<h3>Bilan avec ${nb.n} — ${nb.sn}</h3>`+pdHist()+pdQuote()+`<p>Tu as gagné <b>${fmt(pd.you)} €</b> en ${N} tours (${nb.n} : ${fmt(pd.them)} €).</p><div class='sc'>Si tu avais toujours aidé : <b>${fmt(sim(nb.s,'C',N))} €</b><br>Si tu avais toujours triché : <b>${fmt(sim(nb.s,'D',N))} €</b><br>Ce que tu as fait : <b>${fmt(pd.you)} €</b></div><p><i>${nb.d}</i></p><p>💡 ${nb.l}</p>`+sum+`<p style='font-size:13px'>Voisins rencontrés : ${played.filter(Boolean).length}/4</p><div class='row'><button onclick='closePD()'>Fermer</button></div>`}

document.querySelectorAll('#start .pre button').forEach(b=>b.onclick=()=>{document.getElementById('goalIn').value=b.dataset.v});
document.getElementById('go').onclick=()=>{let v=parseInt(document.getElementById('goalIn').value,10);if(!(v>=20))v=20;if(v>100000)v=100000;GOAL=v;started=true;document.getElementById('g').textContent=GOAL;document.getElementById('start').style.display='none';upd()};
upd();loop();
