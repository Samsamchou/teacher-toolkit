// Plink-oh! 3D physics (Rapier): the real bounce decides the score (RDQ 4A). Pure simulation, runs in the browser
// and in Node tests. The board is the game's own layout (plinkoh-physics.mjs makeBoard: same pegs, pink pegs and
// slot values); 1 board pixel = 1 cm. The ball rolls in the board plane (a glass front and back hold it there),
// spins freely. As on the 2D board, a peg the ball hits lights up and pops a moment later (POP_DELAY), so it counts
// once and a Big Ball can never wedge between a bumper and a peg.
import {W,H,R,wallVertices} from '../plinkoh-physics.mjs';
import {rng} from '../plinkoh-model.mjs';

export const S=.01,STEP=1/120,MAX_TIME=20;
// Real gravity (the 2D board used 620 px/s², a slow-motion world). Speed caps scale with it, so the board plays
// the same but each drop takes about 4–5 seconds instead of 6–8.
export const GRAVITY=9.81;const SPEED=Math.sqrt(GRAVITY/6.2);
export const PEG_RADIUS=.11;
export const POP_DELAY=.05; // seconds the hit peg stays solid so the bounce off it is complete
export const FLOOR=(H-824)*S;          // top of the floor the ball lands on
export const DIVIDER_HEIGHT=.34;       // slot walls (taller than the 2D lines so a ball clearly lands in one slot)
export const START_Y=(H-103)*S;
/** Board pixel (x right, y down) → world metres (x right, y up, board centred on x=0). */
export const toWorld=(x,y)=>({x:(x-W/2)*S,y:(H-y)*S});
export const toBoard=(x,y)=>({x:x/S+W/2,y:H-y/S});
export const BOARD={width:W*S,height:H*S,left:-W*S/2,right:W*S/2,top:H*S};
export const ballRadius=(big=false)=>R*S*(big?1.4:1);
export const slotWidth=board=>W*S/board.slots.length;
export const slotIndexAt=(board,x)=>Math.max(0,Math.min(board.slots.length-1,Math.floor((x-BOARD.left)/slotWidth(board))));
/** Peg centres in metres (the 2D pegs sway a little; in 3D they stand still). */
export const pegWorld=p=>toWorld(p.x,p.y);
/** Wall pieces in board pixels: both outer walls with their two bumpers each. */
export function wallSegments(){
  const segments=[];
  for(const side of [0,1]){const v=wallVertices.map(p=>({x:side?W-p.x:p.x,y:p.y}));for(let i=0;i<v.length-1;i++)segments.push([v[i],v[i+1]]);}
  return segments;
}

const zQuarter={x:Math.SQRT1_2,y:0,z:0,w:Math.SQRT1_2}; // turns a Y-axis cylinder to face out of the board
const zRotation=angle=>({x:0,y:0,z:Math.sin(angle/2),w:Math.cos(angle/2)});

/**
 * One real drop. options: {board (makeBoard), zone (1…zones), zones, seed, big (Big Ball)}.
 * Returns {frames:[[x,y,angle]…] at 120 Hz, events, hits:[{id,points}], slotIndex, slot, lockTime (slot decided), landingTime (at rest), duration, failed}.
 * events (board pixels, like the 2D game): {type:'peg'|'pink'|'floor'|'nudge'|'landing'|'stuck', time, x, y, peg, points}.
 */
