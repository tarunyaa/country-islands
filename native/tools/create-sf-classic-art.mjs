import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';

// Composition of the actual native Early exports. No screenshot textures and no
// new character style: the original paths/gradients remain SVG display symbols.
const base = new URL('../', import.meta.url);
const out = new URL('public/assets/islands/san-francisco/', base);
await mkdir(out, { recursive: true });
const inputFiles = { city:'public/assets/city2/background.svg', sky:'public/assets/city2/backdrop.svg' };
const sources = {}, hashes = {};
for (const [id,file] of Object.entries(inputFiles)) {
  const source = await readFile(new URL(file,base),'utf8');
  hashes[file]=createHash('sha256').update(source).digest('hex');
  const body=source.replace(/^[\s\S]*?<svg\b[^>]*>/,'').replace(/<\/svg>\s*$/,'')
    .replace(/\bid="([^"]+)"/g,(_,key)=>`id="${id}_${key}"`)
    .replace(/(href=")#([^"]+)/g,(_,pre,key)=>`${pre}#${id}_${key}`)
    .replace(/url\(#([^\)]+)\)/g,(_,key)=>`url(#${id}_${key})`);
  sources[id]=`<g id="classic-${id}">${body}</g>`;
}
const R=(x,y,w,h,f,more='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${more}/>`;
const P=(d,f='none',more='')=>`<path d="${d}" fill="${f}" ${more}/>`;
const L=(x,y,a,b,c='#888888',w=1)=>P(`M${x} ${y}L${a} ${b}`,'none',`stroke="${c}" stroke-width="${w}"`);
const E=(x,y,rx,ry,f,more='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${more}/>`;
const C=(x,y,r,f,more='')=>E(x,y,r,r,f,more);
const T=(x,y,s,size=20,c='#ffffff',more='')=>`<text x="${x}" y="${y}" font-family="Arial Rounded MT Bold,Trebuchet MS,Arial,sans-serif" font-size="${size}" font-weight="bold" fill="${c}" ${more}>${s}</text>`;
const G=(s,t='',more='')=>`<g transform="${t}" ${more}>${s}</g>`;
const crop=(id,x,y,w,h,sx,sy,sw,sh)=>`<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${sx} ${sy} ${sw} ${sh}" preserveAspectRatio="none" overflow="hidden"><use xlink:href="#classic-${id}"/></svg>`;
const defs=`<linearGradient id="concrete" x2="1" y2="1"><stop stop-color="#e0e0e0"/><stop offset=".55" stop-color="#cccccc"/><stop offset="1" stop-color="#9b9b9b"/></linearGradient><linearGradient id="recess" x2="1"><stop stop-color="#5c5c5c"/><stop offset=".45" stop-color="#888888"/><stop offset="1" stop-color="#b0b0b0"/></linearGradient><linearGradient id="glass" x2=".1" y2="1"><stop stop-color="#d6eef0"/><stop offset="1" stop-color="#f4fbfb"/></linearGradient><linearGradient id="metal" x2="0" y2="1"><stop stop-color="#f2f2f2"/><stop offset=".45" stop-color="#a7a7a7"/><stop offset="1" stop-color="#dedede"/></linearGradient><linearGradient id="wood" x2="0" y2="1"><stop stop-color="#b58b61"/><stop offset="1" stop-color="#80603f"/></linearGradient>`;
function doc(body,needed=['city','sky']) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:ffdec="https://www.free-decompiler.com/flash" width="1280" height="640" viewBox="0 0 1280 640"><defs>${defs}${needed.map(n=>sources[n]).join('')}</defs>${body}</svg>`;
}
const sourceSky=()=>crop('sky',0,0,1280,640,0,0,2800,1320);
const sourceStreet=()=>R(0,560,1280,80,'#eeeeee')
  +crop('city',0,560,1280,80,0,1255.6,3150,64.4)
  // The original street contains portal/manhole artwork. It is not a route in
  // this landing-street review, so retain only its pavement material here.
  +R(277,560,55,32,'#eeeeee')+R(729,560,67,34,'#eeeeee')
  +L(740,560,740,594,'#e1e1e1')+L(782,560,782,594,'#e1e1e1');
function arch(x,y,w,h,door=false) {
  return P(`M${x} ${y+h}V${y+24}Q${x+w*.5} ${y-11} ${x+w} ${y+24}V${y+h}Z`,'url(#recess)','stroke="#888888" stroke-width="2"')
    +P(`M${x+5} ${y+h}V${y+25}Q${x+w*.5} ${y} ${x+w-5} ${y+25}V${y+h}Z`,door?'#fbfbf3':'url(#glass)','stroke="#bababa" stroke-width="1"')
    +(door?C(x+w-13,y+h*.7,3,'#cca97c','stroke="#888888" stroke-width="1"'):L(x+w/2,y+15,x+w/2,y+h,'#bbbbbb',2));
}
function routeSign(x,y,label,dir=1){
  return R(x-3,y+25,7,47,'#7a441d')+P(`M${x-51} ${y}L${x+49} ${y-3}L${x+53} ${y+36}L${x-52} ${y+38}Z`,'#9e6235','stroke="#7a441d" stroke-width="2"')
   +T(x,y+15,label,11,'#ffffff','text-anchor="middle"')+P(dir>0?`M${x-12} ${y+26}h24m-7-5 7 5-7 5`:`M${x+12} ${y+26}h-24m7-5-7 5 7 5`,'none','stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"');
}
function planted(x,y,s=1){
  // Actual City2 grass sprite. Its source origin is centered; local bounds are
  // -212.2..212.25 by -115.95..116. Align its lower bound with the walk surface.
  const scale=.2356*s;
  return `<use xlink:href="#city_p0_sprite0" transform="translate(${x+50*s} ${y-116*scale}) scale(${scale})"/>`;
}
function sourceDoor(x,y,w=70,h=125){return crop('city',x-w/2,y-h,w,h,356,1090,160,165);}
let waterfront=sourceSky();
waterfront+=P('M0 438Q235 414 440 430T840 429T1280 424V560H0Z','#52b5e9');
for(let x=0;x<1280;x+=95)waterfront+=P(`M${x} ${459+(x%3)*16}h40`,'none','stroke="#8bd1f9" stroke-width="2"');
// Real City2 curved Museum facade used as a small waterfront kiosk, including
// the same dimensional highlights and glass; replace its institution sign.
waterfront+=crop('city',18,315,204,245,180,795,510,465);
waterfront+=R(26,413,181,75,'#babab0')+T(118,447,'FERRY',29,'#ffffff','text-anchor="middle" stroke="#9b9b9b" stroke-width=".7"')+T(118,473,'TICKETS',16,'#ffffff','text-anchor="middle"');
waterfront+=P('M252 560V392L320 354H794L839 392V560Z','url(#concrete)','stroke="#888888" stroke-width="2"');
waterfront+=P('M238 394L313 342H789L854 390L841 405H250Z','#979b98','stroke="#666666" stroke-width="1.5"');
waterfront+=R(270,407,550,13,'#e0e0e0')+L(270,423,820,423,'#9b9b9b',1);
for(let x=280;x<800;x+=70)waterfront+=arch(x,445,45,115,x===490);
waterfront+=R(407,176,111,219,'url(#concrete)','stroke="#888888" stroke-width="2"')+P('M407 176L417 167H509L518 176V189H407Z','#e0e0e0','stroke="#888888" stroke-width="1"');
waterfront+=R(400,385,126,18,'#b0b0b0')+R(416,184,10,196,'#e8e8e8')+R(499,184,10,196,'#999999');
waterfront+=P('M390 175L410 142L421 118H504L514 142L534 175Z','#d9d5b3','stroke="#888888" stroke-width="2"');
waterfront+=P('M405 142L462 87L520 142Z','#ff9900','stroke="#996600" stroke-width="1.5"')+P('M462 87L490 140H520Z','#ffffff');
waterfront+=L(462,88,462,67,'#777777',2)+P('M463 68l30 6-30 10Z','#f6db8b','stroke="#a38231" stroke-width="1"');
waterfront+=C(462,259,39,'#b0b0a4','stroke="#888888" stroke-width="2"')+C(462,259,34,'#fffde8','stroke="#666666" stroke-width="1"');
for(let i=0;i<12;i++){const a=i*Math.PI/6;waterfront+=L(462+Math.sin(a)*27,259-Math.cos(a)*27,462+Math.sin(a)*31,259-Math.cos(a)*31,'#333333',1);}
waterfront+=P('M462 237V259L480 268','none','stroke="#333333" stroke-width="2.5" stroke-linecap="round"')+C(462,259,3,'#333333');
waterfront+=T(545,436,'FERRY BUILDING',18,'#666666','text-anchor="middle" letter-spacing="1"');
waterfront+=crop('city',908,402,190,158,2140,925,530,330);
waterfront+=R(915,402,177,38,'#2368bd')+T(1004,430,'GOLDEN GATE',20,'#fff360','text-anchor="middle" stroke="#89683b" stroke-width=".5"');
waterfront+=planted(804,560)+planted(1135,560,.8)+sourceStreet()+routeSign(100,482,'THE MISSION',-1)+routeSign(1200,482,'PIER 33');

const rooms={waterfront:doc(waterfront)};
const only=process.argv[2];
for(const [name,art] of Object.entries(rooms))if(!only||name===only)await writeFile(new URL(`${name}.svg`,out),art);
await writeFile(new URL('source-provenance.json',out),JSON.stringify({created:'2026-11-27',scope:'One San Francisco landing street and world-map thumbnail for visual review; no other SF rooms are approved in this asset pass.',method:'Native SVG display-list composition using preserved Early Poptropica vector paths and newly drawn landmark paths in the same palette; no SWF runtime.',inputs:hashes,reusedSourceArt:{waterfront:['City2 backdrop cloud/sky/hill display list','City2 museum curved facade and arcade window/light facade, cropped with original signs covered','City2 pavement display list with unused portal/manhole markings covered','City2 grass symbol p0_sprite0, original path registration retained'],mapIsland:'See map-island-provenance.json for the map thumbnail source and composition.'},newArt:['Ferry Building facade, clock tower, clock face, roof and flag','Sign lettering and directional sign paths'],palette:{sky:'#139ffe',farBlue:'#0285db',deepBlue:'#0375c0',concrete:['#e0e0e0','#cccccc','#bababa','#9b9b9b'],materialOutlines:['#888888','#666666','#7a441d']},dimensions:[1280,640],floorY:560,rights:'Contains derived original Poptropica artwork from the preserved local source library. No independent reuse license is asserted; this is the user-authorized private prototype.',notes:['Blimp and NPCs are separate native assets.','Prior thick-outline illustration set is not used.','The landmark paths are new drawings, not recovered original San Francisco art.','Visual review is required; no claim of completed gameplay or full classic fidelity is made.']},null,2)+'\n');
console.log(`Created ${Object.keys(rooms).filter(n=>!only||n===only).join(', ')} in public/assets/islands/san-francisco/.`);
