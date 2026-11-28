import type { Dialogue, ItemId, ProgressEvent, QuestStage, SaveData, SceneId } from '../game/types.ts';

export const SAVE_KEY = 'earth-poptropica:save:v1';

const SCENE_WIDTHS: Record<SceneId, number> = { waterfront: 2200, workshop: 1280, rooftops: 1800 };
const STAGE_ITEMS: Record<QuestStage, ItemId[]> = {
  'find-spool': [],
  'return-spool': ['spool'],
  'repair-radio': ['fuse'],
  complete: ['postcard'],
};

export function createNewSave(): SaveData {
  return { version: 1, scene: 'waterfront', x: 200, inventory: [], stage: 'find-spool', outfit: 'teal' };
}

function getBrowserStorage(): Storage | undefined {
  // Private browsing, file previews, and full storage can all make localStorage throw.
  try { return globalThis.localStorage; } catch { return undefined; }
}

function validatedSave(value: unknown): SaveData | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const data = value as Record<string, unknown>;
  if (data.version !== 1 || typeof data.scene !== 'string' || !Object.hasOwn(SCENE_WIDTHS, data.scene)) return undefined;
  if (typeof data.stage !== 'string' || !Object.hasOwn(STAGE_ITEMS, data.stage)) return undefined;
  if (data.outfit !== 'teal' && data.outfit !== 'coral' && data.outfit !== 'violet') return undefined;
  const scene = data.scene as SceneId;
  const stage = data.stage as QuestStage;
  if (typeof data.x !== 'number' || !Number.isFinite(data.x) || data.x < 0 || data.x > SCENE_WIDTHS[scene]) return undefined;
  const expected = STAGE_ITEMS[stage];
  if (!Array.isArray(data.inventory) || data.inventory.length !== expected.length) return undefined;
  if (!expected.every((item, index) => data.inventory instanceof Array && data.inventory[index] === item)) return undefined;
  return { version: 1, scene, x: data.x, inventory: [...expected], stage, outfit: data.outfit };
}

export function loadSave(storage?: Pick<Storage, 'getItem'>): SaveData {
  try {
    const raw = (storage ?? getBrowserStorage())?.getItem(SAVE_KEY);
    return raw ? validatedSave(JSON.parse(raw)) ?? createNewSave() : createNewSave();
  } catch { return createNewSave(); }
}

export function persistSave(save: SaveData, storage?: Pick<Storage, 'setItem'>): boolean {
  try {
    const target = storage ?? getBrowserStorage();
    if (!target) return false;
    target.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch { return false; }
}

/** Quest transitions require both their prerequisite stage and the actual carried item. */
export function reduceProgress(save: SaveData, event: ProgressEvent): SaveData {
  if (event === 'collect' && save.stage === 'find-spool' && save.inventory.length === 0) {
    return { ...save, stage: 'return-spool', inventory: ['spool'] };
  }
  if (event === 'trade' && save.stage === 'return-spool' && save.inventory.length === 1 && save.inventory[0] === 'spool') {
    return { ...save, stage: 'repair-radio', inventory: ['fuse'] };
  }
  if (event === 'repair' && save.stage === 'repair-radio' && save.inventory.length === 1 && save.inventory[0] === 'fuse') {
    return { ...save, stage: 'complete', inventory: ['postcard'] };
  }
  return save;
}

export function getObjective(save: SaveData): string {
  return {
    'find-spool': 'Find the copper-wire spool on the waterfront crates.',
    'return-spool': 'Bring the copper-wire spool to Dev on the waterfront.',
    'repair-radio': 'Take the fuse through June’s workshop to the rooftop radio.',
    complete: 'Broadcast restored! Your San Francisco postcard is in your bag.',
  }[save.stage];
}

export function getDialogue(save: SaveData, npcId: string): Dialogue {
  if (npcId === 'spool') {
    return save.stage === 'find-spool'
      ? { speaker: 'Copper-wire spool', text: 'A perfectly good spool of copper wire. Someone has written “DEV — NOT A YO-YO” on the side.', action: { label: 'Pick up the spool', event: 'collect' } }
      : { speaker: 'Empty crate', text: 'You already picked up the spool. The crate seems relieved.' };
  }
  if (npcId === 'dev') {
    if (save.stage === 'return-spool') return {
      speaker: 'Dev',
      text: 'My wire! I can finally fix this very dramatic toaster. Here’s the spare fuse June needs for her rooftop radio.',
      action: { label: 'Trade the spool for a fuse', event: 'trade' },
    };
    return {
      speaker: 'Dev',
      text: {
        'find-spool': 'June’s radio needs a fuse. I’ve got one, but my copper wire rolled onto those waterfront crates. It has ambitions.',
        'repair-radio': 'That fuse is ready. Through June’s workshop, up the stairs, then look for the big antenna. Hard to miss. I tried.',
        complete: 'The radio’s back! My toaster is still making speeches, but that’s tomorrow’s adventure.',
      }[save.stage],
    };
  }
  if (npcId === 'june') return {
    speaker: 'June',
    text: {
      'find-spool': 'Our neighborhood broadcast starts at sunset, and the rooftop radio is silent. Dev has a fuse. Find his wire on the waterfront crates!',
      'return-spool': 'You found Dev’s wire! Bring it back to him on the waterfront. He promised a fuse, and only a short toaster story.',
      'repair-radio': 'That’s the fuse! Take the stairs on the right. The radio is on the far rooftop. Give it a try!',
      complete: 'We’re on the air! Your first broadcast credit is “Person Who Climbed The Crates.” A distinguished title.',
    }[save.stage],
  };
  if (npcId === 'radio') {
    if (save.stage === 'repair-radio') return {
      speaker: 'Rooftop radio',
      text: 'The fuse slot is empty. Your replacement fits perfectly. Ready to give the neighborhood its voice back?',
      action: { label: 'Fit the fuse and go on air', event: 'repair' },
    };
    return save.stage === 'complete'
      ? { speaker: 'June, on the air', text: 'Good evening, San Francisco! We’re back, thanks to a new friend. There’s a postcard in your bag — a little thank-you from all of us.' }
      : { speaker: 'Rooftop radio', text: 'Click. Nothing. The radio needs a fuse. Dev on the waterfront might have a spare.' };
  }
  return { speaker: 'San Francisco', text: 'A breeze off the bay. Somewhere, a seagull is reviewing your jumping technique.' };
}
