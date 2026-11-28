export type SceneId = 'waterfront' | 'workshop' | 'rooftops';
export type QuestStage = 'find-spool' | 'return-spool' | 'repair-radio' | 'complete';
export type Outfit = 'teal' | 'coral' | 'violet';
export type ItemId = 'spool' | 'fuse' | 'postcard';
export interface Platform { x:number; y:number; width:number; height:number; kind?:'ledge'|'roof'|'ground'; }
export interface Exit { id:string; x:number; y:number; label:string; target:SceneId; spawnX:number; }
export interface Interactable { id:string; x:number; y:number; kind:'npc'|'item'|'radio'; label:string; }
export interface SceneDefinition { id:SceneId; title:string; subtitle:string; width:number; groundY:number; platforms:Platform[]; exits:Exit[]; interactables:Interactable[]; spawnX:number; }
export interface SaveData { version:1; scene:SceneId; x:number; inventory:ItemId[]; stage:QuestStage; outfit:Outfit; }
export type ProgressEvent = 'collect' | 'trade' | 'repair';
export interface Dialogue { speaker:string; text:string; action?: {label:string; event:ProgressEvent}; }
