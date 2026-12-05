// Single-player 3D bowling without a physics engine: the server has already decided which pins fall, so the roll
// and the falling pins are drawn as a scripted animation in the same frame format the 3D director plays
// (ball then pins, 7 floats each: x, y, z and a quaternion; one frame every STEP seconds).
// GPT Sites games uses Rapier physics for this; Rapier alone is about 2 MB, too heavy for school iPads.
import {LANE,BALL_RADIUS,PIN_HEIGHT,STEP,pinWorldPosition,laneX} from './bowling-physics.mjs';

export function makeRng(seed){
  let s=seed>>>0||1;
  return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
}
const ease=v=>v*v*(3-2*v),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function quatMul(a,b){return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
  a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];}
function rollQuat(q,vx,vz,dt){
  const wx=vz/BALL_RADIUS,wz=-vx/BALL_RADIUS,w=Math.hypot(wx,wz);
  if(w<1e-6)return q;
  const half=w*dt/2,s=Math.sin(half)/w;
  return quatMul([wx*s,0,wz*s,Math.cos(half)],q);
}
const axisAngle=(ax,az,angle)=>{const s=Math.sin(angle/2);return [ax*s,0,az*s,Math.cos(angle/2)];};
const DECK_BACK=-LANE.length-LANE.deckEnd;

/** A ball that leaves the lane for the gutter (no pins fall). Same shape as GPT Sites games' gutter roll. */
function gutterRecording(startX,order,rng){
  const side=startX===0?(rng()<.5?-1:1):Math.sign(startX),speed=7,frames=[],half=LANE.width/2;
  const edgeX=side*(half+LANE.gutter/2),turnZ=-LANE.length*(.34+rng()*.14);
  const pins=new Float32Array(7*(order.length+1));order.forEach((id,i)=>{const p=pinWorldPosition(id);pins.set([p.x,0,p.z,0,0,0,1],7*(i+1));});
  let q=[0,0,0,1],x=startX,y=BALL_RADIUS,z=0,vy=0,t=0,px=x,dropAt=null,goneAt=null;
  while(t<4){
    const u=Math.min(1,z/turnZ);x=startX+(edgeX-startX)*ease(u);
    const floor=Math.abs(x)>half-.03?(z<DECK_BACK?-LANE.pitDepth:-LANE.gutterDepth):0;
    if(floor<0&&dropAt===null)dropAt=t;
    vy-=9.81*STEP;y+=vy*STEP;if(y<BALL_RADIUS+floor){y=BALL_RADIUS+floor;vy=Math.abs(vy)>1?-vy*.25:0;}
    if(z<DECK_BACK&&goneAt===null)goneAt=t;
    const forward=z<DECK_BACK-.25?speed*.25:speed;
    q=rollQuat(q,(x-px)/STEP,-forward,STEP);px=x;
    const frame=new Float32Array(pins);frame.set([x,y,z,q[0],q[1],q[2],q[3]],0);frames.push(frame);
    z-=forward*STEP;t+=STEP;
    if(goneAt!==null&&t>goneAt+.45)break;
  }
  return {kind:'gutter',frames,order,fallen:[],contacts:[],impactAt:null,gutterAt:dropAt,ballGoneAt:goneAt,duration:t,side};
}

/**
 * request: {remaining (pin ids standing), fallen (pin ids the server knocked down), startFraction, endFraction, seed}
 * Returns a recording whose `fallen` is exactly the server's list.
 */
