// Copied from GPT Sites games (src/soccer3d/dogs.js) for Lesson Hub single-player 3D games; keep the two in step when fixing bugs.
// The World Pup dogs as flat cut-outs for the 3D pitch: the game's own SVG dogs (every country kit, four poses)
// drawn once into canvas textures, so the 3D kicker always wears the team's real kit.
import React from 'react';
import {createRoot} from 'react-dom/client';
import * as THREE from 'three';
import {Dog} from '../sports-source/WorldPupArt.jsx';

/** SVG viewBox of the dog drawing, and its height on the pitch in metres. */
export const DOG_SIZE={w:220,h:290,height:1.55};
const cache=new Map();
// The drawing is rendered with the React already on the page (no server renderer in the bundle) into a detached node,
// then serialised as stand-alone SVG.
function dogMarkup(props){
  return new Promise((resolve,reject)=>{
    const host=document.createElement('div'),root=createRoot(host);let tries=0;
    root.render(React.createElement(Dog,props));
    const read=()=>{
      const svg=host.querySelector('svg');
      if(svg){const markup=new XMLSerializer().serializeToString(svg);root.unmount();resolve(markup);}
      else if(++tries<200)setTimeout(read,10);
      else{root.unmount();reject(new Error('The dog drawing could not be rendered.'));}
    };
    setTimeout(read,0);
  });
}

/**
 * Texture for one dog: country kit, look variant (0–7) and pose ('idle'|'kick'|'cheer'|'dive').
 * Resolves once the drawing has been rasterised (a texture keeps its first size in WebGL, so it is only made when ready).
 */
export function dogTexture(countryCode='TPE',variant=0,pose='idle'){
  const key=`${countryCode}:${variant}:${pose}`;
  if(cache.has(key))return cache.get(key);
  const promise=dogMarkup({countryCode,variant,pose}).then(markup=>new Promise((resolve,reject)=>{
    let svg=markup;
    if(!svg.includes('xmlns='))svg=svg.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
    svg=svg.replace('<svg',`<svg width="${DOG_SIZE.w*3}" height="${DOG_SIZE.h*3}"`); // fixed pixel size so it rasterises sharply
    const image=new Image();
    image.onload=()=>{
      const c=document.createElement('canvas');c.width=DOG_SIZE.w*3;c.height=DOG_SIZE.h*3;c.getContext('2d').drawImage(image,0,0,c.width,c.height);
      const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;resolve(texture);
    };
    image.onerror=reject;image.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }));
  cache.set(key,promise);return promise;
}

/** A dog cut-out standing on the ground (its origin is between the feet). */
export class DogSprite{
  constructor(scene,{countryCode='TPE',variant=0,pose='idle',height=DOG_SIZE.height}={}){
    const width=height*DOG_SIZE.w/DOG_SIZE.h,geometry=new THREE.PlaneGeometry(width,height);geometry.translate(0,height/2,0);
    this.material=new THREE.MeshBasicMaterial({transparent:true,alphaTest:.06,toneMapped:false,side:THREE.DoubleSide});this.material.visible=false; // shown once its drawing is ready
    this.mesh=new THREE.Mesh(geometry,this.material);this.mesh.renderOrder=3;scene.add(this.mesh);
    this.height=height;this.set({countryCode,variant,pose});
  }
  set({countryCode=this.countryCode,variant=this.variant,pose=this.pose}={}){
    if(countryCode===this.countryCode&&variant===this.variant&&pose===this.pose)return;
    Object.assign(this,{countryCode,variant,pose});const wanted=`${countryCode}:${variant}:${pose}`;this.wanted=wanted;
    dogTexture(countryCode,variant,pose).then(texture=>{if(this.wanted!==wanted)return;this.material.map=texture;this.material.visible=true;this.material.needsUpdate=true;}).catch(()=>{});
  }
  /** Turns the cut-out toward the camera around the vertical axis only, so it never leans back. */
  face(camera){const p=this.mesh.position;this.mesh.rotation.y=Math.atan2(camera.position.x-p.x,camera.position.z-p.z);}
}
