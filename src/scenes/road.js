/* Hero: the robot drives past six course stations. One scroll takes it to the next station, always in order, and passes a switch that turns the page dark. */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CALM, ease, lin, LITE, makeRobot, mat, mesh, rbox, stage, THREE } from './kit.js';

const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)];

export function mountRoad(trip, { lang, onNear, signal }) {
let EN=lang==='en';
const pin=$('.pin',trip), says=$$('.say',trip), NS=7;
let cur=0, near=0, dark=false, want=0, jump=false; // want: the station the visitor asked for
const max=()=>trip.offsetHeight-innerHeight;
const goTo=i=>{ want=i; scrollTo({top:trip.offsetTop+max()*i/(NS-1),behavior:'instant'}); };
const mark=i=>{ if(i===near) return; near=i; onNear(i); };
const setBar=on=>{ dark=on; pin.classList.toggle('night',on); document.body.classList.toggle('bar-night',on); };

/* ---------- the words: every station has its own place, color and way of arriving ---------- */
const COLOR=['#0A0A0A','#366313','#0A0A0A','#366313','#C8F55A','#FFFFFF','#C8F55A'];
const FROM=[
 {y:-70,rotation:-4,duration:.7,ease:'back.out(1.7)',stagger:.09},
 {x:i=>i%2?170:-170,y:-30,rotation:i=>i%2?14:-14,duration:.75,ease:'back.out(2.2)',stagger:.12},
 {scale:.1,transformOrigin:'100% 0%',duration:.7,ease:'expo.out',stagger:.14},
 {rotation:-150,transformOrigin:'50% 130%',duration:1.1,ease:'elastic.out(1,.55)',stagger:.12},
 {clipPath:'inset(-20% 0% -30% 100%)',duration:.9,ease:'steps(9)',stagger:.5},
 {scale:2.4,filter:'blur(22px)',duration:1,ease:'power3.out',stagger:.16},
 {yPercent:170,duration:.9,ease:'back.out(1.3)',stagger:.15}
];
const G=gsap;
const leave=(i,fast)=>{ const s=says[i]; if(!s) return; if(!G||CALM.matches) return s.classList.remove('on'); G.killTweensOf([s,...$$('.w,h1,h2,.go',s)]); G.to(s,{autoAlpha:0,y:-34,duration:fast?.15:.35,ease:'power2.in',onComplete:()=>s.classList.remove('on')}); };
const enter=i=>{ const s=says[i]; s.classList.add('on'); if(!G||CALM.matches) return; const h=$('h1,h2',s), a=$$('.w',h), b=$$('p .w',s), go=$('.go',s);
 G.killTweensOf([s,h,...a,...b]); G.set([...a,...b],{clearProps:'all'}); G.set(s,{autoAlpha:1,y:0});
 G.from(a,{...FROM[i],...(i===4&&EN?{clipPath:'inset(-20% 100% -30% 0%)'}:{}),opacity:i===4?1:0,clearProps:'transform,filter,clipPath,opacity'});
 G.fromTo(h,{color:i<4?'#8FA58A':'#6B7568'},{color:COLOR[i],duration:.9,delay:.35});
 G.from(b,{opacity:0,y:i===6?26:0,x:i===1?-26:i===3?26:0,duration:.4,stagger:.028,delay:.45,clearProps:'all'});
 if(go) G.from(go,{opacity:0,scale:.7,duration:.5,delay:.8,ease:'back.out(2)',clearProps:'transform,opacity'});
};
const say=i=>{ if(i===cur) return; const old=cur; cur=i; if(old>=0) leave(old,i>=0); if(i>=0) enter(i); };

const S=stage(pin,{signal});
 const {scene,cam,r}=S, V=THREE.Vector3;
 const DAY=lin('#FDFDFC'), NIGHT=lin('#0A0A0A'), bg=DAY.clone(); scene.fog=new THREE.Fog(bg,34,92);
 const hemi=new THREE.HemisphereLight(0xffffff,0xdfe6d2,.6*Math.PI), sun=new THREE.DirectionalLight(0xffffff,.55*Math.PI); scene.add(hemi,sun,sun.target);
 sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.radius=4; sun.shadow.bias=-.0005; sun.shadow.normalBias=.04; Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:80});
 const basic=(c,o={})=>new THREE.MeshBasicMaterial({color:lin(c),...o});
 const M={ink:mat('#0A0A0A',{roughness:.45}),road:mat('#1B1D19',{roughness:.8}),white:mat('#FFFFFF'),stone:mat('#EFF1EC'),olive:mat('#366313'),green:mat('#5E9E1A'),pale:mat('#DDE8D3'),lime:basic('#C8F55A')};
 const floorM=new THREE.ShadowMaterial({opacity:.14}); const floor=new THREE.Mesh(new THREE.PlaneGeometry(600,600),floorM); floor.rotation.x=-Math.PI/2; floor.position.set(0,-.02,-90); floor.receiveShadow=true; scene.add(floor);
 let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), smooth=x=>{ x=clamp(x); return x*x*(3-2*x); };

 /* ---------- the road ---------- */
 const pts=[[0,.05,24],[0,.05,15],[-2.6,.05,6],[-4.4,.2,-2],[-2.4,.4,-10],[3.2,.6,-17],[5.4,.7,-26],[3.4,.8,-35],[3.4,1,-45],[8,1.3,-56]], HC=[2,-66], HR=6.6;
 for(let k=0;k<=15;k++){ const a=k*Math.PI/6; pts.push([HC[0]+HR*Math.cos(a),1.7+k*.42,HC[1]-HR*Math.sin(a)]); }
 pts.push([-5,8.2,-74],[-10,8.3,-80],[-11.4,8.4,-89],[-9,8.5,-98],[-4,8.6,-107],[-1.5,8.8,-117],[-4,9,-127],[-7,9.2,-137],[-5,9.4,-148],[0,9.5,-158],[2,9.6,-168],[2,9.6,-178],[2,9.6,-188]);
 const curve=new THREE.CatmullRomCurve3(pts.map(p=>new V(...p)),false,'centripetal'); curve.arcLengthDivisions=1400; const LEN=curve.getLength();
 const Y=new V(0,1,0), side=u=>new V().crossVectors(curve.getTangentAt(u).setY(0).normalize(),Y).normalize();
 const NP=1000, line=[...Array(NP+1)].map((_,i)=>({p:curve.getPointAt(i/NP),s:side(i/NP)}));
 const uNear=(x,y,z)=>{ let b=0,d=1e9; line.forEach((q,i)=>{ const e=(q.p.x-x)**2+(q.p.y-y)**2+(q.p.z-z)**2; if(e<d){d=e;b=i;} }); return b/NP; };
 function ribbon(a,b,top,bot,m){ const P=[],I=[]; line.forEach(({p,s})=>{ for(const [k,h] of [[a,top],[b,top],[b,top],[b,bot],[b,bot],[a,bot],[a,bot],[a,top]]) P.push(p.x+s.x*k,p.y+h,p.z+s.z*k); }); for(let i=0;i<NP;i++) for(const c of [0,2,4,6]){ const o=i*8+c; I.push(o,o+1,o+8,o+1,o+9,o+8); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals(); m.side=THREE.DoubleSide; const o=mesh(g,m,0,0,0,scene); o.frustumCulled=false; return o; }
 ribbon(-1.5,1.5,.3,-.05,M.road); ribbon(-1.72,-1.5,.44,-.12,M.white); ribbon(1.5,1.72,.44,-.12,M.white);
 const ND=Math.floor(LEN/1.15), dash=new THREE.InstancedMesh(new THREE.BoxGeometry(.17,.02,.66),new THREE.MeshBasicMaterial(),ND), T=new THREE.Object3D(), GREY=lin('#8A8A8A'), LIME=lin('#C8F55A');
 for(let i=0;i<ND;i++){ const u=(i+.5)/ND,p=curve.getPointAt(u),t=curve.getTangentAt(u); T.position.copy(p); T.position.y+=.32; T.lookAt(T.position.clone().add(t)); T.updateMatrix(); dash.setMatrixAt(i,T.matrix); dash.setColorAt(i,GREY); } dash.frustumCulled=false; scene.add(dash);
 const pil=[]; for(let i=0;i<=NP;i+=14){ const {p}=line[i]; if(p.y<1.1) continue; if(line.some(q=>q.p.y<p.y-1.5&&Math.hypot(q.p.x-p.x,q.p.z-p.z)<2.3)) continue; pil.push(p); }
 const pm=new THREE.InstancedMesh(new THREE.CylinderGeometry(.24,.34,1,16),M.stone,pil.length); pil.forEach((p,i)=>{ T.position.set(p.x,p.y/2-.05,p.z); T.rotation.set(0,0,0); T.scale.set(1,p.y,1); T.updateMatrix(); pm.setMatrixAt(i,T.matrix); }); T.scale.setScalar(1); pm.castShadow=pm.receiveShadow=true; pm.frustumCulled=false; scene.add(pm);

 /* ---------- stations: U is the place on the road (0..1), s the same in road units ---------- */
 const U=[uNear(-2.6,.05,6),uNear(-2.4,.4,-10),uNear(3.4,.8,-37),uNear(HC[0],5.5,HC[1]+HR),uNear(-4,8.6,-107),uNear(-6.6,9.2,-136),uNear(2,9.6,-172)], ST=U.map(u=>u*LEN), SW=uNear(-11.4,8.4,-89)*LEN, qSW=3+(SW-ST[3])/(ST[4]-ST[3]);
 const qOf=s=>{ let i=0; while(i<NS-2&&s>ST[i+1]) i++; return i+(s-ST[i])/(ST[i+1]-ST[i]); };
 const frame=u=>{ const t=curve.getTangentAt(u), g=new THREE.Group(); g.position.copy(curve.getPointAt(u)); g.rotation.y=Math.atan2(-t.x,-t.z); scene.add(g); g.updateMatrixWorld(); return g; };
 const F=U.map(frame), FS=frame(SW/LEN);
 const key=(q,g,[x,y,z],yaw,pitch,d,ox=0,oy=0)=>{ const l=g?g.localToWorld(new V(x,y,z)):new V(x,y,z); return {q,l,yaw:yaw+(g?g.rotation.y:0),pitch,d,ox,oy}; };
 // place looked at, angle, height, distance, then how far the picture moves aside to leave room for the words
 const K=[key(0,null,[-.4,2.2,-1.5],.32,.3,26,.175),key(1,null,[-1.6,2.5,-10],.3,.16,18.5,-.17,.02),key(2,F[2],[-2.6,3.3,-2.5],.16,.12,18.5,.17),key(3,null,[2,5.2,-66],-.35,.3,29,-.15),key(qSW,FS,[0,4.4,0],.36,.16,29),key(4,F[4],[-3.9,3.5,-3],.2,.13,20,.17),key(5,F[5],[0,5.5,-2],.16,.1,25),key(6,F[6],[3.8,2.8,-2],-.16,.07,21,-.17)];
 const KM=[key(0,null,[-.6,3.4,-3],.28,.34,40,0,-.17),key(1,null,[-1.6,2.6,-10],.22,.2,29,0,.1),key(2,F[2],[-3.6,3.2,-3],.16,.14,31,0,-.13),key(3,null,[2,4.6,-66],-.3,.32,42,0,.1),key(qSW,FS,[0,4.4,0],.36,.18,44),key(4,F[4],[-4.6,3.4,-3],.2,.43,31,0,-.13),key(5,F[5],[0,4,-4],.16,.12,34,0,.1),key(6,F[6],[4.4,2.8,-2],-.16,.08,32,0,-.13)];
 [K,KM].forEach(A=>A.forEach((k,i)=>{ if(i) while(Math.abs(k.yaw-A[i-1].yaw)>Math.PI) k.yaw+=k.yaw<A[i-1].yaw?Math.PI*2:-Math.PI*2; }));
 const FOLLOW=[.9,.9,.75,.6,.8,.9,.9];
 const aim=(yaw,pit)=>new V(Math.sin(yaw)*Math.cos(pit),Math.sin(pit),Math.cos(yaw)*Math.cos(pit));
 const views=[...K,...KM].map(k=>[k.l,k.l.clone().addScaledVector(aim(k.yaw,k.pitch),k.d+4)]);
 const VQ=new V(), blocks_=(x,y,z,d)=>views.some(([a,b])=>{ for(let i=0;i<=14;i++){ VQ.lerpVectors(a,b,i/14); if((y===null?(VQ.y<9&&Math.hypot(VQ.x-x,VQ.z-z)<d*(.35+i/14)):VQ.distanceTo(T.position.set(x,y,z))<d)) return true; } return false; });

 /* ---------- landscape ---------- */
 const clear=(x,z,d)=>line.every((q,i)=>i%6||Math.hypot(q.p.x-x,q.p.z-z)>d);
 const keep=[[HC[0],HC[1],HR+2.4],...[[2,-6.4,-4,8],[4,-7.5,-3,8],[6,7.4,-2.5,8]].map(([i,x,z,d])=>{ const p=F[i].localToWorld(new V(x,0,z)); return [p.x,p.z,d]; })];
 const NT=LITE?90:240, spots=[]; let guard=0; while(spots.length<NT&&guard++<7000){ const x=(rnd()-.5)*84,z=22-rnd()*225; if(clear(x,z,3.8)&&keep.every(([a,b,d])=>Math.hypot(x-a,z-b)>d)&&!(z>6&&Math.abs(x)<9)&&!blocks_(x,null,z,9)) spots.push([x,z,.6+rnd()*1.15,rnd()]); }
 const nt=spots.length, trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.09,.13,1,8),M.ink,nt), cone=new THREE.InstancedMesh(new THREE.SphereGeometry(.72,18,12),mat('#FFFFFF'),nt), greens=['#366313','#5E9E1A','#DDE8D3','#FFFFFF','#366313'].map(lin);
 spots.forEach(([x,z,s,c],i)=>{ T.rotation.set(0,0,0); T.scale.set(s,s,s); T.position.set(x,s*.5,z); T.updateMatrix(); trunk.setMatrixAt(i,T.matrix); T.scale.set(s,s*(1.15+c*.7),s); T.position.y=s*(1.5+c*.35); T.updateMatrix(); cone.setMatrixAt(i,T.matrix); cone.setColorAt(i,greens[Math.floor(c*5)]); }); T.scale.setScalar(1);
 [trunk,cone].forEach(o=>{ o.castShadow=o.receiveShadow=true; o.frustumCulled=false; scene.add(o); });
 const hillG=new THREE.SphereGeometry(1,40,20,0,Math.PI*2,0,Math.PI/2); for(let i=0,n=0;i<500&&n<20;i++){ const x=(rnd()-.5)*104,z=8-rnd()*210,s=5+rnd()*7; if(!clear(x,z,s+2.5)||blocks_(x,null,z,s+9)||keep.some(([a,b,d])=>Math.hypot(x-a,z-b)<d+s)) continue; const h=mesh(hillG,n%3?M.stone:M.pale,x,-.05,z,scene); h.scale.set(s,s*.32,s); n++; }
 const clouds=[]; for(let i=0,q=0;i<500&&q<12;i++){ const x=(rnd()-.5)*78,y=9+rnd()*11,z=2-rnd()*150; if(blocks_(x,y,z,9.5)||!clear(x,z,4.5)) continue; const g=new THREE.Group(); [[0,0,1],[1,-.12,.72],[-1,-.15,.66],[.45,.4,.7]].forEach(([a,b,c])=>{ mesh(new THREE.SphereGeometry(c,32,20),M.white,a,b,0,g).receiveShadow=false; }); g.position.set(x,y,z); g.scale.setScalar(1+rnd()*.8); g.userData.x=x; scene.add(g); clouds.push(g); q++; }
 // the night sky travels with the camera
 const sky=new THREE.Group(); scene.add(sky); const sp=[]; for(let i=0;i<460;i++) sp.push((rnd()-.5)*200,4+rnd()*70,-80-rnd()*30); const sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3)); const starM=new THREE.PointsMaterial({color:0xffffff,size:.36,transparent:true,opacity:0,fog:false}), stars=new THREE.Points(sg,starM); stars.frustumCulled=false; sky.add(stars);
 const moonM=basic('#FFFFFF',{fog:false}), moon=new THREE.Mesh(new THREE.SphereGeometry(4.6,48,32),moonM); [[1.6,1.4,.8],[-1.4,-.6,1.1],[.6,-2,.6]].forEach(([x,y,s])=>{ const c=new THREE.Mesh(new THREE.CircleGeometry(s,28),basic('#DDE8D3',{fog:false})); c.position.set(x,y,4.62); moon.add(c); }); sky.add(moon);

 /* ---------- writing on objects ---------- */
 const labels=[]; function label(W,H,draw){ const c=document.createElement('canvas'); c.width=W; c.height=H; const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; const x=c.getContext('2d'), o={t,go(){ x.clearRect(0,0,W,H); draw(x,W,H); t.needsUpdate=true; S.dirty=true; }}; labels.push(o); o.go(); return o; }
 const font=(s,w=600)=>`${w} ${s}px "Alexandria Variable", Tahoma, sans-serif`;
 const word=(ar,en,ink)=>(x,W,H)=>{ x.font=font(H*.42); x.fillStyle=ink; x.textAlign='center'; x.textBaseline='middle'; x.direction=EN?'ltr':'rtl'; x.fillText(EN?en:ar,W/2,H*.53,W*.92); };
 const plate=(w,h,o,x,y,z,parent)=>{ const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:o.t,transparent:true})); p.position.set(x,y,z); parent.add(p); return p; };

 /* 1. Scratch: a gate of code blocks */
 const g1=frame(uNear(-1.2,.6,-11.8)), blocks=[];
 const block=(w,m,ink,ar,en,x,y,i)=>{ const g=new THREE.Group(); mesh(rbox(w,1.12,1.5,.18),m,0,0,0,g); mesh(rbox(.7,.24,1.2,.08),m,-w/2+.85,-.62,0,g); plate(w*.94,1.05,label(512,Math.round(512*1.05/(w*.94)),word(ar,en,ink)),0,.02,.78,g); g.position.set(x,y,0); g.userData={x,y,i}; g1.add(g); blocks.push(g); };
 block(3.2,M.ink,'#fff','لما أبدأ','When I start',-3.7,.62,0); block(3.2,M.white,'#0A0A0A','اتحرك 10','Move 10',3.7,.62,1); block(3.2,M.green,'#fff','لف يمين','Turn right',-3.7,1.86,2); block(3.2,M.olive,'#fff','كرّر 4 مرات','Repeat 4 times',3.7,1.86,3); block(3.2,M.white,'#0A0A0A','اقفز','Jump',-3.7,3.1,4); block(3.2,M.ink,'#fff','قول أهلًا','Say hello',3.7,3.1,5); block(10.8,M.ink,'#C8F55A','سكراتش','Scratch',0,4.36,6);

 /* 2. Web: a page that builds itself, then a cursor presses its button */
 const g2=new THREE.Group(); g2.position.set(-6.5,4.15,-4); g2.rotation.y=.3; F[2].add(g2);
 mesh(rbox(9.2,6.6,.4,.3),M.ink,0,0,0,g2); mesh(rbox(8.8,5.5,.1,.12),M.white,0,-.35,.2,g2); [-3.2,3.2].forEach(x=>mesh(new THREE.CylinderGeometry(.16,.2,2,16),M.ink,x,-4,0,g2)); [M.green,M.lime,M.white].forEach((m,i)=>mesh(new THREE.SphereGeometry(.13,16,12),m,-4+i*.42,2.83,.22,g2));
 mesh(rbox(4.6,.42,.08,.2),M.stone,.4,2.83,.2,g2);
 const heroM=mat('#366313'), parts=[]; const part=(o,x,y,z,i)=>{ o.position.set(x,y,z); o.userData={x,y,z,i,sx:(rnd()-.5)*15,sy:3+rnd()*7,sz:4+rnd()*6,r:(rnd()-.5)*4}; g2.add(o); parts.push(o); return o; };
 const box=(w,h,m,d=.16)=>{ const g=new THREE.Group(); mesh(rbox(w,h,d,.08),m,0,0,0,g); return g; };
 const heroP=part(box(5,2.5,heroM),-1.65,.75,.36,1); plate(4.6,1.2,label(900,234,word('أول موقع ليا','My first site','#fff')),0,.15,.1,heroP);
 part(box(8.3,.42,M.pale),0,2.05,.34,0); const pic=part(box(2.95,2.5,M.pale),2.7,.75,.36,2); mesh(new THREE.SphereGeometry(.42,24,18),M.white,.6,.5,.12,pic).scale.z=.3; const mt=mesh(new THREE.ConeGeometry(.95,1.3,4),M.green,-.35,-.5,.14,pic); mt.scale.z=.16;
 [M.stone,M.stone,M.stone].forEach((m,i)=>{ const c=part(box(2.6,1.5,m),-2.85+i*2.85,-1.62,.34,3+i); mesh(rbox(1.9,.16,.06,.03),M.olive,0,.3,.1,c); mesh(rbox(1.5,.12,.06,.03),M.pale,-.2,0,.1,c); mesh(rbox(1.7,.12,.06,.03),M.pale,-.1,-.26,.1,c); });
 const btn=part(box(2.1,.58,M.lime),-1.65,-.12,.52,6); plate(1.9,.5,label(420,110,word('ابدأ','Start','#0A0A0A')),0,0,.1,btn);
 const cs=new THREE.Shape(); [[0,0],[0,-1.5],[.36,-1.16],[.62,-1.72],[.88,-1.6],[.63,-1.06],[1.1,-1.04]].forEach(([x,y],i)=>cs[i?'lineTo':'moveTo'](x,y)); const cursor=new THREE.Group(); const cg=new THREE.ExtrudeGeometry(cs,{depth:.1,bevelEnabled:true,bevelSize:.05,bevelThickness:.04}); mesh(cg,M.ink,0,0,0,cursor); const cgi=mesh(cg,M.white,.12,-.17,.06,cursor); cgi.scale.setScalar(.76); g2.add(cursor);
 const HERO=['#366313','#0A0A0A','#5E9E1A'].map(lin); let clicks=0, clicked=false;

 /* 3. Robotics: a robot arm in the middle of the spiral */
 const g3=new THREE.Group(); g3.position.set(HC[0],0,HC[1]); scene.add(g3);
 mesh(new THREE.CylinderGeometry(2.4,2.9,2.6,56),M.stone,0,1.3,0,g3); mesh(new THREE.CylinderGeometry(1.5,1.7,.9,48),M.ink,0,3.05,0,g3);
 const a0=new THREE.Group(); a0.position.y=3.5; g3.add(a0); const joint=p=>{ const j=mesh(new THREE.CylinderGeometry(.72,.72,1.5,36),M.ink,0,0,0,p); j.rotation.x=Math.PI/2; const k=mesh(new THREE.CylinderGeometry(.34,.34,1.56,28),M.green,0,0,0,p); k.rotation.x=Math.PI/2; };
 const a1=new THREE.Group(); a1.position.y=.55; a0.add(a1); joint(a1); mesh(rbox(1,4.4,.95,.3),M.white,0,2.2,0,a1); const a2=new THREE.Group(); a2.position.y=4.4; a1.add(a2); joint(a2); mesh(rbox(.8,3.5,.8,.26),M.white,0,1.75,0,a2); const a3=new THREE.Group(); a3.position.y=3.6; a2.add(a3); mesh(rbox(1.7,.4,.8,.12),M.ink,0,0,0,a3);
 const jaws=[-1,1].map(s=>mesh(rbox(.26,1.1,.6,.1),M.ink,s*.68,.6,0,a3)); mesh(new THREE.IcosahedronGeometry(.55,1),M.green,0,.85,0,a3);
 function gear(R,n,m,x,y,z){ const s=new THREE.Shape(); for(let i=0;i<n*4;i++){ const a=i/(n*4)*Math.PI*2, q=(i%4<2)?R:R*.82; s[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q); } const h=new THREE.Path(); h.absarc(0,0,R*.32,0,Math.PI*2,true); s.holes.push(h); const g=new THREE.ExtrudeGeometry(s,{depth:.45,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2}); return mesh(g,m,x,y,z,g3); }
 const ge1=gear(1.5,12,M.olive,-1.2,1.75,2.6), ge2=gear(1.02,8,M.ink,1.12,1.5,2.6);

 /* the switch: driving under it turns day into night */
 mesh(new THREE.CylinderGeometry(.24,.3,6.4,20),M.stone,-3.3,2.2,0,FS); mesh(new THREE.CylinderGeometry(.24,.3,6.4,20),M.stone,3.3,2.2,0,FS);
 const trackM=mat('#DDE8D3'); mesh(rbox(8.6,2.7,1.1,1.3),M.ink,0,6.5,0,FS); mesh(rbox(8,2.1,1.16,1.02),trackM,0,6.5,.06,FS);
 const knob=new THREE.Group(); mesh(new THREE.SphereGeometry(1.02,40,28),M.white,0,0,0,knob); knob.position.set(-2.85,6.5,.55); FS.add(knob);
 const icon=(moonly)=>label(256,256,x=>{ x.translate(128,128); if(moonly){ x.fillStyle='#C8F55A'; x.beginPath(); x.arc(0,0,78,0,7); x.fill(); x.globalCompositeOperation='destination-out'; x.beginPath(); x.arc(38,-24,66,0,7); x.fill(); x.globalCompositeOperation='source-over'; } else { x.fillStyle='#366313'; x.beginPath(); x.arc(0,0,44,0,7); x.fill(); for(let i=0;i<8;i++){ x.rotate(Math.PI/4); x.fillRect(-8,-98,16,34); } } x.setTransform(1,0,0,1,0,0); });
 const icS=plate(1.9,1.9,icon(false),2.7,6.5,.72,FS), icM=plate(1.9,1.9,icon(true),-2.7,6.5,.72,FS);
 // street lamps for the night half
 const NL=LITE?8:16, lampS=[]; for(let i=0;i<NL;i++){ const s=SW+7+i*(LEN-SW-12)/NL; if([4,5,6].every(n=>s-ST[n]<-15||s-ST[n]>3.4)) lampS.push([s,i%2?1:-1]); }
 const lampM=basic('#DDE8D3'), poolM=basic('#FFFFFF',{transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
 lampS.forEach(([s,k])=>{ const g=frame(s/LEN), hp=g.localToWorld(new V(k*1.5,4,0)); if(blocks_(hp.x,hp.y,hp.z,4.6)){ g.removeFromParent(); return; } mesh(new THREE.CylinderGeometry(.07,.1,4.4,12),M.stone,k*2.05,2.2,0,g); mesh(rbox(1.3,.12,.18,.05),M.stone,k*1.5,4.4,0,g); const b=new THREE.Mesh(new THREE.SphereGeometry(.19,20,14),lampM); b.position.set(k*.95,4.25,0); g.add(b); const p=new THREE.Mesh(new THREE.CircleGeometry(1.4,36),poolM); p.rotation.x=-Math.PI/2; p.position.set(0,.34,0); g.add(p); });

 /* 4. Python: a screen typing code, and a snake that keeps circling it */
 const g4=new THREE.Group(); g4.position.set(-7.8,-.3,-3.6); g4.rotation.y=.26; F[4].add(g4);
 mesh(new THREE.CylinderGeometry(5.1,4.2,.7,72),M.stone,0,0,0,g4); mesh(new THREE.CylinderGeometry(.8,1.4,8.6,32),M.stone,0,-4.6,0,g4);
 const CODE=['name = input("اسمك إيه؟ ")','','for i in range(3):','    print("أهلا", name)','','score = 0','while score < 10:','    score = score + 1','print("مبروك!")']; let typed=0, typeT=0; const total=CODE.join('').length;
 const codeL=label(1024,660,(x,W,H)=>{ x.fillStyle='#0A0A0A'; x.fillRect(0,0,W,H); x.fillStyle='#2A2D27'; x.fillRect(0,0,W,64); ['#5E9E1A','#C8F55A','#fff'].forEach((c,i)=>{ x.fillStyle=c; x.beginPath(); x.arc(38+i*36,32,10,0,7); x.fill(); }); x.direction='ltr'; x.textAlign='left'; x.textBaseline='middle'; x.font='600 34px "IBM Plex Mono", Menlo, monospace'; let left=typed, done=false; CODE.forEach((l,i)=>{ const s=l.slice(0,Math.max(0,left)); x.fillStyle=/^(for|while)/.test(l)?'#C8F55A':/print|input/.test(l)?'#fff':'#B9D79A'; x.fillText(s,44,112+i*60); if(!done&&left<=l.length&&(l||left<=0)){ x.fillStyle='#C8F55A'; x.fillRect(48+x.measureText(s).width,92+i*60,16,40); done=true; } left-=l.length; }); });
 const s1=new THREE.Group(); mesh(rbox(7.3,4.85,.36,.22),mat('#2A2D27'),0,0,0,s1); plate(6.9,4.45,codeL,0,0,.2,s1).material.transparent=false; mesh(new THREE.CylinderGeometry(.2,.3,1.4,20),M.stone,0,-3,-.1,s1); s1.position.set(0,4,-.6); g4.add(s1);
 const NQ=LITE?44:84, snake=new THREE.InstancedMesh(new THREE.SphereGeometry(1,16,12),mat('#FFFFFF',{roughness:.4}),NQ); for(let i=0;i<NQ;i++) snake.setColorAt(i,lin(i%8<4?'#5E9E1A':'#366313')); snake.castShadow=true; snake.frustumCulled=false; g4.add(snake);
 const head=new THREE.Group(); const hm=mesh(new THREE.SphereGeometry(.66,28,20),M.green,0,0,0,head); hm.scale.set(.95,.72,1.2); [-1,1].forEach(k=>{ mesh(new THREE.SphereGeometry(.19,18,14),M.white,k*.36,.34,.42,head); mesh(new THREE.SphereGeometry(.1,14,10),M.ink,k*.4,.38,.56,head); }); const tongue=mesh(rbox(.1,.04,.6,.015),M.lime,0,-.1,1,head); g4.add(head);
 const snakeAt=(a,v)=>v.set(Math.sin(a)*4.15,.78+Math.max(0,Math.sin(a*3))*.42,Math.cos(a)*(3.3+Math.sin(a*2)*.35));

 /* 5. AI: the road runs under a network, and it recognises the robot */
 const g5=new THREE.Group(); g5.position.set(0,0,-7); F[5].add(g5); const COLS=[[-6.4,3],[-2.2,5],[2.2,5],[6.4,2]], nodes=COLS.map(([x,n],c)=>[...Array(n)].map((_,i)=>new V(x,5.3+(i-(n-1)/2)*1.36,Math.sin(i*2.1+c)*.7)));
 const nodeM=new THREE.MeshBasicMaterial(), flat=nodes.flat(), nodeI=new THREE.InstancedMesh(new THREE.SphereGeometry(.42,28,20),nodeM,flat.length); flat.forEach((p,i)=>nodeI.setColorAt(i,lin('#FFFFFF'))); nodeI.frustumCulled=false; g5.add(nodeI);
 const edges=[]; for(let c=0;c<3;c++) nodes[c].forEach(a=>nodes[c+1].forEach(b=>edges.push([a,b,c]))); const eg=new THREE.BufferGeometry().setFromPoints(edges.flatMap(([a,b])=>[a,b])); g5.add(new THREE.LineSegments(eg,new THREE.LineBasicMaterial({color:lin('#5E9E1A'),transparent:true,opacity:.75})));
 const NU=LITE?18:44, pulse=new THREE.InstancedMesh(new THREE.SphereGeometry(.13,12,10),M.lime,NU), pu=[...Array(NU)].map((_,i)=>({e:Math.floor(rnd()*edges.length),o:rnd()})); pulse.frustumCulled=false; g5.add(pulse);
 const seen=new THREE.Group(); scene.add(seen); for(const x of [-1,1]) for(const y of [0,1]) for(const z of [-1,1]) for(const ax of [0,1,2]){ const b=new THREE.Mesh(new THREE.BoxGeometry(...[0,1,2].map(k=>k===ax?.6:.07)),M.lime), o=[-x*.27,(y?-1:1)*.27,-z*.27]; b.position.set(x*1.35+(ax===0?o[0]:0),y*3+(ax===1?o[1]:0),z*1.2+(ax===2?o[2]:0)); seen.add(b); }
 const tag=plate(2.7,.78,label(540,156,(x,W,H)=>{ x.fillStyle='#C8F55A'; x.beginPath(); x.roundRect(0,0,W,H,30); x.fill(); word('ده روبوت','It is a robot','#0A0A0A')(x,W,H); }),0,3.65,1.2,seen);

 /* 6. Baccalaureate: a tower of books, the cap and confetti */
 const g6=new THREE.Group(); g6.position.set(7.4,-9.4-.2,-2.6); g6.rotation.y=-.32; F[6].add(g6); mesh(new THREE.CylinderGeometry(4.7,4.7,9.4,72),M.stone,0,4.7,0,g6);
 const book=(w,h,d,m,ink,ar,en,y,ry)=>{ const g=new THREE.Group(); mesh(rbox(w,.16,d,.06),m,0,h/2-.08,0,g); mesh(rbox(w,.16,d,.06),m,0,-h/2+.08,0,g); mesh(rbox(w,h,.2,.08),m,0,0,d/2-.1,g); mesh(new THREE.BoxGeometry(w-.3,h-.3,d-.4),M.white,0,0,-.05,g); plate(w*.9,h*.8,label(1024,Math.round(1024*h*.8/(w*.9)),word(ar,en,ink)),0,0,d/2+.03,g); g.userData={y,ry,i:books.length}; g6.add(g); books.push(g); }, books=[];
 book(6.4,1.35,4.6,M.green,'#fff','أولى ثانوي','First secondary',10.1,.1); book(5.9,1.3,4.3,M.white,'#0A0A0A','تانية ثانوي','Second secondary',11.44,-.1); book(5.3,1.2,3.9,M.olive,'#fff','البرمجة والذكاء الاصطناعي','Programming and AI',12.7,.12);
 const cap=new THREE.Group(); mesh(new THREE.CylinderGeometry(1.15,1.3,1,44),M.white,0,0,0,cap); const brd=mesh(rbox(3.9,3.9,.18,.07),M.white,0,.6,0,cap); brd.rotation.set(-Math.PI/2,0,Math.PI/4); mesh(new THREE.SphereGeometry(.15,16,12),M.lime,0,.75,0,cap); mesh(rbox(.12,1.5,.12,.05),M.lime,1.95,-.05,.9,cap); g6.add(cap);
 const NC=LITE?30:90, conf=new THREE.InstancedMesh(new THREE.BoxGeometry(.2,.02,.3),new THREE.MeshBasicMaterial(),NC), cf=[...Array(NC)].map((_,i)=>{ conf.setColorAt(i,lin(['#FFFFFF','#5E9E1A','#C8F55A','#DDE8D3'][i%4])); return [(rnd()-.5)*17,rnd()*13,(rnd()-.5)*8,rnd()*6,1+rnd()]; }); conf.frustumCulled=false; F[6].add(conf);

 const bot=makeRobot({body:'#FFFFFF',accent:'#5E9E1A'}); bot.scale.setScalar(1.22); scene.add(bot);
 const relabel=()=>{ if(!signal.aborted) labels.forEach(l=>l.go()); };
 Promise.all([document.fonts.load('600 40px "Alexandria Variable"','سكراتش S'),document.fonts.load('600 34px "IBM Plex Mono"','for')]).then(relabel).catch(()=>{});

 /* ---------- day and night: one picture is drawn over the other inside a growing circle ---------- */
 const theme=n=>{ bg.copy(n?NIGHT:DAY); scene.fog.color.copy(bg); hemi.intensity=(n?.32:.6)*Math.PI; sun.intensity=(n?.42:.55)*Math.PI; floorM.opacity=n?.44:.14; starM.opacity=n?.9:0; moon.visible=!!n; lampM.color.copy(lin(n?'#FFFFFF':'#DDE8D3')); poolM.opacity=n?.13:0; trackM.color.copy(lin(n?'#2A2D27':'#DDE8D3')); icS.visible=!n; icM.visible=!!n; };
 const flatScene=new THREE.Scene(), flatCam=new THREE.OrthographicCamera(-1,1,1,-1,0,2); flatCam.position.z=1;
 const hole=new THREE.Mesh(new THREE.CircleGeometry(1,96),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false,stencilWrite:true,stencilRef:1,stencilZPass:THREE.ReplaceStencilOp}));
 const back=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshBasicMaterial({depthWrite:false,depthTest:false,stencilWrite:true,stencilRef:1,stencilFunc:THREE.EqualStencilFunc})), rim=new THREE.Mesh(new THREE.RingGeometry(.975,1,96),new THREE.MeshBasicMaterial({color:LIME,depthTest:false}));
 hole.renderOrder=0; back.renderOrder=1; flatScene.add(hole,back); const rimScene=new THREE.Scene(); rimScene.add(rim);
 let mats=null, night=0, wave=null; const wc=new V(); scene.background=null;
 S.draw=()=>{ const paint=n=>{ theme(n); }; if(!wave){ paint(night); r.setClearColor(bg,1); r.render(scene,cam); return; }
  mats??=[...new Set((()=>{ const a=[]; scene.traverse(o=>o.material&&a.push(o.material)); return a; })())];
  paint(night); r.setClearColor(bg,1); r.render(scene,cam);
  FS.localToWorld(wc.copy(knob.position)).project(cam); const a=cam.aspect, k=smooth((wave.t-.16)/.84), R=k*k*.4*(a+1)*2.6+k*.6*(a+1)*1.6; flatCam.left=-a; flatCam.right=a; flatCam.updateProjectionMatrix(); const x=clamp(wc.x,-1.2,1.2)*a, y=clamp(wc.y,-1.2,1.2); if(R<=.001) return;
  hole.position.set(x,y,0); hole.scale.setScalar(R); rim.position.set(x,y,0); rim.scale.setScalar(R);
  r.autoClear=false; paint(wave.to); back.material.color.copy(bg); r.clear(false,true,true); r.render(flatScene,flatCam); mats.forEach(m=>{ m.stencilWrite=true; m.stencilRef=1; m.stencilFunc=THREE.EqualStencilFunc; }); r.render(scene,cam); mats.forEach(m=>{ m.stencilWrite=false; }); r.render(rimScene,flatCam); r.autoClear=true; };

 /* ---------- driving ---------- */
 let target=0, hold=9, s=ST[0], v=0, narrow=false, intro=CALM.matches?0:1, mx=0, my=0, sx=0, sy=0, lit=-1, lean=0, turn=0, roll=0, iris=null, W=1, H=1;
 S.onsize=(w,h)=>{ W=w; H=h; narrow=w/h<.95; cam.fov=narrow?40:34; }; addEventListener('pointermove',e=>{ mx=e.clientX/innerWidth-.5; my=e.clientY/innerHeight-.5; },{signal});
 // set before the trigger: it reports at once when the page opens part of the way down
 let loose=-1e9, last=-1e9, sum=0, used=false;
 G.registerPlugin(ScrollTrigger); const trigger=ScrollTrigger.create({trigger:trip,start:'top top',end:'bottom bottom',onUpdate:e=>{ if(!trip.offsetHeight) return; const i=Math.round(e.progress*(NS-1)); if(performance.now()-loose<220&&Math.abs(i-target)>1) goTo(target+Math.sign(i-target)); else want=i; }});
 // wheel and trackpad: one gesture is one station; a gesture made while the robot drives is remembered, the rest is ignored
 const rested=()=>target===want&&!iris&&hold>.35;
 const step=k=>{ const i=clamp(want+k,0,NS-1); if(i===want) return false; goTo(i); return true; };
 addEventListener('wheel',e=>{ if(CALM.matches||e.ctrlKey||document.querySelector('dialog[open]')||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY) return;
  const y=scrollY-trip.offsetTop, d=e.deltaY*(e.deltaMode===1?30:e.deltaMode===2?600:1), now=performance.now(); if(y<-2||y>max()+2) return;
  if(rested()&&want===(d>0?NS-1:0)) return; if(!e.cancelable){ loose=now; return; } e.preventDefault();
  if(now-last>170||sum*d<0){ sum=0; used=false; } last=now; if(rested()) used=false; if(used||target!==want||Math.abs(d)<3) return;
  sum+=d; if(Math.abs(sum)>30){ step(Math.sign(sum)); sum=0; used=true; } },{passive:false,signal});
 addEventListener('keydown',e=>{ const k={ArrowDown:1,PageDown:1,' ':e.shiftKey?-1:1,ArrowUp:-1,PageUp:-1}[e.key], y=scrollY-trip.offsetTop; if(!k||CALM.matches||e.metaKey||e.ctrlKey||e.altKey||e.target.closest?.('button,a,input,select,textarea,dialog')||y<-2||y>max()+2) return; if(want===(k>0?NS-1:0)) return; e.preventDefault(); if(!e.repeat&&target===want) step(k); },{signal});
 // the road is off screen: put the robot where the page is, so that coming back finds it in the right place
 const away=new IntersectionObserver(([e])=>{ if(!e.isIntersecting){ target=want; s=ST[want]; v=0; iris=wave=null; jump=false; night=s>SW?1:0; r.domElement.style.clipPath=''; setBar(!!night); } }); away.observe(trip);
 const look=new V(), P=new V(), dir=new V();
 S.tick=(dt,t)=>{
  const calm=CALM.matches;
  // always one station at a time, with a short stop at each one; only the buttons may skip, through the closing circle
  if(calm) target=want; else if(jump&&!iris&&Math.abs(want-qOf(s))>1.15){ iris={t:0,out:false}; target=want; hold=0; } else if(target!==want&&!iris){ const k=Math.sign(want-target); if(hold>.7||(ST[target]-s)*k<-.6){ target+=k; hold=0; } }
  if(jump&&(iris||target===want)) jump=false;
  const aimS=ST[target], d=aimS-s, legI=clamp(Math.floor(qOf(s)),0,NS-2), leg=ST[legI+1]-ST[legI], top=leg/clamp(leg/16,1.9,3)*(1+.5*Math.min(2,Math.abs(want-target)))*(Math.abs(s-SW+Math.sign(v)*4)<12?.5:1); // slower near the switch, so the change to night is seen
  if(calm){ s=aimS; v=0; } else { const go=Math.sign(d)*Math.min(top,Math.sqrt(3.4*top*Math.abs(d))); v+=clamp(go-v,-2.6*top*dt,2.6*top*dt); if(Math.abs(d)<.04&&Math.abs(v)<.6){ s=aimS; v=0; } else s=clamp(s+v*dt,0,LEN-.5); }
  hold=Math.abs(aimS-s)<.7&&!iris?hold+dt:0;
  if(iris){ iris.t+=dt/(iris.out?.75:.5); if(!iris.out&&iris.t>=1){ const e=aimS-s, n=Math.min(12,Math.abs(e)*.4), g=Math.sign(e); s=aimS-g*n; v=g*top*.6; iris={t:0,out:true}; night=s>SW?1:0; wave=null; setBar(!!night); } }
  const q=qOf(s), u=clamp(s/LEN), p=curve.getPointAt(u,P), tan=curve.getTangentAt(u), speed=Math.min(1,Math.abs(v)/5);
  // words belong to the station the robot is standing at
  mark(want); say(!iris&&Math.abs(s-ST[target])<4?target:-1); pin.style.setProperty('--q',clamp(q/(NS-1)));

  // day or night
  const wantN=s>(v<0?SW+12:calm?SW:SW-15)?1:0; if(!iris){ if(calm&&wantN!==night){ night=wantN; setBar(!!night); } else if(!wave&&wantN!==night) wave={t:0,to:wantN}; }
  if(wave){ wave.t+=dt/1.8; if(wave.t>.55&&dark!==!!wave.to) setBar(!!wave.to); if(wave.t>=1){ night=wave.to; wave=null; } }
  const kn=wave?(wave.to?ease(clamp(wave.t/.22)):1-ease(clamp(wave.t/.22))):night; knob.position.x=-2.85+5.7*kn;

  bot.position.copy(p); bot.position.y+=.3+(calm?0:Math.sin(t*20)*.01*speed); const ahead=curve.getTangentAt(Math.min(1,u+.008)), bend=tan.x*ahead.z-tan.z*ahead.x; lean+=(clamp(speed*bend*.8,-.13,.13)-lean)*Math.min(1,dt*5);
  const drive=Math.atan2(tan.x,tan.z), A=narrow?KM:K; let i=0; while(i<A.length-2&&q>A[i+1].q) i++; const a=A[i], b=A[i+1], f=clamp((q-a.q)/(b.q-a.q)), e=smooth(f), mid=Math.sin(Math.PI*clamp(f))**.8*FOLLOW[i], it=ease(intro), mix=(x,y)=>x+(y-x)*e;
  intro=Math.max(0,intro-dt*.42); sx+=(mx-sx)*dt*3; sy+=(my-sy)*dt*3;
  const yaw=mix(a.yaw,b.yaw)+(calm?0:sx*.12), pit=mix(a.pitch,b.pitch)*(1-mid)+.34*mid+it*.5-(calm?0:sy*.05), dist=(mix(a.d,b.d)*(1-mid)+(narrow?25:17)*mid)*(1+it*.55);
  look.lerpVectors(a.l,b.l,e); dir.copy(p); dir.y+=1.7; look.lerp(dir,mid); look.z-=it*14;
  cam.position.copy(look).addScaledVector(dir.set(Math.sin(yaw)*Math.cos(pit),Math.sin(pit),Math.cos(yaw)*Math.cos(pit)),dist); cam.lookAt(look);
  const as=cam.aspect*1000, w=(1-mid)*(1-it); cam.setViewOffset(as,1000,as*mix(a.ox,b.ox)*w,1000*mix(a.oy,b.oy)*(1-mid),as,1000);
  sky.position.set(cam.position.x,cam.position.y-8,cam.position.z); sky.rotation.y=yaw; moon.position.set(narrow?9-16*clamp(q-5):q<5?-2-31*clamp(q-4):-33+19*clamp(q-5),(narrow?27-9*clamp(q-5):q<5?23-6*clamp(q-4):17+4*clamp(q-5))-(wave?(wave.to?1-smooth(wave.t):smooth(wave.t))*18:0),-84);

  // while driving the robot faces the road; when it stops it turns to the visitor
  let face=Math.atan2(cam.position.x-p.x,cam.position.z-p.z)-drive; face=Math.atan2(Math.sin(face),Math.cos(face)); turn+=((speed<.12?face*.72:v<0?Math.PI*.0:0)-turn)*Math.min(1,dt*(calm?60:4)); roll+=v*dt/.33;
  bot.rotation.set(0,drive+turn,0); bot.wheels.forEach((w,k)=>{ w.rotation.x=roll+(k?1:-1)*turn*1.4; }); bot.body.rotation.z=lean; bot.body.rotation.x=speed*.09*Math.sign(v||1);
  const hd=speed<.12?face-turn:0; bot.head.rotation.y+=(hd+mx*.4-bot.head.rotation.y)*Math.min(1,dt*6); bot.eyes.forEach(o=>o.scale.y=!calm&&(t%4)<.12?.1:1); const hi=cur>=0&&!calm?Math.max(0,1-Math.abs((t%6)-1.2)):0; bot.arms[1].rotation.z=.2+hi*(2.1+Math.sin(t*9)*.35);
  sun.position.set(look.x+10,look.y+26,look.z+12); sun.target.position.copy(look);
  const l=Math.floor(u*ND); if(l!==lit){ const x=Math.max(0,Math.min(lit,l)),y=Math.min(ND-1,Math.max(lit,l)); for(let k=x;k<=y;k++) dash.setColorAt(k,k<=l?LIME:GREY); dash.instanceColor.needsUpdate=true; lit=l; }
  const w0=calm?0:t;
  // 1
  const b1=clamp((q-.3)/.6); blocks.forEach(o=>{ const {x,y,i}=o.userData, a=ease(clamp(b1*2.1-i*.17)); o.position.set(x+(1-a)*Math.sign(x||1)*(x?3:0),y+(1-a)*(2.4+i*.5),(1-a)*1.5); o.rotation.set((1-a)*.3,(1-a)*.5*(i%2?1:-1),(1-a)*.4*(i%2?1:-1)); });
  // 2
  if(Math.abs(q-2)<1){ const b2=clamp((q-1.35)/.6); parts.forEach(o=>{ const {x,y,z,i,sx,sy,sz,r}=o.userData, a=ease(clamp(b2*2.1-i*.16)); o.position.set(x+(1-a)*sx,y+(1-a)*sy,z+(1-a)*sz); o.rotation.set((1-a)*r,(1-a)*r*.7,(1-a)*r*.5); });
   const c=(w0%3.6)/3.6, at=smooth(c/.42), out=smooth((c-.68)/.3), press=c>.44&&c<.56; cursor.position.set(3.6+(-1.3-3.6)*at+(out)*4.9,-2.4+(2.2)*at-out*2.2,1.15-(press?.22:0)); cursor.visible=b2>.95; btn.scale.setScalar(press&&b2>.95?.88:1); if(press&&!clicked&&b2>.95){ clicked=true; clicks++; } if(!press) clicked=false; heroM.color.lerp(HERO[clicks%3],Math.min(1,dt*7)); }
  // 3
  a0.rotation.y=Math.sin(w0*.35)*.7+.3; a1.rotation.z=-.35+Math.sin(w0*.5)*.22; a2.rotation.z=1.25+Math.sin(w0*.62+1)*.32; a3.rotation.z=.5+Math.sin(w0*.5+2)*.25; const gr=.6+Math.sin(w0*1.2)*.05; jaws[0].position.x=-gr; jaws[1].position.x=gr; ge1.rotation.z=w0*.5; ge2.rotation.z=-w0*.75+.2;
  // 4
  if(Math.abs(q-4)<1){ typeT=calm?99:Math.abs(q-4)<.22?typeT+dt:Math.abs(q-4)>.5?0:typeT; const ty=Math.min(total,Math.round(typeT*24)); if(ty!==typed){ typed=ty; codeL.go(); } s1.position.y=4+Math.sin(w0*.9)*.08;
   const h=w0*.42+.9; for(let k=0;k<NQ;k++){ snakeAt(h-k*.052*(84/NQ),T.position); const z=.46*(k<6?.8+k*.035:1)*(1-Math.max(0,k/NQ-.55)*1.75); T.rotation.set(0,0,0); T.scale.setScalar(Math.max(.07,z)); T.updateMatrix(); snake.setMatrixAt(k,T.matrix); } T.scale.setScalar(1); snake.instanceMatrix.needsUpdate=true; snakeAt(h+.07,head.position); head.position.y+=.32+Math.sin(w0*2)*.05; head.rotation.y=h+Math.PI/2+Math.sin(w0*1.3)*.25; tongue.scale.z=Math.sin(w0*5)>.4?1:.1; }
  // 5
  if(Math.abs(q-5)<1){ pu.forEach((o,k)=>{ const c=w0*.55+o.o*3, [a,b,l]=edges[o.e], x=(c%1); T.position.lerpVectors(a,b,x); T.rotation.set(0,0,0); T.updateMatrix(); pulse.setMatrixAt(k,T.matrix); const lap=Math.floor(c); if(o.l!==lap){ o.l=lap; o.e=(o.e*7+lap*13+k)%edges.length; } }); pulse.instanceMatrix.needsUpdate=true; let k=0; nodes.forEach((n,c)=>n.forEach((o,i)=>{ T.position.copy(o); T.scale.setScalar(1+Math.max(0,Math.sin(w0*2.4-c*1.1+i*.7))*.3); T.updateMatrix(); nodeI.setMatrixAt(k,T.matrix); nodeI.setColorAt(k,c===3&&i===1?LIME:Math.sin(w0*2.4-c*1.1+i*.7)>.6?greens[1]:greens[3]); k++; })); T.scale.setScalar(1); nodeI.instanceMatrix.needsUpdate=true; nodeI.instanceColor.needsUpdate=true; }
  const at5=cur===5?1:0; seen.userData.k=(seen.userData.k||0)+(at5-(seen.userData.k||0))*Math.min(1,dt*(calm?60:5)); seen.visible=seen.userData.k>.02; seen.scale.setScalar(1+(1-seen.userData.k)*1.2); seen.position.copy(p); seen.position.y+=.25; seen.rotation.y=yaw; tag.scale.setScalar(seen.userData.k);
  // 6
  if(q>5){ const c4=clamp((q-5.35)/.6); books.forEach(o=>{ const {y,ry,i}=o.userData, a=ease(clamp(c4*1.9-i*.25)); o.position.y=y+(1-a)*9; o.rotation.y=ry+(1-a)*2.4; }); const a=ease(clamp(c4*1.9-.9)); cap.position.y=14.05+(1-a)*9+Math.sin(w0*1.1)*.06*a; cap.rotation.set(.1,.4+(1-a)*5,.05); conf.visible=a>.6; cf.forEach(([x,y,z,o,f],k)=>{ T.position.set(x+Math.sin(w0+o)*.5,13-((w0*f*1.1+y)%13),z); T.rotation.set(w0*f*2+o,w0*f+o,o); T.updateMatrix(); conf.setMatrixAt(k,T.matrix); }); conf.instanceMatrix.needsUpdate=true; T.rotation.set(0,0,0); }
  if(!calm) clouds.forEach((c,k)=>{ c.position.x=c.userData.x+Math.sin(t*.12+k)*1.6; });

  // far jumps: the picture closes on the robot and opens again near the chosen stop
  if(iris){ cam.updateMatrixWorld(); dir.copy(p); dir.y+=1.4; dir.project(cam); const full=Math.hypot(W,H), k=iris.out?ease(clamp(iris.t)):1-ease(clamp(iris.t)); r.domElement.style.clipPath=`circle(${(k*full).toFixed(1)}px at ${((dir.x+1)/2*W).toFixed(1)}px ${((1-dir.y)/2*H).toFixed(1)}px)`; if(iris.out&&iris.t>=1){ iris=null; r.domElement.style.clipPath=''; } }
 };
 S.size();
 signal.addEventListener('abort',()=>{ trigger.kill(); away.disconnect(); setBar(false); G.killTweensOf(says.flatMap(s=>[s,...$$('*',s)])); },{once:true});
 return {
  goTo:i=>{ jump=true; goTo(i); },
  setLang(l){ EN=l==='en'; relabel(); if(cur>=0&&trip.offsetHeight) enter(cur); }
 };
}
