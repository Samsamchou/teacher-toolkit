// Single-player 3D basketball has no power cards, so the director's card hooks are empty here.
export const BASKET_CARDS={};
export const cardTrail=()=>null;
export class BasketCards{
  constructor(){}
  get reveal(){return null;}
  get running(){return false;}
  show(){return Promise.resolve(false);}
  absorb(){}
  start(){}
  step(){return {done:true,slow:1};}
  camera(){return {pos:[0,2,6],look:[0,2,-4],fov:46};}
  update(){}
  reset(){}
}