export function simulateDrop(RAPIER,{board,zone,zones,seed=1,big=false}){
  const rand=rng(seed),radius=ballRadius(big);
  const world=new RAPIER.World({x:0,y:-GRAVITY,z:0});world.timestep=STEP/2; // two solver steps per recorded frame
  const fixed=world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const solid=(desc,restitution,friction=.2)=>world.createCollider(desc.setRestitution(restitution).setFriction(friction),fixed);
  // Outer walls and bumpers: thin boxes along each segment, pushed outward so the inner face is on the line.
  for(const [a,b] of wallSegments()){
    const p=toWorld(a.x,a.y),q=toWorld(b.x,b.y),dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
    const inward=Math.sign(-((p.x+q.x)/2))||1,nx=-dy/len*inward,ny=dx/len*inward,t=.05;
    solid(RAPIER.ColliderDesc.cuboid(len/2+.04,t,.5).setTranslation((p.x+q.x)/2-nx*t,(p.y+q.y)/2-ny*t,0).setRotation(zRotation(angle)),.72);
  }
  solid(RAPIER.ColliderDesc.cuboid(BOARD.width/2,.1,.5).setTranslation(0,BOARD.top+.1,0),.5);
  solid(RAPIER.ColliderDesc.cuboid(BOARD.width/2+.2,.2,.5).setTranslation(0,FLOOR-.2,0),.2,.8);
  const sw=slotWidth(board);
  for(let i=1;i<board.slots.length;i++)solid(RAPIER.ColliderDesc.cuboid(.03,DIVIDER_HEIGHT/2,.5).setTranslation(BOARD.left+i*sw,FLOOR+DIVIDER_HEIGHT/2,0),.4);
  const pegs=board.pegs.map(p=>{const w=pegWorld(p),collider=solid(RAPIER.ColliderDesc.cylinder(.5,PEG_RADIUS).setTranslation(w.x,w.y,0).setRotation(zQuarter),.67,.15);return {...p,wx:w.x,wy:w.y,collider,popAt:null};});

  const startX=BOARD.left+(Math.min(Math.max(zone,1),zones)-.5)*BOARD.width/zones;
  const body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(startX,START_Y,0).setLinvel((rand()-.5)*.08,0,0)
    .enabledTranslations(true,true,false).enabledRotations(false,false,true).setCcdEnabled(true).setAngularDamping(.4));
  world.createCollider(RAPIER.ColliderDesc.ball(radius).setRestitution(.67).setFriction(.2).setDensity(1),body);

  const frames=[],events=[],hits=[],hit=new Set(),touching=new Set(); // touching: pegs in contact this moment
  let time=0,still=0,onFloor=false,landing=null,failed=false,anchor={x:0,y:0,time:0};
  const emit=(type,x,y,extra={})=>{const b=toBoard(x,y);events.push({type,time:+time.toFixed(4),x:+b.x.toFixed(1),y:+b.y.toFixed(1),...extra});};
  while(!landing){
    world.step();world.step();time+=STEP;
    const t=body.translation(),v=body.linvel();
    // Same limits as the 2D board: a top falling speed and a sideways cap.
    const vmax=9.3*SPEED,hmax=5.2*SPEED;if(v.y<-vmax||Math.abs(v.x)>hmax)body.setLinvel({x:Math.max(-hmax,Math.min(hmax,v.x)),y:Math.max(-vmax,v.y),z:0},true);
    for(const p of pegs){
      if(p.popAt!==null){if(p.collider&&time>=p.popAt){world.removeCollider(p.collider,true);p.collider=null;}continue;}
      const dx=t.x-p.wx,dy=t.y-p.wy,d=Math.hypot(dx,dy),near=d<=radius+PEG_RADIUS+.006;
      if(near&&!touching.has(p.id)){
        touching.add(p.id);
        // A little sideways push away from the peg, as on the 2D board, so a ball never balances on a peg top.
        let nx=dx/(d||1);if(Math.abs(nx)<.045)nx=(rand()<.5?-1:1)*.12;
        const u=body.linvel();body.setLinvel({x:u.x+Math.sign(nx)*.3*SPEED,y:u.y,z:0},true);
        hit.add(p.id);hits.push({id:p.id,points:p.points});p.popAt=time+POP_DELAY;emit(p.pink?'pink':'peg',p.wx,p.wy,{peg:p.id,points:p.points});
      }else if(!near&&d>radius+PEG_RADIUS+.03)touching.delete(p.id);
    }
    const floorNow=t.y-radius<=FLOOR+.012;
    if(floorNow&&!onFloor&&v.y<-.6)emit('floor',t.x,t.y-radius);
    onFloor=floorNow;body.setLinearDamping(onFloor?3.5:0);
    // The solver lets a fast ball sink a few millimetres into the floor for a frame; the recording keeps it on top.
    const q=body.rotation();frames.push([+t.x.toFixed(4),+Math.max(t.y,FLOOR+radius).toFixed(4),+(2*Math.atan2(q.z,q.w)).toFixed(3)]);
    const speed=Math.hypot(v.x,v.y);
    still=onFloor&&speed<.06?still+STEP:0;
    if(still>.22){const slotIndex=slotIndexAt(board,t.x);landing={slotIndex,slot:board.slots[slotIndex],time};emit('landing',t.x,t.y,{slotIndex,points:board.slots[slotIndex]});break;}
    // Wedged above the floor (a big ball between a bumper and a peg, or on a divider top): if it has hardly moved
    // for half a second, a hop toward the middle frees it. The pegs it touched still count once.
    if(onFloor||Math.hypot(t.x-anchor.x,t.y-anchor.y)>.03)anchor={x:t.x,y:t.y,time};
    else if(time-anchor.time>.5){body.setLinvel({x:-Math.sign(t.x||rand()-.5)*1.1,y:1.6,z:0},true);emit('nudge',t.x,t.y);anchor={x:t.x,y:t.y,time};}
    if(time>=MAX_TIME||!Number.isFinite(t.x+t.y)){failed=true;emit('stuck',t.x||0,t.y||0);break;}
  }
  world.free();
  // The slot is decided once the ball is below the divider tops for good: from then on it cannot leave its slot,
  // so the show can call the score there while the ball settles.
  let lockFrame=frames.length;
  if(landing)while(lockFrame>0&&frames[lockFrame-1][1]<FLOOR+DIVIDER_HEIGHT)lockFrame--; // centre below the divider tops
  const lockTime=landing?Math.min(landing.time,(lockFrame+1)*STEP):null;
  return {frames,events,hits,slotIndex:landing?.slotIndex??null,slot:landing?.slot??null,landingTime:landing?.time??null,lockTime,duration:time,failed,radius,start:{x:startX,y:START_Y}};
}
/** Peg points of a drop (each peg once) plus the slot, the way plinkoh-model's totalScore counts them. */
export const dropScore=drop=>{const collision=drop.hits.reduce((n,h)=>n+h.points,0);return {collision,slot:drop.slot,total:collision+(drop.slot||0)};};
