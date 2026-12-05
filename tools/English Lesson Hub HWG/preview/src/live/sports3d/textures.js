// Copied from GPT Sites games (src/bowling3d/textures.js (strip and glow only)) for Lesson Hub single-player 3D games; keep the two in step when fixing bugs.
import * as THREE from 'three';

const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')];};
const finish=(canvas,repeat)=>{
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  if(repeat){texture.wrapS=texture.wrapT=THREE.RepeatWrapping;}
  return texture;
};

export function stripTexture(theme){
  const [c,g]=make(256,8);
  for(let i=0;i<8;i++){g.fillStyle=i%2?theme.neonA:theme.neonB;g.fillRect(i*32,0,22,8);g.fillStyle='#120420';g.fillRect(i*32+22,0,10,8);}
  return finish(c,true);
}

export function glowTexture(){
  const [c,g]=make(64,64),grad=g.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(.35,'rgba(255,255,255,.55)');grad.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=grad;g.fillRect(0,0,64,64);return finish(c);
}
