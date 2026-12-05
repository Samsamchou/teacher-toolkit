// Single-player 3D bowling shows a power card as text under the lane (no 3D card show), so the director's card hooks
// are empty here. A card roll is played as an ordinary roll with the card's pin result.
export const cardTrail=()=>null;
export class CardShow{
  constructor(){}
  get reveal(){return null;}
  get running(){return false;}
  show(){return Promise.resolve(false);}
  absorb(){}
  approach(){return 0;}
  start(){}
  step(){return {done:true,slow:1};}
  camera(){return {pos:[0,1.2,2.6],look:[0,.2,-5],fov:48};}
  hideProps(){}
  update(){}
  reset(){}
}
