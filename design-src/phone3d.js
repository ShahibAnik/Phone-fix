// The 3D phone on the customer check-in and tracking pages (D036, D037). Build: see README.md.
import * as T from 'three';
import {createWorkshop,LOOP} from './workshop.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
const W=7.2,H=15,R=1.2,D=.8,PI=Math.PI,FONT='"Instrument Sans",system-ui,sans-serif';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),seg=(t,a,b)=>clamp((t-a)/(b-a)),lerp=(a,b,p)=>a+(b-a)*p;
const eIn=p=>p*p*p,eOut=p=>1-(1-p)**3,eIO=p=>p<.5?4*p*p*p:1-(-2*p+2)**3/2,back=p=>1+2.7*(p-1)**3+1.7*(p-1)**2;
function rr(w,h,r,S=T.Shape){const s=new S(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,PI/2,PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,PI,PI*1.5);return s;}
function flat(w,h,r){const g=new T.ShapeGeometry(rr(w,h,r),24),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);return g;}
function slab(w,h,r,d,b=.04){const g=new T.ExtrudeGeometry(rr(w-2*b,h-2*b,Math.max(.01,r-b)),{depth:Math.max(.001,d-2*b),bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:24});g.translate(0,0,-d/2+b);return g;}
const M=(c,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:.35,metalness:0,...o}),B=(c,o={})=>new T.MeshBasicMaterial({color:c,toneMapped:false,...o});
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const CRACK='Cracked screen',GLASS='Back glass broken',BATT='Battery drains fast',CHARGE='Not charging',CAM='Camera problem',SPK='Speaker / mic',WATER='Water damage',DEAD="Won't turn on",SOFT='Software issue',OTHER='Other';

