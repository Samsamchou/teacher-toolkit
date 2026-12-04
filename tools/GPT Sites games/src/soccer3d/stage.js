// Three.js scene for 3D World Pup Soccer: night stadium, striped pitch, goal with a net that bulges,
// the kicker and keeper dogs, supporters, team banners in the stands and the four goal zones.
// Playback is driven by director.js; kicks come from kicks.mjs. Rules stay in worldpup-model.mjs.
import * as THREE from 'three';
import {Stage3D} from '../game3d/stage3d.js';
import {Crowd} from '../game3d/crowd.js';
import {Sparks,Confetti,Shockwaves} from '../bowling3d/fx.js';
import {stripTexture,glowTexture} from '../bowling3d/textures.js';
import {GOAL,BALL_R,SPOT,zoneRect} from './kicks.mjs';
import {DogSprite} from './dogs.js';
import {getCountry} from '../worldpup-countries.mjs';

const COLORS={skyTop:'#04122e',skyBottom:'#1d4b8c',fog:'#0b2350',neonA:'#ffe21f',neonB:'#27e0ff',grassA:'#2f9e44',grassB:'#3bb556'};
const PITCH={x0:-16,x1:16,z0:-3,z1:16};
const ZONE_COLORS=['#ff3fd0','#27e0ff','#ffe21f','#7dff6b'];
export const KICKER_SPOT={x:-.75,z:SPOT.z+.55};

function texture(canvas,repeat){const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}return t;}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')];}

