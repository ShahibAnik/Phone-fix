// The "Fixing" scene on the tracking page (D038): a technician at the bench repairs a phone, start to finish, on repeat.
import * as T from 'three';
const PI=Math.PI,V=(x,y,z)=>new T.Vector3(x,y,z),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),seg=(t,a,b)=>clamp((t-a)/(b-a)),io=p=>p<.5?4*p*p*p:1-(-2*p+2)**3/2,out=p=>1-(1-p)**3;
// Value at time t from [time, ...numbers] keys, easing between them.
function at(keys,t){if(t<=keys[0][0])return keys[0].slice(1);for(let i=1;i<keys.length;i++)if(t<keys[i][0]){const a=keys[i-1],b=keys[i],p=io((t-a[0])/(b[0]-a[0]));return a.slice(1).map((v,k)=>v+(b[k+1]-v)*p);}return keys.at(-1).slice(1);}
export const LOOP=17;
export function createWorkshop({slab,rr,M,B,font}){
 const g=new T.Group();g.visible=false;
 const add=(geo,m,x=0,y=0,z=0,p=g)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;};
 const group=(x=0,y=0,z=0,p=g)=>{const o=new T.Group();o.position.set(x,y,z);p.add(o);return o;};
 const cyl=(a,b,h,n=28)=>new T.CylinderGeometry(a,b,h,n),cap=(r,l)=>new T.CapsuleGeometry(r,l,8,20),ball=(r,n=28)=>new T.SphereGeometry(r,n,Math.round(n*.7));
 const flatBox=(w,d,r,h)=>{const s=slab(w,d,r,h,Math.min(.08,h/3));s.rotateX(-PI/2);return s;};
 const skin=M('#b97a4f',{roughness:.6}),hair=M('#1d1714',{roughness:.8}),shirt=M('#2b3138',{roughness:.8}),apron=M('#f26a1b',{roughness:.7}),jeans=M('#34507a',{roughness:.85}),shoe=M('#f4f4f2',{roughness:.6}),wood=M('#d9ac78',{roughness:.6}),white=M('#f3f4f5',{roughness:.5}),steel=M('#c9ced6',{metalness:1,roughness:.3}),ink=M('#17191c',{roughness:.5});
 // floor and bench
 const floor=new T.Mesh(new T.PlaneGeometry(40,30),new T.ShadowMaterial({opacity:.16}));floor.rotation.x=-PI/2;floor.position.y=-8;floor.receiveShadow=true;g.add(floor);
 add(flatBox(17,7.4,.5,.5),wood,0,-.25,.1);for(const x of[-7.7,7.7])for(const z of[-2.8,3])add(cyl(.22,.17,7.6),white,x,-4.3,z);add(cyl(.12,.12,15.2),white,0,-6.4,-2.8).rotation.z=PI/2;
 add(flatBox(12.4,5.6,.35,.1),M('#155083',{roughness:.75}),-1.1,.05,.35);
 // lamp, parts tray, screw dish, mug
 const L=group(-7.1,0,-2.2);add(cyl(.8,.9,.25),ink,0,.12,0,L);const tube=(a,b,r,m,p)=>{const o=add(cap(r,a.distanceTo(b)),m,0,0,0,p);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return o;};
 tube(V(0,.2,0),V(-.5,3.6,0),.1,ink,L);tube(V(-.5,3.6,0),V(1.9,5.7,.6),.1,ink,L);const shade=add(new T.ConeGeometry(1.05,1.3,32,1,true),M('#f26a1b',{roughness:.4,side:T.DoubleSide}),2.3,5.4,.8,L);shade.rotation.set(.25,0,.55);add(ball(.42),B('#fff3cf'),2.45,5.15,.85,L);
 add(flatBox(2.7,4.4,.3,.22),white,6.5,.11,-.6);add(cyl(.8,.65,.3),steel,6.6,.15,2.75);
 const mug=group(-7.2,0,2.4);add(cyl(.5,.46,1),M('#fff',{roughness:.3}),0,.5,0,mug);add(new T.TorusGeometry(.28,.08,10,24),M('#fff',{roughness:.3}),-.55,.5,0,mug);

 // ---- technician, seated ----
 add(cyl(1.7,1.7,.45,36),ink,0,-4.05,-5.6);add(cyl(.18,.18,3.4),steel,0,-5.9,-5.6);add(cyl(1.6,1.8,.2,36),steel,0,-7.85,-5.6);
 const link=(r,m)=>{const o=add(cap(r,1),m);o.userData.r=r;return o;},join=(o,a,b)=>{const d=a.distanceTo(b);o.position.copy(a).lerp(b,.5);o.scale.set(1,d/(1+o.userData.r*.9),1);o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());};
 for(const s of[-1,1]){const hip=V(s*.85,-3.2,-5.2),knee=V(s*1.35,-3.35,-1.9),foot=V(s*1.35,-7.2,-1.7);join(link(.82,jeans),hip,knee);join(link(.6,jeans),knee,foot);const f=add(slab(1.1,2.1,.5,.75,.2),shoe,s*1.35,-7.6,-1.2);f.rotation.x=-PI/2;}
 const body=group(0,-3.5,-5.4);add(cap(1.75,3),shirt,0,3,0,body).scale.set(1.12,1,.8);const bib=add(slab(2.7,4.4,.5,.35,.12),apron,0,2.6,1.35,body);bib.rotation.x=-.03;for(const s of[-1,1])add(cap(.17,2.1),apron,s*.95,5,1.02,body).rotation.set(-.5,0,s*-.06);
 const badge=document.createElement('canvas');badge.width=256;badge.height=128;const bt=new T.CanvasTexture(badge);bt.colorSpace=T.SRGBColorSpace;const label=()=>{const c=badge.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,256,128);c.fillStyle='#17191c';c.textAlign='center';c.font=`700 52px ${font}`;c.fillText('Phone Fix',128,82);bt.needsUpdate=true;};label();add(new T.PlaneGeometry(1.5,.75),new T.MeshBasicMaterial({map:bt,toneMapped:false}),0,3.6,1.55,body);
 add(cyl(.62,.7,1),skin,0,5.9,.15,body);const head=group(0,7.5,.35,body);add(ball(1.5,40),skin,0,0,0,head).scale.set(.95,1.05,.95);
 const back=add(new T.SphereGeometry(1.53,40,24,0,PI*2,0,PI*.6),hair,0,.02,-.12,head);back.rotation.x=-.75;back.scale.set(.96,1.03,.96);
 const hat=group(0,.34,-.06,head);hat.rotation.x=-.16;const capM=M('#f26a1b',{roughness:.75});add(new T.SphereGeometry(1.6,40,20,0,PI*2,0,PI/2),capM,0,0,0,hat).scale.set(.98,.86,1);add(cyl(1.6,1.6,.2,40),capM,0,.02,0,hat).scale.set(.98,1,1);const brim=add(cyl(1.25,1.3,.13,40),M('#17191c',{roughness:.6}),0,.02,1.35,hat);brim.scale.set(1.02,1,.95);brim.rotation.x=.12;add(ball(.16),capM,0,1.4,0,hat);
 for(const s of[-1,1]){add(ball(.32),skin,s*1.42,-.08,0,head).scale.set(.6,1,.8);const e=add(ball(.15),ink,s*.5,.02,1.36,head);e.name='eye';add(cap(.055,.34),hair,s*.5,.42,1.34,head).rotation.z=PI/2-s*.12;}
 add(ball(.2),skin,0,-.2,1.46,head);const smile=add(new T.TorusGeometry(.36,.055,8,24,PI*.8),M('#6b2f22'),0,-.42,1.3,head);smile.rotation.z=PI*1.1;smile.rotation.x=-.2;
 // magnifier visor: flips down for close work
 const visor=group(0,.2,.05,head);const band=add(new T.TorusGeometry(1.56,.1,10,44),ink,0,0,0,visor);band.rotation.x=PI/2;const lenses=group(0,.42,1.6,visor);for(const s of[-1,1]){add(new T.TorusGeometry(.42,.09,10,30),ink,s*.5,-.62,.1,lenses);add(new T.CircleGeometry(.4,30),M('#cfeaff',{transparent:true,opacity:.45,roughness:.03,clearcoat:1}),s*.5,-.62,.1,lenses).castShadow=false;}
 const arms=[-1,1].map(s=>({s,up:link(.58,shirt),lo:link(.45,skin),cuff:add(ball(.62),shirt),hand:(()=>{const h=group();add(ball(.58),skin,0,0,0,h).scale.set(1,.8,1.1);const th=add(cap(.17,.35),skin,-s*.45,-.12,.3,h);th.rotation.set(1.2,0,s*.5);for(let i=0;i<3;i++)add(cap(.16,.42),skin,(i-1)*.3,-.2,.62,h).rotation.x=1.9;return h;})()}));
 function reach(a,shoulder,hand){const l=3.45,d=clamp(shoulder.distanceTo(hand),.5,l*2-.02),dir=hand.clone().sub(shoulder).normalize(),h=Math.sqrt(Math.max(0,l*l-d*d/4)),pole=V(a.s*1,-.75,-.15);pole.addScaledVector(dir,-pole.dot(dir)).normalize();const elbow=shoulder.clone().addScaledVector(dir,d/2).addScaledVector(pole,h),end=shoulder.clone().addScaledVector(dir,d);join(a.up,shoulder,elbow);join(a.lo,elbow,end);a.cuff.position.copy(elbow);a.hand.position.copy(end);}

 // ---- the phone on the bench, long side facing us, charging end to the right ----
 const PX=-.7,PY=.13,PZ=.45,W=6.6,H=3.3,kit=group(PX,PY,PZ),THIN=kit.scale.y=.68,metal=M('#c8bfb4',{metalness:1,roughness:.3}),glass=M('#0a0a0d',{roughness:.12,clearcoat:1}),dark=M('#22262c',{roughness:.6});
 {const s=rr(W-.1,H-.1,.5);s.holes.push(rr(W-.42,H-.42,.36,T.Path));const e=new T.ExtrudeGeometry(s,{depth:.7,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:3,curveSegments:16});e.rotateX(-PI/2);add(e,metal,0,.05,0,kit);}add(flatBox(W-.3,H-.3,.42,.16),dark,0,.12,0,kit);
 add(flatBox(1.9,2.6,.15,.12),M('#0d8a57',{roughness:.5}),-2.05,.27,0,kit);for(const[x,z,w,d]of[[-2.4,-.6,.8,.8],[-1.6,.3,.7,.9],[-2.5,.7,.5,.5]])add(flatBox(w,d,.06,.12),ink,x,.38,z,kit);add(flatBox(.8,2.3,.12,.16),steel,2.6,.29,0,kit);for(let i=0;i<4;i++)add(cyl(.07,.07,.1,12),M('#e6b34a',{metalness:1,roughness:.3}),-1.35,.35,-.95+i*.2,kit);
 const cell=(c,mark)=>{const b=group();add(flatBox(3,2.5,.2,.3),ink,0,0,0,b);add(flatBox(.55,2.5,.1,.32),M(c,{roughness:.5}),1.1,0,0,b);const x=B(mark);if(c==='#d9121c'){for(const a of[.7,-.7]){const m=add(flatBox(1.2,.2,.05,.03),x,-.4,.165,0,b);m.rotation.y=a;}}else{const m=add(flatBox(.55,.2,.05,.03),x,-.68,.165,.12,b);m.rotation.y=-.75;const n=add(flatBox(1.15,.2,.05,.03),x,-.2,.165,-.08,b);n.rotation.y=.85;}return b;};
 const oldB=cell('#d9121c','#ff4a4a'),newB=cell('#16a34a','#5ee08a');
 const cover=group();add(flatBox(W-.1,H-.1,.5,.2),glass,0,0,0,cover);
 const sc=document.createElement('canvas');sc.width=1024;sc.height=512;const st=new T.CanvasTexture(sc);st.colorSpace=T.SRGBColorSpace;const paint=()=>{const c=sc.getContext('2d'),q=c.createLinearGradient(0,0,1024,512);q.addColorStop(0,'#5a1230');q.addColorStop(.5,'#e4521b');q.addColorStop(1,'#ffc46b');c.fillStyle=q;c.fillRect(0,0,1024,512);c.fillStyle='#fff';c.beginPath();c.arc(512,256,150,0,7);c.fill();c.strokeStyle='#16803c';c.lineWidth=38;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(446,262);c.lineTo(494,312);c.lineTo(584,208);c.stroke();st.needsUpdate=true;};paint();
 const lit=new T.Mesh(new T.PlaneGeometry(W-.55,H-.5),new T.MeshBasicMaterial({map:st,toneMapped:false,transparent:true,opacity:0}));lit.rotation.x=-PI/2;lit.position.y=.112;cover.add(lit);
 const cup=group();add(new T.SphereGeometry(.75,28,14,0,PI*2,0,PI/2),M('#e8261c',{roughness:.35}),0,0,0,cup).scale.y=.55;add(cyl(.16,.16,.5),M('#e8261c',{roughness:.35}),0,.6,0,cup);
 const screws=[-.55,.55].map(z=>{const s=group();const h=add(cyl(.17,.17,.12,20),steel,0,0,0,s);h.rotation.z=PI/2;const b=add(cyl(.08,.05,.42,12),steel,-.25,0,0,s);b.rotation.z=PI/2;s.userData.z=z;return s;});
 const driver=group(),turn=group(0,0,0,driver);{const a=(geo,m,x)=>{const o=add(geo,m,x,0,0,turn);o.rotation.z=PI/2;return o;};a(cyl(.08,.08,1.7,14),steel,.85);a(cyl(.3,.22,.35,20),ink,1.85);a(cyl(.4,.4,1.9,6),apron,2.95);a(cyl(.33,.33,.22,20),ink,4);}

 // ---- one repair, 17 seconds ----
 const SX=PX+W/2+.06,SY=PY+.4*THIN,DISH=[[6.4,.42,2.7],[6.8,.42,2.85]],PARK=[-6,.24,.6];
 const sz=i=>PZ+screws[i].userData.z,OLD=[6.5,.42,-1.7],NEW=[6.5,.42,.55],IN=[PX+.75,PY+.3,PZ],TOP=[PX,PY+.59,PZ];
 // tip of the screwdriver: out 0.6-4.2, back in 11-14.4, otherwise resting on the bench
 const REST=[4.1,.46,3.05],tip=[[0,...REST],[.6,...REST],[1,SX+.5,SY,sz(0)],[1.25,SX,SY,sz(0)],[1.95,SX+.45,SY,sz(0)],[2.35,6.1,1.5,2.7],[2.6,6.1,1.1,2.7],[2.95,SX+.5,SY,sz(1)],[3.15,SX,SY,sz(1)],[3.8,SX+.45,SY,sz(1)],[4.15,6.4,1.5,2.8],[4.35,6.4,1.1,2.8],[4.8,...REST],
  [11,...REST],[11.4,6.1,1.1,2.7],[11.8,SX+.6,SY,sz(0)],[11.95,SX+.45,SY,sz(0)],[12.6,SX,SY,sz(0)],[12.8,SX+.5,SY,sz(0)],[13.1,6.4,1.1,2.8],[13.5,SX+.6,SY,sz(1)],[13.65,SX+.45,SY,sz(1)],[14.3,SX,SY,sz(1)],[14.5,SX+.5,SY,sz(1)],[14.9,...REST]];
 const cov=[[0,...TOP,0,0],[5.3,...TOP,0,0],[5.75,PX-.1,PY+1,PZ,.12,0],[6.7,-3.6,3,.5,.1,PI/4],[7.3,...PARK,0,PI/2],[9.75,...PARK,0,PI/2],[10.3,-3.6,3,.5,.1,PI/4],[10.9,PX,PY+1.1,PZ,.08,0],[11.2,...TOP,0,0]];
 const ob=[[0,...IN],[7.2,...IN],[7.75,IN[0],2.3,PZ],[8.15,6.2,2.1,-1.6],[8.4,...OLD]],nb=[[0,...NEW],[8.6,...NEW],[8.95,6.2,2.2,.6],[9.4,IN[0],2.1,PZ],[9.75,...IN]];
 const lift=([x,y,z],h=.62)=>[x,y+h,z];
 const right=t=>{if(t<4.8||t>=11&&t<14.9){const[x,y,z]=at(tip,t);return[x+2.95,y+.42,z-.1];}return at([[4.8,REST[0]+2.95,REST[1]+.42,REST[2]-.1],[5.6,4.6,1,1.2],[6.6,4.4,1,.6],[7.15,...lift(IN)],[7.75,...lift([IN[0],2.3,PZ])],[8.15,...lift([6.2,2.1,-1.6])],[8.4,...lift(OLD)],[8.6,...lift(NEW)],[8.95,...lift([6.2,2.2,.6])],[9.4,...lift([IN[0],2.1,PZ])],[9.75,...lift(IN)],[10.2,4.4,1.2,1],[11,REST[0]+2.95,REST[1]+.42,REST[2]-.1]],t);};
 const rightEnd=t=>at([[14.9,REST[0]+2.95,REST[1]+.42,REST[2]-.1],[15.3,4.2,4.6,-1.4],[16.3,4.2,4.8,-1.4],[17,REST[0]+2.95,REST[1]+.42,REST[2]-.1]],t);
 const left=t=>{const c=at(cov,t);if(t>5.05&&t<7.35||t>9.65&&t<11.3)return[c[0]-.2,c[1]+1.15,c[2]-.15];return at([[0,-3.2,.95,-.5],[4.6,-3.2,.95,-.5],[5.05,TOP[0]-.2,TOP[1]+1.15,TOP[2]-.15],[7.35,PARK[0]-.2,PARK[1]+1.15,PARK[2]-.15],[7.75,-3.4,1.2,.2],[8.9,-2.7,1.45,.35],[9.3,-3.6,1.2,.2],[9.65,PARK[0]-.2,PARK[1]+1.15,PARK[2]-.15],[11.3,TOP[0]-.2,TOP[1]+1.15,TOP[2]-.15],[11.8,-3.2,.95,-.5],[17,-3.2,.95,-.5]],t);};
 // camera: wide so you see the technician sitting, then close on the work, then wide again. [scale, x, y, turn, tilt]
 const SHOT=[[0,.86,0,.2,.42,.26],[1,.86,0,.2,.42,.26],[2.4,1.3,-2.2,-2.3,.3,.52],[4.6,1.3,-1.8,-2.3,.3,.52],[6,1.14,1,-1.5,.12,.52],[7.4,1.14,.8,-1.5,.12,.52],[8.4,1.24,-1.4,-2,-.12,.56],[9.6,1.24,-.5,-2,-.12,.56],[10.6,1.14,.8,-1.5,.16,.52],[12,1.3,-2,-2.3,.3,.52],[14.2,1.3,-2,-2.3,.3,.52],[15.2,.98,0,-.5,.2,.34],[16.2,.98,0,-.5,.2,.34],[17,.86,0,.2,.42,.26]];
 const events=[1.25,1.95,3.15,3.8,5.35,9.75,11.2,12.6,14.3,15.15];
 function pose(t,clock,narrow,spinX,spinY){
  t=((t%LOOP)+LOOP)%LOOP;const[s,x,y,ry,rx]=at(SHOT,t),k=narrow?1:.78;g.scale.setScalar(s*k);g.rotation.set(rx+spinX,ry+spinY,0);g.position.set(x*k,y*k+(narrow?0:.4),0);
  const breathe=Math.sin(clock*1.9)*.03;body.rotation.x=at([[0,.06],[1,.2],[14.4,.2],[15.2,-.02],[16.3,-.02],[17,.06]],t)[0]+breathe*.5;
  const R=right(t<14.9?t:0),r=t<14.9?R:rightEnd(t),l=left(t),watch=t>=14.9&&t<16.5?0:1;
  body.updateMatrixWorld(true);const sh=e=>g.worldToLocal(body.localToWorld(V(e*2,5.1,.25)));g.updateMatrixWorld(true);reach(arms[1],sh(1),V(...r));reach(arms[0],sh(-1),V(...l));
  const look=(r[0]+l[0])/2;head.rotation.set(at([[0,.36],[14.8,.42],[15.3,-.2],[16.3,-.2],[17,.36]],t)[0]+breathe,clamp((t<5||t>11?r[0]-2:look)*.05,-.3,.3)*watch,watch?0:Math.sin((t-15)*7)*.05);const down=at([[0,0],[.5,0],[1,1],[14.6,1],[15,0],[17,0]],t)[0];lenses.rotation.x=(1-down)*-1.9;const blink=(clock%3.4)<.12?.1:1;head.children.forEach(o=>{if(o.name==='eye')o.scale.y=blink;});
  // tools and parts
  const[dx,dy,dz]=at(tip,t);driver.position.set(dx,dy,dz);const screwing=[[1.25,1.95],[3.15,3.8],[11.95,12.6],[13.65,14.3]].find(q=>t>=q[0]&&t<=q[1]);turn.rotation.x=screwing?(t<8?1:-1)*(t-screwing[0])*24:0;
  screws.forEach((o,i)=>{const outAt=i?3.15:1.25,drop=i?4.35:2.6,pick=i?13.1:11.4,home=i?14.3:12.6,rest=[SX,SY,sz(i)];let p=rest,f=0;if(t>=outAt&&t<drop||t>=pick&&t<home)p=[dx-.05,dy,dz];else if(t>=drop&&t<pick){f=out(seg(t,drop,drop+.25));p=[dx,dy,dz].map((v,j)=>t<drop+.25?at(tip,drop)[j]+(DISH[i][j]-at(tip,drop)[j])*f:DISH[i][j]);}o.position.set(...p);o.rotation.set(turn.rotation.x,0,f*1.1);});
  const[cx,cy,cz,cr,ct]=at(cov,t);cover.position.set(cx,cy,cz);cover.rotation.set(cr,ct,0);cup.visible=t>5&&t<7.45||t>9.6&&t<11.35;cup.position.set(cx-.2,cy+.12,cz-.15);cup.rotation.set(cr,ct,0);
  const swap=t>16.3?1-out(seg(t,16.3,16.6)):t<.01?1:1,back=t>16.6;oldB.position.set(...(back?IN:at(ob,t)));newB.position.set(...(back?NEW:at(nb,t)));oldB.scale.setScalar(back?1:Math.max(.001,swap));newB.scale.setScalar(back?out(seg(t,16.6,16.9))||.001:1);
  lit.material.opacity=t>14.9?seg(t,15,15.2)*(1-seg(t,16.4,16.8)):0;kit.position.y=PY;
  return t;
 }
 return{group:g,pose,events,label,glow:()=>g.localToWorld(V(SX,SY+.2,PZ)),center:()=>g.localToWorld(V(PX,1.2,PZ))};
}