export function createPhone(canvas){
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const gl=new T.WebGLRenderer({canvas,alpha:true,antialias:true});gl.setPixelRatio(Math.min(2,devicePixelRatio||1));gl.toneMapping=T.NeutralToneMapping;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(26,1,1,200),pm=new T.PMREMGenerator(gl);scene.environment=pm.fromScene(new RoomEnvironment(),.03).texture;
 const key=new T.DirectionalLight('#fff',1.6);key.position.set(-8,12,14);key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:60});key.shadow.bias=-.0008;key.shadow.normalBias=.04;gl.shadowMap.type=T.PCFSoftShadowMap;scene.add(key);
 // The workshop is only built when a repair is being fixed.
 let shop=null,shopT=0,grow=1;const bench=()=>{if(!shop){shop=createWorkshop({slab,rr,M,B,font:FONT});scene.add(shop.group);}key.castShadow=gl.shadowMap.enabled=!lite;if(!shop.group.visible)shopT=0;};
 const root=new T.Group(),phone=new T.Group();scene.add(root);root.add(phone);
 const add=(g,m,x=0,y=0,z=0,p=phone)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;};
 const texOf=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return{c,x:c.getContext('2d'),t};};

 // ---- phone ----
 const metal=M('#c8bfb4',{metalness:1,roughness:.28}),backM=M('#d8d0c6',{roughness:.3,clearcoat:1,clearcoatRoughness:.12}),black=M('#08080a',{roughness:.12,clearcoat:1}),dark=M('#050505',{roughness:.6}),steel=M('#c9ced6',{metalness:1,roughness:.3});
 const ring=rr(W-.12,H-.12,R-.06);ring.holes.push(rr(W-.5,H-.5,R-.25,T.Path));
 const fg=new T.ExtrudeGeometry(ring,{depth:D-.16,bevelEnabled:true,bevelSize:.06,bevelThickness:.08,bevelSegments:5,curveSegments:28});fg.translate(0,0,-(D-.16)/2);add(fg,metal);
 const power=add(slab(.16,1.9,.07,.32,.03),metal,W/2+.05,2.6,0);add(slab(.12,1.1,.06,.32,.03),metal,-W/2-.03,3.7,0);add(slab(.12,1.1,.06,.32,.03),metal,-W/2-.03,2.2,0);
 add(new T.CapsuleGeometry(.13,.75,6,16),dark,0,-H/2+.05,0).rotation.z=PI/2;
 for(const s of[-1,1])for(let i=0;i<4;i++)add(new T.SphereGeometry(.085,12,8),dark,s*(1.35+i*.32),-H/2+.02,0);
 const FZ=D/2-.02,BZ=-D/2+.02;
 add(slab(W-.16,H-.16,R-.08,.1),black,0,0,FZ);
 const scr=texOf(680,1440),SW=W-.56;add(flat(SW,SW*1440/680,R-.32),new T.MeshBasicMaterial({map:scr.t,toneMapped:false}),0,0,FZ+.056);
 add(flat(W-.2,H-.2,R-.1),new T.MeshPhysicalMaterial({color:'#000',transparent:true,opacity:.07,roughness:.05,clearcoat:1,envMapIntensity:1.5}),0,0,FZ+.075);
 add(slab(W-.16,H-.16,R-.08,.1),backM,0,0,BZ);add(slab(5.7,1.75,.87,.32,.08),M('#d8d0c6',{metalness:.9,roughness:.3}),0,5.35,BZ-.18);
 for(const x of[-1.85,-.35]){const g=new T.Group();g.position.set(x,5.35,BZ-.36);g.rotation.x=-PI/2;phone.add(g);add(new T.CylinderGeometry(.64,.66,.16,40),metal,0,0,0,g);add(new T.CylinderGeometry(.54,.54,.18,40),black,0,.01,0,g);}
 const bulb=add(new T.SphereGeometry(.24,20,12),M('#fff6d8',{emissive:'#fff1c0',emissiveIntensity:.4}),1.75,5.35,BZ-.34);bulb.scale.z=.4;

 // ---- broken glass, grown outward from the point of impact ----
 function cracks(seed,ox,oy,light,flip){
  const w=512,h=1068,full=document.createElement('canvas');full.width=w;full.height=h;const c=full.getContext('2d'),r=rng(seed),O=[(ox/(W-.2)+.5)*w*1,(.5-oy/(H-.2))*h],N=14,rays=[];if(flip)O[0]=w-O[0];
  for(let i=0;i<N;i++){const a=i/N*PI*2+(r()-.5)*.35,pts=[O];let d=0,b=a;while(d<1100){d+=38+r()*95;b+=(r()-.5)*.28;pts.push([O[0]+Math.cos(b)*d,O[1]+Math.sin(b)*d]);}rays.push(pts);}
  const line=(p,lw)=>{for(const[st,x,o]of light?[['rgba(0,0,0,.55)',lw+1.6,1.4],['rgba(255,255,255,.95)',lw,0]]:[['rgba(255,255,255,.9)',lw+2,1.8],['rgba(38,30,26,.92)',lw,0]]){c.strokeStyle=st;c.lineWidth=x;c.beginPath();p.forEach((q,i)=>c[i?'lineTo':'moveTo'](q[0]+o,q[1]+o));c.stroke();}};
  c.lineJoin='bevel';rays.forEach((p,i)=>{const q=rays[(i+1)%N];for(let k=1;k<5;k++)if(p[k]&&q[k]&&r()>.2){if(k<3&&r()>(k===1?.25:.7)){c.fillStyle=light?`rgba(255,255,255,${.14+r()*.4})`:r()>.45?'#2a2522':'rgba(255,255,255,.65)';c.beginPath();for(const z of k===1?[O,p[1],q[1]]:[p[k-1],p[k],q[k],q[k-1]])c.lineTo(...z);c.fill();}line([p[k],q[k]],2.6);}});rays.forEach(p=>line(p,3.6));
  const v=texOf(w,h),m=add(flat(W-.2,H-.2,R-.1),new T.MeshBasicMaterial({map:v.t,transparent:true,toneMapped:false,depthWrite:false}),0,0,flip?BZ-.065:FZ+.09);if(flip)m.rotation.y=PI;m.renderOrder=3;let at=-1;
  return p=>{p=clamp(p);if(p===at)return;at=p;m.visible=p>0;v.x.clearRect(0,0,w,h);v.x.save();v.x.beginPath();v.x.arc(...O,p*1150,0,7);v.x.clip();v.x.drawImage(full,0,0);v.x.restore();v.t.needsUpdate=true;};
 }
 const HIT=[1.1,-1.6],DROP=[-1.3,-3.2],frontCrack=cracks(11,...HIT,true),backCrack=cracks(77,...DROP,false,true);

 // ---- props ----
 const prop=(p=phone)=>{const g=new T.Group();p.add(g);g.visible=false;return g;};
 const hammer=prop(),arm=new T.Group();hammer.add(arm);hammer.rotation.z=-.55;
 {const wood=M('#d9a066',{roughness:.5}),grip=M('#f26a1b',{roughness:.55});add(new T.CylinderGeometry(.3,.26,5.4,20),wood,-5.9,0,0,arm).rotation.z=PI/2;add(new T.CapsuleGeometry(.42,3,8,20),grip,-1.6,0,0,arm).rotation.z=PI/2;
  const hx=(g,z,m=steel)=>{const o=add(g,m,-8.6,0,z,arm);o.rotation.x=PI/2;return o;};hx(new T.CylinderGeometry(.62,.62,1.5,28),0);hx(new T.CylinderGeometry(.46,.62,.35,28),-.9).rotation.x=-PI/2;hx(new T.CylinderGeometry(.92,.86,.6,32),-1.3);hx(new T.SphereGeometry(.72,28,20),1.05);}
 const plug=prop();{const white=M('#fff',{roughness:.4});add(slab(.72,.7,.12,.24,.03),steel,0,.35,0,plug);add(slab(1.15,1.5,.25,.55,.1),white,0,-.7,0,plug);add(new T.TubeGeometry(new T.CatmullRomCurve3([[0,-1.4,0],[0,-3,.2],[1.4,-4.6,.8],[4.6,-5.4,.4],[9,-4.4,-1]].map(p=>new T.Vector3(...p))),48,.17,12),white,0,0,0,plug);}
 const lensBox=prop();add(new T.TorusGeometry(2.3,.26,20,60),steel,0,0,0,lensBox);add(new T.CircleGeometry(2.2,48),M('#dff1ff',{transparent:true,opacity:.28,roughness:.02,clearcoat:1}),0,0,0,lensBox);{const h=add(new T.CapsuleGeometry(.42,3.6,8,20),M('#f26a1b',{roughness:.5}),3.2,-3.2,0,lensBox);h.rotation.z=PI/4;}
 // tracking page: screwdriver, queue ticket and shop bag
 const tagT=texOf(320,420),tag=prop();add(slab(3.4,4.46,.3,.09,.02),M('#fff',{roughness:.6}),0,-2.2,0,tag);add(flat(3.36,4.42,.28),new T.MeshBasicMaterial({map:tagT.t,toneMapped:false}),0,-2.2,.055,tag);add(new T.TorusGeometry(.3,.07,10,30),steel,0,-.25,.06,tag);
 const paintTag=n=>{const c=tagT.x;c.fillStyle='#ffc46b';c.fillRect(0,0,320,420);c.fillStyle='#17191c';c.textAlign='center';c.font=`600 38px ${FONT}`;c.fillText('Ticket',160,150);c.font=`700 116px ${FONT}`;c.fillText(n,160,280,290);c.font=`600 34px ${FONT}`;c.fillText('Phone Fix',160,360);tagT.t.needsUpdate=true;};
 const bag=prop(root);{const p=M('#f26a1b',{roughness:.7,side:T.DoubleSide}),l=texOf(512,512);l.x.fillStyle='#f26a1b';l.x.fillRect(0,0,512,512);l.x.fillStyle='#fff';l.x.textAlign='center';bag.userData.label=()=>{l.x.font=`700 104px ${FONT}`;l.x.fillText('Phone',256,250);l.x.fillText('Fix',256,350);l.t.needsUpdate=true;};bag.userData.label();
  add(new T.PlaneGeometry(9.4,9.4),new T.MeshBasicMaterial({map:l.t,toneMapped:false}),0,0,1.7,bag);add(new T.PlaneGeometry(9.4,9.4),p,0,0,-1.7,bag);for(const s of[-1,1])add(new T.PlaneGeometry(3.4,9.4),p,s*4.7,0,0,bag).rotation.y=PI/2;add(new T.PlaneGeometry(9.4,3.4),p,0,-4.7,0,bag).rotation.x=PI/2;for(const z of[1.75,-1.75])add(new T.TorusGeometry(1.7,.14,10,40,PI),M('#17191c',{roughness:.6}),0,4.6,z,bag);}
 const noteT=texOf(256,256),note=add(new T.PlaneGeometry(3,3,8,8),new T.MeshBasicMaterial({map:noteT.t,side:T.DoubleSide,toneMapped:false}),1.5,-3.7,FZ+.16);note.visible=false;{const p=note.geometry.attributes.position;for(let i=0;i<p.count;i++){const y=(1.5-p.getY(i))/3;p.setZ(i,y*y*.55);}}
 const cross=prop();cross.position.set(-1.1,5.35,BZ-.85);for(const a of[PI/4,-PI/4])add(slab(3.6,.34,.12,.14),B('#ff2d2d'),0,0,0,cross).rotation.z=a;
 const drop=prop(root);add(new T.SphereGeometry(1.25,36,24),M('#7cc4ff',{transparent:true,opacity:.8,roughness:.03,clearcoat:1,envMapIntensity:2}),0,0,0,drop);add(new T.ConeGeometry(.93,2.1,36,1,true),M('#7cc4ff',{transparent:true,opacity:.8,roughness:.03,clearcoat:1,envMapIntensity:2}),0,1.75,0,drop);
 const beads=prop();{const r=rng(5);for(let i=0;i<34;i++){const m=add(new T.SphereGeometry(.1+r()*.3,18,12),M('#d8f1ff',{transparent:true,opacity:.5,roughness:.02,clearcoat:1,envMapIntensity:2.4}),(r()-.5)*6,(r()-.5)*13.4,FZ+.08,beads);m.scale.set(1,1+r()*.4,.45);}}
 const waves=[0,1,2,3].map(()=>{const m=add(new T.TorusGeometry(1,.07,12,60),B('#f26a1b',{transparent:true}));m.rotation.x=PI/2;m.visible=false;return m;});
 const glow=(()=>{const g=texOf(128,128),q=g.x.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'#fff');q.addColorStop(.25,'rgba(255,255,255,.9)');q.addColorStop(1,'rgba(255,255,255,0)');g.x.fillStyle=q;g.x.fillRect(0,0,128,128);const s=new T.Sprite(new T.SpriteMaterial({map:g.t,transparent:true,depthTest:false,toneMapped:false}));s.visible=false;s.renderOrder=9;phone.add(s);return s;})();
 const shock=add(new T.RingGeometry(.86,1,64),B('#fff',{transparent:true,side:T.DoubleSide,depthTest:false}),0,0,0);shock.visible=false;shock.renderOrder=8;
 const sh=texOf(256,256);sh.x.filter='blur(22px)';sh.x.beginPath();sh.x.rect(68,40,120,176);sh.x.fill();const shadow=add(new T.PlaneGeometry(15,21.5),new T.MeshBasicMaterial({map:sh.t,transparent:true,depthWrite:false,opacity:.22}),3.2,-2.4,-5,root);shadow.renderOrder=-1;

 // ---- flying pieces ----
 const bits=[];
 function pool(n,geo,mats){const a=[];for(let i=0;i<n;i++){const m=add(typeof geo==='function'?geo(i):geo,mats[i%mats.length],0,0,0,root);m.visible=false;a.push(m);}let k=0;
  const from=(p,count,o={})=>{for(let i=0;i<count;i++){const m=a[k++%n],s=o.speed||9,th=Math.random()*PI*2,sp=s*(.35+Math.random()*.8);m.position.copy(p);m.visible=true;m.scale.setScalar(o.size?o.size*(.5+Math.random()*.8):.5+Math.random());m.rotation.set(Math.random()*6,Math.random()*6,Math.random()*6);
   bits.push({m,s:m.scale.x,v:[Math.cos(th)*sp+(o.vx||0),Math.sin(th)*sp+(o.up??3),2+Math.random()*(o.out??8)],w:[(Math.random()-.5)*14,(Math.random()-.5)*14,(Math.random()-.5)*14],g:o.g??22,life:o.life||1.3,age:0});}},fire=(at,count,o)=>{phone.updateMatrixWorld();root.updateMatrixWorld();from(root.worldToLocal(phone.localToWorld(new T.Vector3(...at))),count,o);};fire.at=(p,count,o)=>{root.updateMatrixWorld();from(root.worldToLocal(p.clone()),count,o);};return fire;}
 const rs=rng(9),tri=()=>{const s=new T.Shape();for(let i=0;i<3+(rs()>.5);i++){const a=i*2+rs(),r=.22+rs()*.4;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}return new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false});};
 const shards=pool(44,tri,[M('#cfe6f2',{roughness:.05,clearcoat:1,envMapIntensity:2}),M('#17191c',{roughness:.1,clearcoat:1})]),backShards=pool(44,tri,[backM,M('#fff',{roughness:.1,clearcoat:1})]);
 const sparks=pool(40,new T.SphereGeometry(.11,8,6),[B('#ffd23f'),B('#ff8a1f'),B('#fff')]),splash=pool(50,new T.SphereGeometry(.26,14,10),[M('#5fb4ff',{transparent:true,opacity:.85,roughness:.03,clearcoat:1,envMapIntensity:2})]);
 const boltG=(()=>{const s=new T.Shape();[[.1,1],[-.55,-.15],[-.05,-.15],[-.2,-1],[.55,.2],[.05,.2],[.45,1]].forEach((p,i)=>s[i?'lineTo':'moveTo'](...p));return new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:false});})(),bolts=pool(16,boltG,[M('#ffc81f',{roughness:.3,emissive:'#ff9d00',emissiveIntensity:.35})]);
 const paper=pool(70,new T.PlaneGeometry(.55,.32),['#f26a1b','#ffc46b','#17191c','#fff','#7cc4ff'].map(c=>B(c,{side:T.DoubleSide})));

 // ---- screen ----
 const st={step:0,issues:[],name:'',device:'',time:'9:41',ticket:'',track:'',word:''},v={batt:1,water:0,off:0,glitch:0,pop:0,mute:0,phase:0,charge:0,tick:0};
 function draw(){const c=scr.x,w=680,h=1440,ink='#fff';c.save();let g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#5a1230');g.addColorStop(.5,'#e4521b');g.addColorStop(1,'#ffc46b');c.fillStyle=g;c.fillRect(0,0,w,h);c.textAlign='center';c.fillStyle=ink;
  if(st.track){c.font=`700 ${st.word.length>8?112:150}px ${FONT}`;c.fillText(st.word,w/2,430,600);c.font=`600 52px ${FONT}`;c.fillText(st.device,w/2,520,570);if(v.tick){c.save();c.translate(w/2,860);c.scale(v.tick,v.tick);c.fillStyle='#fff';c.beginPath();c.arc(0,0,150,0,7);c.fill();c.strokeStyle='#16803c';c.lineWidth=38;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(-66,6);c.lineTo(-18,56);c.lineTo(72,-48);c.stroke();c.restore();}}
  else if(st.ticket){const m=/^(.*-)([^-]+)$/.exec(st.ticket)||['','',st.ticket];c.font=`600 46px ${FONT}`;c.fillText('Your ticket',w/2,330);c.font=`600 54px ${FONT}`;c.fillText(m[1],w/2,410);c.font=`700 210px ${FONT}`;c.fillText(m[2],w/2,610,600);c.font=`600 46px ${FONT}`;c.fillText(st.device,w/2,710,560);}
  else{const j=v.glitch?Math.sin(v.phase*61)*34*v.glitch:0;c.font=`700 212px ${FONT}`;c.fillText(st.time,w/2+j,410,600);c.font=`600 50px ${FONT}`;const n=st.name.split(/\s+/)[0],t=n&&st.device?n+'’s '+st.device:st.device||(n?n+'’s phone':'Your phone');c.fillText(t,w/2-j,500,570);
   const bx=w/2-120,by=570,low=v.batt<.25;c.lineWidth=11;c.strokeStyle=ink;c.beginPath();c.roundRect(bx,by,226,96,22);c.stroke();c.fillRect(bx+236,by+32,12,32);if(low){c.fillStyle='#fff';c.beginPath();c.roundRect(bx+4,by+4,218,88,18);c.fill();}c.fillStyle=low?'#d9121c':ink;c.beginPath();c.roundRect(bx+16,by+16,Math.max(30,194*v.batt),64,9);c.fill();c.fillStyle=ink;c.font=`600 46px ${FONT}`;if(v.batt<1)c.fillText(Math.max(1,Math.round(v.batt*100))+'%',w/2,745);if(v.charge){c.fillStyle='#ffd23f';c.font=`700 60px ${FONT}`;c.fillText('Charging…',w/2,760);}
   if(v.mute){c.save();c.translate(340,930);c.scale(v.mute,v.mute);c.translate(-340,-900);c.fillStyle=ink;c.beginPath();c.moveTo(200,870);c.lineTo(250,870);c.lineTo(320,805);c.lineTo(320,995);c.lineTo(250,930);c.lineTo(200,930);c.closePath();c.fill();c.strokeStyle='#ff2d2d';c.lineWidth=26;c.lineCap='round';c.beginPath();c.moveTo(380,850);c.lineTo(480,950);c.moveTo(480,850);c.lineTo(380,950);c.stroke();c.restore();}
   if(v.glitch){const r=rng(3+Math.floor(v.phase*18));for(let i=0;i<9;i++){c.fillStyle=['#ff2d7a','#19e0ff','#fff'][i%3];const x=r()*w*.6,y=r()*h;c.fillRect(i%2?0:x,y,(.3+r()*.6)*w,(12+r()*44)*v.glitch);}
    for(let i=0;i<v.pop;i++){const x=70+i*52,y=640+i*112;c.fillStyle='#fff';c.strokeStyle='#17191c';c.lineWidth=7;c.beginPath();c.rect(x,y,400,200);c.fill();c.stroke();c.fillStyle='#17191c';c.fillRect(x,y,400,48);c.font=`700 54px ${FONT}`;c.fillText('Error',x+200,y+140);}}
   if(v.water>0){const y=h-(h-880)*v.water;c.fillStyle='rgba(20,110,230,.84)';c.beginPath();c.moveTo(0,y);for(let x=0;x<=w;x+=20)c.lineTo(x,y+Math.sin(x/54+v.phase*7)*(22+30*(1-v.water)));c.lineTo(w,h);c.lineTo(0,h);c.fill();}
   if(v.off>0){const a=clamp(v.off/.6),b=clamp((v.off-.6)/.4),lh=lerp(h,10,a),lw=lerp(w,0,b);c.fillStyle='#040406';c.fillRect(0,0,w,(h-lh)/2);c.fillRect(0,(h+lh)/2,w,(h-lh)/2);if(a===1){c.fillRect(0,0,w,h);c.fillStyle='#fff';c.fillRect((w-lw)/2,h/2-5,lw,10);}else if(a>.1){c.fillStyle=`rgba(255,255,255,${a*.8})`;c.fillRect(0,(h-lh)/2,w,lh);}if(b===1){c.strokeStyle='#5b5b66';c.lineWidth=16;c.lineCap='round';c.beginPath();c.arc(w/2,700,58,-PI/2+.6,PI*1.5-.6);c.moveTo(w/2,620);c.lineTo(w/2,690);c.stroke();}}}
  c.fillStyle='#050506';c.beginPath();c.arc(w/2,66,26,0,7);c.fill();c.restore();scr.t.needsUpdate=true;}

 // ---- the scenes: one for each problem ----
 const fx={x:0,y:0,z:0,rx:0,ry:0,rz:0};let shake=0,fired=new Set();
 const once=(k,f)=>{if(!fired.has(k)){fired.add(k);f();}},thud=(n=1)=>{shake=n;try{navigator.vibrate?.(25);}catch(_){}};
 const burst=(at,color,p,max=5)=>{shock.visible=p>0&&p<1;shock.position.set(...at);shock.scale.setScalar(.2+eOut(p)*max);shock.material.color.set(color);shock.material.opacity=1-p;};
 const flash=(at,p,s=16)=>{glow.visible=p>0&&p<1;glow.position.set(...at);glow.scale.setScalar(s*(.3+eOut(p)));glow.material.opacity=1-p;};
 const S={
  [CRACK]:{d:1.45,pose:{rx:-.04,ry:-.3,s:.98},run(t){hammer.visible=t<1.4;const come=eOut(seg(t,0,.32)),go=eIn(seg(t,.95,1.4));hammer.position.set(HIT[0]+8.6*Math.cos(.55)+(1-come+go)*13,HIT[1]-8.6*Math.sin(.55)-(1-come+go)*7,FZ+1.62);
    const up=lerp(.7,1.25,eIO(seg(t,.12,.5)));arm.rotation.y=t<.5?up:t<.62?up*(1-eIn(seg(t,.5,.62))):.5*Math.sin(PI*.5*seg(t,.66,.95));if(t>.62)once('hit',()=>{thud(1);shards([...HIT,FZ+.3],30);});frontCrack(eOut(seg(t,.62,.86)));flash([...HIT,FZ+.6],seg(t,.62,.8),9);burst([...HIT,FZ+.3],'#fff',seg(t,.62,1));const k=t>.62?Math.exp(-(t-.62)*7)*Math.sin((t-.62)*26):0;fx.rx=-.16*k;fx.z=-1.4*k;},end(o){frontCrack(o);}},
  [GLASS]:{d:1.6,pose:{rx:.04,ry:PI-.42,s:.9},run(t){const lift=eOut(seg(t,0,.32)),fall=eIn(seg(t,.36,.62)),up=t>.62?1-eOut(seg(t,.62,1.15)):0;fx.y=t<.36?lift*2.6:t<.62?lerp(2.6,-4.6,fall):-4.6*up+Math.sin(PI*seg(t,.62,1.1))*1.4;fx.rz=t<.62?.12*lift+.34*fall:.46*(1-back(seg(t,.62,1.25)));fx.rx=t<.62?-.3*fall:-.3*up;
    if(t>.62)once('hit',()=>{thud(1.3);backShards([...DROP,BZ-.3],34,{speed:11,up:7,out:6});});backCrack(eOut(seg(t,.62,.9)));burst([DROP[0],DROP[1],BZ-.4],'#fff',seg(t,.62,1.05),8);},end(o){backCrack(o);}},
  [BATT]:{d:1.5,pose:{rx:.02,ry:-.24,s:1.02},run(t){const p=eIO(seg(t,.15,1.15));v.batt=lerp(1,.08,p);for(let i=0;i<7;i++)if(t>.2+i*.12)once('b'+i,()=>bolts([0,2.2,FZ+.4],1,{speed:7,up:7,out:5,size:.9,life:1.1}));fx.rx=.2*p*(1-seg(t,1.25,1.5));fx.y=-.5*p*(1-seg(t,1.25,1.5));fx.rz=-.05*Math.sin(t*9)*(1-p);draw();},end(o){v.batt=o?.08:1;}},
  [CHARGE]:{d:1.75,pose:{rx:-.42,ry:-.3,rz:.05,y:3.4,s:1},run(t){plug.visible=true;const I=-H/2-.05,A=-H/2-1.4,off=-H/2-7;let y=t<.3?lerp(off,A,eOut(seg(t,0,.3))):t<.42?lerp(A,I,eIn(seg(t,.3,.42))):t<.62?I:t<.78?lerp(I,A,back(seg(t,.62,.78))):t<.98?A:t<1.08?lerp(A,I,eIn(seg(t,.98,1.08))):t<1.24?I:lerp(I,A,back(seg(t,1.24,1.45)));
    plug.position.set(0,y,0);const on=(t>.42&&t<.6)||(t>1.08&&t<1.2);if(+on!==v.charge){v.charge=+on;draw();}if(t>.42)once('s',()=>{thud(.5);sparks([0,-H/2-.3,.3],14,{speed:9,up:0});});if(t>1.08)once('s2',()=>{thud(.7);sparks([0,-H/2-.3,.3],22,{speed:12,up:0});});flash([0,-H/2-.3,.6],seg(t,1.08,1.3),6);},end(o){plug.visible=!!o;plug.position.set(0,-H/2-1.4,0);v.charge=0;}},
  [CAM]:{d:1.6,pose:{rx:.08,ry:PI-.34,y:-2.6,s:1.12},run(t){const f1=seg(t,.5,.74),f2=seg(t,.78,1.02);flash([1.75,5.35,BZ-1],f1>0&&f1<1?f1:f2,f1<1?14:24);bulb.material.emissiveIntensity=(f1>0&&f1<1)||(f2>0&&f2<1)?4:.4;const p=seg(t,1.02,1.2);cross.visible=p>0;cross.scale.setScalar(lerp(3.4,1,eIn(p)));cross.rotation.z=(1-p)*1.2;if(p===1)once('x',()=>{thud(.8);shards([-1.1,5.35,BZ-.6],12,{speed:7});});},end(o){cross.visible=!!o;cross.scale.setScalar(1);cross.rotation.z=0;bulb.material.emissiveIntensity=.4;}},
  [SPK]:{d:1.5,pose:{rx:-.4,ry:.24,y:1.6,s:.95},run(t){const live=1-seg(t,.85,1);waves.forEach((m,i)=>{const p=((t*1.7+i*.25)%1),x=i%2?1.8:-1.8;m.visible=t<1&&t>i*.08;m.position.set(x,-H/2-.2-p*3.4,0);m.scale.setScalar(.35+p*1.5);m.material.opacity=(1-p)*live;});fx.x=Math.sin(t*95)*.09*live;fx.rz=Math.sin(t*70)*.012*live;const q=seg(t,.95,1.2);if(q>0){v.mute=back(q);draw();once('m',()=>{thud(.5);sparks([1.8,-H/2,0],10,{speed:7,up:0});});}},end(o){v.mute=o;waves.forEach(m=>m.visible=false);}},
  [WATER]:{d:1.7,pose:{rx:-.08,ry:.24,s:.98},run(t){const p=seg(t,.05,.42);drop.visible=p<1;drop.position.set(cur.x,lerp(13,1.5,eIn(p)),4);drop.scale.set(1-.18*p,1+.3*p,1-.18*p);if(p===1)once('w',()=>{thud(.7);splash([0,1.5,FZ+.5],44,{speed:11,up:6,out:9});});beads.visible=t>.42;beads.children.forEach((m,i)=>{const q=back(seg(t,.42+i*.012,.62+i*.012));m.scale.set(q,q*1.2,.45*q);});v.water=eOut(seg(t,.42,1.6));v.phase=t*(1-seg(t,1.3,1.7)*.3);burst([0,1.5,FZ+.4],'#7cc4ff',seg(t,.42,.95),7);fx.z=-1.2*Math.sin(PI*seg(t,.42,.75));draw();},end(o){v.water=o;beads.visible=!!o;beads.children.forEach(m=>m.scale.set(1,1.2,.45));drop.visible=false;}},
  [DEAD]:{d:1.6,pose:{rx:0,ry:-.52,s:1},run(t){const press=[.25,.85,1.15].reduce((a,s)=>a+Math.sin(PI*seg(t,s,s+.2)),0);power.position.x=W/2+.05-press*.13;fx.ry=.05*press;for(const[i,s]of[.33,.93,1.23].entries())if(t>s&&t<s+.3)burst([W/2+.3,2.6,0],'#f26a1b',seg(t,s,s+.3),2.2);if(t>.35)once('p',()=>thud(.35));v.off=seg(t,.38,.8);draw();},end(o){v.off=o;power.position.x=W/2+.05;}},
  [SOFT]:{d:1.5,pose:{rx:0,ry:-.12,s:1.02},run(t){const k=1-seg(t,1.2,1.5),q=Math.floor(t*16);v.glitch=lerp(.55,1,k);v.phase=t;v.pop=Math.min(4,Math.floor(seg(t,.25,1.05)*4.99));fx.x=((q*7)%5-2)*.14*k;fx.rz=((q*3)%5-2)*.018*k;fx.ry=((q*5)%7-3)*.05*k;for(let i=1;i<5;i++)if(v.pop>=i)once('e'+i,()=>{shake=.3;});draw();},end(o){v.glitch=o?.55:0;v.pop=o?4:0;v.phase=1.5;}},
  [OTHER]:{d:1.7,pose:{rx:-.02,ry:-.2,s:.96},run(t){lensBox.visible=t<1.15;const p=eIO(seg(t,.12,1)),i=eOut(seg(t,0,.2)),o=eIn(seg(t,.95,1.15));lensBox.position.set(lerp(-1.6,1.4,.5-.5*Math.cos(p*PI*3))+(1-i)*-9+o*11,lerp(4.6,-3.6,p),2.4);lensBox.rotation.z=.25*Math.sin(t*5);const q=seg(t,1.08,1.28);note.visible=q>0;note.position.z=FZ+.16+(1-eIn(q))*8;note.rotation.z=-.14+(1-q)*1.3;if(q===1)once('n',()=>thud(.5));},end(o){note.visible=!!o;note.position.z=FZ+.16;note.rotation.z=-.14;lensBox.visible=false;}},
  search:{d:1.5,run(t){S[OTHER].run(Math.min(t,1.07));if(t>1.07){const o=eIn(seg(t,1.07,1.4));lensBox.position.set(1.4+o*12,-3.6-o*2,2.4);}note.visible=false;},end(){lensBox.visible=note.visible=false;}},
  queued:{d:1.6,run(t){const p=seg(t,.15,.5);tag.visible=p>0;tag.position.set(1.3,-1.2+(1-eIn(p))*9,FZ+.25+(1-p)*5);if(p===1)once('q',()=>{thud(.7);});tag.rotation.z=p<1?-.5*(1-p):.5*Math.exp(-(t-.5)*3.2)*Math.sin((t-.5)*11);burst([1.3,-3.2,FZ+.4],'#ffc46b',seg(t,.5,.95),6);fx.z=-1*Math.sin(PI*seg(t,.5,.8));},end(o){tag.visible=!!o;tag.position.set(1.3,-1.2,FZ+.25);tag.rotation.z=0;}},
  fixing:{d:.9,run(t){bench();shop.group.visible=true;const p=eIO(seg(t,0,.45)),q=back(seg(t,.3,.9));phone.visible=p<1;phone.scale.setScalar(Math.max(.001,1-p));fx.ry=PI*2*p;fx.y=-3*p;grow=Math.max(.001,q);},end(o){if(o)bench();if(shop)shop.group.visible=!!o;phone.visible=!o;phone.scale.setScalar(1);grow=1;key.castShadow=gl.shadowMap.enabled=!!o&&!lite;}},
  ready:{d:2,run(t){fx.ry=-2*PI*(1-eOut(seg(t,.35,1.35)));fx.y=Math.sin(PI*seg(t,.35,1.1))*1.3;const p=seg(t,1.05,1.35);v.tick=p?back(p):0;if(p>0)once('r',()=>paper([0,1,1.5],66,{speed:14,up:11,out:9,g:15,life:2.4,size:1.1}));burst([0,-1.6,FZ+.4],'#fff',seg(t,1.05,1.6),9);draw();},end(o){v.tick=o;}},
  picked_up:{d:1.9,run(t){bag.visible=true;const p=back(seg(t,.25,.7));bag.position.set(0,-13+p*8.4,0);const up=eOut(seg(t,0,.4)),dn=eIn(seg(t,.85,1.15));fx.y=(up-dn)*8.6;fx.ry=-2*PI*(1-eIO(seg(t,0,.75)));if(dn===1)once('b',()=>thud(.6));bag.scale.set(1+.05*Math.sin(PI*seg(t,1.15,1.4)),1-.06*Math.sin(PI*seg(t,1.15,1.4)),1);if(t>1.18)once('c',()=>paper([0,5,1.5],40,{speed:11,up:9,out:7,g:15,life:2,size:1}));},end(o){bag.visible=!!o;bag.position.set(0,-4.6,0);bag.scale.setScalar(1);}},
  turn:{d:.95,run(t){fx.ry=-2*PI*(1-eOut(seg(t,0,.95)));fx.y=Math.sin(PI*seg(t,0,.7))*.8;},end(){}},
  heal:{d:.7,run(t){fx.y=Math.sin(PI*seg(t,0,.5))*1;fx.ry=2*PI*(eIO(seg(t,0,.7))-1);burst([0,0,FZ+.5],'#fff',seg(t,.05,.6),9);},end(){}},
  done:{d:1.6,run(t){fx.ry=-4*PI*(1-eOut(seg(t,0,1.15)));fx.y=Math.sin(PI*seg(t,0,.9))*1.6;if(t>.55)once('c',()=>paper([0,2,1.5],66,{speed:14,up:11,out:9,g:15,life:2.4,size:1.1}));},end(){}}
 };
 let anim=null,lastIssue=null;
 function finish(){if(!anim)return;const a=anim;anim=null;for(const k in fx)fx[k]=0;shock.visible=glow.visible=hammer.visible=false;S[a.k].end(st.issues.includes(a.k)||st.track===a.k?1:0);draw();}
 function play(k){finish();if(still||document.hidden){S[k].end(st.issues.includes(k)||st.track===k?1:0);draw();return;}fired=new Set();anim={k,t:0};}

 // ---- camera moves ----
 const POSE={wide:{0:{ry:-.62,rx:.1,rz:.05,s:1.04},1:{ry:PI-.62,rx:.08,s:1.04},2:{ry:-.42,rx:.04,s:.98},done:{s:.9,y:-.5}},small:{0:{ry:-.6,rz:.08,s:1.7,y:-3.8},1:{ry:PI-.55,s:1.5,y:-3.4},2:{ry:-.4,s:1.02},done:{s:.96,y:-.5}}},TRACK={search:{ry:-.36,rx:.03,s:.92,y:-.7},queued:{ry:-.3,rx:.04,s:.92,y:-.7},fixing:{ry:-.3,s:1},ready:{ry:-.2,s:.92,y:-.7},picked_up:{ry:-.12,s:.76,y:1.3}};
 const cur={rx:.4,ry:-2.4,rz:0,x:0,y:0,s:.8};let lite=false,slow=0,spin={x:0,y:0},vel=0,drag=null,last=0,run=true;
 function resize(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;gl.setSize(r.width,r.height,false);cam.aspect=r.width/r.height;cam.updateProjectionMatrix();gl.render(scene,cam);/* resizing clears the canvas: redraw now so it never blinks */}
 function tick(t){if(!run)return;requestAnimationFrame(tick);if(t-last<15)return;const gap=t-last,dt=Math.min(.05,gap/1000||.016);last=t;
  // Slow device: after about 40 slow frames, draw at lower detail and without shadows.
  if(!lite&&gap<1000&&(slow=gap>40?slow+1:Math.max(0,slow-1))>40){lite=true;gl.setPixelRatio(1);key.castShadow=gl.shadowMap.enabled=false;resize();}const narrow=cam.aspect>.95,set=narrow?POSE.small:POSE.wide;
  let p=st.track?TRACK[st.track]:st.ticket?set.done:set[st.step];const hold=anim&&S[anim.k].pose?anim.k:st.step===2&&[CAM,GLASS].includes(lastIssue)?lastIssue:null;if(hold&&!st.ticket&&!st.track)p=S[hold].pose;
  const k=still?1:1-Math.exp(-dt*(anim?9:5.2));for(const q in cur)cur[q]+=((p[q]??(q==='s'?1:0))-cur[q])*k;
  if(anim){anim.t+=dt;for(const q in fx)fx[q]=0;S[anim.k].run(anim.t);if(anim.t>=S[anim.k].d)finish();}
  shake*=Math.exp(-dt*9);const jx=(Math.random()-.5)*shake*.9,jy=(Math.random()-.5)*shake*.9;
  if(!drag){spin.y+=vel*dt;vel*=Math.exp(-dt*2.6);const c=Math.round(spin.y/(2*PI))*2*PI;spin.y+=(c-spin.y)*(1-Math.exp(-dt*(anim?6:1.1)));spin.x*=Math.exp(-dt*2);}
  const w=still?0:1;root.position.set(cur.x+jx,cur.y+jy,0);phone.position.set(fx.x,fx.y+Math.sin(t/1500)*.12*w,fx.z);phone.rotation.set(cur.rx+spin.x+fx.rx+Math.sin(t/1700)*.03*w,cur.ry+spin.y+fx.ry+Math.sin(t/2300)*.07*w,cur.rz+fx.rz);shadow.position.y=-2.4+fx.y*.3;
  if(shop?.group.visible){const at=still?6.9:shopT,was=at%LOOP;shop.pose(at,still?0:t/1000,narrow,spin.x,spin.y);shop.group.scale.multiplyScalar(grow);if(!still&&!anim){const now=(shopT+=dt)%LOOP;shop.events.forEach((e,i)=>{if(was<e&&now>=e)i===4||i===6?0:(i===9?paper:sparks).at(i===9||i===5?shop.center():shop.glow(),i===9?40:i===5?14:6,i===9?{speed:11,up:9,out:5,g:15,life:2,size:.9}:{speed:5,up:3,out:4,size:.8,life:.7});});}}
  if(bag.visible){bag.position.x=cur.x+jx;bag.rotation.y=cur.ry+Math.sin(t/2300)*.07*w;shadow.visible=false;}else shadow.visible=!shop?.group.visible;
  if(plug.visible&&!anim)plug.position.y=-H/2-1.4+Math.sin(t/260)*.2*w;
  for(let i=bits.length;i--;){const b=bits[i];b.age+=dt;if(b.age>b.life){b.m.visible=false;bits.splice(i,1);continue;}b.v[1]-=b.g*dt;b.m.position.x+=b.v[0]*dt;b.m.position.y+=b.v[1]*dt;b.m.position.z+=b.v[2]*dt;b.m.rotation.x+=b.w[0]*dt;b.m.rotation.y+=b.w[1]*dt;b.m.scale.setScalar(b.s*clamp((b.life-b.age)*4));}
  const vis=16.6/cur.s;cam.position.set(0,0,vis/2/Math.tan(cam.fov*PI/360));if(cam.aspect<.62)cam.position.z*=.62/cam.aspect;cam.updateProjectionMatrix();gl.render(scene,cam);}
 canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];spin.y+=dx*.011;vel=dx*.5;spin.x=clamp(spin.x+dy*.006,-.9,.9);drag=[e.clientX,e.clientY];});
 for(const n of['pointerup','pointercancel'])canvas.addEventListener(n,()=>{drag=null;});
 document.addEventListener('visibilitychange',()=>{const was=run;run=!document.hidden;if(run&&!was)requestAnimationFrame(tick);});
 const paintNote=()=>{const c=noteT.x;c.fillStyle='#ffe14d';c.fillRect(0,0,256,256);c.fillStyle='#17191c';c.font=`700 210px ${FONT}`;c.textAlign='center';c.fillText('?',128,202);noteT.t.needsUpdate=true;};
 frontCrack(0);backCrack(0);paintNote();draw();new ResizeObserver(resize).observe(canvas);resize();requestAnimationFrame(tick);
 document.fonts?.load(`700 40px "Instrument Sans"`).then(()=>{paintNote();bag.userData.label();shop?.label();draw();}).catch(()=>{});
 return{
  set(n){const was=st.issues,step=st.step,tk=st.ticket,tr=st.track;Object.assign(st,n);
   if(n.track){if(n.tag)paintTag(n.tag);if(tr!==st.track){if(anim){const a=anim.k;finish();S[a].end(0);}if(tr)S[tr].end(0);play(st.track);}else if(n.again)play('turn');draw();return;}
   if(st.ticket&&!tk){lastIssue=null;finish();for(const i of was)S[i].end(0);st.issues=[];play('done');}
   else if(n.issues){const on=st.issues.filter(i=>!was.includes(i)),off=was.filter(i=>!st.issues.includes(i));off.forEach(i=>{if(anim?.k===i)finish();S[i].end(0);});if(on.length){on.slice(0,-1).forEach(i=>S[i].end(1));lastIssue=on.at(-1);play(lastIssue);}else if(off.length){lastIssue=null;play('heal');}}
   if(st.step!==step&&!st.ticket)play('turn');draw();}
 };
}
// The page works without this file; it hands over once the phone is ready.
const canvas=document.getElementById('phone3d');
if(canvas)try{const p=createPhone(canvas);window.PhoneFix3D=p;window.dispatchEvent(new Event('pf:phone3d'));}catch(e){document.body.classList.add('no3d');}
