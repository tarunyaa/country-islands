/** Serializable guest state and immutable, renderer-independent adventure rules. */
export const PROFILE_VERSION = 1 as const;

export interface GuestProfile {
  schemaVersion: 1;
  id: string;
  name: string;
  adventureId: string;
  revision: number;
  currentRoom: string;
  spawn: { x: number; y: number };
  facing: -1 | 1;
  equipment: Record<string, string>;
  inventory: string[];
  removedItems: string[];
  collectedPickups: string[];
  events: string[];
  quests: Record<string, 'active' | 'complete'>;
}

export type Condition =
  | { all: readonly Condition[] }
  | { any: readonly Condition[] }
  | { not: Condition }
  | { event: string }
  | { hasItem: string }
  | { questComplete: string }
  | { pickupCollected: string };

export type Effect =
  | { type: 'grantItem'; itemId: string }
  | { type: 'consumeItem'; itemId: string }
  | { type: 'removeItem'; itemId: string }
  | { type: 'event'; eventId: string }
  | { type: 'completeQuest'; questId: string };

export interface ItemDefinition {
  id: string;
  name: string;
  description: string;
  /** Asset identifier; the renderer resolves it to its supplied sprite manifest. */
  iconSprite: string;
  variants?: readonly {
    when: Condition;
    name?: string;
    description?: string;
    iconSprite?: string;
  }[];
}
export interface DialogueChoice {
  id: string;
  label: string;
  when?: Condition;
  effects?: readonly Effect[];
  lines?: readonly string[];
}
export interface DialogueBranch {
  when?: Condition;
  lines: readonly string[];
  choices?: readonly DialogueChoice[];
}
export interface NpcDefinition {
  id: string;
  name: string;
  roomId: string;
  when?: Condition;
  dialogue: readonly DialogueBranch[];
}
export interface PropDefinition extends NpcDefinition {
  /** Optional authored feedback when an inventory card has no applicable use. */
  itemUseNoMatch?: readonly string[];
}
export interface AdventureDefinition {
  id: string;
  rooms: readonly string[];
  initial: { roomId: string; spawn: { x: number; y: number }; facing: -1 | 1 };
  items: Readonly<Record<string, ItemDefinition>>;
  pickups: Readonly<Record<string, { id: string; itemId: string; roomId: string; when?: Condition }>>;
  npcs: Readonly<Record<string, NpcDefinition>>;
  props?: Readonly<Record<string, PropDefinition>>;
  itemUses: readonly {
    itemId: string;
    targetId: string;
    when?: Condition;
    effects: readonly Effect[];
    lines: readonly string[];
  }[];
  quests: Readonly<Record<string, { id: string; title: string; description: string; completeWhen: Condition }>>;
}
export interface Dialogue {
  speaker: string;
  lines: readonly string[];
  choices: readonly { id: string; label: string }[];
}
export interface AdventureTransition {
  profile: GuestProfile;
  changed: boolean;
  outcome: 'applied' | 'unchanged' | 'unavailable' | 'already-collected' | 'no-match';
  dialogue?: Dialogue;
}

const safeId = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const profileKeys = ['schemaVersion', 'id', 'name', 'adventureId', 'revision', 'currentRoom', 'spawn', 'facing', 'equipment', 'inventory', 'removedItems', 'collectedPickups', 'events', 'quests'];
function fail(path: string): never { throw new Error(`Invalid guest profile: ${path}. The existing save has not been removed.`); }
function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}
function validId(value: unknown): value is string { return typeof value === 'string' && safeId.test(value); }
function point(value: unknown): value is { x: number; y: number } {
  return record(value) && Object.keys(value).length === 2 && ['x', 'y'].every(key =>
    typeof value[key] === 'number' && Number.isFinite(value[key]) && Math.abs(value[key] as number) <= 10_000_000);
}
function idList(value: unknown, path: string): asserts value is string[] {
  if (!Array.isArray(value) || value.length > 10_000 || Object.keys(value).length !== value.length || !Array.from(value).every(validId) || new Set(value).size !== value.length) fail(path);
}

