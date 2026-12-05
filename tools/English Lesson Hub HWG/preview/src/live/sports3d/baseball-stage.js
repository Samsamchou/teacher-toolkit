// Copied from GPT Sites games (src/baseball3d/stage.js (no rain on the iPad)) for Lesson Hub single-player 3D games; keep the two in step when fixing bugs.
// Three.js scene for 3D Baseball: a sunny ballpark with a striped outfield, clay infield, the seven-slot outfield
// wall (points change every turn), stands with a cheering crowd, the batter, pitcher, fielders and base players,
// aiming arrows on the grass, rain and lightning. Playback is driven by director.js; rules stay in baseball-model.mjs.
import * as THREE from 'three';
import {Stage3D} from './stage3d.js';
import {Crowd} from './crowd.js';
import {Sparks,Confetti,Shockwaves} from './fx.js';
import {glowTexture} from './textures.js';
import {BASE_POS,MOUND,BATTER,WALL_R,WALL_H,SLOTS,SPAN,FIELDER_R,BALL_R,slotAngle,polar,slotPoint} from './baseball-field.mjs';
import {PlayerSprite} from './baseball-players.js';

const COLORS={sky:'#bfe3ff',storm:'#566578',grassA:'#3fae4f',grassB:'#49bf5a',clay:'#d98e5f',stand:'#27408b'};
const SLOT_COLORS={1:['#2a6fd6','#fff'],2:['#18a558','#fff'],3:['#f08c00','#fff'],5:['#e056a0','#fff'],10:['#ffd21f','#3a2500'],HR:['#7b3fe4','#fff']};
const FIELD={x0:-20,x1:20,z0:-21,z1:5},AIM={x0:-4.5,x1:4.5,z0:-5.3,z1:-.3};
/** Where the base players wait (id 4 = the catcher, who only steps in for a play at home). */
const BASEMAN={1:{x:.75,z:-.15},2:{x:.55,z:-.7},3:{x:-.75,z:-.15},4:{x:1,z:.45}};

function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')];}
function texture(c){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}