function pitchTexture(){
  const W=2048,H=1216,[c,g]=canvas(W,H),sx=W/(PITCH.x1-PITCH.x0),sz=H/(PITCH.z1-PITCH.z0),X=x=>(x-PITCH.x0)*sx,Z=z=>(z-PITCH.z0)*sz;
  for(let i=0;i<19;i++){g.fillStyle=i%2?COLORS.grassA:COLORS.grassB;g.fillRect(0,Z(PITCH.z0+i),W,sz+1);}
  let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<9000;i++){g.fillStyle=`rgba(${rnd()<.5?20:120},${90+rnd()*80},30,${.05+rnd()*.08})`;g.fillRect(rnd()*W,rnd()*H,2,4);}
  g.strokeStyle='rgba(255,255,255,.92)';g.lineWidth=12;
  g.beginPath();g.moveTo(X(PITCH.x0),Z(0));g.lineTo(X(PITCH.x1),Z(0));g.stroke(); // goal line
  g.strokeRect(X(-6),Z(0),X(6)-X(-6),Z(2.2)-Z(0)); // goal area
  g.strokeRect(X(-11),Z(0),X(11)-X(-11),Z(6.6)-Z(0)); // penalty box
  g.beginPath();g.ellipse(X(SPOT.x),Z(SPOT.z),3.6*sx,3.6*sz,0,Math.PI*.2,Math.PI*.8);g.stroke(); // arc
  g.fillStyle='#fff';g.beginPath();g.ellipse(X(SPOT.x),Z(SPOT.z),.2*sx,.2*sz,0,0,7);g.fill(); // penalty spot
  return texture(c);
}
function skyTexture(){
  const [c,g]=canvas(1024,512),grad=g.createLinearGradient(0,0,0,512);grad.addColorStop(0,COLORS.skyTop);grad.addColorStop(1,COLORS.skyBottom);
  g.fillStyle=grad;g.fillRect(0,0,1024,512);
  for(let i=0;i<140;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.7})`;g.fillRect(Math.random()*1024,Math.random()*260,2,2);}
  return texture(c);
}
/** Classic black-and-white ball (or gold/silver) on an equirectangular canvas. */
function ballTexture(kind='normal'){
  const W=512,H=256,[c,g]=canvas(W,H),base=kind==='gold'?'#ffd84a':kind==='silver'?'#e8eef8':'#ffffff',panel=kind==='gold'?'#d48a06':kind==='silver'?'#8d9ab5':'#1d2036';
  g.fillStyle=base;g.fillRect(0,0,W,H);g.fillStyle=panel;
  const spots=[[.5,.5],[0,.5],[1,.5],[.25,.22],[.75,.22],[.25,.78],[.75,.78],[.5,.06],[.5,.94],[0,.06],[1,.94]];
  for(const [u,v] of spots){g.beginPath();for(let k=0;k<5;k++){const a=k/5*Math.PI*2-Math.PI/2;g.lineTo(u*W+Math.cos(a)*30/Math.max(.35,Math.sin(v*Math.PI)),v*H+Math.sin(a)*30);}g.closePath();g.fill();}
  g.strokeStyle=panel;g.globalAlpha=.35;g.lineWidth=3;
  for(const [u,v] of spots)for(let k=0;k<5;k++){const a=k/5*Math.PI*2-Math.PI/2;g.beginPath();g.moveTo(u*W+Math.cos(a)*30,v*H+Math.sin(a)*30);g.lineTo(u*W+Math.cos(a)*62,v*H+Math.sin(a)*62);g.stroke();}
  return texture(c);
}
function zoneTexture(n,color){
  const [c,g]=canvas(256,256);g.fillStyle=color;g.globalAlpha=.34;g.fillRect(0,0,256,256);g.globalAlpha=1;
  g.lineWidth=14;g.strokeStyle=color;g.strokeRect(7,7,242,242);
  g.font='900 150px "Comic Relief",system-ui';g.textAlign='center';g.textBaseline='middle';g.lineWidth=18;g.strokeStyle='#14072b';g.strokeText(String(n),128,138);g.fillStyle='#fff';g.fillText(String(n),128,138);
  return texture(c);
}
/** Light shaft: brighter at the bottom, soft at the edges (u runs around the cone, v from tip to base). */
function shaftTexture(){
  const [c,g]=canvas(64,128),grad=g.createLinearGradient(0,0,0,128);
  grad.addColorStop(0,'rgba(255,255,255,0.05)');grad.addColorStop(.6,'rgba(255,255,255,0.45)');grad.addColorStop(1,'rgba(255,255,255,1)');
  g.fillStyle=grad;g.fillRect(0,0,64,128);return texture(c);
}
function bannerTexture(code){
  const country=getCountry(code),[c,g]=canvas(256,160);
  g.fillStyle=country.base;g.fillRect(0,0,256,160);g.fillStyle=country.accent;g.fillRect(0,0,256,40);g.fillRect(0,120,256,40);
  g.font='900 64px "Comic Relief",system-ui';g.textAlign='center';g.textBaseline='middle';g.lineWidth=10;g.strokeStyle='#120a24';g.strokeText(country.code,128,82);g.fillStyle='#fff';g.fillText(country.code,128,82);
  return texture(c);
}

export class SoccerStage extends Stage3D{
  constructor(canvas,{quality='high'}={}){
    super(canvas,{quality,fog:COLORS.fog,fogNear:26,fogFar:60,fov:42});
    this.excitement=0;this.show=0;this.flash=0;this.charge=0;this.aura=0;this.netHit=null;this.postShake=0;this.spot=0;
    this.buildPitch();this.buildGoal();this.buildStands();this.buildLights();this.buildActors();this.buildZones();
    this.sparks=new Sparks(this.scene);this.confetti=new Confetti(this.scene,quality==='high'?420:160);this.shockwaves=new Shockwaves(this.scene);
    this.addGlow();
  }
  buildPitch(){
    const w=PITCH.x1-PITCH.x0,d=PITCH.z1-PITCH.z0,geometry=new THREE.PlaneGeometry(w,d);geometry.rotateX(-Math.PI/2);
    this.mesh(geometry,new THREE.MeshStandardMaterial({map:pitchTexture(),roughness:.92}),(PITCH.x0+PITCH.x1)/2,0,(PITCH.z0+PITCH.z1)/2,true);
    const around=new THREE.PlaneGeometry(90,70);around.rotateX(-Math.PI/2);
    this.mesh(around,new THREE.MeshStandardMaterial({color:'#1d5e2c',roughness:1}),0,-.02,6,true);
    const sky=new THREE.Mesh(new THREE.SphereGeometry(55,32,16,0,Math.PI*2,0,Math.PI/2),new THREE.MeshBasicMaterial({map:skyTexture(),side:THREE.BackSide,fog:false,toneMapped:false}));
    sky.position.set(0,-2,6);this.scene.add(sky);this.sky=sky;
  }
  buildGoal(){
    const white=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.3,metalness:.2,emissive:'#ffffff',emissiveIntensity:.15});
    this.posts=new THREE.Group();this.scene.add(this.posts);
    const r=GOAL.post;
    for(const x of [-GOAL.w/2,GOAL.w/2]){const post=new THREE.Mesh(new THREE.CylinderGeometry(r,r,GOAL.h,16),white);post.position.set(x,GOAL.h/2,0);post.castShadow=true;this.posts.add(post);}
    const bar=new THREE.Mesh(new THREE.CylinderGeometry(r,r,GOAL.w+r*2,16),white);bar.rotation.z=Math.PI/2;bar.position.set(0,GOAL.h,0);bar.castShadow=true;this.posts.add(bar);
    // Back frame.
    const thin=new THREE.MeshStandardMaterial({color:'#d9e2f2',roughness:.5});
    for(const x of [-GOAL.w/2,GOAL.w/2]){const s=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,Math.hypot(GOAL.depth,GOAL.h),8),thin);s.position.set(x,GOAL.h/2,-GOAL.depth/2);s.rotation.x=Math.atan2(GOAL.depth,GOAL.h);this.posts.add(s);}
    // Net: a grid over roof, back and both sides, reshaped every frame (bulges where the ball hits).
    const cols=26,rows=12,sideCols=8;this.netGrid={cols,rows,sideCols};
    const points=[];
    const back=(u,v)=>{const x=-GOAL.w/2+u*GOAL.w;return v<.3?[x,GOAL.h,-v/.3*GOAL.depth*.55]:[x,GOAL.h*(1-(v-.3)/.7),-GOAL.depth*.55-(v-.3)/.7*GOAL.depth*.45];};
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)points.push(back(i/cols,j/rows));
    for(const side of [-1,1])for(let j=0;j<=rows;j++)for(let i=0;i<=sideCols;i++){const p=back(side<0?0:1,j/rows),u=i/sideCols;points.push([p[0],p[1]*(1-u)+p[1]*u,p[2]*u]);}
    this.netRest=new Float32Array(points.flat());this.netPoints=new Float32Array(this.netRest);
    const index=[],grid=(offset,w,h)=>{for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){const a=offset+j*(w+1)+i;if(i<w)index.push(a,a+1);if(j<h)index.push(a,a+w+1);}};
    grid(0,cols,rows);const sideBase=(cols+1)*(rows+1);grid(sideBase,sideCols,rows);grid(sideBase+(sideCols+1)*(rows+1),sideCols,rows);
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(this.netPoints,3));geometry.setIndex(index);
    this.net=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:'#f4f8ff',transparent:true,opacity:.85,toneMapped:false}));this.net.frustumCulled=false;this.scene.add(this.net);
  }
  /** Net bulge: around the hit point the net is pushed back, then it wobbles and settles. */
  shapeNet(){
    const h=this.netHit,rest=this.netRest,pts=this.netPoints;
    if(!h){if(this.netDirty){pts.set(rest);this.net.geometry.attributes.position.needsUpdate=true;this.netDirty=false;}return;}
    const since=this.time-h.at,amp=h.power*Math.exp(-since*2.6)*(since<.12?since/.12:Math.cos((since-.12)*11)*.6+.4);
    for(let k=0;k<pts.length;k+=3){
      const dx=rest[k]-h.x,dy=rest[k+1]-h.y,d2=dx*dx+dy*dy,fall=Math.exp(-d2/1.4)*amp;
      pts[k]=rest[k]+dx*fall*.05;pts[k+1]=rest[k+1]-fall*.12;pts[k+2]=rest[k+2]-fall*.75;
    }
    this.net.geometry.attributes.position.needsUpdate=true;this.netDirty=true;
    if(since>2.5)this.netHit=null;
  }
  buildStands(){
    const riser=new THREE.MeshStandardMaterial({color:'#162a55',roughness:.8}),seats=[];
    for(let row=0;row<5;row++){
      const z=-4.2-row*.75,y=.25+row*.5;
      this.mesh(new THREE.BoxGeometry(30,.5+row*.5,.75),riser,0,(.5+row*.5)/2-.05,z,true);
      for(let x=-14;x<14;x+=.5)seats.push({x:x+(row%2)*.25,y:y+.45,z,yaw:0});
    }
    for(const side of [-1,1])for(let row=0;row<4;row++){
      const x=side*(15+row*.75),y=.25+row*.5;
      this.mesh(new THREE.BoxGeometry(.75,.5+row*.5,16),riser,x,(.5+row*.5)/2-.05,5,true);
      for(let z=-2;z<13;z+=.5)seats.push({x,y:y+.45,z:z+(row%2)*.25,yaw:-side*Math.PI/2});
    }
    this.crowd=new Crowd(this.scene,seats);
    // LED adboards behind the goal and along the sides.
    this.strip=stripTexture(COLORS);this.strip.repeat.set(16,1);
    const neon=new THREE.MeshBasicMaterial({map:this.strip,toneMapped:false});
    this.mesh(new THREE.BoxGeometry(28,.7,.15),neon,0,.35,-3.2);
    // Team banners waving above the stands (set for the teams in the match by setTeams()).
    this.banners=[];
  }
  /** Banners in each team's kit colours with its country code, spread along the stand behind the goal. */
  setTeams(codes=[]){
    for(const b of this.banners){this.scene.remove(b.mesh);b.mesh.geometry.dispose();b.mesh.material.map?.dispose();b.mesh.material.dispose();}
    this.banners=[];const list=codes.length?codes:['TPE'];
    for(let i=0;i<Math.min(12,Math.max(6,list.length*2));i++){
      const code=list[i%list.length],geometry=new THREE.PlaneGeometry(1.5,.95,12,1);
      const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:bannerTexture(code),side:THREE.DoubleSide,toneMapped:false}));
      mesh.position.set(-12+i*(24/Math.max(5,Math.min(11,Math.max(6,list.length*2)-1))),3.6+(i%2)*.35,-5.6-(i%3)*.35);this.scene.add(mesh);
      this.banners.push({mesh,rest:new Float32Array(geometry.attributes.position.array),phase:i*.9,code});
    }
  }
  buildLights(){
    this.hemi=new THREE.HemisphereLight('#cfe3ff','#1d4a2a',.65);this.scene.add(this.hemi);
    const key=this.key=new THREE.DirectionalLight('#fffaf0',1.6);
    key.position.set(6,14,12);key.target.position.set(0,0,3);key.castShadow=this.quality==='high';key.shadow.mapSize.set(2048,2048);
    Object.assign(key.shadow.camera,{left:-12,right:12,top:12,bottom:-6,near:1,far:40});key.shadow.bias=-.0004;key.shadow.normalBias=.02;
    this.scene.add(key,key.target);
    const fill=this.fill=new THREE.DirectionalLight('#9fc4ff',.45);fill.position.set(-8,6,10);this.scene.add(fill);
    // Floodlight towers with glowing heads.
    const head=new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false});
    for(const x of [-13,13]){const pole=this.mesh(new THREE.CylinderGeometry(.12,.16,9,10),new THREE.MeshStandardMaterial({color:'#2b3550'}),x,4.5,-6.5);pole.castShadow=true;
      const lamp=this.mesh(new THREE.BoxGeometry(2.4,1,.3),head,x,9.2,-6.4);lamp.material=head;}
    this.showLights=[new THREE.PointLight(COLORS.neonA,0,16,1.5),new THREE.PointLight(COLORS.neonB,0,16,1.5)];
    this.showLights[0].position.set(-3,5,2);this.showLights[1].position.set(3,5,2);
    this.flashLight=new THREE.PointLight('#fff',0,12,1.4);this.flashLight.position.set(0,2,1);
    // Final kick: the stadium goes dark (lights down, black fog over the stands) and one spotlight stays on the kicker,
    // drawn as a visible shaft of light with a bright pool on the grass.
    this.spotLight=new THREE.SpotLight('#fff6d8',0,24,.3,.45,1.2);this.scene.add(this.spotLight,this.spotLight.target);
    const shaft=new THREE.ConeGeometry(1,1,40,1,true);shaft.translate(0,-.5,0);
    this.spotShaft=new THREE.Mesh(shaft,new THREE.MeshBasicMaterial({map:shaftTexture(),color:'#fff1c8',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
    this.spotShaft.renderOrder=4;this.spotShaft.visible=false;this.scene.add(this.spotShaft);
    const pool=new THREE.PlaneGeometry(1,1);pool.rotateX(-Math.PI/2);
    this.spotPool=new THREE.Mesh(pool,new THREE.MeshBasicMaterial({map:glowTexture(),color:'#fff3c4',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
    this.spotPool.renderOrder=2;this.spotPool.visible=false;this.scene.add(this.spotPool);
    // A softer second spotlight keeps the keeper in the goal visible across the dark pitch.
    this.goalSpot=new THREE.SpotLight('#dfe9ff',0,20,.36,.5,1.2);this.scene.add(this.goalSpot,this.goalSpot.target);
    this.goalPool=new THREE.Mesh(pool,this.spotPool.material.clone());this.goalPool.material.color.set('#dfe9ff');this.goalPool.renderOrder=2;this.goalPool.visible=false;this.scene.add(this.goalPool);
    this.fogBase={near:this.scene.fog.near,far:this.scene.fog.far,color:this.scene.fog.color.clone()};this.darkColor=new THREE.Color('#010205');
    this.scene.add(...this.showLights,this.flashLight);
    this.beams=[];
    for(let i=0;i<6;i++){
      const geometry=new THREE.ConeGeometry(1.4,12,20,1,true);geometry.translate(0,-6,0);
      const beam=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:i%2?COLORS.neonA:COLORS.neonB,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,fog:false}));
      beam.position.set(-10+i*4,11,-4);beam.renderOrder=4;this.scene.add(beam);this.beams.push(beam);
    }
    this.baseLights={hemi:.65,key:1.6};
  }
  buildActors(){
    this.ballTextures={normal:ballTexture('normal'),gold:ballTexture('gold'),silver:ballTexture('silver')};
    this.ballMaterial=new THREE.MeshStandardMaterial({map:this.ballTextures.normal,roughness:.45,emissive:'#ffffff',emissiveIntensity:0});this.ballMaterial.emissiveMap=this.ballMaterial.map;
    this.ball=new THREE.Mesh(new THREE.SphereGeometry(BALL_R,32,20),this.ballMaterial);this.ball.castShadow=true;this.scene.add(this.ball);
    this.glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),color:'#fff',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));this.scene.add(this.glow);
    const blob=()=>{const g=new THREE.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);return this.mesh(g,new THREE.MeshBasicMaterial({map:glowTexture(),color:'#000',transparent:true,opacity:.4,depthWrite:false}),0,.012,0);};
    this.ballShadow=blob();
    this.kicker=new DogSprite(this.scene,{countryCode:'TPE',variant:0});
    this.keeper=new DogSprite(this.scene,{countryCode:'GER',variant:7,height:1.7});this.keeper.material.fog=false; // stays visible when the final kick darkens the stadium
    this.supporters=[0,1,2].map(i=>new DogSprite(this.scene,{countryCode:'TPE',variant:(i+1)%8,height:1.25}));
    this.shadows=[this.kicker,this.keeper,...this.supporters].map(dog=>{const s=blob();s.scale.set(.9,1,.45);return {dog,s};});
    // The cheeky cat from the Miss Shot card (its picture comes from the card art).
    const cat=new THREE.TextureLoader().load('/cards/soccer-miss.png');cat.colorSpace=THREE.SRGBColorSpace;
    this.cat=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),new THREE.MeshBasicMaterial({map:cat,transparent:true,alphaTest:.05,toneMapped:false,side:THREE.DoubleSide}));
    this.cat.visible=false;this.cat.renderOrder=5;this.scene.add(this.cat);
    this.setTeam('TPE',0);this.placeForKick();
  }
  /** The kicking team: kit and look of the kicker and the supporters. */
  setTeam(countryCode,variant=0){
    this.team={countryCode,variant};this.kicker.set({countryCode,variant,pose:'idle'});
    this.supporters.forEach((dog,i)=>dog.set({countryCode,variant:(variant+i+1)%8,pose:'idle'}));
  }
  /** Ball on the spot, kicker behind it, keeper in the middle of the goal, supporters by the box. */
  placeForKick(){
    this.ball.position.set(SPOT.x,BALL_R,SPOT.z);this.ball.quaternion.identity();this.ball.visible=true;
    this.kicker.mesh.position.set(KICKER_SPOT.x,0,KICKER_SPOT.z);this.kicker.mesh.rotation.z=0;this.kicker.set({pose:'idle'});
    this.keeper.mesh.position.set(0,0,.35);this.keeper.mesh.rotation.z=0;this.keeper.set({pose:'idle'});this.keeper.mesh.visible=true;
    this.supporters.forEach((dog,i)=>{dog.mesh.position.set(3.6+i*.85,0,6.2+i*.5);dog.set({pose:'idle'});}); // teammates waiting by the box
    this.cat.visible=false;this.setBallKind('normal');this.syncExtras();
  }
  setBallKind(kind){this.ballMaterial.map=this.ballMaterial.emissiveMap=this.ballTextures[kind]||this.ballTextures.normal;this.ballMaterial.needsUpdate=true;}
  /** The four zones for this kick (layout from worldpup-layouts.mjs), painted on the goal mouth. */
  buildZones(){this.zones=[];}
  setZones(zones,selected=null){
    for(const z of this.zones){this.scene.remove(z.mesh);z.mesh.geometry.dispose();z.mesh.material.map?.dispose();z.mesh.material.dispose();}
    this.zones=(zones||[]).map((zone,i)=>{
      const r=zoneRect(zone),mesh=new THREE.Mesh(new THREE.PlaneGeometry(r.x1-r.x0-.06,r.y1-r.y0-.06),new THREE.MeshBasicMaterial({map:zoneTexture(zone.id,ZONE_COLORS[i%4]),transparent:true,depthWrite:false,toneMapped:false}));
      mesh.position.set(r.cx,r.cy,.06);mesh.renderOrder=6;this.scene.add(mesh);return {zone,mesh,rect:r};
    });
    this.selectZone(selected);
  }
  selectZone(id){this.zones.forEach(z=>{z.mesh.material.opacity=id==null?.95:z.zone.id===id?1:.25;z.mesh.scale.setScalar(z.zone.id===id?1.04:1);});}
  showZones(on){this.zones.forEach(z=>{z.mesh.visible=on;});}
  /** Screen rectangle of each zone ({id,left,top,width,height} as fractions of the canvas), for the clickable buttons. */
  zoneScreenRects(){
    const v=new THREE.Vector3(),cam=this.camera;
    return this.zones.map(({zone,rect})=>{
      const pts=[[rect.x0,rect.y0],[rect.x1,rect.y1]].map(([x,y])=>{v.set(x,y,.06).project(cam);return [(v.x+1)/2,(1-v.y)/2];});
      return {id:zone.id,left:Math.min(pts[0][0],pts[1][0]),top:Math.min(pts[0][1],pts[1][1]),width:Math.abs(pts[1][0]-pts[0][0]),height:Math.abs(pts[1][1]-pts[0][1])};
    });
  }
  /** Shows one recorded frame, blended with the next one. */
  applyBall(a,b,alpha){
    this.ball.position.set(a[0]+(b[0]-a[0])*alpha,a[1]+(b[1]-a[1])*alpha,a[2]+(b[2]-a[2])*alpha);
    this.qa??=new THREE.Quaternion();this.qb??=new THREE.Quaternion();
    this.ball.quaternion.slerpQuaternions(this.qa.set(a[3],a[4],a[5],a[6]),this.qb.set(b[3],b[4],b[5],b[6]),alpha);
    this.syncExtras();
  }
  syncExtras(){
    const p=this.ball.position,h=Math.max(.2,1-p.y*.15);this.glow.position.copy(p);
    this.ballShadow.visible=this.ball.visible;this.ballShadow.position.set(p.x,.012,p.z);this.ballShadow.scale.setScalar(.5*h);this.ballShadow.material.opacity=.45*h;
    for(const {dog,s} of this.shadows){s.visible=dog.mesh.visible;s.position.set(dog.mesh.position.x,.012,dog.mesh.position.z);s.material.opacity=.4*Math.max(.25,1-dog.mesh.position.y*.4);}
  }
  setAura(color,level=1){this.aura=level;const c=level>0?color:'#fff';this.glow.material.color.set(c);this.ballMaterial.emissive.set(c);}
  hitNet(x,y,power=1){this.netHit={x,y,power,at:this.time};}
  hitPost(strength=1){this.postShake=Math.max(this.postShake,strength);}
  cheer(level){this.excitement=Math.max(this.excitement,level);}
  lightShow(level){this.show=Math.max(this.show,level);}
  flashAt(position,strength=1){this.flash=strength;this.flashLight.position.set(position.x,position.y??2,position.z+.8);}
  /** 0 = normal stadium, 1 = dark stadium with one spotlight on the kicker (final kick). */
  setSpotlight(level){this.spot=level;}
  updateSpotlight(){
    const s=this.spot,dim=1-s*.88,fog=this.scene.fog,base=this.fogBase,k=this.kicker.mesh.position;
    this.key.intensity=this.baseLights.key*dim;this.hemi.intensity=this.baseLights.hemi*dim;this.fill.intensity=.45*dim;
    // Black fog swallows the stands, the sky goes out; the kicker (a few metres from the camera) stays clear.
    fog.near=base.near+(4.5-base.near)*s;fog.far=base.far+(18-base.far)*s;fog.color.copy(base.color).lerp(this.darkColor,s);this.scene.background.copy(fog.color);
    this.sky.material.color.setScalar(1-s*.88);
    this.renderer.toneMappingExposure=.92*(1-s*.2);
    const light=[k.x-.5,8.5,k.z-1.4]; // behind the kicker, so the shaft never covers the dogthis.spotLight.position.set(...light);this.spotLight.target.position.set(k.x,0,k.z);this.spotLight.intensity=s*60;
    const g=this.keeper.mesh.position;this.goalSpot.position.set(g.x,7,g.z+3);this.goalSpot.target.position.set(g.x,.8,g.z);this.goalSpot.intensity=s*30;
    const on=s>.01;this.spotShaft.visible=on;this.spotPool.visible=on;this.goalPool.visible=on;
    if(on){this.goalPool.position.set(g.x,.016,g.z+.2);this.goalPool.scale.set(3.4,1,2.2);this.goalPool.material.opacity=s*.3;}
    if(on){
      const top=new THREE.Vector3(...light),foot=new THREE.Vector3(k.x,0,k.z),dir=foot.clone().sub(top),length=dir.length();
      this.spotShaft.position.copy(top);this.spotShaft.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),dir.normalize());
      this.spotShaft.scale.set(1.25,length,1.25);this.spotShaft.material.opacity=s*(.08+Math.sin(this.time*7)*.008);
      this.spotPool.position.set(k.x,.016,k.z);this.spotPool.scale.setScalar(3.2);this.spotPool.material.opacity=s*.45;
    }
  }
  update(dt){
    this.time+=dt;
    this.excitement=Math.max(0,this.excitement-dt*.25);this.show=Math.max(0,this.show-dt*.3);this.flash=Math.max(0,this.flash-dt*3.2);this.postShake*=Math.exp(-7*dt);
    this.posts.position.x=Math.sin(this.time*60)*this.postShake*.02;
    this.shapeNet();this.strip.offset.x-=dt*(.25+this.show*1.6);
    // Banners wave; harder when the crowd is excited.
    for(const b of this.banners){const pos=b.mesh.geometry.attributes.position,rest=b.rest;
      for(let i=0;i<pos.count;i++){const x=rest[i*3];pos.setZ(i,Math.sin(this.time*(3+this.excitement*4)+x*2.2+b.phase)*(.06+this.excitement*.14)*(x+.75));}
      pos.needsUpdate=true;b.mesh.position.y+=Math.sin(this.time*5+b.phase)*this.excitement*.004;}
    this.ballMaterial.emissiveIntensity=Math.max(this.charge*.3,this.aura*.45);this.glow.material.opacity=Math.max(this.charge*.35,this.aura*.6);this.glow.scale.setScalar(.6+Math.max(this.charge*.6,this.aura*.7));
    this.flashLight.intensity=this.flash*7;
    this.showLights.forEach((light,i)=>{light.intensity=this.show*(5+4*Math.sin(this.time*9+i*2.4));});
    this.beams.forEach((beam,i)=>{beam.material.opacity=this.show*.16;beam.visible=this.show>.02;beam.rotation.z=Math.sin(this.time*1.4+i*1.3)*.45;beam.rotation.x=Math.cos(this.time*1.1+i*.9)*.3;});
    // Final-kick spotlight: dim the stadium, light the kicker.
    this.updateSpotlight();
    if(this.bloom)this.bloom.strength=.3+this.show*.16+this.flash*.2;
    for(const dog of [this.kicker,this.keeper,...this.supporters])dog.face(this.camera);
    this.cat.quaternion.copy(this.camera.quaternion);
    this.crowd.update(this.time,this.excitement);this.sparks.update(dt);this.confetti.update(dt);this.shockwaves.update(dt);
  }
}
