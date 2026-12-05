// Copied from GPT Sites games (src/soccer3d/kicks.mjs) for Lesson Hub single-player 3D games; keep the two in step when fixing bugs.
// 3D penalty-kick planner for World Pup Soccer. The rules (worldpup-model.mjs) have already decided the zone,
// the keeper's zone and goal or no goal; this only records how the ball flies, frame by frame.
// Pure maths (no physics engine), so it runs in the browser and in Node tests.
// Units are metres, +Y up. The goal line is z=0, the goal mouth spans x=-GOAL.w/2..GOAL.w/2, the kicker faces -Z.

export const GOAL={w:6,h:2.4,depth:1.8,post:.07};
export const BALL_R=.16;
export const SPOT={x:0,z:8.2};
export const STEP=1/120;
const G=9.81;

export function makeRng(seed){
  let s=seed>>>0||1;
  return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
}

/** A layout zone from worldpup-layouts.mjs ({left,top,width,height} as fractions of the goal mouth) in metres. */
export function zoneRect(zone){
  const x0=-GOAL.w/2+zone.left*GOAL.w,x1=x0+zone.width*GOAL.w,y1=GOAL.h*(1-zone.top),y0=y1-zone.height*GOAL.h;
  return {x0,x1,y0,y1,cx:(x0+x1)/2,cy:(y0+y1)/2};
}

/** Where the ball crosses the goal line inside a zone: near the centre, a little random, always clear of posts and bar. */
export function aimPoint(zone,rng=Math.random){
  const r=zoneRect(zone),pad=BALL_R+GOAL.post+.06,jitter=(a,b)=>(rng()-.5)*Math.max(0,(b-a)/2-pad);
  return {x:Math.max(-GOAL.w/2+pad,Math.min(GOAL.w/2-pad,r.cx+jitter(r.x0,r.x1))),y:Math.max(BALL_R+.05,Math.min(GOAL.h-pad,r.cy+jitter(r.y0,r.y1)))};
}

/**
 * request: {target:{x,y} on the goal line, outcome:'goal'|'save'|'cat', power?:0..1, seed?}
 * Returns {frames:Float32Array[] (x,y,z,qx,qy,qz,qw every 1/120 s), events:[{t,type,x,y,z,strength}], outcome, goal,
 *   target, resultAt (ball crosses the line, or the save), duration}.
 * Events: kick, save (keeper or cat touches the ball), line (ball crosses the goal line), net (ball hits the back of the net), floor.
 */
export function planKick(request){
  const rng=makeRng(request.seed??Math.floor(Math.random()*2**31)),outcome=request.outcome;
  if(!['goal','save','cat'].includes(outcome))throw Error('Outcome must be goal, save or cat.');
  const target=request.target;
  if(!target||Math.abs(target.x)>GOAL.w/2-BALL_R||target.y<BALL_R||target.y>GOAL.h-BALL_R)throw Error('The target must be inside the goal mouth.');
  const frames=[],events=[],power=request.power??.6;
  let p={x:SPOT.x,y:BALL_R,z:SPOT.z},t=0,spinX=0,spinY=0,resultAt=null;
  const push=()=>{
    const hx=spinX/2,hy=spinY/2;// rotation about X (top-spin) then Y (side-spin)
    frames.push(new Float32Array([p.x,p.y,p.z,Math.sin(hx)*Math.cos(hy),Math.cos(hx)*Math.sin(hy),-Math.sin(hx)*Math.sin(hy),Math.cos(hx)*Math.cos(hy)]));
  };
  const mark=(type,strength=1)=>events.push({t,type,x:p.x,y:p.y,z:p.z,strength});
  push();mark('kick',power);
  // Flight to the goal line: a ballistic arc with a gentle sideways curl (bend toward the target side).
  const flight=.62-power*.16,bend=(rng()-.5)*.7,steps=Math.round(flight/STEP),from={...p};
  const stopZ=outcome==='goal'?0:.32; // a save happens just in front of the line
  const reach=(stopZ-from.z)/(0-from.z),end={x:from.x+(target.x-from.x)*reach,y:from.y+(target.y-from.y)*reach,z:stopZ};
  const time=flight*reach,vy=(end.y-from.y)/time+.5*G*time;
  for(let i=1;i<=Math.round(steps*reach);i++){
    const s=i/Math.round(steps*reach)*time,u=s/time;
    p={x:from.x+(end.x-from.x)*u+Math.sin(u*Math.PI)*bend,y:from.y+vy*s-.5*G*s*s,z:from.z+(end.z-from.z)*u};
    t+=time/Math.round(steps*reach);spinX-=22*time/Math.round(steps*reach);spinY+=bend*8*time/Math.round(steps*reach);push();
  }
  const vz=(end.z-from.z)/time;
  if(outcome==='goal'){
    resultAt=t;mark('line');
    // Into the net: the ball keeps going, the net catches it at the back and drops it.
    let v={x:(end.x-from.x)/time*.9,y:vy-G*time,z:vz};
    const back=-GOAL.depth+.25;
    while(p.z>back){const dt=STEP;v.y-=G*dt;p={x:p.x+v.x*dt,y:Math.max(BALL_R,p.y+v.y*dt),z:p.z+v.z*dt};t+=dt;spinX-=14*dt;push();}
    mark('net',power);
    // The net absorbs the speed: a short push back, then the ball drops and rolls.
    v={x:v.x*.15,y:Math.min(0,v.y)*.2,z:-v.z*.12};
    for(let s=0;s<1.6;s+=STEP){
      v.y-=G*STEP;v.x*=.985;v.z*=.985;p={x:p.x+v.x*STEP,y:p.y+v.y*STEP,z:Math.max(-GOAL.depth+.2,Math.min(-.15,p.z+v.z*STEP))};
      if(p.y<BALL_R){p.y=BALL_R;if(v.y<-.8){mark('floor',Math.min(1,-v.y/5));v.y*=-.42;}else v.y=0;}
      t+=STEP;spinX-=v.z*3*STEP;push();
    }
  }else{
    resultAt=t;mark('save',power);
    // Parried away: out to the side the keeper came from, and up.
    const side=Math.sign(end.x)||(rng()<.5?-1:1),cat=outcome==='cat';
    let v=cat?{x:side*.4,y:2.2,z:1.2}:{x:side*(3+rng()*1.5),y:3+rng()*1.5,z:2+rng()*1.2};
    for(let s=0;s<1.8;s+=STEP){
      v.y-=G*STEP;p={x:p.x+v.x*STEP,y:p.y+v.y*STEP,z:p.z+v.z*STEP};
      if(p.y<BALL_R){p.y=BALL_R;if(v.y<-.9){mark('floor',Math.min(1,-v.y/6));v.y*=-.5;v.x*=.75;v.z*=.75;}else{v.y=0;v.x*=.97;v.z*=.97;}}
      t+=STEP;spinX+=v.z*4*STEP;spinY+=v.x*3*STEP;push();
    }
  }
  return {frames,events,outcome,goal:outcome==='goal',target,resultAt,duration:t};
}
