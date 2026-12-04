// Three.js scene for 3D Plink-oh!: a game-show cabinet on a studio stage. The board is the game's own layout
// (same pegs, pink pegs, bumpers and slot values); pegs light up and pop when the ball hits them, slots flash when
// it lands, and a marquee of bulbs chases around the frame. Playback is driven by director.js; drops come from
// physics.mjs. Rules and scores stay in plinkoh-model.mjs.
import * as THREE from 'three';
import {Stage3D} from '../game3d/stage3d.js';
import {Sparks,Confetti} from '../bowling3d/fx.js';
import {glowTexture} from '../bowling3d/textures.js';
import {toWorld,pegWorld,wallSegments,FLOOR,DIVIDER_HEIGHT,BOARD,PEG_RADIUS,START_Y,slotWidth,ballRadius} from './physics.mjs';

export const SKIN_COLORS=['#ed427c','#932195','#06c7af','#ffae00','#427af1','#f46336','#74c626','#ab62ea','#1fbad7','#ff71c3','#997648','#5867cf','#ed4949','#358e77','#d27d1e'];
export const SLOT_COLORS=['#1cf0cb','#fb333f','#bb29ef','#ffbe18','#46c9ee','#62e435','#ff78b6'];
const FONT='"Comic Relief","Comic Sans MS",system-ui';
const DEPTH=.5,PANEL_Z=-DEPTH/2,GLASS_Z=DEPTH/2+.02;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=v=>v*v*(3-2*v);

