import Phaser from 'phaser';
import './styles.css';
import { ASSET_TEXTURES, drawScenery, Traveler } from './game/art';
import { SCENES } from './content/sanFrancisco';
import { createNewSave, loadSave, persistSave, reduceProgress, getObjective, getDialogue, SAVE_KEY } from './state/progress';
import type { Dialogue, Interactable, ItemId, ProgressEvent, SaveData, SceneDefinition, SceneId } from './game/types';

const el = <T extends HTMLElement = HTMLElement>(id:string) => document.getElementById(id) as T;
let save = loadSave();
let activeDialogue: Dialogue | undefined;
let dialogueAnchor: { x:number; y:number } | undefined;
let selectedItem: ItemId | undefined;
let costumizerMode = false;
let toastTimer: ReturnType<typeof setTimeout>;
let soundEnabled = false;
let audio: AudioContext | undefined;
let touchDirection = 0;
let touchJump = false;
let hasSave = false;
try { hasSave = !!localStorage.getItem(SAVE_KEY); } catch { /* Guest play still works. */ }
// The classic title screen is also the entry point for returning players.
const MODALS = ['journal-modal','map-modal','complete-modal','inventory-modal','item-modal'];

const ITEM_NAMES: Record<ItemId,string> = { spool:'Copper-wire spool', fuse:'Spare fuse', postcard:'San Francisco postcard' };
const ITEM_ART: Record<ItemId,string> = {
  spool:'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M15 12h18v24H15z" fill="#c27951" stroke="#274658" stroke-width="2"/><path d="M11 11h26v6H11zm0 22h26v6H11z" fill="#e9b77e" stroke="#274658" stroke-width="2"/><path d="M15 20h18m-18 5h18m-18 5h18" stroke="#f3cb91" stroke-width="2"/></svg>',
  fuse:'<svg viewBox="0 0 48 48" aria-hidden="true"><g transform="rotate(30 24 24)"><rect x="17" y="9" width="14" height="30" rx="3" fill="#bcded9" stroke="#274658" stroke-width="2"/><path d="M17 9h14v7H17zm0 23h14v7H17z" fill="#d5aa5e" stroke="#274658" stroke-width="2"/><path d="M24 16l-3 5 6 6-3 5" fill="none" stroke="#d47e55" stroke-width="2"/></g></svg>',
  postcard:'<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="10" width="38" height="28" rx="2" fill="#a9d3d7" stroke="#274658" stroke-width="2"/><path d="M9 31h30M14 18v17m20-17v17M14 21q10 11 20 0" fill="none" stroke="#d86f51" stroke-width="2"/><circle cx="12" cy="16" r="3" fill="#ffdf91"/></svg>'
};

