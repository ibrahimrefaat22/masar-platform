/* One small 3D object for every course: in the strip of courses, on the course page, and the robot beside the sign-in form. */
import { CALM, ease, makeRobot, mat, mesh, rbox, softLights, stage, THREE } from './kit.js';

const COURSE3D={};
const M={ink:mat('#0A0A0A',{roughness:.45}),white:mat('#FFFFFF'),stone:mat('#EFF1EC'),olive:mat('#366313'),green:mat('#5E9E1A'),pale:mat('#DDE8D3'),lime:new THREE.MeshBasicMaterial({color:new THREE.Color('#C8F55A')})};
const G=()=>new THREE.Group(), V=THREE.Vector3;
const blob=(g,r=1.5)=>{ const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'),a=x.createRadialGradient(64,64,6,64,64,62); a.addColorStop(0,'rgba(0,0,0,.42)'); a.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=a; x.fillRect(0,0,128,128); const m=new THREE.Mesh(new THREE.PlaneGeometry(r*2.4,r*1.5),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false})); m.rotation.x=-Math.PI/2; m.position.y=.01; g.add(m); };
const make=(r,f)=>()=>{ const g=G(), b=G(); g.add(b); blob(g,r); g.body=b; g.tick=f(b)||(()=>{}); return g; };
COURSE3D.scratch=make(1.5,g=>{ const B=[[M.ink,2.3],[M.olive,2.7],[M.white,2],[M.green,2.5]].map(([m,w],i)=>{ const o=G(); mesh(rbox(w,.66,1.1,.14),m,0,0,0,o); if(i<3) mesh(rbox(.46,.16,.8,.05),m,-w/2+.62,.4,0,o); g.add(o); return o; }); return (t,k)=>B.forEach((o,i)=>{ o.position.set((i%2?.18:-.1),.36+i*(.72+k*.08*(1+Math.sin(t*2+i))),0); o.rotation.y=Math.sin(t*.9+i*.8)*.1*(1+k); }); });
COURSE3D.robotics=make(1.1,g=>{ const b=makeRobot({body:'#FFFFFF',accent:'#5E9E1A'}); b.scale.setScalar(1.5); g.add(b); return (t,k)=>{ b.arms[1].rotation.z=.2+k*(1.9+Math.sin(t*7)*.35); b.head.rotation.y=Math.sin(t*.8)*.4; b.eyes.forEach(e=>e.scale.y=(t%3.4)<.12?.1:1); b.wheels.forEach(w=>w.rotation.x=t*k*2); }; });
COURSE3D.web=make(1.7,g=>{ const s=G(); s.position.y=1.55; g.add(s); mesh(rbox(3.3,2.5,.22,.16),M.ink,0,0,0,s); mesh(rbox(3.08,2,.08,.07),M.white,0,-.14,.1,s); [M.green,M.lime,M.white].forEach((m,i)=>mesh(new THREE.SphereGeometry(.07,14,10),m,-1.38+i*.22,1.06,.12,s)); const P=[[1.5,.9,M.olive,-.68,.3],[1.1,.9,M.pale,.8,.3],[.84,.5,M.stone,-.98,-.62],[.84,.5,M.stone,0,-.62],[.84,.5,M.stone,.98,-.62]].map(([w,h,m,x,y])=>{ const o=mesh(rbox(w,h,.1,.05),m,x,y,.2,s); return o; }); const bt=mesh(rbox(.62,.2,.08,.09),M.lime,-.68,.1,.3,s); const sh=new THREE.Shape(); [[0,0],[0,-.62],[.15,-.48],[.26,-.72],[.37,-.67],[.26,-.44],[.46,-.43]].forEach(([x,y],i)=>sh[i?'lineTo':'moveTo'](x,y)); const cu=mesh(new THREE.ExtrudeGeometry(sh,{depth:.08,bevelEnabled:true,bevelSize:.03,bevelThickness:.03}),M.ink,0,0,.5,s); return (t,k)=>{ const c=(t%3)/3, a=Math.min(1,c/.4), e=a*a*(3-2*a), p=c>.42&&c<.55; cu.position.set(1.1-1.6*e,-.5+.6*e,p?.4:.55); bt.scale.setScalar(p?.85:1); P.forEach((o,i)=>o.position.z=.2+k*.12*(1+Math.sin(t*1.7+i))); }; });
COURSE3D.python=make(1.5,g0=>{ const g=G(); g.scale.setScalar(.84); g0.add(g); const N=78, I=new THREE.InstancedMesh(new THREE.SphereGeometry(1,18,12),mat('#FFFFFF',{roughness:.4}),N), T=new THREE.Object3D(), A=new THREE.Color('#FFFFFF'), B=new THREE.Color('#5E9E1A'); for(let i=0;i<N;i++) I.setColorAt(i,i%9<4?B:A); I.frustumCulled=false; g.add(I); const h=G(), m=mesh(new THREE.SphereGeometry(.42,26,18),M.white,0,0,0,h); m.scale.set(.95,.72,1.2); [-1,1].forEach(k=>{ mesh(new THREE.SphereGeometry(.12,14,10),M.ink,k*.23,.2,.28,h); mesh(new THREE.SphereGeometry(.045,10,8),M.white,k*.25,.25,.38,h); }); const to=mesh(rbox(.07,.03,.4,.012),M.lime,0,-.06,.62,h); g.add(h); const at=(q,t,k,v)=>{ const a=q*Math.PI*4.6, r=1.25-Math.max(0,q-.62)*2.2; return v.set(Math.cos(a)*Math.max(.12,r),.3+q*1.25+Math.max(0,q-.7)*3.1,Math.sin(a)*Math.max(.12,r)+Math.max(0,q-.8)*1.5+Math.sin(t*1.6+q*4)*.05*(1+k)); }; return (t,k)=>{ for(let i=0;i<N;i++){ const q=i/(N-1); at(q,t,k,T.position); T.scale.setScalar(.12+.2*Math.min(1,q*3)); T.updateMatrix(); I.setMatrixAt(i,T.matrix); } I.instanceMatrix.needsUpdate=true; at(1,t,k,h.position); h.position.y+=.12; h.position.z+=.2; h.rotation.y=Math.sin(t*.9)*.45; to.scale.z=Math.sin(t*6)>.3?1:.1; }; });
COURSE3D.ai=make(1.5,g=>{ const C=[[-1.35,3],[0,4],[1.35,2]].map(([x,n],c)=>[...Array(n)].map((_,i)=>new V(x,1.6+(i-(n-1)/2)*.78,Math.sin(i*2+c)*.3))), E=[]; C.flat().forEach((p,i)=>mesh(new THREE.SphereGeometry(.24,24,18),i===7?M.green:M.ink,p.x,p.y,p.z,g)); for(let c=0;c<2;c++) C[c].forEach(a=>C[c+1].forEach(b=>{ E.push([a,b]); const l=mesh(new THREE.CylinderGeometry(.022,.022,a.distanceTo(b),6),M.olive,0,0,0,g); l.position.lerpVectors(a,b,.5); l.quaternion.setFromUnitVectors(new V(0,1,0),b.clone().sub(a).normalize()); })); const P=[...Array(12)].map((_,i)=>mesh(new THREE.SphereGeometry(.085,12,10),M.green,0,0,0,g)); return (t,k)=>P.forEach((o,i)=>{ const q=t*(.35+k*.4)+i*.37, [a,b]=E[(i*5+Math.floor(q)*7)%E.length]; o.position.lerpVectors(a,b,q%1); }); });
const books=(n)=>make(1.7,g=>{ const cols=[M.green,M.white,M.pale]; for(let i=0;i<n;i++){ const o=G(), w=2.7-i*.22; mesh(rbox(w,.1,1.8,.04),cols[i],0,.24,0,o); mesh(rbox(w,.1,1.8,.04),cols[i],0,-.24,0,o); mesh(rbox(w,.56,.12,.05),cols[i],0,0,.86,o); mesh(new THREE.BoxGeometry(w-.16,.42,1.6),M.stone,0,0,-.04,o); mesh(rbox(w*.4,.08,.05,.02),i===1?M.olive:M.white,-w*.18,0,.93,o); o.position.y=.3+i*.6; o.rotation.y=(i%2?-.16:.12); g.add(o); } const c=G(), y=.3+n*.6; mesh(new THREE.CylinderGeometry(.56,.64,.44,36),M.white,0,.02,0,c); const b=mesh(rbox(1.9,1.9,.1,.04),M.white,0,.29,0,c); b.rotation.set(-Math.PI/2,0,Math.PI/4); mesh(rbox(.06,.7,.06,.02),M.lime,.98,-.03,.42,c); g.add(c); return (t,k)=>{ c.position.y=y+k*(.12+Math.abs(Math.sin(t*1.8))*.22); c.rotation.set(.08,t*k*.6+.4,.05); }; });
COURSE3D.bac1=books(2); COURSE3D.bac2=books(3);

/** Draws the object of every `.sh` item inside the host. An item that is `.on` comes alive. */
export function mountShelf(host, { signal }) {
 const S=stage(host,{shadow:false,signal}); softLights(S.scene); const O=[...host.querySelectorAll('.sh')].map(l=>{ const g=COURSE3D[l.dataset.object](); S.scene.add(g); return {l,o:l.querySelector('.o'),g,k:0,j:0,was:false}; }), cam=S.cam; cam.fov=27; let T=0;
  S.tick=(dt,t)=>{ T=CALM.matches?2:t; O.forEach(x=>{ const a=x.l.classList.contains('on'); if(a&&!x.was) x.j=1; x.was=a; x.k+=((a?1:0)-x.k)*Math.min(1,dt*(CALM.matches?60:5)); x.j=Math.max(0,x.j-dt*1.5); }); };
  S.draw=()=>{ const r=S.r, b=S.r.domElement.getBoundingClientRect(); r.setScissorTest(false); r.setViewport(0,0,b.width,b.height); r.autoClear=false; r.clear(); r.setScissorTest(true); O.forEach(x=>x.g.visible=false);
   O.forEach(x=>{ const p=x.o.getBoundingClientRect(), c=x.l.getBoundingClientRect(); if(p.width<14||p.height<14||p.bottom<0||p.top>innerHeight||x.l.classList.contains('off')) return; const y=b.bottom-p.bottom; r.setViewport(p.left-b.left,y,p.width,p.height); r.setScissor(Math.max(0,c.left-b.left),b.bottom-c.bottom,c.width,c.height); cam.aspect=p.width/p.height; const d=Math.max(1,1.05/cam.aspect); cam.position.set(0,2.1,8.4*d); cam.lookAt(0,1.45,0); cam.updateProjectionMatrix(); x.g.visible=true; x.g.tick(T,x.k); const j=CALM.matches?0:Math.sin(Math.PI*x.j); x.g.body.position.y=j*.5; x.g.body.rotation.y=-.35+Math.sin(T*.55)*.3*(.4+x.k)+ease(x.j)*Math.PI*2*(x.j>0&&!CALM.matches?1:0); r.render(S.scene,cam); x.g.visible=false; }); r.setScissorTest(false); };
}

const pointer=(signal)=>{ const m={x:0,y:0}; addEventListener('pointermove',e=>{ m.x=e.clientX/innerWidth-.5; m.y=e.clientY/innerHeight-.5; },{signal}); return m; };

export function mountObject(host, { object, signal }) {
 const S=stage(host,{shadow:false,signal}), {scene,cam}=S, m=pointer(signal), g=COURSE3D[object](); softLights(scene); scene.add(g);
 let jump=CALM.matches?0:1;
 S.onsize=()=>{ cam.fov=28; const d=Math.max(1,1.12/cam.aspect); cam.position.set(0,2.3,9.6*d); cam.lookAt(0,1.62,0); };
 S.tick=(dt,t)=>{ const T=CALM.matches?2:t; jump=Math.max(0,jump-dt*.9); g.tick(T,1); g.body.rotation.y=-.35+Math.sin(T*.5)*.4+(CALM.matches?0:m.x*.8)+ease(jump)*6.283; g.body.position.y=Math.sin(Math.PI*jump)*.6; };
 S.size();
}

/** Beside the sign-in form: the robot drives down Masar's road at night, past the courses. After signing in the lights come on. */
export function mountDrive(host, { signal }) {
 const S=stage(host,{shadow:false,signal}), {scene,cam}=S, m=pointer(signal), night=new THREE.Color('#0A0A0A'), day=new THREE.Color('#E6EDDD'), now=night.clone();
 scene.fog=new THREE.Fog(0,13,40); scene.fog.color=scene.background=now;
 const sky=new THREE.HemisphereLight(0xffffff,0x2a3324,1.15), key=new THREE.DirectionalLight(0xffffff,2.6), rim=new THREE.DirectionalLight(0xdfeccb,1.8); key.position.set(4,7,8); rim.position.set(-7,5,-5); scene.add(sky,key,rim);
 const flat=(w,d,c,y,x=0,z=0,o={})=>{ const f=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c),...o})); f.rotation.x=-Math.PI/2; f.position.set(x,y,z); scene.add(f); return f; };
 const ground=flat(120,90,'#0A0A0A',-.02,0,-20), LANE=3.6, road=flat(LANE,90,'#22251F',0,0,-20); [-1,1].forEach(k=>flat(.07,90,'#8B938E',.01,k*(LANE/2-.16),-20));
 const dashes=[...Array(16)].map((_,i)=>flat(.14,1.5,'#FFFFFF',.012,0,8-i*3.4));
 const glow=document.createElement('canvas'); glow.width=glow.height=128; const g=glow.getContext('2d'), a=g.createRadialGradient(64,64,4,64,64,62); a.addColorStop(0,'rgba(236,245,215,.5)'); a.addColorStop(1,'rgba(236,245,215,0)'); g.fillStyle=a; g.fillRect(0,0,128,128);
 const beam=flat(4.6,5.6,'#FFFFFF',.02,0,2.6,{map:new THREE.CanvasTexture(glow),transparent:true,depthWrite:false});
 const bot=makeRobot({body:'#FFFFFF',accent:'#5E9E1A'}); bot.scale.setScalar(1.35); scene.add(bot);
 const GAP=6.4, row=['bac2','scratch','web','robotics','ai','python','bac1'].map((k,i)=>{ const o=COURSE3D[k](); o.scale.setScalar(.92); o.position.set((i%2?1:-1)*(LANE/2+2.2),0,2-i*GAP); o.rotation.y=(i%2?-.4:.4); scene.add(o); return o; });
 let shy=false, light=0, lit=0, fast=1;
 S.onsize=()=>{ cam.fov=34; const d=Math.max(1,.95/cam.aspect); S.home=[1.5,2.5,8.6*d]; };
 S.tick=(dt,t)=>{ const calm=CALM.matches, v=calm?0:1.7*fast*dt; lit+=(light-lit)*Math.min(1,dt*(calm?60:5)); fast+=((light?4:1)-fast)*Math.min(1,dt*4);
  dashes.forEach(d=>{ d.position.z-=v; if(d.position.z<-44) d.position.z+=16*3.4; });
  row.forEach((o,i)=>{ o.position.z-=v; if(o.position.z<-34) o.position.z+=GAP*row.length; o.tick(calm?2:t+i*3,.5); });
  bot.wheels.forEach(w=>w.rotation.x+=v*2.4); bot.body.position.y=calm?0:Math.sin(t*9)*.012; bot.arms.forEach((r,i)=>r.rotation.z=(i?.12:-.12)+(light&&i?2.2+Math.sin(t*12)*.3:0));
  bot.head.rotation.set(shy?.34:calm?0:m.y*.4,shy?-.75:calm?.1:.12+m.x*.9,0); bot.eyes.forEach(e=>e.scale.y+=((shy||(t%4<.12&&!calm)?.08:1)-e.scale.y)*Math.min(1,dt*18));
  now.lerpColors(night,day,lit); ground.material.color.copy(now); beam.material.opacity=1-lit; sky.intensity=1.15+lit*1.6;
  cam.position.set(S.home[0]+(calm?0:m.x*.7),S.home[1]-(calm?0:m.y*.3),S.home[2]); cam.lookAt(0,1.25,-.6); };
 S.size();
 return { setShy(on){ shy=on; }, arrive(){ light=1; } };
}

