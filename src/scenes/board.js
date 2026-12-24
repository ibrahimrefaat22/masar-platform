/* The small board where the visitor's program drives the robot. */
import { CALM, ease, lights, makeRobot, mat, mesh, rbox, stage, THREE } from './kit.js';

export function mountBoard(host, { signal }) {
// 5x5 board. Row 0 is nearest the viewer. The robot starts facing away.
const START={x:1,z:0,d:0}, FLAG=[3,4], WALL=[[1,3],[2,3],[4,2],[0,2],[2,0],[3,1]], D=[[0,1],[1,0],[0,-1],[-1,0]];
let R={...START};
const S=stage(host,{signal}); let bot,flag,moveTo=null,jolt=0,party=0,bits=[],hop=1;
const X=x=>(x-2)*1.5, Z=z=>(2-z)*1.5;
 const {scene,cam}=S; lights(scene,{amb:.56,sun:.54,pos:[5,12,6],area:9});
 const tile=[mat('#FFFFFF'),mat('#DFE6D8')], ink=mat('#0A0A0A',{roughness:.4}), green=mat('#5E9E1A'), olive=mat('#366313'), g=rbox(1.42,1.42,.3,.16);
 mesh(rbox(8.1,8.1,.5,.4),ink,0,-.42,0,scene).rotation.x=-Math.PI/2;
 for(let x=0;x<5;x++)for(let z=0;z<5;z++) mesh(g,tile[(x+z)%2],X(x),-.05,Z(z),scene).rotation.x=-Math.PI/2;
 WALL.forEach(([x,z],i)=>{ const h=[.8,1.15,.7,1.0,.6,.75][i]; mesh(rbox(1.1,h,1.1,.16),i%2?olive:green,X(x),.1+h/2,Z(z),scene); });
 flag=new THREE.Group(); flag.position.set(X(FLAG[0]),.1,Z(FLAG[1])); scene.add(flag);
 mesh(new THREE.CylinderGeometry(.5,.5,.08,40),mat('#C8F55A'),0,.04,0,flag); mesh(new THREE.CylinderGeometry(.045,.045,2.1,12),ink,0,1.05,0,flag);
 const cg=new THREE.PlaneGeometry(1.05,.64,14,1); cg.translate(.55,1.76,0); const cloth=mesh(cg,mat('#0A0A0A',{side:THREE.DoubleSide}),0,0,0,flag); const base=cg.attributes.position.array.slice();
 bot=makeRobot({body:'#FFFFFF',accent:'#5E9E1A'}); bot.scale.setScalar(.92); scene.add(bot);
 const place=()=>{ bot.position.set(X(R.x),.1,Z(R.z)); bot.rotation.y=Math.PI-R.d*Math.PI/2; }; place();
 const bg=rbox(.16,.16,.16,.03), bm=[ink,green,tile[0],olive];
 for(let i=0;i<46;i++){ const b=mesh(bg,bm[i%4],0,-9,0,scene); b.visible=false; bits.push(b); }
 S.onsize=(W,H)=>{ const a=W/H; cam.fov=28; const d=a<1.15?22.5/Math.max(a,.72):19.6; cam.position.set(-d*.36,d*.66,d*.72); cam.lookAt(0,.15,.55); };
 let mx=0,my=0, busy=false; addEventListener('pointermove',e=>{ mx=e.clientX/innerWidth-.5; my=e.clientY/innerHeight-.5; },{signal});
 hop=CALM.matches?0:1;
 let before=0;
 S.tick=(dt,t)=>{
  // the program runs in real time, so a slow device shows fewer pictures instead of a slower robot
  const real=Math.min(t-before,.5); before=t;
  if(hop>0){ hop=Math.max(0,hop-dt*1.1); bot.position.y=.1+ease(hop)*7; if(!hop) jolt=1; }
  if(moveTo){ moveTo.t=Math.min(1,moveTo.t+real/(CALM.matches?.01:moveTo.dur)); const k=ease(moveTo.t); bot.position.x=moveTo.a[0]+(moveTo.b[0]-moveTo.a[0])*k; bot.position.z=moveTo.a[1]+(moveTo.b[1]-moveTo.a[1])*k; bot.rotation.y=moveTo.a[2]+(moveTo.b[2]-moveTo.a[2])*k; bot.body.rotation.x=moveTo.fwd?Math.sin(moveTo.t*Math.PI*2)*.09:0; if(moveTo.fwd) bot.wheels.forEach(w=>w.rotation.x+=dt*9); if(moveTo.t===1){ const f=moveTo.done; moveTo=null; f(); } }
  jolt=Math.max(0,jolt-dt*2.2); bot.body.scale.y=1-Math.sin(jolt*Math.PI*2)*.1*jolt;
  if(party>0){ party=Math.max(0,party-dt*.55); const p=1-party; bot.position.y=.1+Math.abs(Math.sin(p*Math.PI*4))*.7*party; bot.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*2.6*Math.min(1,party*3)); bits.forEach((b,i)=>{ const an=i*2.4,v=1.3+(i%7)*.42; b.visible=party>0; b.position.set(flag.position.x+Math.cos(an)*v*p*2,1+(5.5+i%5)*p-9*p*p,flag.position.z+Math.sin(an)*v*p*2); b.rotation.set(p*9+i,p*7,i); }); }
  const calm=CALM.matches; if(!calm){ const back=busy?0:-Math.PI+R.d*Math.PI/2-.45, want=back+mx*.9; bot.head.rotation.y+=(want-bot.head.rotation.y)*dt*5; bot.head.rotation.x+=((my*.4)-bot.head.rotation.x)*dt*4; const bl=(t%4.2)<.13?.1:1; bot.eyes.forEach(e=>e.scale.y=bl); const a=cg.attributes.position; for(let i=0;i<a.count;i++){ const bx=base[i*3]; a.setZ(i,Math.sin(bx*5-t*4)*.09*bx); } a.needsUpdate=true; }
 };
const step=(to,fwd,dur)=>new Promise(res=>{ moveTo={a:[bot.position.x,bot.position.z,bot.rotation.y],b:to,t:0,dur,fwd,done:res}; });
const pose=()=>[X(R.x),Z(R.z),Math.PI-R.d*Math.PI/2];
/** Runs the commands one by one. Answers 'win', 'stop' or 'bump'. */
async function run(prog,onStep){
 busy=true; R={...START}; hop=0; party=0; bits.forEach(b=>b.visible=false); place(); bot.arms.forEach(a=>a.rotation.z=0);
 await new Promise(r=>setTimeout(r,250)); let end='stop';
 for(let i=0;i<prog.length&&!signal.aborted;i++){ onStep(i); const k=prog[i];
  if(k!=='f'){ R.d+=k==='r'?1:-1; await step(pose(),false,.38); }
  else { const [dx,dz]=D[((R.d%4)+4)%4], x=R.x+dx, z=R.z+dz;
   if(x<0||z<0||x>4||z>4||WALL.some(q=>q[0]===x&&q[1]===z)){ const p=pose(), q=[p[0]+dx*.32,p[1]-dz*.32,p[2]]; await step(q,true,.16); jolt=1; await step(p,true,.2); end='bump'; break; }
   R.x=x; R.z=z; await step(pose(),true,.46); }
  if(R.x===FLAG[0]&&R.z===FLAG[1]){ end='win'; break; }
 }
 busy=false; if(end==='win'&&!CALM.matches) party=1; return end;
}
return { run };
}