export function scriptedShot({remaining,fallen,startFraction=.5,endFraction=.5,seed=1}){
  const rng=makeRng(seed),order=[...remaining].sort((a,b)=>a-b),startX=laneX(startFraction);
  const down=order.filter(id=>fallen.includes(id));
  if(!down.length)return gutterRecording(startX,order,rng);
  // The ball heads for the front-most falling pin, a little to the side it came from.
  const pos=Object.fromEntries(order.map(id=>[id,pinWorldPosition(id)]));
  const first=down.reduce((a,b)=>pos[b].z>pos[a].z?b:a,down[0]);
  const entryX=clamp(laneX(endFraction)*.25+pos[first].x*.75,-LANE.width/2+BALL_RADIUS+.04,LANE.width/2-BALL_RADIUS-.04);
  const speed=7.2,contactZ=pos[first].z+BALL_RADIUS+.06,impactAt=-contactZ/speed;
  // Each falling pin is hit by the ball or by a neighbour: it starts later the farther it is from the first contact,
  // then tips over away from the ball and slides back; pins knocked into the pit drop out of sight.
  const motion=Object.fromEntries(down.map(id=>{
    const p=pos[id],dx=p.x-entryX,dz=p.z-contactZ,dist=Math.hypot(p.x-pos[first].x,p.z-pos[first].z);
    let ax=dx*.8+(rng()-.5)*.25,az=-1;const n=Math.hypot(ax,az);ax/=n;az/=n;
    return [id,{start:impactAt+dist*.22+rng()*.05,tip:.34+rng()*.14,slide:.35+rng()*.55,dir:[ax,az],spin:(rng()-.5)*2.4,side:dx}];
  }));
  const last=Math.max(...Object.values(motion).map(m=>m.start+m.tip+.6));
  const duration=Math.max(last,impactAt+1.6)+.3,frames=[],contacts=[];
  let q=[0,0,0,1],px=startX;
  for(let t=0;t<=duration+1e-9;t+=STEP){
    const frame=new Float32Array(7*(order.length+1));
    // Ball: a gentle curve to the entry point, then on through the rack into the pit.
    let x,y=BALL_RADIUS,z=-speed*t;
    if(t<=impactAt){const u=t/impactAt;x=startX+(entryX-startX)*ease(u);}
    else{const after=t-impactAt;x=entryX+Math.sin(after*2)*.03;z=contactZ-speed*.55*after;if(z<DECK_BACK){y=BALL_RADIUS-Math.min(LANE.pitDepth,(DECK_BACK-z)*1.5);}}
    q=rollQuat(q,(x-px)/STEP,t<=impactAt?-speed:-speed*.55,STEP);px=x;
    frame.set([x,y,z,q[0],q[1],q[2],q[3]],0);
    order.forEach((id,i)=>{
      const p=pos[id],m=motion[id];
      if(!m){
        // Standing pins near the action wobble a little and settle.
        const near=Math.min(...down.map(d=>Math.hypot(pos[d].x-p.x,pos[d].z-p.z)));
        const since=t-impactAt-near*.2,wob=since>0&&near<.45?Math.sin(since*22)*Math.exp(-since*6)*.08:0;
        frame.set([p.x,0,p.z,...axisAngle(1,0,wob)],7*(i+1));return;
      }
      const u=clamp((t-m.start)/m.tip,0,1),k=ease(u),slideU=clamp((t-m.start)/(m.tip+.55),0,1),s=(1-(1-slideU)**2)*m.slide;
      const [dx,dz]=m.dir,angle=k*Math.PI/2*(1+.04*Math.sin(u*9)),ax=-dz,az=dx; // tip toward dir
      let qq=axisAngle(ax,az,-angle);
      if(u>0)qq=quatMul([0,Math.sin(m.spin*slideU/2),0,Math.cos(m.spin*slideU/2)],qq);
      let bx=p.x+dx*s,bz=p.z+dz*s,by=0;
      if(bz<DECK_BACK)by=-Math.min(LANE.pitDepth,(DECK_BACK-bz)*1.2);
      frame.set([bx,by,bz,...qq],7*(i+1));
    });
    frames.push(frame);
  }
  for(const id of down){
    const m=motion[id];
    contacts.push({t:m.start,a:id===first?'ball':first,b:id,force:id===first?520:260+rng()*180});
    contacts.push({t:m.start+m.tip,a:id,b:'lane',force:120+rng()*80});
  }
  return {kind:'scripted',frames,order,fallen:down,contacts,impactAt,ballGoneAt:(contactZ-DECK_BACK)/(speed*.55)+impactAt,duration,side:Math.sign(entryX)||1,shot:{entryX}};
}
