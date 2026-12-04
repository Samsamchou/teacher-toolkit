import {chromium,expect} from '@playwright/test';
import fs from 'node:fs/promises';
import {createMatch,transition as act,eligibleTeamIds,restoreMatch,rankTeams} from '../src/worldpup-model.mjs';
const base=process.env.WORLDPUP_TEST_URL||'http://127.0.0.1:5203';
const out=process.env.WORLDPUP_QA_DIR||'qa/world-pup-soccer-20261002/browser';
const KEY='classroom-club-worldpup-v1';
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000}});
const page=await context.newPage(),errors=[],checks=[];
page.on('pageerror',e=>errors.push(e.message));
await context.addInitScript(()=>{
  const Original=window.AudioContext||window.webkitAudioContext;window.__wpAudio=[];
  if(Original)window.AudioContext=class extends Original{constructor(...args){super(...args);window.__wpAudio.push(this);}};
});
const button=name=>page.getByRole('button',{name,exact:true});
const app=()=>page.locator('[data-game="worldpup"]');
const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
async function setRange(label,value){const input=page.getByLabel(label,{exact:true});await input.focus();await input.press(value>50?'End':'Home');for(let i=0;i<(value>50?100-value:value);i++)await input.press(value>50?'ArrowLeft':'ArrowRight');}
// The 3D pitch reveals power cards on the pitch and waits for OKAY; a 3D kick takes a few seconds to play.
const okay=async()=>{const b=page.getByRole('button',{name:'OKAY',exact:true});if(await b.count())await b.click({force:true,timeout:2000}).catch(()=>{});}; // force: the button pulses, so it is never 'stable'
const shotReady=()=>expect.poll(async()=>{await okay();return ['aim','result'].includes((await read())?.phase);},{timeout:30000}).toBe(true);
async function reduce(){await button('Game settings').click();await page.getByLabel('Reduce motion',{exact:true}).check();await button('Close dialog').click();}
async function finishTurn({reload=false,screenshot=false}={}){
  let s=await read();
  if(s.phase==='reveal'){
    if(reload){const saved=JSON.stringify(s);await page.reload();await expect(app()).toHaveAttribute('data-phase','reveal');expect(JSON.stringify(await read())).toBe(saved);}
    await button('Roll the dice').click();await shotReady();
  }
  s=await read();
  if(s.phase==='aim'){
    if(reload){const saved=JSON.stringify(s);await page.reload();await expect(app()).toHaveAttribute('data-phase','aim');expect(JSON.stringify(await read())).toBe(saved);}
    if(await button('LET’S KICK!').count())await button('LET’S KICK!').click();
    if(screenshot)await page.screenshot({path:`${out}/aim-desktop.png`});
    await page.getByRole('button',{name:'Shoot zone 1',exact:true}).click();
    if(reload){const saved=await read();if(saved.phase==='flying'){await page.reload();await expect.poll(async()=>(await read())?.phase,{timeout:30000}).toBe('result');expect((await read()).history.at(-1).zone).toBe(saved.active.shot.zone);}}
    await expect.poll(async()=>(await read())?.phase,{timeout:30000}).toBe('result');
  }
  s=await read();expect(restoreMatch(s)).toEqual(s);
  if(reload){const saved=JSON.stringify(s);await page.reload();await expect(app()).toHaveAttribute('data-phase','result');expect(JSON.stringify(await read())).toBe(saved);}
  const final=s.history.length===s.teams.length*s.rounds;
  await button(final?'SEE THE WINNER':'NEXT TEAM').click();
  await expect(app()).toHaveAttribute('data-phase',final?'finished':'choose-team');
}
async function playMatch(n,rounds){
  await page.getByLabel('Number of teams').selectOption(String(n));await page.getByLabel('Number of rounds').selectOption(String(rounds));
  await button('START MATCH').click();
  await expect(page.locator('.wp-enable-audio')).toHaveCount(0);
  for(let turn=0;turn<n*rounds;turn++){
    const s=await read(),ids=eligibleTeamIds(s),id=ids[(turn*3+1)%ids.length],team=s.teams.find(t=>t.id===id);
    await button(`Choose ${team.name}`).click();await expect(app()).toHaveAttribute('data-phase','reveal');
    if(turn===0&&n===2)await page.screenshot({path:`${out}/roll-desktop.png`});
    await finishTurn({reload:n===2&&turn<2,screenshot:n===2&&turn===0});
  }
  const s=await read();expect(s.history).toHaveLength(n*rounds);expect(rankTeams(s)[0].score).toBeGreaterThan(rankTeams(s)[1].score);
  await page.screenshot({path:`${out}/winner-${n}-teams.png`});
  checks.push(`${n} teams × ${rounds} rounds: teacher selection, one turn per team, complete winner`);
}
try{
  const start=Date.now();await page.goto(base+'/worldpup');await expect(app()).toHaveAttribute('data-phase','setup');
  const coldLoadMs=Date.now()-start;
  await expect(page.getByLabel('Number of rounds')).toHaveValue('6');
  await page.screenshot({path:`${out}/setup-desktop.png`});
  await button('Choose kit for Team 1').click();await expect(page.locator('.wp-country-grid button')).toHaveCount(51);
  await page.getByLabel('Search country').fill('Taiwan');await expect(page.locator('.wp-country-grid button')).toHaveCount(1);
  await button('Select Taiwan kit').click();await page.screenshot({path:`${out}/taiwan-kit.png`});await button('Close dialog').click();
  await expect.poll(()=>page.evaluate(()=>window.__wpAudio.some(a=>a.state==='running'))).toBe(true);
  checks.push('51 selectable kits, country search, Taiwan; first gesture unlocks actual browser AudioContext');
  await button('Game settings').click();
  await setRange('Stadium ambience volume',17);await setRange('Sound effects volume',63);
  await button('Mute stadium ambience').click();expect(await page.getByLabel('Stadium ambience volume').inputValue()).toBe('0');
  await button('Unmute stadium ambience').click();expect(await page.getByLabel('Stadium ambience volume').inputValue()).toBe('17');
  await page.getByLabel('Mute all audio setting',{exact:true}).check();await page.getByLabel('Mute all audio setting',{exact:true}).uncheck();
  await page.getByLabel('Reduce motion',{exact:true}).check();await button('Close dialog').click();
  await playMatch(2,6);await button('PLAY AGAIN').click();await playMatch(8,6);
  checks.push('Reload at reveal/aim/flight/result preserves the same decision and score; separate volume/mute controls');
  await button('PLAY AGAIN').click();await page.setViewportSize({width:820,height:768});
  await expect(page.getByLabel('Number of teams')).toHaveValue('8');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:`${out}/tablet-eight-team-setup.png`,fullPage:true});
  await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:`${out}/phone-setup.png`,fullPage:true});
  await page.setViewportSize({width:1440,height:1000});
  // Canonically generated fixtures exercise every illustrated card, without a production test switch.
  const fixtures=new Map();
  for(let seed=0;seed<300&&fixtures.size<5;seed++){
    let s=createMatch({teams:Array.from({length:4},(_,i)=>({id:`t${i}`,name:`Pups ${i+1}`,countryCode:i?'ARG':'TPE'})),rounds:6,seed});
    while(s.phase!=='finished'){
      s=act(s,{type:'CHOOSE_TEAM',teamId:eligibleTeamIds(s)[0]});
      if(s.active.cardId!=='normal'&&!fixtures.has(s.active.cardId))fixtures.set(s.active.cardId,s);
      s=act(s,{type:'REVEAL'});if(s.phase==='aim'){s=act(s,{type:'KICK',zone:1});s=act(s,{type:'FINISH_SHOT'});}s=act(s,{type:'NEXT'});
    }
  }
  expect(fixtures.size).toBe(5);
  for(const [card,s]of fixtures){
    await page.evaluate(([key,value])=>localStorage.setItem(key,JSON.stringify(value)),[KEY,s]);await page.reload();await expect(app()).toHaveAttribute('data-phase','reveal');
    await button('Roll the dice').click();await shotReady();
    await page.screenshot({path:`${out}/card-${card}.png`});await finishTurn();checks.push(`Real UI card flow: ${card}`);
  }
  expect(await page.evaluate(async()=>{await document.fonts.ready;return document.fonts.check('16px "Comic Relief"');})).toBe(true);
  await button('Back to game collection').click();await button('LEAVE').click();await expect(page).toHaveURL(base+'/');
  expect(await page.evaluate(()=>window.__wpAudio.every(a=>a.state==='closed'))).toBe(true);
  await page.screenshot({path:`${out}/home-entry.png`,fullPage:true});
  await expect(page.locator('body')).toContainText('World Pup Soccer');
  checks.push('Return to collection closes audio context; existing collection and World Pup entry render');
  const touch=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:false});const tablet=await touch.newPage();
  // A power card is revealed on the 3D pitch and waits for a tap on OKAY.
  const tabletReady=()=>expect.poll(async()=>{const b=tablet.getByRole('button',{name:'OKAY',exact:true});if(await b.count())await b.tap({force:true,timeout:2000}).catch(()=>{});return ['aim','result'].includes(await tablet.locator('[data-game="worldpup"]').getAttribute('data-phase'));},{timeout:30000}).toBe(true);
  await tablet.goto(base+'/worldpup');await tablet.getByLabel('Number of teams').selectOption('2');await tablet.getByLabel('Number of rounds').selectOption('2');
  await tablet.getByRole('button',{name:'START MATCH',exact:true}).tap();await tablet.getByRole('button',{name:'Choose Team 2',exact:true}).tap();
  await tablet.getByRole('button',{name:'Roll the dice',exact:true}).tap();await tabletReady();
  for(let tries=0;tries<3&&await tablet.locator('[data-game="worldpup"]').getAttribute('data-phase')==='result';tries++){
    await tablet.getByRole('button',{name:'NEXT TEAM',exact:true}).tap();const ready=tablet.locator('.wp-turn-team:not(:disabled)').first();await ready.tap();await tablet.getByRole('button',{name:'Roll the dice',exact:true}).tap();await tabletReady();
  }
  if(await tablet.getByRole('button',{name:'LET’S KICK!',exact:true}).count())await tablet.getByRole('button',{name:'LET’S KICK!',exact:true}).tap();
  await tablet.getByRole('button',{name:'Shoot zone 2',exact:true}).tap();await expect(tablet.locator('[data-game="worldpup"]')).toHaveAttribute('data-phase','result',{timeout:30000});
  await tablet.screenshot({path:`${out}/tablet-touch-result.png`});await touch.close();checks.push('1024px touch context: setup, teacher selection, dice and shot');
  const blocked=await browser.newContext();await blocked.addInitScript(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key.startsWith('classroom-club-worldpup'))throw new DOMException('Quota','QuotaExceededError');return set.call(this,key,value);};});
  const noStore=await blocked.newPage();await noStore.goto(base+'/worldpup');await expect(noStore.getByRole('alert')).toContainText('尚未儲存');await noStore.getByRole('button',{name:'START MATCH',exact:true}).click();await expect(noStore.getByRole('button',{name:'Download backup',exact:true})).toBeVisible();await blocked.close();checks.push('Storage failure is visible and offers a result backup');
  expect(errors).toEqual([]);
  await fs.writeFile(`${out}/report.json`,JSON.stringify({passed:true,date:new Date().toISOString(),coldLoadMs,checks,errors,limitations:['Synthetic browser touch is not a physical classroom device test.','Audio context/lifecycle checked; teacher listening remains pending.']},null,2));
  console.log(JSON.stringify({passed:true,coldLoadMs,checks,errors},null,2));
}catch(error){await page.screenshot({path:`${out}/failure.png`,fullPage:true});await fs.writeFile(`${out}/failure.txt`,String(error)+'\n'+await page.locator('body').innerText());throw error;}finally{await browser.close();}