/** Strict v1 validation. Returns detached data, never deletes or repairs a save. */
export function validateProfile(value: unknown, adventure?: AdventureDefinition): GuestProfile {
  if (!record(value) || Object.keys(value).length !== profileKeys.length || profileKeys.some(key => !Object.hasOwn(value, key))) fail('fields');
  if (value.schemaVersion !== PROFILE_VERSION) fail('unsupported schemaVersion');
  for (const key of ['id', 'adventureId', 'currentRoom']) if (!validId(value[key])) fail(key);
  if (typeof value.name !== 'string' || !value.name.trim() || value.name !== value.name.trim() || value.name.length > 48) fail('name');
  if (!Number.isSafeInteger(value.revision) || (value.revision as number) < 0) fail('revision');
  if (!point(value.spawn)) fail('spawn');
  if (value.facing !== -1 && value.facing !== 1) fail('facing');
  if (!record(value.equipment) || Object.keys(value.equipment).length > 64 || Object.entries(value.equipment).some(([key, entry]) =>
    !validId(key) || typeof entry !== 'string' || entry.length === 0 || entry.length > 128)) fail('equipment');
  for (const key of ['inventory', 'removedItems', 'collectedPickups', 'events']) idList(value[key], key);
  if ((value.inventory as string[]).some(id => (value.removedItems as string[]).includes(id))) fail('inventory/removedItems overlap');
  if (!record(value.quests) || Object.keys(value.quests).length > 1_000 || Object.entries(value.quests).some(([key, state]) =>
    !validId(key) || (state !== 'active' && state !== 'complete'))) fail('quests');
  if (adventure) {
    if (value.adventureId !== adventure.id) fail('adventureId');
    if (!adventure.rooms.includes(value.currentRoom as string)) fail('currentRoom is not installed');
    if ([...(value.inventory as string[]), ...(value.removedItems as string[])].some(id => !Object.hasOwn(adventure.items, id))) fail('unknown item');
    if ((value.collectedPickups as string[]).some(id => !Object.hasOwn(adventure.pickups, id))) fail('unknown pickup');
    const questStates = value.quests as Record<string, string>;
    if (Object.keys(questStates).length !== Object.keys(adventure.quests).length || Object.keys(adventure.quests).some(id => !Object.hasOwn(questStates, id))) fail('quest IDs');
    for (const quest of Object.values(adventure.quests)) {
      if (questStates[quest.id] === 'complete' && !matchesCondition(value as unknown as GuestProfile, quest.completeWhen)) fail(`quest ${quest.id} completion evidence`);
    }
  }
  return structuredClone(value) as unknown as GuestProfile;
}

export function createProfile(adventure: AdventureDefinition, options: { id?: string; name?: string; equipment?: Record<string, string> } = {}): GuestProfile {
  return validateProfile({
    schemaVersion: PROFILE_VERSION,
    id: options.id ?? globalThis.crypto.randomUUID(),
    name: options.name?.trim() || 'Guest',
    adventureId: adventure.id,
    revision: 0,
    currentRoom: adventure.initial.roomId,
    spawn: { ...adventure.initial.spawn },
    facing: adventure.initial.facing,
    equipment: { ...options.equipment },
    inventory: [], removedItems: [], collectedPickups: [], events: [],
    quests: Object.fromEntries(Object.keys(adventure.quests).map(id => [id, 'active'])),
  }, adventure);
}

export function matchesCondition(profile: GuestProfile, condition?: Condition): boolean {
  if (!condition) return true;
  if ('all' in condition) return condition.all.every(value => matchesCondition(profile, value));
  if ('any' in condition) return condition.any.some(value => matchesCondition(profile, value));
  if ('not' in condition) return !matchesCondition(profile, condition.not);
  if ('event' in condition) return profile.events.includes(condition.event);
  if ('hasItem' in condition) return profile.inventory.includes(condition.hasItem);
  if ('questComplete' in condition) return profile.quests[condition.questComplete] === 'complete';
  return profile.collectedPickups.includes(condition.pickupCollected);
}

