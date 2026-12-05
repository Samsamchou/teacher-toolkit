// Copied from GPT Sites games (src/baseball3d/players.js) for Lesson Hub single-player 3D games; keep the two in step when fixing bugs.
// Ball players for 3D Baseball: illustrated cut-outs repainted in each team's colour (see below), with a simple
// canvas-drawn stand-in used while the pictures load.
import * as THREE from 'three';
import {PLAYER_ART_URL,loadPose,paintKit} from './baseball-paint.mjs';

const W=256,H=320,DARK='#1b1238',SKIN='#ffd7a6',cache=new Map();
export const POSES=['ready','swing','stand','catch','throw','run','cheer','sad'];
const HANDS={ready:[[176,172],[184,160]],swing:[[76,190],[90,184]],stand:[[60,216],[196,216]],catch:[[54,112],[198,216]],throw:[[60,220],[206,112]],run:[[56,188],[200,228]],cheer:[[46,116],[210,116]],sad:[[74,240],[182,240]]};

function drawPlayer(color,pose,view){
  pose=pose.replace(/R$/,''); // the stand-in has no right-handed drawing
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.lineJoin=g.lineCap='round';
  const shade='#'+new THREE.Color(color).multiplyScalar(.72).getHexString(),front=view!=='back';
  const outline=(width=8)=>{g.lineWidth=width;g.strokeStyle=DARK;g.stroke();};
  // Legs and shoes.
  for(const [x,turn] of pose==='run'?[[104,.55],[152,-.45]]:[[106,0],[150,0]]){
    g.save();g.translate(x,258);g.rotate(turn);g.beginPath();g.roundRect(-15,0,30,44,12);g.fillStyle='#f6f6fb';g.fill();outline(7);
    g.beginPath();g.ellipse(front?3:0,46,21,11,0,0,7);g.fillStyle=DARK;g.fill();g.restore();
  }
  const arm=([hx,hy],sx,glove)=>{
    g.beginPath();g.moveTo(sx,178);g.lineTo(hx,hy);g.lineWidth=32;g.strokeStyle=DARK;g.stroke();g.lineWidth=18;g.strokeStyle=color;g.stroke();
    g.beginPath();g.arc(hx,hy,glove?25:15,0,7);g.fillStyle=glove?'#a35a22':SKIN;g.fill();outline(6);
    if(glove){g.beginPath();g.arc(hx,hy,12,0,7);g.strokeStyle='#6b3713';g.lineWidth=4;g.stroke();}
  };
  const hands=HANDS[pose]||HANDS.stand,fielder=['stand','catch','throw'].includes(pose);
  if(pose==='ready'||pose==='swing'){ // bat first, so the hands sit on its handle
    const [hx,hy]=hands[1],[tx,ty]=pose==='ready'?[222,48]:[6,150];
    g.beginPath();g.moveTo(hx,hy);g.lineTo(tx,ty);g.lineWidth=26;g.strokeStyle=DARK;g.stroke();g.lineWidth=15;g.strokeStyle='#e9b872';g.stroke();
  }
  // Body.
  g.beginPath();g.ellipse(128,206,60,66,0,0,7);g.fillStyle=color;g.fill();outline();
  g.save();g.beginPath();g.ellipse(128,206,56,62,0,0,7);g.clip();
  if(front){g.fillStyle='#ffffff';g.fillRect(119,140,18,140);g.fillStyle=shade;g.fillRect(60,246,140,40);}
  else{g.fillStyle='#ffffff';g.font='900 64px "Comic Relief",system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('7',128,214);}
  g.restore();
  arm(hands[0],84,fielder);arm(hands[1],172,false);
  // Head, cap and face.
  g.beginPath();g.arc(128,104,60,0,7);g.fillStyle=SKIN;g.fill();outline();
  g.beginPath();if(front){g.arc(128,98,62,Math.PI,0);g.closePath();}else g.arc(128,104,62,Math.PI*.92,Math.PI*.08);
  g.fillStyle=color;g.fill();outline();
  if(front){g.beginPath();g.ellipse(128,100,60,15,0,0,Math.PI);g.fillStyle=shade;g.fill();outline(7);}
  g.beginPath();g.arc(128,44,8,0,7);g.fillStyle='#ffffff';g.fill();outline(5);
  if(front){
    g.fillStyle=DARK;for(const x of [106,150]){g.beginPath();g.arc(x,124,8,0,7);g.fill();}
    g.strokeStyle=DARK;g.lineWidth=6;g.beginPath();
    if(pose==='sad')g.arc(128,160,16,1.15*Math.PI,1.85*Math.PI);
    else if(pose==='cheer'||pose==='catch'){g.ellipse(128,146,14,11,0,0,7);g.fillStyle='#7a1030';g.fill();}
    else g.arc(128,136,18,.15*Math.PI,.85*Math.PI);
    g.stroke();g.fillStyle='rgba(255,120,120,.5)';for(const x of [92,164]){g.beginPath();g.arc(x,140,9,0,7);g.fill();}
  }
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;return texture;
}
// Illustrated players (public/baseball3d/players, made by scripts/prepare-baseball-players.py): one PNG per pose in a red
// kit plus a mask of the kit, repainted here in each team's colour. Until they load (or if they fail) the drawn stand-in is used.
const STAND_PX=534,art={},artCache=new Map();
export const artReady=typeof document==='undefined'?Promise.resolve(false):fetch(PLAYER_ART_URL+'manifest.json').then(r=>r.json()).then(manifest=>
  Promise.all(Object.entries(manifest.poses).map(async([pose,size])=>{art[pose]={...await loadPose(pose),w:size.w,h:size.h};}))).then(()=>true).catch(()=>false);
function paintedTexture(color,pose){
  const key=color+':'+pose;if(artCache.has(key))return artCache.get(key);
  const a=art[pose],texture=new THREE.CanvasTexture(paintKit(document.createElement('canvas'),a,color,a.w,a.h));
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;artCache.set(key,texture);return texture;
}
export function playerTexture(color,pose='stand',view='front'){
  const key=color+':'+pose+':'+view;if(!cache.has(key))cache.set(key,drawPlayer(color,pose,view));return cache.get(key);
}

/** A player cut-out standing on the ground (origin between the feet); always turned toward the camera. */
export class PlayerSprite{
  constructor(scene,{color='#e63946',pose='stand',view='front',height=1.5}={}){
    const geometry=new THREE.PlaneGeometry(1,1);geometry.translate(0,.5,0);
    this.material=new THREE.MeshBasicMaterial({transparent:true,alphaTest:.06,toneMapped:false,side:THREE.DoubleSide});
    this.mesh=new THREE.Mesh(geometry,this.material);this.mesh.renderOrder=3;scene.add(this.mesh);this.height=height;this.flip=1;this.size=[height*W/H,height];
    this.set({color,pose,view});artReady.then(ok=>{if(ok)this.apply();});
  }
  set({color=this.color,pose=this.pose,view=this.view,flip=this.flip}={}){
    const same=color===this.color&&pose===this.pose&&view===this.view;
    Object.assign(this,{color,pose,view,flip});
    if(!same)this.apply();
    this.mesh.scale.set(this.size[0]*flip,this.size[1],1);
  }
  /** Picture and size for the current colour and pose. */
  apply(){
    const a=art[this.pose];
    if(a){const k=this.height/STAND_PX;this.material.map=paintedTexture(this.color,this.pose);this.size=[a.w*k,a.h*k];}
    else{this.material.map=playerTexture(this.color,this.pose,this.view);this.size=[this.height*W/H,this.height];}
    this.material.needsUpdate=true;this.mesh.scale.set(this.size[0]*this.flip,this.size[1],1);
  }
  place(x,z,y=0){this.mesh.position.set(x,y,z);}
  face(camera){const p=this.mesh.position;this.mesh.rotation.y=Math.atan2(camera.position.x-p.x,camera.position.z-p.z);}
}