function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')];}
function texture(c,repeat){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}return t;}
/** The blue board with its dot pattern, as on the 2D board. */
function boardTexture(){
  const [c,g]=canvas(780,870),grad=g.createLinearGradient(0,0,620,870);
  grad.addColorStop(0,'#67aafb');grad.addColorStop(1,'#3f86f6');g.fillStyle=grad;g.fillRect(0,0,780,870);
  g.fillStyle='rgba(82,63,224,.28)';for(let y=2;y<870;y+=7)for(let x=2;x<780;x+=7){g.beginPath();g.arc(x,y,1,0,7);g.fill();}
  const shine=g.createRadialGradient(390,260,40,390,320,560);shine.addColorStop(0,'rgba(255,255,255,.22)');shine.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=shine;g.fillRect(0,0,780,870);
  return texture(c);
}
/** Warm studio wall: the yellow swooshes and sparkles of the 2D game, much bigger. */
function backdropTexture(){
  const [c,g]=canvas(1024,512),grad=g.createLinearGradient(0,0,0,512);
  grad.addColorStop(0,'#ff9a1f');grad.addColorStop(.55,'#f8b60b');grad.addColorStop(1,'#b84a12');g.fillStyle=grad;g.fillRect(0,0,1024,512);
  g.lineCap='round';
  for(const [w,col,y] of [[70,'#ffd548',120],[46,'#ffe865',300],[90,'#f7b30a',420]]){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(-40,y);for(let x=0;x<=1100;x+=110)g.quadraticCurveTo(x+55,y+(x/110%2?-80:80),x+110,y);g.stroke();}
  g.fillStyle='#fff3a0';g.font='60px serif';for(const [x,y] of [[80,90],[300,240],[520,70],[760,200],[930,380],[180,420],[660,440]])g.fillText('✦',x,y);
  return texture(c);
}
function marqueeTexture(){
  const [c,g]=canvas(1024,220),letters='Plink-oh!'.split(''),colors=['#eb20d6','#63d934','#fae400','#10cbe8','#f89025'];
  g.textAlign='center';g.textBaseline='middle';g.font=`900 170px ${FONT}`;g.lineJoin='round';
  const widths=letters.map(l=>g.measureText(l).width),total=widths.reduce((a,b)=>a+b,0);let x=512-total/2;
  letters.forEach((l,i)=>{const cx=x+widths[i]/2;g.save();g.translate(cx,112);g.rotate([4,-6,4,-3][i%4]*Math.PI/180);
    g.lineWidth=26;g.strokeStyle='#2a0f55';g.strokeText(l,0,0);g.lineWidth=10;g.strokeStyle='#fff';g.strokeText(l,0,0);g.fillStyle=colors[i%5];g.fillText(l,0,0);g.restore();x+=widths[i];});
  return texture(c);
}
function slotLabelTexture(value,color){
  const [c,g]=canvas(256,160);g.fillStyle=color;g.fillRect(0,0,256,160);
  g.fillStyle='rgba(255,255,255,.28)';g.fillRect(0,0,256,40);
  g.textAlign='center';g.textBaseline='middle';g.font=`900 112px ${FONT}`;g.lineJoin='round';g.lineWidth=20;g.strokeStyle='#181234';g.strokeText(String(value),128,92);g.fillStyle='#fff';g.fillText(String(value),128,92);
  return texture(c);
}
/** The team's ball: its skin colour with hearts, ovals or stars all around (equirectangular). */
export function ballSkinTexture(skin=0){
  const [c,g]=canvas(512,256),color=SKIN_COLORS[skin%SKIN_COLORS.length];
  g.fillStyle=color;g.fillRect(0,0,512,256);
  const shade=g.createLinearGradient(0,0,0,256);shade.addColorStop(0,'rgba(255,255,255,.18)');shade.addColorStop(1,'rgba(30,10,70,.3)');g.fillStyle=shade;g.fillRect(0,0,512,256);
  const kind=skin%3;g.fillStyle=kind===0?'#ffbbda':kind===1?'#fff0a5':'#eaffd3';
  for(let row=0;row<4;row++)for(let col=0;col<8;col++){
    const x=col*64+(row%2?32:0)+16,y=row*64+32;g.save();g.translate(x,y);g.scale(1,row===0||row===3?.55:1);
    if(kind===0){g.beginPath();g.moveTo(0,10);g.bezierCurveTo(-26,-6,-8,-22,0,-9);g.bezierCurveTo(8,-22,26,-6,0,10);g.fill();}
    else if(kind===1){g.rotate(.45);g.beginPath();g.ellipse(0,0,10,14,0,0,7);g.fill();}
    else{g.beginPath();for(let k=0;k<10;k++){const r=k%2?6:15,a=k*Math.PI/5-Math.PI/2;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fill();}
    g.restore();
  }
  return texture(c);
}
const textCache=new Map();
function popTexture(text,color){
  const key=text+color;if(textCache.has(key))return textCache.get(key);
  const [c,g]=canvas(256,128);g.textAlign='center';g.textBaseline='middle';g.font=`900 92px ${FONT}`;g.lineJoin='round';
  g.lineWidth=18;g.strokeStyle='#2a0f55';g.strokeText(text,128,66);g.fillStyle=color;g.fillText(text,128,66);
  const t=texture(c);textCache.set(key,t);return t;
}
function beamTexture(){
  const [c,g]=canvas(32,256),grad=g.createLinearGradient(0,0,0,256);
  grad.addColorStop(0,'rgba(233,145,255,.9)');grad.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=grad;g.fillRect(0,0,32,256);return texture(c);
}

export class PlinkoStage extends Stage3D{
  constructor(canvas,{quality='high'}={}){
    super(canvas,{quality,fog:'#2a0d4a',fogNear:24,fogFar:60,fov:40});
    this.excitement=0;this.show=0;this.flash=0;this.bulbChase=0;this.ballGlow=0;this.mode=null;
    this.buildStudio();this.buildCabinet();this.buildBall();
    this.sparks=new Sparks(this.scene);this.confetti=new Confetti(this.scene,quality==='high'?420:160);
    this.pops=Array.from({length:10},()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthTest:false,toneMapped:false}));s.visible=false;s.renderOrder=8;this.scene.add(s);return {sprite:s,life:0};});
    this.addGlow();
  }
  buildStudio(){
    const wall=this.mesh(new THREE.PlaneGeometry(60,26),new THREE.MeshBasicMaterial({map:backdropTexture(),toneMapped:false,fog:false}),0,7,-7);wall.renderOrder=-1;
    const floor=new THREE.PlaneGeometry(60,30);floor.rotateX(-Math.PI/2);
    this.mesh(floor,new THREE.MeshStandardMaterial({color:'#4b1a86',roughness:.35,metalness:.15}),0,0,6,true);
    // Stage lights: two coloured beams that sweep during celebrations.
    this.beams=[-1,1].map(side=>{
      const g=new THREE.ConeGeometry(1.6,13,24,1,true);g.translate(0,-6.5,0);
      const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:side<0?'#ff3fd0':'#27e0ff',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,fog:false}));
      m.position.set(side*7.5,12.5,-2);m.renderOrder=4;this.scene.add(m);return m;});
    this.scene.add(new THREE.HemisphereLight('#fff1d6','#3a1366',.5));
    const key=this.key=new THREE.DirectionalLight('#ffffff',1.1);key.position.set(3,12,14);key.target.position.set(0,4,0);
    key.castShadow=this.quality==='high';key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-6,right:6,top:11,bottom:-1,near:2,far:40});key.shadow.bias=-.0005;key.shadow.normalBias=.02;
    this.scene.add(key,key.target);
    const fill=new THREE.DirectionalLight('#c9b8ff',.5);fill.position.set(-8,5,10);this.scene.add(fill);
    this.flashLight=new THREE.PointLight('#fff',0,8,1.5);this.flashLight.position.set(0,1,1.5);this.scene.add(this.flashLight);
  }
  buildCabinet(){
    // Board panel behind the pegs.
    // Unlit, so the board keeps the 2D game's blue whatever the lights do; the pegs and ball in front of it are lit.
    this.mesh(new THREE.PlaneGeometry(BOARD.width,BOARD.height),new THREE.MeshBasicMaterial({map:boardTexture()}),0,BOARD.height/2,PANEL_Z,false);
    // Side walls with their bumpers (the same outline the physics uses), pushed out of the board.
    const purple=new THREE.MeshStandardMaterial({color:'#8656f5',roughness:.45,metalness:.1});
    const edge=new THREE.MeshStandardMaterial({color:'#6135d2',roughness:.5});
    for(const side of [0,1]){
      const shape=new THREE.Shape(),outline=wallSegments().filter((_,i,all)=>side?i>=all.length/2:i<all.length/2).flatMap(([a,b],i)=>i?[b]:[a,b]);
      const pts=outline.map(p=>toWorld(p.x,p.y)),outer=side?BOARD.right+.35:BOARD.left-.35;
      shape.moveTo(outer,pts[0].y);pts.forEach(p=>shape.lineTo(p.x,p.y));shape.lineTo(outer,pts.at(-1).y);shape.closePath();
      const geo=new THREE.ExtrudeGeometry(shape,{depth:DEPTH,bevelEnabled:false});geo.translate(0,0,-DEPTH/2);
      const m=new THREE.Mesh(geo,purple);m.castShadow=m.receiveShadow=true;this.scene.add(m);
    }
    // Frame: posts, top beam and a base, with chasing bulbs.
    const frame=new THREE.MeshStandardMaterial({color:'#2a0f55',roughness:.4,metalness:.3});
    const post=h=>new THREE.BoxGeometry(.4,h,DEPTH+.3);
    for(const x of [BOARD.left-.55,BOARD.right+.55]){const m=this.mesh(post(BOARD.height+1.6),frame,x,(BOARD.height+1.6)/2-.3,0);m.castShadow=true;}
    this.mesh(new THREE.BoxGeometry(BOARD.width+1.5,.45,DEPTH+.3),frame,0,BOARD.height+.2,0).castShadow=true;
    this.mesh(new THREE.BoxGeometry(BOARD.width+1.5,.35,DEPTH+.6),frame,0,-.12,0);
    const marquee=this.mesh(new THREE.PlaneGeometry(6.2,1.33),new THREE.MeshBasicMaterial({map:marqueeTexture(),transparent:true,toneMapped:false}),0,BOARD.height+1.15,DEPTH/2+.1);marquee.renderOrder=2;
    const bulbs=[];
    const lineOf=(x0,y0,x1,y1,n)=>{for(let i=0;i<n;i++){const u=(i+.5)/n;bulbs.push([x0+(x1-x0)*u,y0+(y1-y0)*u]);}};
    const L=BOARD.left-.55,R=BOARD.right+.55,T=BOARD.height+.2;
    lineOf(L,0,L,T,22);lineOf(L,T,R,T,22);lineOf(R,T,R,0,22);
    this.bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.075,10,8),new THREE.MeshBasicMaterial({toneMapped:false}),bulbs.length);
    const m4=new THREE.Matrix4();bulbs.forEach(([x,y],i)=>{m4.makeTranslation(x,y,DEPTH/2+.16);this.bulbs.setMatrixAt(i,m4);});
    this.bulbCount=bulbs.length;this.bulbColor=new THREE.Color();this.scene.add(this.bulbs);
    // Glass front: a faint sheen with two diagonal highlights.
    const [c,g]=canvas(256,256);
    g.fillStyle='rgba(255,255,255,.09)';g.beginPath();g.moveTo(30,0);g.lineTo(80,0);g.lineTo(0,90);g.lineTo(0,40);g.fill();g.beginPath();g.moveTo(180,0);g.lineTo(200,0);g.lineTo(60,256);g.lineTo(40,256);g.fill();
    const glass=this.mesh(new THREE.PlaneGeometry(BOARD.width,BOARD.height),new THREE.MeshBasicMaterial({map:texture(c),transparent:true,depthWrite:false,toneMapped:false}),0,BOARD.height/2,GLASS_Z);glass.renderOrder=6;
    // Drop-zone beam (shown while the team chooses where to drop).
    this.beam=this.mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:beamTexture(),transparent:true,depthWrite:false,toneMapped:false,opacity:.75}),0,0,PANEL_Z+.02);
    this.beam.visible=false;this.beam.renderOrder=1;
    this.pegGroup=new THREE.Group();this.slotGroup=new THREE.Group();this.scene.add(this.pegGroup,this.slotGroup);
    this.pegGeometry=new THREE.CylinderGeometry(PEG_RADIUS,PEG_RADIUS,DEPTH-.04,24);this.pegGeometry.rotateX(Math.PI/2);
    this.capGeometry=new THREE.CircleGeometry(PEG_RADIUS*.55,20);
    this.glowSprite=glowTexture();
  }
  buildBall(){
    this.ballMaterial=new THREE.MeshStandardMaterial({map:ballSkinTexture(0),roughness:.28,metalness:.05,emissive:'#ffffff',emissiveIntensity:0});
    this.ballMaterial.emissiveMap=this.ballMaterial.map;
    this.ball=new THREE.Mesh(new THREE.SphereGeometry(1,40,24),this.ballMaterial);this.ball.castShadow=true;this.scene.add(this.ball);
    this.ballHalo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),color:'#fff',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
    this.ballHalo.renderOrder=5;this.scene.add(this.ballHalo);
    this.setBall({skin:0,big:false});
  }
  /** Team ball skin and size (Big Ball is 1.4× the radius). */
  setBall({skin=this.skin,big=this.big}={}){
    if(skin!==this.skin){this.ballMaterial.map?.dispose();this.ballMaterial.map=this.ballMaterial.emissiveMap=ballSkinTexture(skin);this.ballMaterial.needsUpdate=true;this.skin=skin;}
    this.big=big;this.radius=ballRadius(big);this.ball.scale.setScalar(this.radius);
  }
  /** Builds the pegs and slots of one board (makeBoard). */
  setBoard(board){
    this.board=board;
    for(const group of [this.pegGroup,this.slotGroup])for(const child of [...group.children]){group.remove(child);child.traverse(o=>{if(o.material){o.material.map?.dispose?.();o.material.dispose?.();}if(o.geometry&&o.geometry!==this.pegGeometry&&o.geometry!==this.capGeometry)o.geometry.dispose();});}
    this.pegs=new Map();
    for(const p of board.pegs){
      const w=pegWorld(p),color=p.pink?'#fa8dc9':'#8255d5';
      const material=new THREE.MeshStandardMaterial({color,roughness:.32,metalness:.12,emissive:color,emissiveIntensity:0});
      const mesh=new THREE.Mesh(this.pegGeometry,material);mesh.position.set(w.x,w.y,0);mesh.castShadow=true;
      const cap=new THREE.Mesh(this.capGeometry,new THREE.MeshBasicMaterial({color:'#e2b2ff',transparent:true,opacity:.75,toneMapped:false}));cap.position.set(-.025,.025,(DEPTH-.04)/2+.002);mesh.add(cap);
      this.pegGroup.add(mesh);this.pegs.set(p.id,{peg:p,mesh,material,glow:0,pop:null});
    }
    const sw=slotWidth(board);this.slots=board.slots.map((value,i)=>{
      const x=BOARD.left+(i+.5)*sw,color=SLOT_COLORS[value/10%7];
      const material=new THREE.MeshStandardMaterial({color,roughness:.4,emissive:color,emissiveIntensity:.15});
      const block=new THREE.Mesh(new THREE.BoxGeometry(sw-.05,FLOOR,DEPTH),material);block.position.set(x,FLOOR/2,0);block.receiveShadow=true;this.slotGroup.add(block);
      const label=new THREE.Mesh(new THREE.PlaneGeometry(sw-.12,FLOOR*.9),new THREE.MeshBasicMaterial({map:slotLabelTexture(value,color),toneMapped:false}));
      label.position.set(x,FLOOR/2,DEPTH/2+.005);this.slotGroup.add(label);
      return {value,block,label,material,x,flash:0};
    });
    const dividerMaterial=new THREE.MeshStandardMaterial({color:'#f2ecff',roughness:.3,metalness:.2});
    for(let i=1;i<board.slots.length;i++){const d=new THREE.Mesh(new THREE.BoxGeometry(.06,DIVIDER_HEIGHT,DEPTH),dividerMaterial);d.position.set(BOARD.left+i*sw,FLOOR+DIVIDER_HEIGHT/2,0);d.castShadow=true;this.slotGroup.add(d);}
    const floor=new THREE.Mesh(new THREE.BoxGeometry(BOARD.width,.04,DEPTH),new THREE.MeshStandardMaterial({color:'#281044',roughness:.5}));floor.position.set(0,FLOOR-.02,0);this.slotGroup.add(floor);
  }
  /** Ball resting at the top of the chosen drop zone, with the zone's beam down the board. */
  showZone(zone,zones){
    const width=BOARD.width/zones,x=BOARD.left+(zone-.5)*width;
    this.beam.visible=true;this.beam.scale.set(width,START_Y-FLOOR,1);this.beam.position.set(x,(START_Y+FLOOR)/2,PANEL_Z+.02);
    this.placeBall(x,START_Y,0);this.ball.visible=true;
  }
  hideZone(){this.beam.visible=false;}
  /** Screen rectangle of each drop zone (fractions of the canvas), for the tappable buttons along the top. */
  zoneScreenRects(zones){
    const v=new THREE.Vector3(),cam=this.camera,rects=[];
    for(let i=0;i<zones;i++){
      const x0=BOARD.left+i*BOARD.width/zones,x1=x0+BOARD.width/zones;
      const a=v.set(x0,BOARD.height-.05,0).project(cam).clone(),b=v.set(x1,START_Y-.6,0).project(cam);
      rects.push({zone:i+1,left:(a.x+1)/2,top:(1-a.y)/2,width:(b.x-a.x)/2,height:(a.y-b.y)/2});
    }
    return rects;
  }
  placeBall(x,y,angle){this.ball.position.set(x,y,0);this.ball.rotation.set(0,0,angle);this.ballHalo.position.set(x,y,-.05);}
  /** One recorded frame, blended with the next. */
  applyFrame(a,b,alpha){this.placeBall(a[0]+(b[0]-a[0])*alpha,a[1]+(b[1]-a[1])*alpha,a[2]+(b[2]-a[2])*alpha);}
  /** Resets every peg and slot for a new drop (pegs that popped come back). */
  resetBoard(){
    for(const p of this.pegs?.values()||[]){p.glow=0;p.pop=null;p.mesh.visible=true;p.mesh.scale.setScalar(1);p.material.emissiveIntensity=0;}
    for(const s of this.slots||[]){s.flash=0;s.label.scale.setScalar(1);}
    for(const p of this.pops){p.life=0;p.sprite.visible=false;}
  }
  /** A peg was hit: it lights up, swells, then pops into sparks (as the 2D peg disappears). */
  hitPeg(id,{points=1,label,reduced=false}={}){
    const p=this.pegs?.get(id);if(!p)return;
    p.glow=1;p.pop={t:0};const w=p.mesh.position;
    if(!reduced)this.sparks.burst(w,22,{speed:1.8,up:.4,colors:[new THREE.Color(p.peg.pink?'#ff9ad8':'#c9a2ff'),new THREE.Color('#ffffff'),new THREE.Color('#ffe21f')],size:.09,life:.45,gravity:3});
    this.popText(label||`+${points}`,p.peg.pink?'#ff9ad8':'#ffe21f',w);
  }
  popText(text,color,at){
    const item=this.pops.find(p=>p.life<=0)||this.pops[0];
    item.sprite.material.map=popTexture(text,color);item.sprite.material.needsUpdate=true;item.sprite.visible=true;
    item.sprite.position.set(at.x,at.y+.25,.6);item.life=1;item.base=at.y+.25;item.size=text.length>3?.9:.7;
  }
  /** The ball came to rest in a slot. big: the top slot (fireworks). */
  landSlot(index,{big=false,reduced=false}={}){
    const s=this.slots?.[index];if(!s)return;s.flash=1;
    const at=new THREE.Vector3(s.x,FLOOR+.2,.3),c=new THREE.Color(s.material.color);
    if(!reduced){this.sparks.burst(at,big?120:60,{speed:big?4:2.6,up:2.2,colors:[c,new THREE.Color('#ffffff'),new THREE.Color('#ffe21f')],size:.12,life:.8,gravity:4});
      if(big)for(const side of [-1,1])this.confetti.shoot(new THREE.Vector3(side*3.4,.4,.8),new THREE.Vector3(-side*.3,1,.25),160,8);}
    this.flash=Math.max(this.flash,big?1:.6);this.flashLight.position.set(s.x,FLOOR+.6,1.4);
  }
  /** Fireworks over the cabinet. */
  fireworks(count=5,reduced=false){
    if(reduced)return;
    const colors=['#ff3fd0','#27e0ff','#ffe21f','#7dff6b','#ffffff'].map(h=>new THREE.Color(h));
    for(let i=0;i<count;i++)setTimeout(()=>{const at={x:-4.5+Math.random()*9,y:6.5+Math.random()*3,z:-1+Math.random()};this.sparks.burst(at,100,{speed:3.8,up:.3,colors,size:.16,life:1.2,gravity:1.6,drag:1.8});this.flash=Math.max(this.flash,.4);},120+i*260);
  }
  /** Power-card look on the board while it is in play (null to clear). */
  setMode(id){this.mode=id;}
  cheer(level){this.excitement=Math.max(this.excitement,level);}
  lightShow(level){this.show=Math.max(this.show,level);}
  update(dt){
    this.time+=dt;
    this.excitement=Math.max(0,this.excitement-dt*.3);this.show=Math.max(0,this.show-dt*.3);this.flash=Math.max(0,this.flash-dt*2.5);
    this.flashLight.intensity=this.flash*9;
    this.beams.forEach((m,i)=>{m.material.opacity=this.show*.18;m.visible=this.show>.02;m.rotation.z=Math.sin(this.time*1.3+i*2)*.5;});
    // Marquee bulbs chase faster when the studio is excited.
    this.bulbChase+=dt*(4+this.excitement*14+this.show*10);
    for(let i=0;i<this.bulbCount;i++){const on=(Math.floor(this.bulbChase)+i)%3===0;this.bulbColor.set(i%2?'#ffe21f':'#ff5ad0').multiplyScalar(on?1.4:.35);this.bulbs.setColorAt(i,this.bulbColor);}
    this.bulbs.instanceColor.needsUpdate=true;
    // Power-card looks: Double Pegs makes pegs shimmer gold, Double Slot the slots, Big Ball / Bonus a halo on the ball.
    const shimmer=.25+.2*Math.sin(this.time*6);
    for(const p of this.pegs?.values()||[]){
      if(p.pop){p.pop.t+=dt;const t=p.pop.t;p.material.emissiveIntensity=1.6*Math.max(0,1-t*2);p.mesh.scale.setScalar(t<.08?1+t*4:Math.max(0,1.32*(1-(t-.08)/.22)));if(t>.3){p.mesh.visible=false;p.pop=null;}}
      else if(p.mesh.visible)p.material.emissiveIntensity=this.mode==='double-pegs'?shimmer:0;
      if(this.mode==='double-pegs'&&!p.pop)p.material.emissive.set('#ffd21f');else if(!p.pop)p.material.emissive.set(p.peg.pink?'#fa8dc9':'#8255d5');else p.material.emissive.set('#ffffff');
    }
    for(const s of this.slots||[]){s.flash=Math.max(0,s.flash-dt*.7);s.material.emissiveIntensity=.15+(this.mode==='double-slot'?shimmer:0)+s.flash*1.2;s.label.scale.setScalar(1+ease(clamp(s.flash*2))*.18+Math.sin(this.time*18)*s.flash*.04);}
    const halo=this.mode==='big-ball'||this.mode==='bonus-10'?.55:0;this.ballGlow+=(halo-this.ballGlow)*Math.min(1,dt*4);
    this.ballHalo.material.opacity=this.ballGlow;this.ballHalo.scale.setScalar(this.radius*5);this.ballMaterial.emissiveIntensity=this.ballGlow*.25;
    for(const p of this.pops){if(p.life<=0)continue;p.life-=dt*1.3;const u=1-p.life;p.sprite.position.y=p.base+u*.7;p.sprite.material.opacity=Math.min(1,p.life*2);p.sprite.scale.set(p.size*1.9,p.size*.95,1);if(p.life<=0)p.sprite.visible=false;}
    this.sparks.update(dt);this.confetti.update(dt);
  }
}
