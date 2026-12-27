import * as T from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
const W=7.2,H=15,R=1.2,D=.8,PI=Math.PI;
function rr(w,h,r,S=T.Shape){const s=new S(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,PI/2,PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,PI,PI*1.5);return s;}
function flat(w,h,r){const g=new T.ShapeGeometry(rr(w,h,r),24),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);return g;}
function slab(w,h,r,d,b=.04){const g=new T.ExtrudeGeometry(rr(w-2*b,h-2*b,r-b),{depth:Math.max(.001,d-2*b),bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:24});g.translate(0,0,-d/2+b);return g;}
const M=(c,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:.35,metalness:0,...o});
export function createPhone(canvas){
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const gl=new T.WebGLRenderer({canvas,alpha:true,antialias:true});gl.setPixelRatio(Math.min(2,devicePixelRatio||1));gl.toneMapping=T.NeutralToneMapping;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(26,1,1,200),pm=new T.PMREMGenerator(gl);scene.environment=pm.fromScene(new RoomEnvironment(),.03).texture;
 const key=new T.DirectionalLight('#fff',1.6);key.position.set(-8,12,14);scene.add(key);
 const root=new T.Group(),phone=new T.Group();scene.add(root);root.add(phone);
 const add=(g,m,x=0,y=0,z=0,p=phone)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;};
 // ---- body ----
 const metal=M('#333',{metalness:1,roughness:.28}),backM=M('#333',{roughness:.3,clearcoat:1,clearcoatRoughness:.12}),black=M('#08080a',{roughness:.12,clearcoat:1}),dark=M('#050505',{roughness:.6});
 const ring=rr(W-.12,H-.12,R-.06);ring.holes.push(rr(W-.5,H-.5,R-.25,T.Path));
 const fg=new T.ExtrudeGeometry(ring,{depth:D-.16,bevelEnabled:true,bevelSize:.06,bevelThickness:.08,bevelSegments:5,curveSegments:28});fg.translate(0,0,-(D-.16)/2);
 const frame=new T.Group();phone.add(frame);add(fg,metal,0,0,0,frame);
 add(slab(.12,1.9,.06,.32,.03),metal,W/2+.03,2.6,0,frame);add(slab(.12,1.1,.06,.32,.03),metal,-W/2-.03,3.7,0,frame);add(slab(.12,1.1,.06,.32,.03),metal,-W/2-.03,2.2,0,frame);
 const port=add(new T.CapsuleGeometry(.13,.75,6,16),dark,0,-H/2+.05,0,frame);port.rotation.z=PI/2;
 for(const s of[-1,1])for(let i=0;i<4;i++)add(new T.SphereGeometry(.085,12,8),dark,s*(1.35+i*.32),-H/2+.02,0,frame);
 const front=new T.Group(),back=new T.Group();phone.add(front,back);
 add(slab(W-.16,H-.16,R-.08,.1),black,0,0,0,front);
 const cv=document.createElement('canvas');cv.width=680;cv.height=1440;const cx=cv.getContext('2d'),tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const SW=W-.56,SH=SW*1440/680;add(flat(SW,SH,R-.32),new T.MeshBasicMaterial({map:tex,toneMapped:false}),0,0,.056,front);
 add(flat(W-.2,H-.2,R-.1),new T.MeshPhysicalMaterial({color:'#000',transparent:true,opacity:.07,roughness:.05,metalness:0,clearcoat:1,envMapIntensity:1.5}),0,0,.075,front);
 const ck=document.createElement('canvas');ck.width=512;ck.height=1068;const ctx=new T.CanvasTexture(ck);ctx.colorSpace=T.SRGBColorSpace;ctx.anisotropy=8;const crack=add(flat(W-.2,H-.2,R-.1),new T.MeshBasicMaterial({map:ctx,transparent:true,toneMapped:false,depthWrite:false}),0,0,.09,front);crack.renderOrder=3;crack.visible=false;
 (()=>{const c=ck.getContext('2d');let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;const O=[345,690],N=13,rays=[];
  for(let i=0;i<N;i++){const a=i/N*PI*2+(r()-.5)*.35,pts=[O];let d=0,b=a;while(d<900){d+=45+r()*95;b+=(r()-.5)*.28;pts.push([O[0]+Math.cos(b)*d,O[1]+Math.sin(b)*d]);}rays.push(pts);}
  const line=(p,w)=>{for(const[st,lw,o]of[['rgba(0,0,0,.55)',w+1.6,1.4],['rgba(255,255,255,.95)',w,0]]){c.strokeStyle=st;c.lineWidth=lw;c.beginPath();p.forEach((q,i)=>c[i?'lineTo':'moveTo'](q[0]+o,q[1]+o));c.stroke();}};
  c.lineJoin='bevel';rays.forEach((p,i)=>{for(let k=1;k<4;k++){const q=rays[(i+1)%N];if(p[k]&&q[k]&&r()>.22){if(k===1){c.fillStyle=`rgba(255,255,255,${.12+r()*.4})`;c.beginPath();c.moveTo(...O);c.lineTo(...p[1]);c.lineTo(...q[1]);c.fill();}line([p[k],q[k]],2.6);}}});rays.forEach(p=>line(p,3.8));ctx.needsUpdate=true;})();
 // ---- back + cameras ----
 add(slab(W-.16,H-.16,R-.08,.1),backM,0,0,0,back);const bar=M('#222',{metalness:.9,roughness:.3});add(slab(5.7,1.75,.87,.32,.08),bar,0,5.35,-.18,back);
 const lens=x=>{const g=new T.Group();g.position.set(x,5.35,-.36);g.rotation.x=-PI/2;back.add(g);add(new T.CylinderGeometry(.64,.66,.16,40),metal,0,0,0,g);add(new T.CylinderGeometry(.54,.54,.18,40),black,0,.01,0,g);add(new T.SphereGeometry(.34,24,16),M('#152a66',{roughness:.05,clearcoat:1,metalness:.5}),0,-.18,0,g).scale.y=.0+.5;return g;};
 lens(-1.85);lens(-.35);add(new T.SphereGeometry(.24,20,12),M('#fff6d8',{emissive:'#fff1c0',emissiveIntensity:.4}),1.75,5.35,-.34,back).scale.z=.4;
 const red=new T.MeshBasicMaterial({color:'#ff2d2d',toneMapped:false});const camX=new T.Group();back.add(camX);for(const a of[PI/4,-PI/4]){const m=add(slab(3.6,.3,.12,.14),red,-1.1,5.35,-.85,camX);m.rotation.z=a;}camX.visible=false;
 // ---- inside (exploded design) ----
 const inside=new T.Group();phone.add(inside);const part={};
 const boardM=M('#0d8a57',{roughness:.5}),steel=M('#c9ced6',{metalness:1,roughness:.3}),chip=M('#16181d',{roughness:.45}),gold=M('#e6b34a',{metalness:1,roughness:.3});
 part.board=new T.Group();part.battery=new T.Group();part.camera=new T.Group();part.speaker=new T.Group();part.port=new T.Group();Object.values(part).forEach(g=>inside.add(g));
 add(slab(2.6,8.2,.25,.12),boardM,-1.85,1.2,0,part.board);for(const[x,y,w,h]of[[-1.85,3.7,1.8,1.6],[-1.6,1.7,1.4,1.4],[-2.2,-.2,1.1,1.2],[-1.4,-1.6,1.3,.8]])add(slab(w,h,.08,.2,.02),chip,x,y,.14,part.board);for(let i=0;i<9;i++)add(slab(.18,.3,.03,.12,.01),gold,-2.9+i*.26,-2.5,.1,part.board);
 add(slab(3.2,8.4,.3,.42,.06),M('#22252c',{roughness:.5}),1.35,.6,0,part.battery);add(slab(3.2,.7,.2,.44,.06),M('#ff7a1f'),1.35,4.2,.01,part.battery);
 for(const x of[-.6,.9]){add(slab(1.3,1.3,.2,.45,.05),steel,x+.9,6,0,part.camera);const l=add(new T.CylinderGeometry(.42,.42,.3,32),black,x+.9,6,-.3,part.camera);l.rotation.x=PI/2;}
 add(slab(2.6,1.5,.25,.4,.05),steel,1.75,-5.8,0,part.speaker);for(let i=0;i<5;i++)add(new T.SphereGeometry(.12,12,8),dark,.9+i*.42,-5.8,.2,part.speaker);
 add(slab(2.4,1.1,.12,.16),boardM,-1.4,-5.9,0,part.port);add(slab(1.1,.7,.15,.4,.05),gold,-1.2,-6.4,.06,part.port);
 const hot=new Map();Object.entries(part).forEach(([k,g])=>g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();(hot.get(k)||hot.set(k,[]).get(k)).push(o.material);}}));
 // ---- extras ----
 const plug=new T.Group();phone.add(plug);const white=M('#fff',{roughness:.4});add(slab(.72,.7,.12,.24,.03),steel,0,.35,0,plug);add(slab(1.15,1.5,.25,.55,.1),white,0,-.7,0,plug);
 add(new T.TubeGeometry(new T.CatmullRomCurve3([[0,-1.4,0],[0,-3,.2],[1.4,-4.6,.8],[4.6,-5.4,.4],[9,-4.4,-1]].map(p=>new T.Vector3(...p))),48,.17,12),white,0,0,0,plug);plug.visible=false;
 const nc=document.createElement('canvas');nc.width=nc.height=256;{const c=nc.getContext('2d');c.fillStyle='#ffe14d';c.fillRect(0,0,256,256);c.fillStyle='#21140e';c.font='800 210px Gabarito,sans-serif';c.textAlign='center';c.fillText('?',128,202);}
 const nt=new T.CanvasTexture(nc);nt.colorSpace=T.SRGBColorSpace;const note=add(new T.PlaneGeometry(2.7,2.7,8,8),new T.MeshBasicMaterial({map:nt,side:T.DoubleSide,toneMapped:false}),1.7,-3.9,.6);note.rotation.z=-.14;{const p=note.geometry.attributes.position;for(let i=0;i<p.count;i++){const y=(1.35-p.getY(i))/2.7;p.setZ(i,y*y*.55);}}note.visible=false;
 const drops=new T.Group();phone.add(drops);{let s=5;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<34;i++){const q=.1+r()*.3,m=add(new T.SphereGeometry(q,18,12),M('#d8f1ff',{transparent:true,opacity:.5,roughness:.02,clearcoat:1,envMapIntensity:2.4}),(r()-.5)*6,(r()-.5)*13.4,.5,drops);m.scale.z=.45;m.scale.y=1+r()*.4;}}drops.visible=false;
 const sc=document.createElement('canvas');sc.width=sc.height=256;{const c=sc.getContext('2d');c.filter='blur(22px)';c.fillStyle='#000';c.beginPath();c.roundRect(68,40,120,176,24);c.fill();}
 const shadow=add(new T.PlaneGeometry(15,21.5),new T.MeshBasicMaterial({map:new T.CanvasTexture(sc),transparent:true,depthWrite:false,opacity:.5}),0,0,-3,root);shadow.renderOrder=-1;
 const bench=new T.Group();root.add(bench);{const h=M('#ff7a1f',{roughness:.45}),d=new T.Group();d.position.set(-7.4,.4,-.5);d.rotation.z=-.22;bench.add(d);add(new T.CylinderGeometry(.62,.72,5,8),h,0,3.4,0,d);add(new T.CylinderGeometry(.5,.62,.5,20),M('#222'),0,6.1,0,d);add(new T.CylinderGeometry(.17,.17,5.4,16),steel,0,-1.7,0,d);
  for(const[x,y]of[[5.6,4.8],[6.6,3.2],[5.4,2.2],[6.9,-3.6],[5.9,-5]]){const g=new T.Group();g.position.set(x,y,-.6);g.rotation.set(.5,.4,x);bench.add(g);const a=add(new T.CylinderGeometry(.34,.34,.16,20),steel,0,0,.2,g);a.rotation.x=PI/2;const b=add(new T.CylinderGeometry(.14,.1,.7,12),steel,0,0,-.15,g);b.rotation.x=PI/2;}}
 // ---- screen ----
 let th={},st={step:0,issues:[],name:'',device:'',time:'9:41',ticket:''};
 function draw(){if(!th.wall)return;const c=cx,w=680,h=1440,is=x=>st.issues.includes(x),f=th.font||'Gabarito';c.save();c.fillStyle=th.wall[0];c.fillRect(0,0,w,h);th.paint&&th.paint(c,w,h);c.textAlign='center';c.fillStyle=th.ink;
  if(st.ticket){const m=/^(.*-)([^-]+)$/.exec(st.ticket)||['','',st.ticket];c.font=`600 46px ${f}`;c.fillText('Your ticket',w/2,330);c.font=`700 54px ${f}`;c.fillText(m[1],w/2,410);c.font=`800 220px ${f}`;c.fillText(m[2],w/2,610,600);c.font=`600 46px ${f}`;c.fillText(st.device,w/2,710,560);}
  else{const g=is('Software issue')?26:0;c.font=`800 212px ${f}`;c.fillText(st.time,w/2+g,410,600);c.font=`600 50px ${f}`;const n=st.name.split(/\s+/)[0],t=n&&st.device?n+'’s '+st.device:st.device||(n?n+'’s phone':'Your phone');c.fillText(t,w/2-g,500,570);
   const low=is('Battery drains fast'),bx=w/2-120,by=570;c.lineWidth=11;c.strokeStyle=th.ink;c.beginPath();c.roundRect(bx,by,226,96,22);c.stroke();c.fillRect(bx+236,by+32,12,32);c.fillStyle=low?'#ff2d2d':th.ink;c.beginPath();c.roundRect(bx+16,by+16,low?26:194,64,9);c.fill();
   if(is('Speaker / mic')){c.strokeStyle=c.fillStyle=th.ink;c.lineWidth=16;c.lineCap='round';c.beginPath();c.moveTo(200,870);c.lineTo(250,870);c.lineTo(320,805);c.lineTo(320,995);c.lineTo(250,930);c.lineTo(200,930);c.closePath();c.fill();c.strokeStyle='#ff2d2d';c.lineWidth=24;c.beginPath();c.moveTo(380,850);c.lineTo(480,950);c.moveTo(480,850);c.lineTo(380,950);c.stroke();}
   if(is('Software issue')){for(const[x,y,a,b,k]of[[0,300,420,40,'#ff2d7a'],[260,350,420,26,'#19e0ff'],[0,470,280,30,'#fff'],[120,1050,560,52,'#19e0ff'],[0,1130,380,30,'#ff2d7a'],[300,1190,380,18,'#fff']]){c.fillStyle=k;c.fillRect(x,y,a,b);}}
   if(is('Water damage')){const y=1000;c.fillStyle='rgba(20,110,230,.82)';c.beginPath();c.moveTo(0,y);for(let x=0;x<=w;x+=20)c.lineTo(x,y+Math.sin(x/54)*24);c.lineTo(w,h);c.lineTo(0,h);c.fill();}
   if(is("Won't turn on")){c.fillStyle='rgba(4,4,6,.97)';c.fillRect(0,0,w,h);c.strokeStyle='#5b5b66';c.lineWidth=16;c.lineCap='round';c.beginPath();c.arc(w/2,700,58,-PI/2+.6,PI*1.5-.6);c.moveTo(w/2,620);c.lineTo(w/2,690);c.stroke();}}
  c.fillStyle='#050506';c.beginPath();c.arc(w/2,66,26,0,7);c.fill();c.restore();tex.needsUpdate=true;
 }
 // ---- motion ----
 const FOCUS={'Camera problem':{rx:.12,ry:PI-.42,rz:0,y:-4.2,s:1.25},'Not charging':{rx:-.5,ry:-.35,rz:.06,y:4,s:1.05},'Speaker / mic':{rx:-.4,ry:.3,rz:0,y:2.6,s:1},'Cracked screen':{rx:-.06,ry:-.36,rz:0,y:0,s:1.05},'Water damage':{rx:-.1,ry:.34,rz:0,y:1.2,s:1.05},"Won't turn on":{rx:0,ry:-.62,rz:0,y:-1,s:1.05}};
 const cur={rx:.4,ry:-2.4,rz:0,x:0,y:0,s:.9,e:0};let focus=null,until=0,spin={x:0,y:0},vel=0,drag=null,last=0,run=true;
 function resize(){const r=canvas.parentElement.getBoundingClientRect();if(!r.width||!r.height)return;gl.setSize(r.width,r.height,false);cam.aspect=r.width/r.height;}
 new ResizeObserver(resize).observe(canvas.parentElement);
 function frameFn(t){if(!run)return;requestAnimationFrame(frameFn);if(t-last<15)return;const dt=Math.min(.05,(t-last)/1000||.016);last=t;const narrow=cam.aspect>.95,base=(narrow?th.small:th.wide)||th.wide,p={...base.all,...(st.ticket?base.done:base[st.step])};
  if(focus&&t<until&&!st.ticket){const f=FOCUS[focus];if(f)Object.assign(p,{...f,s:f.s*(p.s||1),y:f.y*(narrow?1:.25),e:p.e});}
  const k=still?1:1-Math.exp(-dt*5.2);for(const q in cur)cur[q]+=((p[q]??(q==='s'?1:0))-cur[q])*k;
  if(!drag){spin.y+=vel*dt;vel*=Math.exp(-dt*2.6);const c=Math.round(spin.y/(2*PI))*2*PI;spin.y+=(c-spin.y)*(1-Math.exp(-dt*1.1));spin.x*=Math.exp(-dt*2);}
  const w=still?0:1;root.position.set(cur.x,cur.y,0);phone.rotation.set(cur.rx+spin.x+Math.sin(t/1700)*.035*w,cur.ry+spin.y+Math.sin(t/2300)*.09*w*(th.sway??1),cur.rz);phone.position.y=Math.sin(t/1500)*.12*w*(th.sway??1);
  const e=cur.e;front.position.z=D/2-.02+e*4.6;back.position.z=-D/2+.02-e*4;frame.position.z=-e*1.6;inside.visible=e>.02;inside.position.z=e*.9;part.battery.position.z=e*.9;part.board.position.z=-e*.2;part.camera.position.z=e*.4;
  drops.position.z=front.position.z-D/2;note.position.z=front.position.z+.16;crack.visible=st.issues.includes('Cracked screen');note.visible=st.issues.includes('Other');drops.visible=st.issues.includes('Water damage');camX.visible=st.issues.includes('Camera problem');
  const ch=st.issues.includes('Not charging');plug.visible=ch;plug.position.set(0,-H/2-1.25+Math.sin(t/260)*.22*w,frame.position.z);
  shadow.position.set(th.shadow[0],th.shadow[1],th.shadow[2]);shadow.rotation.z=cur.rz;shadow.material.opacity=th.shadow[3];shadow.visible=!st.ticket||true;
  const vis=16.6/cur.s;cam.position.set(0,0,vis/2/Math.tan(cam.fov*PI/360));if(cam.aspect<.62)cam.position.z*=.62/cam.aspect;cam.updateProjectionMatrix();gl.render(scene,cam);}
 canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];spin.y+=dx*.011;vel=dx*.5;spin.x=Math.max(-.9,Math.min(.9,spin.x+dy*.006));drag=[e.clientX,e.clientY];});
 for(const n of['pointerup','pointercancel'])canvas.addEventListener(n,()=>{drag=null;});
 document.addEventListener('visibilitychange',()=>{run=!document.hidden;if(run)requestAnimationFrame(frameFn);});
 const PART={'Battery drains fast':'battery','Not charging':'port','Camera problem':'camera','Speaker / mic':'speaker',"Won't turn on":'board','Software issue':'board'};
 return{theme(t){th=t;metal.color.set(t.metal);metal.roughness=t.metalRough??.28;backM.color.set(t.back);bar.color.set(t.back);bench.visible=!!t.bench;draw();if(!frameFn.on){frameFn.on=true;resize();requestAnimationFrame(frameFn);}},
  set(v){Object.assign(st,v);draw();for(const[k,ms]of hot){const on=st.issues.some(i=>PART[i]===k);ms.forEach(m=>{m.emissive.set(on?'#ff5a00':'#000');m.emissiveIntensity=on?.9:0;});}},
  look(i){focus=th.noFocus&&i!=='Camera problem'?null:i;until=performance.now()+2400;}};
}