/** Resolve presentation from saved evidence without changing an item's identity. */
export function resolveItem(profile: GuestProfile, adventure: AdventureDefinition, itemId: string): ItemDefinition {
  if (!Object.hasOwn(adventure.items, itemId)) throw new Error(`Unknown item ${itemId}.`);
  const item = adventure.items[itemId];
  const variant = item.variants?.find(value => matchesCondition(profile, value.when));
  if (!variant) return { ...item };
  const { when: _when, ...overrides } = variant;
  return { ...item, ...overrides };
}

function addUnique(values: string[], value: string): boolean {
  if (values.includes(value)) return false;
  values.push(value); return true;
}
function unchanged(profile: GuestProfile, outcome: AdventureTransition['outcome'], dialogue?: Dialogue): AdventureTransition {
  return { profile, changed: false, outcome, ...(dialogue ? { dialogue } : {}) };
}

/** Effects run atomically on a copy. Impossible content effects throw, not half-apply. */
export function applyEffects(profile: GuestProfile, adventure: AdventureDefinition, effects: readonly Effect[]): AdventureTransition {
  const next = validateProfile(profile, adventure);
  let changed = false;
  for (const effect of effects) {
    if (effect.type === 'event') {
      if (!validId(effect.eventId)) throw new Error('Invalid event ID in adventure content.');
      changed = addUnique(next.events, effect.eventId) || changed;
    } else if (effect.type === 'completeQuest') {
      if (!Object.hasOwn(adventure.quests, effect.questId)) throw new Error(`Unknown quest ${effect.questId}.`);
      if (next.quests[effect.questId] !== 'complete') { next.quests[effect.questId] = 'complete'; changed = true; }
    } else {
      if (!Object.hasOwn(adventure.items, effect.itemId)) throw new Error(`Unknown item ${effect.itemId}.`);
      if (effect.type === 'grantItem') {
        if (!next.removedItems.includes(effect.itemId)) changed = addUnique(next.inventory, effect.itemId) || changed;
      } else {
        const index = next.inventory.indexOf(effect.itemId);
        if (effect.type === 'consumeItem' && index < 0 && !next.removedItems.includes(effect.itemId)) throw new Error(`Cannot consume item ${effect.itemId}: it is not in inventory.`);
        if (index >= 0) { next.inventory.splice(index, 1); changed = true; }
        if (effect.type === 'removeItem') changed = addUnique(next.removedItems, effect.itemId) || changed;
      }
    }
  }
  if (!changed) return unchanged(profile, 'unchanged');
  next.revision = profile.revision + 1;
  return { profile: validateProfile(next, adventure), changed: true, outcome: 'applied' };
}

export function moveProfile(profile: GuestProfile, destination: { roomId: string; spawn: { x: number; y: number }; facing?: -1 | 1 }, adventure: AdventureDefinition): GuestProfile {
  const next = validateProfile(profile, adventure);
  if (!adventure.rooms.includes(destination.roomId) || !point(destination.spawn) || (destination.facing !== undefined && ![-1, 1].includes(destination.facing))) throw new Error('The destination room or position is invalid.');
  const facing = destination.facing ?? profile.facing;
  if (profile.currentRoom === destination.roomId && profile.spawn.x === destination.spawn.x && profile.spawn.y === destination.spawn.y && profile.facing === facing) return profile;
  return { ...next, currentRoom: destination.roomId, spawn: { ...destination.spawn }, facing, revision: next.revision + 1 };
}

export function collectItem(profile: GuestProfile, adventure: AdventureDefinition, pickupId: string): AdventureTransition {
  const current = validateProfile(profile, adventure);
  if (!Object.hasOwn(adventure.pickups, pickupId)) throw new Error(`Unknown pickup ${pickupId}.`);
  const pickup = adventure.pickups[pickupId];
  if (current.collectedPickups.includes(pickupId) || current.removedItems.includes(pickup.itemId)) return unchanged(profile, 'already-collected');
  if (current.currentRoom !== pickup.roomId || !matchesCondition(current, pickup.when)) return unchanged(profile, 'unavailable');
  const result = applyEffects(profile, adventure, [{ type: 'grantItem', itemId: pickup.itemId }]);
  const next = result.changed ? result.profile : current;
  next.collectedPickups.push(pickupId);
  if (!result.changed) next.revision = profile.revision + 1;
  return { profile: next, changed: true, outcome: 'applied' };
}

