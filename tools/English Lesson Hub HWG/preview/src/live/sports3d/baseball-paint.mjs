// Copied from GPT Sites games (src/baseball3d/paint.mjs (WebP pictures)) for Lesson Hub single-player 3D games; keep the two in step when fixing bugs.
// Repaints a ball player's kit (cap, jersey, socks) in a team colour: the picture is drawn in a red kit and a mask
// marks the kit; light and shadow of the original red are kept. Shared by the 3D sprites and the set-up cards.
export const PLAYER_ART_URL='/live-3d/baseball/players-v1/';
const loadImage=url=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=url;});
const pictures=new Map();
/** The picture and kit mask of one pose (cached). */
export function loadPose(pose){
  if(!pictures.has(pose))pictures.set(pose,Promise.all([loadImage(`${PLAYER_ART_URL}${pose}.webp`),loadImage(`${PLAYER_ART_URL}${pose}-mask.webp`)]).then(([picture,mask])=>({picture,mask})));
  return pictures.get(pose);
}
/** Draws the player on the canvas at its own size (or w × h) with the kit in the given #rrggbb colour. */
export function paintKit(canvas,{picture,mask},color,w=picture.naturalWidth,h=picture.naturalHeight){
  canvas.width=w;canvas.height=h;const g=canvas.getContext('2d',{willReadFrequently:true});
  g.drawImage(mask,0,0,w,h);const m=g.getImageData(0,0,w,h).data;g.clearRect(0,0,w,h);g.drawImage(picture,0,0,w,h);
  const data=g.getImageData(0,0,w,h),d=data.data,value=parseInt(color.slice(1),16),r=value>>16&255,gr=value>>8&255,b=value&255;
  for(let i=0;i<d.length;i+=4){
    const k=m[i]/255;if(!k)continue;const light=Math.min(1.15,d[i]/235);
    d[i]+=(Math.min(255,r*light)-d[i])*k;d[i+1]+=(Math.min(255,gr*light)-d[i+1])*k;d[i+2]+=(Math.min(255,b*light)-d[i+2])*k;
  }
  g.putImageData(data,0,0);return canvas;
}