let saveWarningShown=false;
function saveProgress(data:SaveData){const success=persistSave(data);const status=el('save-status');status.classList.toggle('unsaved',!success);status.innerHTML=success?'<span></span>Progress saved on this device':'<span></span>Playing without saving';if(!success&&!saveWarningShown){saveWarningShown=true;toast('Browser storage is unavailable. You can play, but progress will not survive a reload.');}}
function writeSave(data:SaveData){const ok=persistSave(data);const status=el('save-status');status.classList.toggle('unsaved',!ok);status.innerHTML=ok?'<span></span>Progress saved on this device':'<span></span>Saving unavailable · progress lasts for this visit';}
function toast(message:string) {
  clearTimeout(toastTimer); el('toast').textContent = message; el('toast').classList.add('show');
  toastTimer = setTimeout(()=>el('toast').classList.remove('show'),3600);
}
function chime(kind:'pick'|'complete'='pick') {
  if (!soundEnabled) return;
  try {
    audio ??= new AudioContext(); void audio.resume();
    const notes = kind==='complete'?[523,659,784,1046]:[587,784];
    notes.forEach((frequency,index)=>{const osc=audio!.createOscillator();const gain=audio!.createGain();osc.type='sine';osc.frequency.value=frequency;gain.gain.setValueAtTime(.0001,audio!.currentTime+index*.12);gain.gain.exponentialRampToValueAtTime(.09,audio!.currentTime+index*.12+.02);gain.gain.exponentialRampToValueAtTime(.0001,audio!.currentTime+index*.12+.35);osc.connect(gain);gain.connect(audio!.destination);osc.start(audio!.currentTime+index*.12);osc.stop(audio!.currentTime+index*.12+.4);});
  } catch { toast('Your browser could not enable sound. You can keep exploring.'); }
}
function overlayOpen() { return ['intro',...MODALS,'dialogue'].some(id=>!el(id).classList.contains('hidden')); }
function syncPause() { world?.setPaused(overlayOpen()); }
function openModal(id:string) { el('game-menu').classList.add('hidden');el('menu-btn').setAttribute('aria-expanded','false');closeDialogue(); MODALS.forEach(other=>el(other).classList.add('hidden')); el(id).classList.remove('hidden');el('game-menu')?.classList.add('hidden');el('menu-btn')?.setAttribute('aria-expanded','false'); syncPause(); el(id).querySelector<HTMLButtonElement>('button')?.focus(); }
function closeModals() { MODALS.forEach(id=>el(id).classList.add('hidden')); syncPause(); }
function closeDialogue() { activeDialogue=undefined;dialogueAnchor=undefined;el('dialogue').classList.add('hidden');syncPause(); }
function showDialogue(dialogue:Dialogue, anchor?:{x:number;y:number}) {
  dialogueAnchor=anchor ?? (world.player ? {x:world.player.x,y:world.player.y-90}:undefined);
  activeDialogue=dialogue;el('speaker').textContent=dialogue.speaker;el('dialogue-text').textContent=dialogue.text;
  el('dialogue-action').classList.toggle('hidden',!dialogue.action);
  if(dialogue.action) el('dialogue-action').textContent=dialogue.action.label;
  el('dialogue').classList.remove('hidden');syncPause();positionDialogue();
}
function updateUI() {
  el('objective').textContent=getObjective(save);  el('game').dataset.stage=save.stage;
  const slots=el('inventory-slots');slots.replaceChildren();
  el('inventory-empty')?.classList.toggle('hidden',save.inventory.length>0);
  for(const item of save.inventory) {
    const button=document.createElement('button');button.className='item-slot has-item';button.setAttribute('aria-label',ITEM_NAMES[item]);
    button.innerHTML=`<span class="card-island">SAN FRANCISCO</span>${ITEM_ART[item]}<span class="item-name">${ITEM_NAMES[item]}</span><span class="card-inspect">EXAMINE</span>`;
    button.onclick=()=>showItem(item);slots.append(button);
  }
  const stages=['find-spool','return-spool','repair-radio','complete'];const current=stages.indexOf(save.stage);
  el('quest-steps').innerHTML=['Find Dev’s missing spool','Trade the spool for a spare fuse','Repair the rooftop radio'].map((text,i)=>`<li class="${current>i?'done':current===i?'current':''}">${text}</li>`).join('');
}
function positionDialogue() {
  if(!dialogueAnchor || !world.cameras?.main)return;
  const camera=world.cameras.main, bubble=el('dialogue');
  const pointX=(dialogueAnchor.x-camera.worldView.x)*camera.zoom;
  const pointY=(dialogueAnchor.y-camera.worldView.y)*camera.zoom;
  const width=Math.min(355,window.innerWidth-30), left=Phaser.Math.Clamp(pointX-width/2,15,window.innerWidth-width-15);
  bubble.style.width=`${width}px`;bubble.style.left=`${left}px`;
  bubble.style.top=`${Math.max(90,pointY-bubble.offsetHeight-20)}px`;
  bubble.style.setProperty('--tail-x',`${Phaser.Math.Clamp(pointX-left,25,width-25)}px`);
}
function showItem(item:ItemId) {
  selectedItem=item;el('item-title').textContent=ITEM_NAMES[item];el('item-art').innerHTML=ITEM_ART[item];
  el('item-description').textContent={spool:'A spool of copper wire. Dev dropped it while fixing his kite.',fuse:'A fresh fuse for the broken rooftop radio.',postcard:'A souvenir from the neighborhood you brought back on the air.'}[item];
  el('item-use').textContent=item==='postcard'?'VIEW REWARD':'USE';openModal('item-modal');
}
function useItem() {
  if(!selectedItem)return;
  const item=selectedItem;closeModals();
  if(item==='postcard'){openModal('complete-modal');return;}
  const id=item==='spool'?'dev':'radio';
  const actor=world.definition.interactables.find(a=>a.id===id);
  if(actor && Math.abs(actor.x-world.player.x)<140 && Math.abs(actor.y-world.player.y-40)<90){
    applyEvent(item==='spool'?'trade':'repair');
  } else showDialogue({speaker:'YOU',text:item==='spool'?'I should bring this wire back to Dev.':'This should fit the radio on the rooftops.'});
}
function applyEvent(event:ProgressEvent) {
  const next=reduceProgress(save,event);if(next===save)return;save=next;saveProgress(save);closeDialogue();updateUI();world?.refreshInteractables();chime(event==='repair'?'complete':'pick');
  if(event==='collect'){toast('ITEM RECEIVED: Copper-wire spool');showItem('spool');}
  if(event==='trade'){toast('ITEM RECEIVED: Spare fuse');showItem('fuse');}
  if(event==='repair'){world?.celebrate();setTimeout(()=>{if(save.stage==='complete')openModal('complete-modal');},550);}
}

