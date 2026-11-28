import { pigItemIcon } from './rooms.generated.ts';
import type { AdventureDefinition } from '../../saves/adventure-state.ts';

export const PIG_ITEM_ID = '6';
export const PIG_PICKUP_ID = 'early-pig';
export const PIG_OWNER_ID = 'pig-owner';
export const PIG_QUEST_ID = 'early.return-pig';

/** Partial authentic item/return loop. Dialogue prose is authored for this build. */
export const earlyAdventure: AdventureDefinition = {
  id: 'early-foundation',
  rooms: ['City2', 'Museum', 'Jamestown', 'Pit'],
  initial: { roomId: 'City2', spawn: { x: 897, y: 560 }, facing: 1 },
  items: {
    '6': { id: '6', name: 'Prized Porker', description: 'The settlers’ missing pig. Bring it back to its owner.', iconSprite: pigItemIcon.src },
  },
  pickups: {
    'early-pig': { id: 'early-pig', itemId: '6', roomId: 'Pit', when: { not: { event: 'returnPig' } } },
  },
  npcs: {
    'pig-owner': {
      id: 'pig-owner', name: 'Settler', roomId: 'Jamestown',
      dialogue: [
        { when: { event: 'returnPig' }, lines: ['Our pig is home at last. Thank you for finding him!'], choices: [
          { id: 'goodbye', label: 'Glad I could help.', lines: ['We are grateful for your help.'] },
        ] },
        { when: { hasItem: '6' }, lines: ['You found our pig! Please use the Prized Porker card to return him.'], choices: [
          { id: 'how-return', label: 'How do I return him?', lines: ['Open your inventory, select the Prized Porker, and use it here.'] },
        ] },
        { lines: ['Our pig has gone missing. Can you help us find him?'], choices: [
          { id: 'ask-pig', label: 'Where should I look?', effects: [{ type: 'event', eventId: 'askedAboutPig' }], lines: ['Look below Main Street. Be careful down there!'] },
          { id: 'goodbye', label: 'I will keep an eye out.', lines: ['Thank you. We hope he is safe.'] },
        ] },
      ],
    },
    'museum-guide': {
      id: 'museum-guide', name: 'Museum Guide', roomId: 'Museum',
      dialogue: [{ lines: ['Welcome to the museum. There is a world of art to explore.'], choices: [
        { id: 'about-art', label: 'What can I see here?', lines: ['Take a look around. Each work has its own story.'] },
        { id: 'about-island', label: 'What is outside?', lines: ['Main Street connects the museum to the settlers’ village.'] },
        { id: 'goodbye', label: 'Thanks. I will look around.', lines: ['Enjoy your visit!'] },
      ] }],
    },
  },
  itemUses: [{
    itemId: '6', targetId: 'pig-owner',
    when: { all: [{ hasItem: '6' }, { not: { event: 'returnPig' } }] },
    effects: [
      { type: 'consumeItem', itemId: '6' },
      { type: 'removeItem', itemId: '6' },
      { type: 'event', eventId: 'returnPig' },
      { type: 'completeQuest', questId: 'early.return-pig' },
    ],
    lines: ['My pig! You brought him back safely. Thank you!'],
  }],
  quests: {
    'early.return-pig': { id: 'early.return-pig', title: 'Return the missing pig', description: 'Find the settlers’ pig below Main Street and return it to its owner.', completeWhen: { event: 'returnPig' } },
  },
};
