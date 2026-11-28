import type { AdventureDefinition, Dialogue, GuestProfile } from '../saves/adventure-state';
import { questSummary, resolveItem } from '../saves/adventure-state';

/** Illustrated inventory cards and paged conversations use safe DOM text. */
export function mountAdventureUI(stage: HTMLElement, adventure: AdventureDefinition, actions: {
  choice: (targetId: string, choiceId: string) => void;
  selectItem: (itemId: string) => void;
  close: () => void;
  itemIcon?: (itemId: string, profile: GuestProfile) => string | undefined;
  islandName?: () => string;
}) {
  const dialog = document.createElement('section'); dialog.className = 'conversation'; dialog.hidden = true;
  dialog.setAttribute('aria-label', 'Conversation'); dialog.setAttribute('aria-live', 'polite');
  const bag = document.createElement('section'); bag.className = 'inventory'; bag.hidden = true;
  bag.setAttribute('aria-label', 'Backpack'); bag.setAttribute('role', 'dialog');
  stage.append(dialog, bag);
  function button(label: string, action: () => void, className = '') {
    const b = document.createElement('button'); b.textContent = label; b.className = className; b.addEventListener('click', action); return b;
  }
  function closeAll() { dialog.hidden = true; bag.hidden = true; actions.close(); }
  let activeCard = 0;
  return {
    conversation(targetId: string, dialogue: Dialogue) {
      bag.hidden = true; let page = 0;
      function render() {
        dialog.replaceChildren();
        const speaker = document.createElement('strong'); speaker.textContent = dialogue.speaker;
        const text = document.createElement('p'); text.textContent = dialogue.lines[page] ?? '';
        const controls = document.createElement('div'); controls.className = 'dialogue-controls';
        if (page < dialogue.lines.length - 1) controls.append(button('NEXT', () => { page++; render(); }, 'primary-button'));
        else {
          const choices = document.createElement('div'); choices.className = 'dialogue-choices';
          choices.append(...dialogue.choices.map(c => button(c.label, () => actions.choice(targetId, c.id))));
          dialog.append(speaker, text, choices);
          controls.append(button('CLOSE', closeAll, 'secondary-button'));
        }
        if (page < dialogue.lines.length - 1) {
          dialog.append(speaker, text);
          const count = document.createElement('span'); count.textContent = `${page + 1} / ${dialogue.lines.length}`; controls.prepend(count);
          controls.append(button('CLOSE', closeAll, 'quiet-button'));
        }
        dialog.append(controls); dialog.hidden = false;
      }
      render();
    },
    inventory(profile: GuestProfile, fallbackIcon?: string) {
      dialog.hidden = true; activeCard = Math.min(activeCard, Math.max(0, profile.inventory.length - 1));
      function render() {
        bag.replaceChildren();
        const top = document.createElement('div'); top.className = 'bag-heading';
        const title = document.createElement('h2'); title.textContent = 'ITEMS';
        const place = document.createElement('span'); place.textContent = actions.islandName?.().toUpperCase() ?? 'POPTROPICA';
        top.append(title, place, button('CLOSE', closeAll, 'secondary-button')); bag.append(top);
        if (!profile.inventory.length) {
          const empty = document.createElement('div'); empty.className = 'empty-bag';
          empty.textContent = 'Your backpack is empty. A conversation can be the start of an adventure.'; bag.append(empty);
        } else {
          const id = profile.inventory[activeCard], item = resolveItem(profile, adventure, id);
          const deck = document.createElement('div'); deck.className = 'card-deck';
          const card = document.createElement('article'); card.className = 'item-card';
          const name = document.createElement('h3'); name.textContent = item.name;
          const artwork = document.createElement('div'); artwork.className = 'card-art';
          const iconSrc = actions.itemIcon?.(id, profile) ?? fallbackIcon;
          if (iconSrc) { const icon = document.createElement('img'); icon.src = iconSrc; icon.alt = item.name; artwork.append(icon); }
          const description = document.createElement('p'); description.textContent = item.description;
          const stamp = document.createElement('span'); stamp.className = 'card-stamp'; stamp.textContent = id.includes('medallion') ? 'ISLAND COMPLETE' : 'ISLAND ITEM';
          const use = button(id.includes('medallion') ? 'KEEP EXPLORING' : 'USE ITEM', () => {
            bag.hidden = true; if (!id.includes('medallion')) actions.selectItem(id); else actions.close();
          }, 'primary-button');
          card.append(name, artwork, description, stamp, use); deck.append(card); bag.append(deck);
          const browse = document.createElement('div'); browse.className = 'card-browse';
          const count = document.createElement('span'); count.textContent = `${activeCard + 1} OF ${profile.inventory.length}`;
          const previous = button('PREVIOUS', () => { activeCard = (activeCard - 1 + profile.inventory.length) % profile.inventory.length; render(); });
          const next = button('NEXT', () => { activeCard = (activeCard + 1) % profile.inventory.length; render(); });
          previous.disabled = next.disabled = profile.inventory.length < 2;
          browse.append(previous, count, next); bag.append(browse);
          const tabs = document.createElement('div'); tabs.className = 'inventory-tabs';
          profile.inventory.forEach((itemId, index) => {
            const it = resolveItem(profile, adventure, itemId);
            const tab = button(it.name, () => { activeCard = index; render(); }); tab.classList.toggle('active', index === activeCard); tabs.append(tab);
          }); bag.append(tabs);
        }
        const tasks = document.createElement('details'); tasks.className = 'island-tasks';
        const summary = document.createElement('summary'); summary.textContent = 'ISLAND JOURNAL'; tasks.append(summary);
        for (const task of questSummary(profile, adventure)) {
          const text = document.createElement('p'); text.className = task.complete ? 'task complete' : 'task';
          text.textContent = `${task.complete ? '✓ ' : ''}${task.title} — ${task.complete ? 'Complete!' : task.description}`; tasks.append(text);
        }
        bag.append(tasks);
      }
      render(); bag.hidden = false;
    },
    hide() { dialog.hidden = true; bag.hidden = true; },
    get open() { return !dialog.hidden || !bag.hidden; },
  };
}