class AdventureScene extends Phaser.Scene {
  definition!:SceneDefinition;
  player!:Phaser.GameObjects.Rectangle;
  body!:Phaser.Physics.Arcade.Body;
  traveler!:Traveler;
  cursors!:Phaser.Types.Input.Keyboard.CursorKeys;
  keys!:Record<string,Phaser.Input.Keyboard.Key>;
  actors:Phaser.GameObjects.GameObject[]=[];
  pending?:{id:string;x:number;y:number;exit?:boolean};
  pointerTarget?:number;
  pointerJump=false;
  pointerHeld=false;
  pauseRequested=false;
  lastSave=0;
  transitioning=false;
  cursorDirection='';
  tooltip!:Phaser.GameObjects.Text;
  constructor(){super('adventure');}
  preload(){for(const [key,url] of Object.entries(ASSET_TEXTURES))this.load.image(key,url);}
  create(){
    this.transitioning=false;
    this.definition=SCENES[save.scene];
    this.physics.world.setBounds(0,-100,this.definition.width,900);
    drawScenery(this,this.definition);
    const platforms=this.physics.add.staticGroup();
    const addPlatform=(x:number,y:number,w:number,h:number)=>{const rect=this.add.rectangle(x+w/2,y+h/2,w,h,0,0);this.physics.add.existing(rect,true);platforms.add(rect);};
    addPlatform(0,this.definition.groundY,this.definition.width,100);
    for(const p of this.definition.platforms)if(p.kind!=='ground')addPlatform(p.x,p.y,p.width,p.height);
    const spawnX=Phaser.Math.Clamp(save.x,35,this.definition.width-35);
    const lowPlatform=this.definition.platforms.filter(p=>spawnX+14>p.x&&spawnX-14<p.x+p.width&&p.y<this.definition.groundY&&p.y+p.height>this.definition.groundY-80).sort((a,b)=>a.y-b.y)[0];
    const spawnFeet=lowPlatform?.y??this.definition.groundY;
    this.player=this.add.rectangle(spawnX,spawnFeet-41,28,80,0,0);
    this.physics.add.existing(this.player);this.body=this.player.body as Phaser.Physics.Arcade.Body;this.body.setCollideWorldBounds(true);this.body.setMaxVelocity(350,1000);
    this.physics.add.collider(this.player,platforms);
    this.traveler=new Traveler(this,this.player.x,this.player.y+40,save.outfit);
    this.cameras.main.setBounds(0,0,this.definition.width,720);this.cameras.main.startFollow(this.player,true,.09,.09,0,0);const resizeCamera=()=>{const {width,height}=this.scale;this.cameras.main.setZoom(height/720);this.cameras.main.setDeadzone(Math.min(200,width*.2),height);};resizeCamera();this.scale.on('resize',resizeCamera);this.events.once('shutdown',()=>this.scale.off('resize',resizeCamera));this.cameras.main.fadeIn(180,0,0,0);
    this.cursors=this.input.keyboard!.createCursorKeys();this.keys=this.input.keyboard!.addKeys('A,D,W,E,SPACE') as Record<string,Phaser.Input.Keyboard.Key>;
    this.input.keyboard!.on('keydown', (event:KeyboardEvent)=>{if(this.pauseRequested||event.repeat||(event.target instanceof HTMLElement&&event.target.closest('button,a,input,textarea,select')))return;if(['Space','KeyW','ArrowUp'].includes(event.code))this.pointerJump=true;if(event.code==='KeyE')this.interactNearest();});
    this.input.on('pointerdown',(pointer:Phaser.Input.Pointer)=>{if(this.pauseRequested)return;this.pending=undefined;this.pointerHeld=true;this.pointerTarget=pointer.worldX;if(pointer.worldY<this.player.y-50)this.pointerJump=true;});
    this.input.on('pointerup',()=>{this.pointerHeld=false;this.pointerTarget=undefined;});
    this.input.on('gameout',()=>{this.pointerHeld=false;this.pointerTarget=undefined;});
    this.input.setDefaultCursor('url(/assets/legacy/cursor-arrow.svg) 0 0, auto');
    this.tooltip=this.add.text(0,0,'',{fontFamily:'ClassicComic, Arial, sans-serif',fontSize:'12px',color:'#fffdf3',backgroundColor:'#183b50',padding:{x:12,y:8},align:'center'}).setOrigin(.5,1).setDepth(50).setVisible(false);
    this.refreshInteractables();
    el('location-title').textContent=this.definition.title;el('location-subtitle').textContent=this.definition.subtitle;el('game').dataset.scene=this.definition.id;
    this.setPaused(overlayOpen());
    el('loading-screen')?.classList.add('hidden');
    el('continue-btn')?.toggleAttribute('disabled',!hasSave);
  }
  refreshInteractables(){
    this.actors.forEach(actor=>actor.destroy());this.actors=[];
    for(const actor of this.definition.interactables){
      if(actor.id==='spool'&&save.stage!=='find-spool')continue;
      if(actor.kind==='npc'){
        const npc=new Traveler(this,actor.x,actor.y,actor.id==='dev'?'coral':'violet');this.actors.push(npc);
        npc.setMotion(actor.id==='dev'?-1:1,0,0);
      } else if(actor.kind==='item'){
        const g=this.add.graphics().setDepth(18);g.fillStyle(0xeec486);g.lineStyle(2,0x26485b);g.fillRoundedRect(actor.x-15,actor.y-37,30,7,2);g.strokeRoundedRect(actor.x-15,actor.y-37,30,7,2);g.fillRoundedRect(actor.x-15,actor.y-13,30,7,2);g.strokeRoundedRect(actor.x-15,actor.y-13,30,7,2);g.fillStyle(0xbf7854);g.fillRect(actor.x-10,actor.y-30,20,17);for(let y=actor.y-27;y<actor.y-12;y+=4){g.lineStyle(2,0xf0bf7b);g.lineBetween(actor.x-9,y,actor.x+9,y);}this.actors.push(g);
        const sparkle=this.add.text(actor.x,actor.y-64,'✦',{fontSize:'23px',color:'#b97c35'}).setOrigin(.5).setDepth(19);this.actors.push(sparkle);this.tweens.add({targets:sparkle,alpha:.35,y:sparkle.y-5,duration:800,yoyo:true,repeat:-1});
      } else { this.drawRadio(actor); }
      const zone=this.add.zone(actor.x,actor.y-55,110,140).setDepth(30).setInteractive({cursor:"url(/assets/legacy/cursor-hand.svg) 9 3, pointer"});
      zone.on('pointerdown',(_p:Phaser.Input.Pointer,_x:number,_y:number,event:Phaser.Types.Input.EventData)=>{event.stopPropagation();if(this.pauseRequested)return;if(costumizerMode&&actor.kind==='npc'){save={...save,outfit:actor.id==='dev'?'coral':'violet'};this.traveler.setOutfit(save.outfit);saveProgress(save);costumizerMode=false;toast('Shirt copied!');return;}this.queue(actor.id,actor.x,actor.y);});
      zone.on('pointerover',()=>{this.tooltip.setPosition(actor.x,actor.y-170).setText(actor.label).setVisible(true);});zone.on('pointerout',()=>this.tooltip.setVisible(false));this.actors.push(zone);
    }
    for(const exit of this.definition.exits){
      const sign=this.add.container(exit.x,exit.y-128).setDepth(25);const g=this.add.graphics();
      g.fillStyle(0xffdf47);g.lineStyle(2,0x30383b);g.beginPath();g.moveTo(-10,-29);g.lineTo(10,-29);g.lineTo(10,-9);g.lineTo(22,-9);g.lineTo(0,12);g.lineTo(-22,-9);g.lineTo(-10,-9);g.closePath();g.fillPath();g.strokePath();sign.add(g);
      sign.add(this.add.text(0,-42,exit.label.toUpperCase(),{fontFamily:'ClassicComic, Arial, sans-serif',fontSize:'12px',fontStyle:'bold',color:'#ffffff',stroke:'#30383b',strokeThickness:3,align:'center'}).setOrigin(.5));
      const zone=this.add.zone(exit.x,exit.y-50,135,125).setDepth(35).setInteractive({cursor:"url(/assets/legacy/cursor-hand.svg) 9 3, pointer"});zone.on('pointerdown',(_p:Phaser.Input.Pointer,_x:number,_y:number,event:Phaser.Types.Input.EventData)=>{event.stopPropagation();if(!this.pauseRequested)this.queue(exit.id,exit.x,exit.y,true);});this.actors.push(sign,zone);
    }
  }
  drawRadio(actor:Interactable){
    const g=this.add.graphics().setDepth(18);g.lineStyle(5,0x28495b);g.lineBetween(actor.x+9,actor.y-90,actor.x+9,actor.y-211);g.lineStyle(3,0x28495b);g.lineBetween(actor.x-35,actor.y-184,actor.x+51,actor.y-184);g.lineBetween(actor.x-23,actor.y-201,actor.x+41,actor.y-201);
    g.fillStyle(0xb9956e);g.fillRoundedRect(actor.x-49,actor.y-70,98,62,8);g.lineStyle(3,0x2a4857);g.strokeRoundedRect(actor.x-49,actor.y-70,98,62,8);g.fillStyle(0x42646a);g.fillCircle(actor.x-16,actor.y-40,20);g.lineStyle(1,0x91aca0);for(let d=-12;d<=12;d+=6)g.lineBetween(actor.x-31,actor.y-40+d,actor.x-1,actor.y-40+d);g.fillStyle(save.stage==='complete'?0xa1c37f:0xddd0a1);g.fillRoundedRect(actor.x+14,actor.y-61,26,13,2);g.fillStyle(0xd97753);g.fillCircle(actor.x+27,actor.y-28,8);this.actors.push(g);
    if(save.stage==='complete'){const notes=this.add.text(actor.x+60,actor.y-130,'♫',{fontSize:'43px',color:'#287b78'}).setDepth(20);this.actors.push(notes);this.tweens.add({targets:notes,y:notes.y-20,alpha:.3,duration:1600,yoyo:true,repeat:-1});}
  }
  queue(id:string,x:number,y:number,exit=false){this.pointerHeld=false;this.pointerTarget=undefined;this.pending={id,x,y,exit};this.tooltip.setVisible(false);}
  interact(id:string){
    const exit=this.definition.exits.find(x=>x.id===id);if(exit){this.go(exit.target,exit.spawnX);return;}
    const actor=this.definition.interactables.find(a=>a.id===id);showDialogue(getDialogue(save,id),actor?{x:actor.x,y:actor.y-115}:undefined);
  }
  go(id:SceneId,x:number){this.transitioning=true;this.pending=undefined;this.pointerTarget=undefined;save={...save,scene:id,x};saveProgress(save);closeDialogue();this.scene.restart();}
  setPaused(paused:boolean){this.pauseRequested=paused;if(paused){this.pointerHeld=false;this.pointerTarget=undefined;this.pointerJump=false;this.pending=undefined;}if(paused){this.pointerHeld=false;this.pointerTarget=undefined;this.pending=undefined;this.pointerJump=false;}const keyboard=this.input.keyboard;if(keyboard){keyboard.resetKeys();keyboard.disableGlobalCapture();}if(!this.body)return;if(paused){this.body.setVelocityX(0);this.physics.world.pause();}else this.physics.world.resume();}
  interactNearest(){const candidates=[...this.definition.interactables.filter(a=>a.id!=='spool'||save.stage==='find-spool'),...this.definition.exits];const close=candidates.filter(a=>Math.abs(a.x-this.player.x)<110&&Math.abs(a.y-(this.player.y+40))<85).sort((a,b)=>Math.abs(a.x-this.player.x)-Math.abs(b.x-this.player.x))[0];if(close)this.interact(close.id);else toast('Walk closer to a person, object, or doorway.');}
  jump(){if(this.body.blocked.down||this.body.touching.down){this.body.setVelocityY(-650);}}
  celebrate(){this.pending=undefined;this.body.setVelocityX(0);for(let i=0;i<35;i++){const p=this.add.rectangle(this.player.x+Phaser.Math.Between(-220,220),100-Phaser.Math.Between(0,170),5,10,[0xe8835e,0xf5cd71,0x4a9c93,0x9e85aa][i%4]).setDepth(60);this.tweens.add({targets:p,y:650,x:p.x+Phaser.Math.Between(-100,100),angle:Phaser.Math.Between(-200,200),alpha:0,duration:Phaser.Math.Between(1700,3000),onComplete:()=>p.destroy()});}}
  update(time:number){
    if(!this.body||this.transitioning)return;
    this.traveler.setPosition(this.player.x,this.player.y+40);this.traveler.setMotion(this.pauseRequested?0:this.body.velocity.x,this.body.velocity.y,time);
    positionDialogue();
    if(this.pauseRequested)return;
    if(this.pointerHeld&&!this.pending)this.pointerTarget=this.input.activePointer.worldX;
    let direction=0;const left=this.cursors.left.isDown||this.keys.A.isDown;const right=this.cursors.right.isDown||this.keys.D.isDown;
    if(left||right||touchDirection){direction=left?-1:right?1:touchDirection;this.pending=undefined;this.pointerTarget=undefined;}
    else if(this.pending){const distance=this.pending.x-this.player.x;const height=Math.abs(this.pending.y-(this.player.y+40));if(Math.abs(distance)>72){direction=Math.sign(distance);}else if(height<75){const id=this.pending.id;this.pending=undefined;this.interact(id);return;}else if(this.pending.y>this.player.y+115&&Math.abs(distance)>12){direction=Math.sign(distance);}else if(this.body.blocked.down||this.body.touching.down){toast('Jump up to the ledge to reach it.');this.pending=undefined;}}
    else if(this.pointerTarget!==undefined){const delta=this.pointerTarget-this.player.x;if(Math.abs(delta)>18)direction=Math.sign(delta)*Phaser.Math.Clamp(Math.abs(delta)/180,.3,1);else this.pointerTarget=undefined;}
    this.body.setAccelerationX(0);this.body.setVelocityX(direction*290);
    if(this.pointerJump||touchJump||Phaser.Input.Keyboard.JustDown(this.keys.SPACE)||Phaser.Input.Keyboard.JustDown(this.cursors.up)||Phaser.Input.Keyboard.JustDown(this.keys.W)){this.jump();this.pointerJump=false;touchJump=false;}

    if(this.player.y>730){this.body.reset(this.definition.spawnX,this.definition.groundY-41);toast('Back on your feet. Try that jump again.');}
    if(time-this.lastSave>1500&&(this.body.blocked.down||this.body.touching.down)){save={...save,x:Math.round(this.player.x)};saveProgress(save);this.lastSave=time;}
    el('game').dataset.x=String(Math.round(this.player.x));el('game').dataset.y=String(Math.round(this.player.y+40));
  }
}

