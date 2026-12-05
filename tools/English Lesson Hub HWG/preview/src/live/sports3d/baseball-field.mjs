// Copied from GPT Sites games (src/baseball3d/field.mjs) for Lesson Hub single-player 3D games; keep the two in step when fixing bugs.
// Field geometry for 3D Baseball (metres; home plate at the origin, centre field toward −z, the camera sits at +z).
export const BASE_D=5;
const H=BASE_D/Math.SQRT2;
/** Base positions by id (4 = home). */
export const BASE_POS={1:{x:H,z:-H},2:{x:0,z:-2*H},3:{x:-H,z:-H},4:{x:0,z:0}};
export const HOME={x:0,z:0},MOUND={x:0,z:-3.5},BATTER={x:-.62,z:.12};
export const WALL_R=17,WALL_H=1.8,SLOTS=7,SPAN=Math.PI/2,FIELDER_R=11.5,BALL_R=.12;
/** Angle of a wall slot's centre (slot 1 = left field), measured from centre field toward right field. */
export const slotAngle=slot=>-SPAN/2+(slot-.5)*SPAN/SLOTS;
export const polar=(r,angle)=>({x:r*Math.sin(angle),z:-r*Math.cos(angle)});
export const slotPoint=(slot,r=WALL_R)=>polar(r,slotAngle(slot));
/** Points a runner passes from home to the base (1–4). */
export const runPath=base=>[HOME,...[1,2,3,4].slice(0,base).map(id=>BASE_POS[id])];
/** Position along a path of points at u (0–1), by distance. */
export function along(points,u){
  const lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.z-points[i].z)),total=lengths.reduce((a,b)=>a+b,0);
  let d=Math.min(1,Math.max(0,u))*total;
  for(let i=0;i<lengths.length;i++){
    if(d<=lengths[i]||i===lengths.length-1){const k=lengths[i]?Math.min(1,d/lengths[i]):0;return {x:points[i].x+(points[i+1].x-points[i].x)*k,z:points[i].z+(points[i+1].z-points[i].z)*k,segment:i};}
    d-=lengths[i];
  }
  return {...points[0],segment:0};
}
