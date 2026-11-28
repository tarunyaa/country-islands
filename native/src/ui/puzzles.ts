import type { Effect } from '../saves/adventure-state';

export interface PuzzleDefinition {
  id: string;
  title: string;
  instruction: string;
  pieces: readonly { id: string; label: string; detail?: string }[];
  slots: readonly { id: string; label: string }[];
  solution: readonly string[];
  successEffects: readonly Effect[];
  successText: string;
  wrongText: string;
}

/** An untimed physical arrangement. Selecting pieces and slots also works by keyboard. */
export function mountPuzzleUI(stage: HTMLElement, actions: {
  complete: (puzzle: PuzzleDefinition) => void;
  close: () => void;
}) {
  const panel = document.createElement('section');
  panel.className = 'puzzle-panel'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
  stage.append(panel);
  let active: PuzzleDefinition | undefined;
  let assignments: (string | undefined)[] = [];
  let selected: string | undefined;
  function button(label: string, action: () => void, cls = '') {
    const b = document.createElement('button'); b.textContent = label; b.className = cls;
    b.addEventListener('click', action); return b;
  }
  function render(message = '') {
    const puzzle = active; if (!puzzle) return;
    panel.replaceChildren();
    const cap = document.createElement('p'); cap.className = 'panel-eyebrow'; cap.textContent = puzzle.id === 'returns' ? 'COLLECTIONS DEPARTMENT' : 'REPAIR WORKSHOP';
    const title = document.createElement('h2'); title.textContent = puzzle.title;
    const text = document.createElement('p'); text.className = 'puzzle-instructions'; text.textContent = puzzle.instruction;
    panel.append(cap, title, text);
    const pieces = document.createElement('div'); pieces.className = 'puzzle-pieces';
    for (const piece of puzzle.pieces) {
      const placed = assignments.includes(piece.id);
      const card = button(piece.label, () => { selected = piece.id; render(); }, `paper-piece${selected === piece.id ? ' selected' : ''}${placed ? ' placed' : ''}`);
      card.setAttribute('aria-pressed', String(selected === piece.id));
      if (piece.detail) { const detail = document.createElement('small'); detail.textContent = piece.detail; card.append(detail); }
      card.draggable = true;
      card.addEventListener('dragstart', e => { selected = piece.id; e.dataTransfer?.setData('text/plain', piece.id); });
      pieces.append(card);
    }
    const slots = document.createElement('div'); slots.className = 'puzzle-slots';
    puzzle.slots.forEach((slot, index) => {
      const assign = (id = selected) => {
        if (!id || !puzzle.pieces.some(p => p.id === id)) { render('Choose a paper piece above, then its place below.'); return; }
        assignments = assignments.map(value => value === id ? undefined : value);
        assignments[index] = id; selected = undefined; render();
      };
      const piece = puzzle.pieces.find(p => p.id === assignments[index]);
      const target = button(piece ? `${slot.label}: ${piece.label}` : slot.label, () => assign(), `paper-slot${piece ? ' filled' : ''}`);
      target.addEventListener('dragover', e => e.preventDefault());
      target.addEventListener('drop', e => { e.preventDefault(); assign(e.dataTransfer?.getData('text/plain')); });
      slots.append(target);
    });
    const status = document.createElement('p'); status.className = 'puzzle-status'; status.setAttribute('role', 'status');
    status.textContent = message || (selected ? 'Now choose where this piece belongs.' : 'Select a piece, then a place. You can also drag.');
    const controls = document.createElement('div'); controls.className = 'panel-controls';
    controls.append(button(puzzle.id === 'returns' ? 'DISPATCH RETURNS' : 'CHECK MANIFEST', () => {
      if (puzzle.solution.length !== assignments.length || !puzzle.solution.every((id, i) => assignments[i] === id)) { render(puzzle.wrongText); return; }
      panel.hidden = true; active = undefined; actions.complete(puzzle);
    }, 'primary-button'), button('BACK', () => { panel.hidden = true; active = undefined; actions.close(); }, 'secondary-button'));
    panel.append(pieces, slots, status, controls);
  }
  return {
    show(puzzle: PuzzleDefinition) {
      if (puzzle.pieces.length !== puzzle.slots.length || puzzle.solution.length !== puzzle.slots.length) throw new Error('Invalid arrangement puzzle.');
      active = puzzle; selected = undefined; assignments = puzzle.slots.map(() => undefined); render(); panel.hidden = false;
      panel.querySelector<HTMLButtonElement>('button')?.focus();
    },
    hide() { panel.hidden = true; active = undefined; },
    get open() { return !panel.hidden; },
  };
}