function dialogueFor(profile: GuestProfile, npc: NpcDefinition): Dialogue {
  const branch = npc.dialogue.find(value => matchesCondition(profile, value.when));
  return { speaker: npc.name, lines: branch?.lines ?? [], choices: (branch?.choices ?? []).filter(value => matchesCondition(profile, value.when)).map(({ id, label }) => ({ id, label })) };
}

function interactDefinition(profile: GuestProfile, current: GuestProfile, adventure: AdventureDefinition,
  definition: NpcDefinition, choiceId?: string): AdventureTransition {
  if (current.currentRoom !== definition.roomId || !matchesCondition(current, definition.when)) return unchanged(profile, 'unavailable');
  if (!choiceId) return unchanged(profile, 'unchanged', dialogueFor(current, definition));
  const branch = definition.dialogue.find(value => matchesCondition(current, value.when));
  const choice = branch?.choices?.find(value => value.id === choiceId && matchesCondition(current, value.when));
  if (!choice) return unchanged(profile, 'unavailable', dialogueFor(current, definition));
  const result = applyEffects(profile, adventure, choice.effects ?? []);
  return { ...result, dialogue: choice.lines ? { speaker: definition.name, lines: choice.lines, choices: [] } : dialogueFor(result.profile, definition) };
}

export function interactNpc(profile: GuestProfile, adventure: AdventureDefinition, npcId: string, choiceId?: string): AdventureTransition {
  const current = validateProfile(profile, adventure);
  if (!Object.hasOwn(adventure.npcs, npcId)) throw new Error(`Unknown NPC ${npcId}.`);
  return interactDefinition(profile, current, adventure, adventure.npcs[npcId], choiceId);
}

export function interactProp(profile: GuestProfile, adventure: AdventureDefinition, propId: string, choiceId?: string): AdventureTransition {
  const current = validateProfile(profile, adventure);
  if (!adventure.props || !Object.hasOwn(adventure.props, propId)) throw new Error(`Unknown prop ${propId}.`);
  return interactDefinition(profile, current, adventure, adventure.props[propId], choiceId);
}

export function useItem(profile: GuestProfile, adventure: AdventureDefinition, itemId: string, targetId: string): AdventureTransition {
  const current = validateProfile(profile, adventure);
  if (!current.inventory.includes(itemId)) return unchanged(profile, 'unavailable');
  const prop = adventure.props && Object.hasOwn(adventure.props, targetId) ? adventure.props[targetId] : undefined;
  const target = prop ?? (Object.hasOwn(adventure.npcs, targetId) ? adventure.npcs[targetId] : undefined);
  if (!target || current.currentRoom !== target.roomId || !matchesCondition(current, target.when)) return unchanged(profile, 'no-match');
  const rule = adventure.itemUses.find(value => value.itemId === itemId && value.targetId === targetId && matchesCondition(current, value.when));
  if (!rule) return unchanged(profile, 'no-match', prop ? {
    speaker: prop.name, lines: prop.itemUseNoMatch ?? ['That item does not fit here.'], choices: [],
  } : undefined);
  const result = applyEffects(profile, adventure, rule.effects);
  return { ...result, dialogue: { speaker: target.name, lines: rule.lines, choices: [] } };
}

export function questSummary(profile: GuestProfile, adventure: AdventureDefinition) {
  return Object.values(adventure.quests).map(quest => ({
    id: quest.id, title: quest.title, description: quest.description,
    state: profile.quests[quest.id], complete: profile.quests[quest.id] === 'complete' && matchesCondition(profile, quest.completeWhen),
  }));
}