/** The robot stands beside a board, like a teacher, and the board turns to show the chosen lesson. */
export function mountBoard(host, { signal }) {
 const S=stage(host,{shadow:false,signal}), {scene,cam}=S, m=pointer(signal); softLights(scene);
 const board=G(), W=5.2, H=W*9/16; board.position.set(.75,2.35,0); scene.add(board);
 mesh(rbox(W+.26,H+.26,.2,.14),M.ink,0,0,0,board); const blank=new THREE.Color('#EFF1EC'), face=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({color:blank})); face.position.z=.108; board.add(face);
 const post=G(); post.position.set(.75,0,-.1); scene.add(post); mesh(new THREE.CylinderGeometry(.07,.07,1,18),M.ink,0,.42,0,post); mesh(rbox(1.7,.12,.8,.06),M.ink,0,.06,0,post);
 const floor=G(); floor.position.set(.2,0,.2); blob(floor,3.1); scene.add(floor);
 const bot=makeRobot({body:'#FFFFFF',accent:'#5E9E1A'}); bot.scale.setScalar(1.42); bot.position.set(-2.75,0,.9); bot.rotation.y=.32; scene.add(bot); const under=G(); under.position.set(-2.75,0,.95); blob(under,.95); scene.add(under);
 const load=new THREE.TextureLoader(); let turn=0, want=null, next=null, hello=CALM.matches?0:2.4, first=true, ask=0;
 const put=()=>{ const old=face.material.map; if(old===next) return; face.material.map=next; face.material.color.set(next?'#FFFFFF':blank); face.material.needsUpdate=true; old?.dispose(); };
 signal.addEventListener('abort',()=>{ if(next&&next!==face.material.map) next.dispose(); });
 S.onsize=()=>{ cam.fov=26; S.home=[0,2.5,Math.max(11.4,19.4/cam.aspect)]; };
 S.tick=(dt,t)=>{ const calm=CALM.matches; hello=Math.max(0,hello-dt);
  if(turn>0){ const was=turn; turn=Math.max(0,turn-dt*1.35); if(was>.5&&turn<=.5) put(); }
  board.rotation.y=-.16+(calm?0:m.x*.16)+ease(1-turn)*Math.PI*2*(turn>0?1:0); board.rotation.x=calm?0:m.y*.05;
  const point=Math.max(0,Math.sin(Math.PI*Math.min(1,turn*1.2))); bot.arms[1].rotation.z=.2+point*1.5+(calm?0:Math.sin(t*1.6)*.05); bot.arms[0].rotation.z=-.14-(hello>0?Math.min(1,hello*3)*(2.3+Math.sin(t*11)*.35):0);
  bot.body.position.y=calm?0:Math.sin(t*2.1)*.02+point*.08; bot.head.rotation.set(calm?0:m.y*.3,calm?0:turn>0?.7:m.x*.9,0); bot.eyes.forEach(e=>e.scale.y=(t%3.8<.12&&!calm)?.1:1);
  cam.position.set(S.home[0]+(calm?0:m.x*.5),S.home[1],S.home[2]); cam.lookAt(-.15,1.98,0); };
 S.size();
 return { show(url){ if(url===want) return; want=url; const mine=++ask; const ready=(map)=>{ if(signal.aborted||mine!==ask) return void map?.dispose(); if(next&&next!==face.material.map) next.dispose(); next=map; if(first||CALM.matches){ first=false; put(); S.dirty=true; } else if(turn<=.5) turn=1; };
  if(!url) return ready(null); load.load(url,map=>{ map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=S.r.capabilities.getMaxAnisotropy(); ready(map); },undefined,()=>ready(null)); } };
}