const world=new AdventureScene();
await document.fonts.load('16px ClassicComic').catch(()=>undefined);
const game=new Phaser.Game({type:Phaser.AUTO,parent:'game',width:window.innerWidth,height:window.innerHeight,backgroundColor:'#b9dce4',antialias:true,physics:{default:'arcade',arcade:{gravity:{x:0,y:1500},debug:false}},scale:{mode:Phaser.Scale.RESIZE,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[world],input:{keyboard:true},render:{roundPixels:false}});
// HTML menus retain native focus and keyboard activation.
const enterGame=()=>{el('intro').classList.add('hidden');hasSave=true;saveProgress(save);syncPause();toast('Hold near your character to walk. Farther away to run. Above to jump.');};
el('begin-btn').onclick=()=>{if(hasSave){save=createNewSave();world.go('waterfront',200);updateUI();}enterGame();};
el('continue-btn').onclick=enterGame;
el('bag-btn').onclick=()=>openModal('inventory-modal');
el('menu-btn').onclick=()=>{const menu=el('game-menu');menu.classList.toggle('hidden');el('menu-btn').setAttribute('aria-expanded',String(!menu.classList.contains('hidden')));};
el('item-use').onclick=useItem;
el('dialogue-close').onclick=closeDialogue;
el('dialogue-action').onclick=()=>{if(activeDialogue?.action)applyEvent(activeDialogue.action.event);};
el('journal-btn').onclick=()=>openModal('journal-modal');
el('map-btn').onclick=()=>openModal('map-modal');
el('style-btn').onclick=()=>{el('game-menu').classList.add('hidden');el('menu-btn').setAttribute('aria-expanded','false');costumizerMode=true;toast('COSTUMIZER: Click Dev or June to copy their shirt.');};
el('sound-btn').onclick=()=>{soundEnabled=!soundEnabled;el('sound-btn').setAttribute('aria-pressed',String(soundEnabled));el('sound-btn').lastElementChild!.textContent=soundEnabled?'Sound on':'Sound off';if(soundEnabled)chime();};
el('sf-island').onclick=()=>{closeModals();world.go('waterfront',200);};
el('keep-exploring').onclick=closeModals;
document.querySelectorAll('.modal-close').forEach(button=>button.addEventListener('click',closeModals));
document.querySelectorAll('.modal-shade:not(.intro-shade)').forEach(shade=>shade.addEventListener('click',event=>{if(event.target===shade)closeModals();}));
el('reset-btn').onclick=()=>{save=createNewSave();saveProgress(save);updateUI();closeModals();world.go('waterfront',200);toast('A fresh page in your travel journal.');};
document.querySelector('.brand')!.addEventListener('click',event=>{event.preventDefault();openModal('map-modal');});
window.addEventListener('keydown',event=>{if(event.key==='Escape'){costumizerMode=false;el('game-menu').classList.add('hidden');el('menu-btn').setAttribute('aria-expanded','false');closeDialogue();closeModals();}if(!overlayOpen()&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(event.key)&&!(event.target instanceof HTMLElement&&event.target.closest('button,a,input,textarea,select')))event.preventDefault();});
window.addEventListener('pointerup',()=>{world.pointerHeld=false;world.pointerTarget=undefined;});
window.addEventListener('pointercancel',()=>{world.pointerHeld=false;world.pointerTarget=undefined;});
window.addEventListener('blur',()=>{world.pointerHeld=false;touchDirection=0;touchJump=false;world.pointerHeld=false;world.pointerTarget=undefined;world.pending=undefined;});
window.addEventListener('pagehide',()=>{if(world.player&&!world.transitioning)save={...save,x:Math.round(world.player.x)};saveProgress(save);});
for(const [id,direction]of [['left-control',-1],['right-control',1]] as const){el(id).addEventListener('pointerdown',event=>{event.preventDefault();touchDirection=direction;el(id).setPointerCapture(event.pointerId);});el(id).addEventListener('pointerup',()=>touchDirection=0);el(id).addEventListener('pointercancel',()=>touchDirection=0);}
el('jump-control').addEventListener('pointerdown',event=>{event.preventDefault();touchJump=true;});
updateUI();
