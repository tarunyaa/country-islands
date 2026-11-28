import type { AdventureDefinition } from '../../saves/adventure-state.ts';

export const SF_ITEMS = { pass: 'sf-pass' } as const;
export const SF_EVENTS = { welcomed: 'sf.welcomed' } as const;
export const SF_QUEST = 'sf.meet-host';

/** Only the landing-street look test is active. The full approved plot is in docs. */
export const sfAdventure: AdventureDefinition = {
  id: 'san-francisco-classic', rooms: ['sf-waterfront'],
  initial: { roomId: 'sf-waterfront', spawn: { x: 220, y: 560 }, facing: 1 },
  items: {
    [SF_ITEMS.pass]: { id: SF_ITEMS.pass, name: 'Festival Pass',
      description: 'Singularity Day, San Francisco. A paper invitation from Sam at the Ferry Building.',
      iconSprite: '/assets/islands/san-francisco/festival-pass.svg' },
  },
  pickups: {},
  npcs: {
    'sf-sam': { id: 'sf-sam', name: 'Sam', roomId: 'sf-waterfront', dialogue: [
      { when: { event: SF_EVENTS.welcomed }, lines: ['Keep your pass handy! MORROW has already designed its next version. Apparently that version needs even more memory.'], choices: [
        { id: 'blimp', label: 'How do I visit another island?', lines: ['Your blimp is by the ticket kiosk. Board it or open the map, then choose an island. Your backpack comes with you.'] },
      ] },
      { lines: ['Welcome to San Francisco! You have arrived just in time for Singularity Day.', 'Our star attraction, MORROW, keeps improving its own design. I am beginning to wonder how much memory the next version will need.'], choices: [
        { id: 'take-case', label: 'May I have a festival pass?', effects: [
          { type: 'grantItem', itemId: SF_ITEMS.pass }, { type: 'event', eventId: SF_EVENTS.welcomed },
          { type: 'completeQuest', questId: SF_QUEST },
        ], lines: ['Of course! Here is your pass. Have a look around the waterfront.'] },
        { id: 'blimp', label: 'How do I visit another island?', lines: ['Board the yellow blimp or open your map. Early Poptropica is a short flight away.'] },
      ] },
    ] },
  },
  props: { 'sf-blimp': { id: 'sf-blimp', name: 'Blimp', roomId: 'sf-waterfront', dialogue: [{ lines: ['The blimp is ready to travel. Choose your destination on the world map.'] }] } },
  itemUses: [],
  quests: { [SF_QUEST]: { id: SF_QUEST, title: 'Meet the festival host', description: 'Talk to Sam by the Ferry Building.', completeWhen: { event: SF_EVENTS.welcomed } } },
};