function fieldTexture(){
  const W=2048,H=Math.round(W*(FIELD.z1-FIELD.z0)/(FIELD.x1-FIELD.x0)),[c,g]=canvas(W,H),s=W/(FIELD.x1-FIELD.x0),X=x=>(x-FIELD.x0)*s,Z=z=>(z-FIELD.z0)*s;
  const up=-Math.PI/2,a0=up-SPAN/2,a1=up+SPAN/2,circle=(x,z,r,fill)=>{g.beginPath();g.arc(X(x),Z(z),r*s,0,7);g.fillStyle=fill;g.fill();};
  g.fillStyle='#2f8f3f';g.fillRect(0,0,W,H);
  for(let r=24,i=0;r>0;r-=1.5,i++)circle(0,0,r,i%2?COLORS.grassA:COLORS.grassB); // mown rings
  g.strokeStyle=COLORS.clay;g.lineWidth=1.8*s;g.beginPath();g.arc(X(0),Z(0),(WALL_R-.9)*s,a0-.06,a1+.06);g.stroke(); // warning track
  g.beginPath();g.moveTo(X(0),Z(0));g.arc(X(0),Z(0),8.7*s,a0,a1);g.closePath();g.fillStyle=COLORS.clay;g.fill(); // infield clay
  const mid=BASE_POS[2].z/2,inner=[[0,0],[BASE_POS[1].x,BASE_POS[1].z],[0,BASE_POS[2].z],[BASE_POS[3].x,BASE_POS[3].z]].map(([x,z])=>[x*.74,mid+(z-mid)*.74]);
  g.beginPath();inner.forEach(([x,z],i)=>i?g.lineTo(X(x),Z(z)):g.moveTo(X(x),Z(z)));g.closePath();g.fillStyle=COLORS.grassB;g.fill();
  circle(0,0,1.35,COLORS.clay);circle(MOUND.x,MOUND.z,.95,COLORS.clay);for(const id of [1,2,3])circle(BASE_POS[id].x,BASE_POS[id].z,.8,COLORS.clay);
  let seed=11;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<12000;i++){g.fillStyle=`rgba(${rnd()<.5?20:150},${110+rnd()*90},40,${.04+rnd()*.07})`;g.fillRect(rnd()*W,rnd()*H,2,4);}
  g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=.12*s;g.lineCap='round';
  for(const side of [-1,1]){const end=polar(WALL_R,side*SPAN/2);g.beginPath();g.moveTo(X(0),Z(0));g.lineTo(X(end.x),Z(end.z));g.stroke();} // foul lines
  g.lineWidth=.07*s;for(const side of [-1,1])g.strokeRect(X(side*.62-.32),Z(-.45),.64*s,1.1*s); // batter's boxes
  return texture(c);
}
function skyTexture(){
  const [c,g]=canvas(1024,512),grad=g.createLinearGradient(0,0,0,512);grad.addColorStop(0,'#1f6fe8');grad.addColorStop(.82,'#63b4ff');grad.addColorStop(1,'#8fd0ff');
  g.fillStyle=grad;g.fillRect(0,0,1024,512);let seed=5;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  g.fillStyle='rgba(255,255,255,.9)';
  for(let i=0;i<14;i++){const x=rnd()*1024,y=250+rnd()*190,w=50+rnd()*70;for(let k=0;k<5;k++){g.beginPath();g.ellipse(x+(k-2)*w*.32,y+Math.sin(k*2.1)*8,w*.3,w*.16,0,0,7);g.fill();}}
  return texture(c);
}
function ballTexture(){
  const [c,g]=canvas(256,128);g.fillStyle='#ffffff';g.fillRect(0,0,256,128);g.strokeStyle='#d62839';g.lineWidth=5;
  for(const phase of [0,Math.PI]){g.beginPath();for(let x=0;x<=256;x+=4){const y=64+Math.sin(x/256*Math.PI*2+phase)*34;x?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}
  return texture(c);
}
function drawSlot(g,value,{rain=false,chance=50}={}){
  const [bg,fg]=typeof value==='number'&&value<0?['#d62839','#fff']:SLOT_COLORS[value]||SLOT_COLORS[1];
  g.fillStyle=bg;g.fillRect(0,0,384,180);g.fillStyle='rgba(255,255,255,.2)';g.fillRect(0,0,384,22);g.fillStyle='rgba(0,0,0,.22)';g.fillRect(0,160,384,20);
  g.strokeStyle='rgba(20,7,43,.85)';g.lineWidth=10;g.strokeRect(5,5,374,170);
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  const text=(label,size,y)=>{g.font=`900 ${size}px "Comic Relief",system-ui`;g.lineWidth=size*.14;g.strokeStyle='#14072b';if(fg==='#fff')g.strokeText(label,192,y);g.fillStyle=fg;g.fillText(label,192,y);};
  if(value==='HR'){text('HOME RUN',54,70);text(rain?'?':`${chance}%`,50,128);}
  else text(value>0?String(value):`−${Math.abs(value)}`,124,98);
}
function drawArrow(g,from,to,color,label,strong){
  const dx=to[0]-from[0],dy=to[1]-from[1],length=Math.hypot(dx,dy),ux=dx/length,uy=dy/length,head=strong?44:36,width=strong?26:20;
  const shaft=[to[0]-ux*head,to[1]-uy*head];
  const path=()=>{g.beginPath();g.moveTo(from[0],from[1]);g.lineTo(shaft[0],shaft[1]);};
  g.lineCap='round';path();g.lineWidth=width+12;g.strokeStyle='#14072b';g.stroke();
  const tri=grow=>{g.beginPath();g.moveTo(to[0]+ux*grow,to[1]+uy*grow);g.lineTo(shaft[0]-uy*(head*.75+grow)-ux*grow,shaft[1]+ux*(head*.75+grow)-uy*grow);g.lineTo(shaft[0]+uy*(head*.75+grow)-ux*grow,shaft[1]-ux*(head*.75+grow)-uy*grow);g.closePath();};
  tri(7);g.fillStyle='#14072b';g.fill();path();g.lineWidth=width;g.strokeStyle=color;g.stroke();tri(0);g.fillStyle=color;g.fill();
  g.font='900 46px "Comic Relief",system-ui';g.textAlign='center';g.textBaseline='middle';g.lineWidth=9;g.strokeStyle='#14072b';g.strokeText(label,from[0],from[1]);g.fillStyle='#fff';g.fillText(label,from[0],from[1]);
}

export class BaseballStage extends Stage3D{
  constructor(canvasElement,{quality='high'}={}){
    super(canvasElement,{quality,fog:COLORS.sky,fogNear:45,fogFar:120,fov:42});
    this.camera.far=160;this.camera.updateProjectionMatrix();
    this.excitement=0;this.show=0;this.flash=0;this.gloom=0;this.rain=false;this.bolt=0;this.nextBolt=3;this.onThunder=null;this.fire=0;
    this.buildField();this.buildWall();this.buildStands();this.buildLights();this.buildActors();this.buildAim();this.buildRain();
    this.sparks=new Sparks(this.scene);this.confetti=new Confetti(this.scene,quality==='high'?420:160);this.shockwaves=new Shockwaves(this.scene);
    this.addGlow();
  }
  buildField(){
    const around=new THREE.PlaneGeometry(220,220);around.rotateX(-Math.PI/2);
    this.mesh(around,new THREE.MeshStandardMaterial({color:'#2f8f3f',roughness:1}),0,-.03,-10,true);
    const w=FIELD.x1-FIELD.x0,d=FIELD.z1-FIELD.z0,geometry=new THREE.PlaneGeometry(w,d);geometry.rotateX(-Math.PI/2);
    this.mesh(geometry,new THREE.MeshStandardMaterial({map:fieldTexture(),roughness:.95}),0,0,(FIELD.z0+FIELD.z1)/2,true);
    const white=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.6});
    for(const id of [1,2,3]){const base=this.mesh(new THREE.BoxGeometry(.5,.09,.5),white,BASE_POS[id].x,.045,BASE_POS[id].z,true);base.rotation.y=Math.PI/4;base.castShadow=true;}
    const plate=new THREE.CylinderGeometry(.32,.32,.04,5);this.mesh(plate,white,0,.02,0,true).rotation.y=Math.PI;
    this.mesh(new THREE.BoxGeometry(.7,.05,.16),white,MOUND.x,.03,MOUND.z,true);
    this.skyMaterial=new THREE.MeshBasicMaterial({map:skyTexture(),side:THREE.BackSide,fog:false,toneMapped:false});
    const sky=new THREE.Mesh(new THREE.SphereGeometry(140,32,16,0,Math.PI*2,0,Math.PI/2),this.skyMaterial);sky.position.set(0,-6,-8);this.scene.add(sky);
    this.sun=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),color:'#fff3b0',transparent:true,opacity:.95,depthWrite:false,fog:false,toneMapped:false}));
    this.sun.position.set(-34,34,-70);this.sun.scale.setScalar(30);this.scene.add(this.sun);
  }
  buildWall(){
    const width=2*WALL_R*Math.tan(SPAN/SLOTS/2)+.02;this.slots=[];
    for(let slot=1;slot<=SLOTS;slot++){
      const a=slotAngle(slot),p=slotPoint(slot),[c,g]=canvas(384,180),map=texture(c);
      const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,WALL_H),new THREE.MeshBasicMaterial({map,toneMapped:false}));
      mesh.position.set(p.x,WALL_H/2,p.z);mesh.rotation.y=-a;this.scene.add(mesh);
      const glow=new THREE.Mesh(new THREE.PlaneGeometry(width,WALL_H),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
      const near=slotPoint(slot,WALL_R-.03);glow.position.set(near.x,WALL_H/2,near.z);glow.rotation.y=-a;glow.renderOrder=2;this.scene.add(glow);
      this.slots.push({slot,mesh,glow,g,map,flash:0,value:null});
    }
    // Wall wings past the foul lines and a yellow cap along the top.
    const dark=new THREE.MeshStandardMaterial({color:'#1d2f6f',roughness:.8}),cap=new THREE.MeshBasicMaterial({color:'#ffd21f',toneMapped:false});
    for(const side of [-1,1])for(let k=1;k<=2;k++){const a=side*(SPAN/2+(k-.5)*SPAN/SLOTS),p=polar(WALL_R,a),wing=this.mesh(new THREE.BoxGeometry(width,WALL_H,.2),dark,p.x,WALL_H/2,p.z);wing.rotation.y=-a;}
    for(let k=-1;k<=SLOTS+2;k++){const a=slotAngle(k),p=polar(WALL_R+.02,a),top=this.mesh(new THREE.BoxGeometry(width,.14,.3),cap,p.x,WALL_H+.07,p.z);top.rotation.y=-a;}
    this.wallChance=50;
  }
  /** Points painted on the seven wall slots for this turn. */
  setWall(wall,{rain=false,chance=50}={}){
    this.wallChance=chance;
    this.slots.forEach((s,i)=>{s.value=wall?.[i]??1;drawSlot(s.g,s.value,{rain,chance});s.map.needsUpdate=true;});
  }
  flashSlot(slot,strength=1){const s=this.slots[slot-1];if(s)s.flash=strength;}
  buildStands(){
    const riser=new THREE.MeshStandardMaterial({color:COLORS.stand,roughness:.85}),seats=[],edge=SPAN/2+2*SPAN/SLOTS;
    for(let row=0;row<6;row++){
      const r=WALL_R+1.3+row*.85,height=WALL_H*.75+row*.5;
      for(let k=-1;k<=SLOTS+2;k++){const a=slotAngle(k),p=polar(r,a),box=this.mesh(new THREE.BoxGeometry(2*r*Math.tan(SPAN/SLOTS/2)+.05,height,.86),riser,p.x,height/2,p.z);box.rotation.y=-a;}
      const step=.56/r;for(let a=-edge+(row%2)*step/2;a<edge;a+=step){const p=polar(r,a);seats.push({x:p.x,y:height+.2,z:p.z,yaw:-a});}
    }
    this.crowd=new Crowd(this.scene,seats);
    // Floodlight towers behind the stands.
    const pole=new THREE.MeshStandardMaterial({color:'#39415c'}),head=new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false});
    for(const a of [-.62,-.2,.2,.62]){const p=polar(WALL_R+8,a);this.mesh(new THREE.CylinderGeometry(.16,.22,13,10),pole,p.x,6.5,p.z);const lamp=this.mesh(new THREE.BoxGeometry(3,1.3,.3),head,p.x,13.4,p.z);lamp.rotation.y=-a;}
  }
  buildLights(){
    this.hemi=new THREE.HemisphereLight('#ffffff','#4a8a3a',1.15);this.scene.add(this.hemi);
    const key=this.key=new THREE.DirectionalLight('#fff6dc',1.9);
    key.position.set(-9,18,6);key.target.position.set(0,0,-4);key.castShadow=this.quality==='high';key.shadow.mapSize.set(2048,2048);
    Object.assign(key.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:50});key.shadow.bias=-.0004;key.shadow.normalBias=.02;
    this.scene.add(key,key.target);
    this.flashLight=new THREE.PointLight('#fff',0,30,1.2);this.flashLight.position.set(0,6,-6);this.scene.add(this.flashLight);
    this.base={hemi:1.15,key:1.9};this.fogSky=new THREE.Color(COLORS.sky);this.fogStorm=new THREE.Color(COLORS.storm);
  }
  buildActors(){
    const scene=this.scene;
    this.hand='R';this.batter=new PlayerSprite(scene,{view:'back',pose:'readyR',height:1.6});
    this.runner=new PlayerSprite(scene,{pose:'run',height:1.5});this.runner.mesh.visible=false;
    this.pitcher=new PlayerSprite(scene,{color:'#2a7de1',pose:'stand',height:1.45});
    this.fielders=[0,1,2].map(()=>new PlayerSprite(scene,{color:'#2a7de1',pose:'stand',height:1.45}));
    this.basemen={};for(const id of [1,2,3,4])this.basemen[id]=new PlayerSprite(scene,{color:'#2a7de1',pose:'stand',height:1.4});
    this.players=[this.batter,this.runner,this.pitcher,...this.fielders,...Object.values(this.basemen)];
    this.ball=new THREE.Mesh(new THREE.SphereGeometry(BALL_R,24,16),new THREE.MeshStandardMaterial({map:ballTexture(),roughness:.5,emissive:'#ff7a1f',emissiveIntensity:0}));
    this.ball.castShadow=true;scene.add(this.ball);
    this.glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),color:'#ff8a1f',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));scene.add(this.glow);
    const blob=()=>{const g=new THREE.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);return this.mesh(g,new THREE.MeshBasicMaterial({map:glowTexture(),color:'#000',transparent:true,opacity:.4,depthWrite:false}),0,.014,0);};
    this.ballShadow=blob();this.shadows=this.players.map(player=>{const s=blob();s.scale.set(.95,1,.5);return {player,s};});
    this.fielderSlots=[2,4,6];this.setTeams('#e63946','#2a7de1');this.placeForPitch();
  }
  /** Colours of the team at bat and of the team in the field. */
  setTeams(batting,fielding,hand=this.hand||'R'){
    this.hand=hand;this.batter.set({color:batting});this.batterPose(this.batter.pose.replace(/R$/,''));this.batter.place(this.batterSpot().x,this.batterSpot().z);this.runner.set({color:batting});
    for(const player of [this.pitcher,...this.fielders,...Object.values(this.basemen)])player.set({color:fielding});
  }
  /** Seen from behind the catcher: a right-handed batter stands LEFT of the plate (bat on the left of the picture), a left-handed batter stands RIGHT of it. */
  batterSpot(){return {x:this.hand==='L'?-BATTER.x:BATTER.x,z:BATTER.z};}
  /** 'ready' or 'swing' for the batter's side (right-handed pictures end in R). */
  batterPose(pose){this.batter.set({pose:this.hand==='L'?pose:pose+'R',view:'back'});}
  setFielders(slots){this.fielderSlots=[...slots];this.fielders.forEach((f,i)=>{const p=slotPoint(slots[i]??4,FIELDER_R);f.place(p.x,p.z);f.set({pose:'stand'});f.mesh.visible=slots[i]!=null;});}
  /** Everybody back for the next pitch: batter in the box, pitcher on the mound, fielders in their slots. */
  placeForPitch(){
    this.batter.place(this.batterSpot().x,this.batterSpot().z);this.batterPose('ready');this.batter.mesh.visible=true;this.runner.mesh.visible=false;
    this.pitcher.place(MOUND.x,MOUND.z);this.pitcher.set({pose:'stand'});this.setFielders(this.fielderSlots);
    for(const id of [1,2,3,4]){const b=this.basemen[id];b.place(BASE_POS[id].x+BASEMAN[id].x,BASE_POS[id].z+BASEMAN[id].z);b.set({pose:'stand'});b.mesh.visible=id!==4;}
    this.ball.visible=false;this.fire=0;this.syncExtras();
  }
  basemanSpot(id){return {x:BASE_POS[id].x+BASEMAN[id].x,z:BASE_POS[id].z+BASEMAN[id].z};}
  buildAim(){
    const [c,g]=canvas(900,500);this.aimCanvas=c;this.aimContext=g;this.aimMap=texture(c);
    const geometry=new THREE.PlaneGeometry(AIM.x1-AIM.x0,AIM.z1-AIM.z0);geometry.rotateX(-Math.PI/2);
    this.aim=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:this.aimMap,transparent:true,depthWrite:false,toneMapped:false}));
    this.aim.position.set(0,.03,(AIM.z0+AIM.z1)/2);this.aim.renderOrder=2;this.aim.visible=false;this.scene.add(this.aim);
  }
  /** Arrows on the grass: each hit zone points at the wall slot its ball will reach (bent by a curve ball, orange for the power shot). */
  setAim(plan,selected=null){
    this.aim.visible=!!plan;if(!plan)return;
    const g=this.aimContext,s=900/(AIM.x1-AIM.x0),at=(r,a)=>{const p=polar(r,a);return [(p.x-AIM.x0)*s,(p.z-AIM.z0)*s];};
    g.clearRect(0,0,900,500);
    for(let zone=1;zone<=SLOTS;zone++){
      const landing=Math.min(SLOTS,Math.max(1,zone+plan.curve)),power=plan.power===zone,chosen=selected===zone;
      if(selected!=null&&!chosen)g.globalAlpha=.3;
      drawArrow(g,at(2.5,slotAngle(zone)*1.15),at(4.9,slotAngle(landing)*1.15),chosen?'#ffe21f':power?'#ff8a1f':'#3d8bff',String(zone),power||chosen);
      g.globalAlpha=1;
    }
    this.aimMap.needsUpdate=true;
  }
  buildRain(){
    const count=this.quality==='high'?700:0,positions=new Float32Array(count*6);this.drops=[];
    for(let i=0;i<count;i++)this.drops.push({x:-18+Math.random()*36,y:Math.random()*14,z:-20+Math.random()*28,v:13+Math.random()*6});
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    this.rainLines=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:'#dbe9ff',transparent:true,opacity:0,depthWrite:false,toneMapped:false}));
    this.rainLines.frustumCulled=false;this.rainLines.visible=false;this.scene.add(this.rainLines);
  }
  setWeather(rain){this.rain=!!rain;}
  /** Screen position (fractions of the canvas) of a point in the park, for buttons laid over the 3D view. */
  project(x,y,z){const v=(this.tmp??=new THREE.Vector3()).set(x,y,z).project(this.camera);return {x:(v.x+1)/2,y:(1-v.y)/2};}
  syncExtras(){
    const p=this.ball.position,h=Math.max(.25,1-p.y*.1);this.glow.position.copy(p);
    this.ballShadow.visible=this.ball.visible;this.ballShadow.position.set(p.x,.014,p.z);this.ballShadow.scale.setScalar(.5*h);this.ballShadow.material.opacity=.45*h;
    for(const {player,s} of this.shadows){const m=player.mesh;s.visible=m.visible;s.position.set(m.position.x,.014,m.position.z);s.material.opacity=.4*Math.max(.25,1-m.position.y*.4);}
  }
  cheer(level){this.excitement=Math.max(this.excitement,level);}
  lightShow(level){this.show=Math.max(this.show,level);}
  flashAt(position,strength=1){this.flash=strength;this.flashLight.position.set(position.x,(position.y??2)+1,position.z+1);}
  update(dt){
    this.time+=dt;
    this.excitement=Math.max(0,this.excitement-dt*.25);this.show=Math.max(0,this.show-dt*.3);this.flash=Math.max(0,this.flash-dt*3.2);
    // Weather: clouds roll in, the park dims, rain falls and lightning strikes now and then.
    this.gloom+=((this.rain?1:0)-this.gloom)*(1-Math.exp(-dt*1.6));const gloom=this.gloom;
    this.bolt=Math.max(0,this.bolt-dt*4);
    if(gloom>.7){this.nextBolt-=dt;if(this.nextBolt<=0){this.nextBolt=3.5+Math.random()*4;this.bolt=1;this.onThunder?.();}}
    this.hemi.intensity=this.base.hemi*(1-gloom*.45)+this.bolt*1.6;this.key.intensity=this.base.key*(1-gloom*.6);
    this.scene.fog.color.copy(this.fogSky).lerp(this.fogStorm,gloom);this.scene.background.copy(this.scene.fog.color);
    this.skyMaterial.color.setScalar(1-gloom*.55+this.bolt*.5);this.sun.material.opacity=.95*(1-gloom);
    this.rainLines.visible=gloom>.05;
    if(this.rainLines.visible){
      const array=this.rainLines.geometry.attributes.position.array;
      this.drops.forEach((d,i)=>{d.y-=d.v*dt;if(d.y<0){d.y=13+Math.random()*2;d.x=-18+Math.random()*36;d.z=-20+Math.random()*28;}
        array[i*6]=d.x;array[i*6+1]=d.y;array[i*6+2]=d.z;array[i*6+3]=d.x+.06;array[i*6+4]=d.y+.55;array[i*6+5]=d.z;});
      this.rainLines.geometry.attributes.position.needsUpdate=true;this.rainLines.material.opacity=gloom*.55;
    }
    for(const s of this.slots){s.flash=Math.max(0,s.flash-dt*1.4);s.glow.material.opacity=s.flash*(.35+.3*Math.sin(this.time*24));}
    this.ball.material.emissiveIntensity=this.fire*.9;this.glow.material.opacity=this.ball.visible?this.fire*.8:0;this.glow.scale.setScalar(.5+this.fire*.9);
    this.flashLight.intensity=this.flash*9;
    if(this.bloom)this.bloom.strength=.22+this.show*.14+this.flash*.18;
    for(const player of this.players)player.face(this.camera);
    this.syncExtras();
    this.crowd.update(this.time,this.excitement);this.sparks.update(dt);this.confetti.update(dt);this.shockwaves.update(dt);
  }
}
