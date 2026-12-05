// Single-player 3D soccer has no 3D card show (the card is shown as text under the pitch), so the director's card
// hooks are empty here. The Golden and Silver balls still colour the ball (see soccer-host.js).
export const SOCCER_CARDS={};
export const cardTrail=()=>null;
export class SoccerCards{
  constructor(){this.reveal=null;}
  get running(){return false;}
  show(){return Promise.resolve(false);}
  absorb(){}
  start(){}
  step(){return {done:true};}
  camera(){return {pos:[0,3,10],look:[0,1,0],fov:42};}
  update(){}
  reset(){}
}
