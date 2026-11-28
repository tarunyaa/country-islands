import { mountGameShell } from './shell';
import { city2 } from '../data/city2';
import { earlyAdventure } from '../content/early/adventure';
import { islands, worldRooms, worldAdventure, islandForRoom, travelToIsland, migrateProfileToWorld } from '../content/islands';
import { controllerRoom } from '../content/world';
import type { SpriteAsset, WorldRoom } from '../content/types';
import { createPlayer, stepPlayerMovement, advancePlayerTimeline, getPointerCue, SOURCE_FPS, type PlayerInput } from '../engine/controller';
import { createApproach, stepApproach, hitInteraction, findBoundaryExit, type ApproachState, type InteractionTarget } from '../engine/interactions';
import { positionCamera, stepCamera } from '../engine/camera';
import { loadCharacterAssets, drawCharacter, advanceCharacter, resetCharacterPose, characterSourceFiles } from '../render/character';
import { createTrace, recordFrame, replayTrace, type MovementTrace } from '../dev/trace';
import { createProfile, collectItem, interactNpc, interactProp, useItem, moveProfile, matchesCondition, resolveItem, type GuestProfile, type AdventureTransition } from '../saves/adventure-state';
import { createProfileStore } from '../saves/profile-store';
import { mountAdventureUI } from '../ui/adventure';

export function startGame(app: HTMLElement) {
  const adventure = worldAdventure;
  const rooms = worldRooms;
  let reference = true;

  const shell = mountGameShell(app);
  const { canvas, stage } = shell;
  const context = canvas.getContext('2d')!;
  const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = 640 * pixelRatio; canvas.height = 480 * pixelRatio;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  const store = createProfileStore({ databaseName: 'poptropica-classic-world-guests' });
  let profile: GuestProfile;
  let world: WorldRoom = rooms[adventure.initial.roomId];
  let room = controllerRoom(world);
  function arrival(spawn: { x: number; y: number }, facing: -1 | 1 = 1) {
    const player = createPlayer(spawn); player.facing = facing;
    player.grounded = false; player.animation = 'jump'; player.animationLabel = 'falling'; return player;
  }
  let player = arrival(world.start);
  let camera = positionCamera(player, world);
  let tick = 0;
  let ready = false;
  let paused = false;
  let started = false;
  let canSave = false;
  let approach: ApproachState | undefined;
  let selectedItem: string | undefined;
  let pointer = { x: 320, y: 240, held: false, inside: false };
  let pressed: { target?: InteractionTarget; x: number; y: number; time: number } | undefined;
  let scenario: { direction: -1 | 0 | 1; jump: boolean; down?: boolean; until: number } | undefined;
  let movementTrace: MovementTrace | undefined;
  let recording = false;
  let traceStatus = 'No recording yet.';
  let saveQueue = Promise.resolve(true);
  let travelling = false;
  let beginning = false;
  const savedRevisions = new Map<string, number>();
  let lastCheckpointTick = 0;
  const images = new Map<string, HTMLImageElement>();
  async function image(src: string) {
    if (images.has(src)) return;
    const asset = new Image(); asset.src = src;
    await asset.decode(); images.set(src, asset);
  }
  function notify(text: string) { shell.notify(text); }
  function refreshUI() {
    shell.updateHud({
      roomName: world.name,
      islandName: islandForRoom(world.id)?.name ?? 'Poptropica',
      itemCount: profile.inventory.length,
      selectedItemName: selectedItem ? resolveItem(profile, adventure, selectedItem).name : undefined,
    });
  }
  function checkpoint() {
    if (profile && player.grounded && !player.climbing && !player.rolling && !player.pendingJump)
      profile = moveProfile(profile, { roomId: world.id, spawn: { x: player.x, y: player.y }, facing: player.facing }, adventure);
  }
  function save(): Promise<boolean> {
    if (!canSave) return Promise.resolve(false);
    checkpoint();
    const snapshot = structuredClone(profile);
    shell.setSaveStatus('Saving guest progress…');
    saveQueue = saveQueue.catch(() => false).then(async () => {
      try {
        await store.save(snapshot, adventure, { expectedRevision: savedRevisions.get(snapshot.id) ?? null });
        savedRevisions.set(snapshot.id, snapshot.revision);
        if (profile.id === snapshot.id && profile.revision === snapshot.revision) shell.setSaveStatus('Guest progress saved in this browser.');
        return true;
      } catch (error) {
        console.error(error);
        shell.setSaveStatus(`Couldn’t save. ${error instanceof Error ? error.message : 'Please try Save again.'}`);
        return false;
      }
    });
    return saveQueue;
  }
  const ui = mountAdventureUI(stage, adventure, {
    choice(targetId, choiceId) {
      const result = adventure.props?.[targetId] ? interactProp(profile, adventure, targetId, choiceId) : interactNpc(profile, adventure, targetId, choiceId);
      apply(result, targetId);
    },
    selectItem(itemId) { selectedItem = itemId; cancelPointer(); refreshUI(); notify(`Select an object or person to use ${resolveItem(profile, adventure, itemId).name}.`); },
    close() { cancelPointer(); canvas.focus(); },
    itemIcon(itemId, current) { return resolveItem(current, adventure, itemId).iconSprite; },
    islandName() { return islandForRoom(world.id)?.name ?? 'Poptropica'; },
  });
  function apply(result: AdventureTransition, npcId?: string) {
    profile = result.profile;
    if (result.changed) { save(); refreshUI(); }
    if (result.dialogue && npcId) { cancelPointer(); ui.conversation(npcId, result.dialogue); }
    else if (result.outcome === 'no-match') notify('That item does not seem useful here.');
  }
  function activeRoom(): WorldRoom {
    return { ...world,
      npcs: world.npcs.filter(npc => matchesCondition(profile, npc.when) && matchesCondition(profile, adventure.npcs[npc.dialogueId]?.when)),
      props: world.props?.filter(prop => matchesCondition(profile, prop.when) && matchesCondition(profile, adventure.props?.[prop.interactionId]?.when)),
      pickups: world.pickups.filter(item => !profile.collectedPickups.includes(item.id) && !profile.removedItems.includes(item.itemId) && matchesCondition(profile, item.when) && matchesCondition(profile, adventure.pickups[item.id]?.when)),
    };
  }
  function clearTrace() {
    recording = false; movementTrace = undefined; traceStatus = 'No recording yet.';
    if (traceField) traceField.hidden = true;
  }
  async function enterRoom(roomId: string, spawn: { x: number; y: number }, facing: -1 | 1 = player.facing, candidate = profile): Promise<boolean> {
    const next = rooms[roomId];
    if (!next) { notify('This route is still being restored.'); return false; }
    ready = false; cancelPointer(); ui.hide();
    shell.showLoading(`Loading ${next.name}`);
    try {
      await Promise.all([...new Set([...next.layers.map(layer => layer.src), ...next.npcs.map(npc => npc.sprite.src), ...next.pickups.map(item => item.sprite.src), ...(next.props ?? []).map(prop => prop.sprite.src)])].map(image));
      world = next; reference = islandForRoom(world.id)?.id === 'early'; room = controllerRoom(world); player = arrival(spawn, facing); camera = positionCamera(player, world);
      tick = 0; lastCheckpointTick = 0; resetCharacterPose(); clearTrace(); selectedItem = undefined;
      profile = moveProfile(candidate, { roomId, spawn, facing }, adventure);
      refreshUI(); void save(); ready = true; shell.showGame(); return true;
    } catch (error) {
      console.error(error); ready = true; shell.showGame();
      notify('Couldn’t load that place. Your current island and progress are still here.'); return false;
    }
  }
  function activate(target: InteractionTarget) {
    if (target.id === 'board-blimp' || target.id === 'sf-blimp') { openWorldMap(); return; }
    if (target.kind === 'exit') {
      const exit = world.exits.find(exit => exit.id === target.id);
      if (exit) {
        if (!matchesCondition(profile, exit.when)) { notify(exit.lockedMessage ?? 'Follow the clues and collect the items you need before taking this route.'); return; }
        void enterRoom(exit.destination.roomId, exit.destination.spawn);
      }
    } else if (target.kind === 'pickup') {
      const result = collectItem(profile, adventure, target.id); apply(result);
      if (result.changed) notify(`You found ${adventure.items[world.pickups.find(item => item.id === target.id)!.itemId].name}! Open Items to use it.`);
    } else if (target.kind === 'prop') {
      const prop = world.props?.find(prop => prop.id === target.id);
      if (!prop || !matchesCondition(profile, prop.when)) return;
      const result = selectedItem ? useItem(profile, adventure, selectedItem, prop.interactionId) : interactProp(profile, adventure, prop.interactionId);
      if (result.changed) selectedItem = undefined;
      apply(result, prop.interactionId); refreshUI();
    } else {
      const npc = world.npcs.find(npc => npc.id === target.id)!;
      if (selectedItem) {
        const result = useItem(profile, adventure, selectedItem, npc.dialogueId);
        if (result.changed) selectedItem = undefined;
        apply(result, npc.dialogueId); refreshUI();
      } else apply(interactNpc(profile, adventure, npc.dialogueId), npc.dialogueId);
    }
  }
  async function begin(next: GuestProfile) {
    if (beginning || travelling) return;
    beginning = true; cancelPointer(); ui.hide(); profile = next; canSave = false;
    try {
      if (await enterRoom(profile.currentRoom, profile.spawn, profile.facing)) {
        canSave = true; void save();
      } else {
        ready = false;
        shell.showTitle({ canContinue: true, copy: 'Couldn’t load your island. Try Returning Player again. Your saved progress is preserved.' });
      }
    } finally { beginning = false; }
  }
  function showTitle() {
    if (beginning || travelling || shell.screen === 'loading' || shell.screen === 'title') return;
    if (canSave) void save();
    cancelPointer(); ui.hide(); ready = false;
    shell.showTitle({
      canContinue: !!profile,
      copy: 'Continue your adventure or begin a new one. Existing guests remain saved.',
    });
  }
  function openWorldMap() {
    if (!ready || beginning || travelling) return;
    cancelPointer(); ui.hide();
    shell.showMap(Object.values(islands), islandForRoom(world.id)?.id);
  }
  async function travel(islandId: keyof typeof islands) {
    if (travelling || !ready || !Object.hasOwn(islands, islandId)) return;
    travelling = true; cancelPointer(); ready = false;
    const departureSaved = await save();
    if (!departureSaved) { ready = true; travelling = false; notify('Your progress could not be saved. Please save again before travelling.'); return; }
    canSave = false;
    const destination = islands[islandId];
    shell.showTravel(destination.name);
    const candidate = travelToIsland(profile, islandId);
    await new Promise(resolve => setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 1100));
    canSave = true;
    await enterRoom(candidate.currentRoom, candidate.spawn, candidate.facing, candidate);
    travelling = false; ready = true;
  }
  shell.bind({
    newGuest(name) {
      void begin(createProfile(adventure, { name: name.trim() || 'Curious Traveler' }));
    },
    continueGuest() { if (profile) void begin(profile); },
    title: showTitle,
    save() { void save(); },
    inventory() {
      if (!canPlay()) return;
      cancelPointer(); ui.inventory(profile);
    },
    cancelItem() { selectedItem = undefined; cancelPointer(); refreshUI(); },
    returnToEntrance() { void enterRoom(world.id, world.start); },
    menu() {
      if (!ready || beginning || travelling) return;
      cancelPointer(); ui.hide(); shell.showMenu();
    },
    resume() { shell.showGame(); canvas.focus(); },
    map: openWorldMap,
    travel(islandId) { void travel(islandId); },
    closeMap() { if (beginning || travelling) return; cancelPointer(); shell.showGame(); canvas.focus(); },
  });
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      cancelPointer();
      if (beginning || travelling || shell.screen === 'loading' || shell.screen === 'title') return;
      ui.hide();
      if (shell.screen === 'menu' || shell.screen === 'map') shell.showGame();
      selectedItem = undefined; if (profile) refreshUI();
    }
  });
  function canPlay() { return ready && !shell.blocksGameplay && !ui.open; }
  function updatePointer(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) * 640 / rect.width;
    pointer.y = (event.clientY - rect.top) * 480 / rect.height;
    pointer.inside = pointer.x >= 0 && pointer.x <= 640 && pointer.y >= 0 && pointer.y <= 480;
  }
  canvas.addEventListener('pointermove', updatePointer);
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !canPlay()) return;
    event.preventDefault(); canvas.focus(); updatePointer(event); pointer.held = true;
    approach = undefined; scenario = undefined;
    pressed = { target: interactionAt({ x: pointer.x + camera.x, y: pointer.y + camera.y }), x: pointer.x, y: pointer.y, time: performance.now() };
    canvas.setPointerCapture(event.pointerId);
  });
  function release() { pointer.held = false; }
  canvas.addEventListener('pointerup', event => {
    const pending = pressed;
    updatePointer(event); release(); pressed = undefined;
    if (canPlay() && pending?.target && performance.now() - pending.time < 650 && Math.hypot(pointer.x - pending.x, pointer.y - pending.y) < 12)
      approach = createApproach(pending.target);
  });
  function cancelPointer() { release(); pressed = undefined; approach = undefined; scenario = undefined; }
  canvas.addEventListener('pointercancel', cancelPointer);
  canvas.addEventListener('lostpointercapture', () => { release(); pressed = undefined; });
  canvas.addEventListener('pointerleave', () => { if (!pointer.held) pointer.inside = false; });
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  window.addEventListener('blur', cancelPointer);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelPointer(); if (ready) save(); } });
  function input(): PlayerInput {
    if (scenario && tick < scenario.until) return {
      x: player.x + scenario.direction * 300, y: player.y + (scenario.down ? 80 : scenario.jump ? -240 : -65), held: true,
    };
    scenario = undefined;
    return { x: pointer.x + camera.x, y: pointer.y + camera.y, held: pointer.held };
  }
  function step() {
    let controls = input();
    if (approach) {
      const result = stepApproach(approach, player); approach = result.state; controls = result.input;
      if (result.status === 'reached') { const target = approach.target; approach = undefined; activate(target); return; }
      if (result.status === 'blocked') { approach = undefined; notify('Move closer to reach that.'); }
    }
    const previous = { x: player.x, y: player.y };
    stepPlayerMovement(player, controls, room);
    stepCamera(camera, player, world);
    advancePlayerTimeline(player); tick += 1;
    advanceCharacter({ ...player, tick, pointer: pointer.inside ? { x: pointer.x + camera.x, y: pointer.y + camera.y } : undefined });
    for (const npc of activeRoom().npcs) if (npc.avatar)
      advanceCharacter({ id: npc.id, x: npc.x, y: npc.y, facing: player.x > npc.x ? 1 : -1, animationLabel: 'stand', animationTick: tick, tick, appearance: npc.avatar, pointer: { x: player.x, y: player.y - 65 } });
    if (recording && movementTrace) {
      recording = recordFrame(movementTrace, controls, player, camera);
      traceStatus = `${recording ? 'Recording' : 'Recording limit reached'}: ${movementTrace.frames.length} source ticks.`;
    }
    const boundary = findBoundaryExit(world, previous, player);
    if (boundary && matchesCondition(profile, boundary.when)) { void enterRoom(boundary.destination.roomId, boundary.destination.spawn); return; }
    if (player.y > Math.max(world.height, world.baseGround) + 80 || player.x <= 0 || player.x >= world.width) {
      shell.showBoundary(reference ? 'This part of the old island is outside the current adventure.' : 'The next district begins at its marked street sign.');
      cancelPointer();
    }
    if (tick - lastCheckpointTick >= SOURCE_FPS * 3 && player.grounded && player.vx === 0 && player.vy === 0) {
      lastCheckpointTick = tick; const revision = profile.revision; checkpoint(); if (profile.revision !== revision) save();
    }
  }
  function layer(foreground: boolean) {
    for (const asset of world.layers) if (asset.foreground === foreground && (!profile || matchesCondition(profile, asset.when))) {
      const img = images.get(asset.src); if (img) context.drawImage(img, asset.x - camera.x * asset.parallax, asset.y - camera.y * asset.parallax, asset.width, asset.height);
    }
  }
  function sprite(asset: SpriteAsset, x: number, y: number) {
    const img = images.get(asset.src); if (img) context.drawImage(img, x - asset.originX, y - asset.originY, asset.width, asset.height);
  }
  function interactionAt(point: { x: number; y: number }): InteractionTarget | undefined {
    const island = islandForRoom(world.id);
    if (island && world.id === island.blimp.roomId) {
      const b = island.blimp.bounds;
      if (point.x >= b.x && point.x <= b.x + b.width && point.y >= b.y && point.y <= b.y + b.height)
        return { kind: 'exit', id: 'board-blimp', target: island.blimp.approach, steerTarget: island.blimp.approach };
    }
    return hitInteraction(activeRoom(), point);
  }
  function cursor() {
    if (!pointer.inside || !canPlay()) return;
    const target = interactionAt({ x: pointer.x + camera.x, y: pointer.y + camera.y });
    const cue = getPointerCue(player, { x: pointer.x + camera.x, y: pointer.y + camera.y });
    const meta = city2.cursors[cue.type];
    context.save(); context.translate(pointer.x, pointer.y); context.rotate(cue.rotation * Math.PI / 180);
    context.scale(city2.cursors.scale, city2.cursors.scale); context.globalAlpha = city2.cursors.alpha;
    if (cue.type === 'side' || cue.type === 'up') {
      context.drawImage(images.get(meta.head.src)!, -meta.head.hotspot.x, -meta.head.hotspot.y);
      const tail = 'tail' in meta ? meta.tail : city2.cursors.tail;
      context.translate(tail.x, 0); context.scale(cue.baseScale / 100, 1);
      context.drawImage(images.get(tail.src)!, -tail.hotspot.x, -tail.hotspot.y);
    } else context.drawImage(images.get(meta.src)!, -meta.hotspot.x, -meta.hotspot.y);
    context.restore();
    if (target) {
      const label = target.id === 'board-blimp' || target.id === 'sf-blimp' ? 'TRAVEL' : target.kind === 'npc' ? selectedItem ? 'USE ITEM' : `TALK TO ${world.npcs.find(n => n.id === target.id)?.name.toUpperCase() ?? 'SOMEONE'}` : target.kind === 'pickup' ? 'PICK UP' : target.kind === 'prop' ? selectedItem ? 'USE ITEM' : (world.props?.find(p => p.id === target.id)?.name ?? 'INSPECT').toUpperCase() : world.exits.find(exit => exit.id === target.id)!.label.toUpperCase();
      context.save(); context.font = 'bold 14px Arial'; context.textAlign = 'center'; context.lineWidth = 4; context.strokeStyle = '#fff'; context.fillStyle = '#164b7c';
      const maxLabelWidth = 624, halfWidth = Math.min(context.measureText(label).width, maxLabelWidth) / 2;
      const x = Math.max(halfWidth + 8, Math.min(632 - halfWidth, pointer.x)), y = Math.max(20, pointer.y - 20);
      context.strokeText(label, x, y, maxLabelWidth); context.fillText(label, x, y, maxLabelWidth); context.restore();
    }
  }
  let diagnostics: HTMLPreElement | undefined;
  let traceField: HTMLTextAreaElement | undefined;
  if (new URLSearchParams(location.search).has('debug')) {
    const panel = document.createElement('section'); panel.className = 'debug'; panel.setAttribute('aria-label', 'Movement diagnostics');
    panel.innerHTML = `<strong>Movement diagnostics · 31 source ticks per second</strong><div><button data-test="left">Run left</button><button data-test="right">Run right</button><button data-test="jump">Jump</button><button data-test="down">Aim down</button><button data-test="stop">Release</button><button data-test="pause">Pause / resume</button><button data-test="step">Single tick</button><button data-test="collision">Show collision</button><button data-test="rope">Rope test</button></div><div><button data-test="record">Record trace</button><button data-test="record-stop">Stop recording</button><button data-test="replay">Verify replay</button><button data-test="view">View trace</button><button data-test="download">Download trace</button></div><pre aria-live="off"></pre><textarea hidden readonly aria-label="Movement trace JSON" spellcheck="false"></textarea>`;
    app.querySelector('main')!.append(panel); diagnostics = panel.querySelector('pre')!;
    traceField = panel.querySelector('textarea')!;
    panel.addEventListener('click', e => {
      const action = (e.target as HTMLElement).dataset.test;
      if (action === 'left' || action === 'right' || action === 'jump') scenario = { direction: action === 'left' ? -1 : 1, jump: action === 'jump', until: tick + (action === 'jump' ? 5 : 310) };
      if (action === 'down') scenario = { direction: 0, jump: false, down: true, until: tick + 310 };
      if (action === 'stop') { scenario = undefined; release(); }
      if (action === 'pause') paused = !paused;
      if (action === 'step') { paused = true; step(); }
      if (action === 'collision') showPlatforms = !showPlatforms;
      if (action === 'rope') {
        recording = false; movementTrace = undefined; traceStatus = 'Rope fixture loaded; start a new recording.';
        traceField!.hidden = true;
        shell.showGame();
        const rope = world.ropes[0];
        if (!rope) { notify('No rope in this room.'); return; }
        player = createPlayer({ x: rope.x, y: (rope.bounds?.y ?? rope.y) + rope.height - 20 });
        player.grounded = false; camera = positionCamera(player, world); resetCharacterPose();
        pointer = { x: player.x - camera.x, y: player.y - camera.y - 200, held: true, inside: true };
        scenario = undefined;
      }
      if (action === 'record' && ready) { movementTrace = createTrace(player, camera, world.id, [...world.sources, ...characterSourceFiles()]); recording = true; traceStatus = 'Recording: 0 source ticks.'; traceField!.hidden = true; }
      if (action === 'record-stop') { recording = false; traceStatus = `Stopped: ${movementTrace?.frames.length ?? 0} source ticks.`; }
      if (action === 'replay' && movementTrace) {
        recording = false;
        const result = replayTrace(movementTrace, room, world);
        traceStatus = result.matched ? `Replay matches all ${result.frames} recorded ticks.` : `Replay differs at tick ${result.mismatchAt}.`;
      }
      if (action === 'download' && movementTrace) {
        const url = URL.createObjectURL(new Blob([JSON.stringify(movementTrace, null, 2)], { type: 'application/json' }));
        const anchor = document.createElement('a'); anchor.href = url; anchor.download = `early-${world.id}-native-trace.json`;
        anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      if (action === 'view' && movementTrace) {
        recording = false;
        traceField!.value = JSON.stringify(movementTrace, null, 2);
        traceField!.hidden = false;
        traceStatus = `Showing ${movementTrace.frames.length} source ticks. Recording stopped.`;
      }
    });
  }
  let showPlatforms = false;
  function draw() {
    context.clearRect(0, 0, 640, 480); context.fillStyle = '#139ffe'; context.fillRect(0, 0, 640, 480);
    layer(false);
    context.save(); context.translate(-camera.x, -camera.y);
    if (profile) {
      const active = activeRoom();
      for (const prop of active.props ?? []) sprite(prop.sprite, prop.x, prop.y);
      for (const npc of active.npcs) {
        if (npc.avatar) drawCharacter(context, { id: npc.id, x: npc.x, y: npc.y, facing: player.x > npc.x ? 1 : -1, animationLabel: 'stand', animationTick: tick, tick, appearance: npc.avatar, pointer: { x: player.x, y: player.y - 65 } });
        else sprite(npc.sprite, npc.x, npc.y);
      }
      for (const item of active.pickups) {
        const bob = Math.sin(tick / 12) * 2; sprite(item.sprite, item.x, item.y + bob);
        if (!reference) { context.save(); context.strokeStyle = '#fff8b7'; context.lineWidth = 2; context.beginPath(); context.arc(item.x, item.y - 18 + bob, 24, 0, Math.PI * 2); context.stroke(); context.restore(); }
      }
    }
    drawCharacter(context, { ...player, tick, pointer: pointer.inside ? { x: pointer.x + camera.x, y: pointer.y + camera.y } : undefined });
    if (showPlatforms) {
      context.lineWidth = 2; context.strokeStyle = '#f05'; context.beginPath();
      for (const p of room.platforms) { context.moveTo(p.x, p.y); context.lineTo(p.x + p.width, p.y2 ?? p.y); }
      context.stroke();
      for (const wall of world.walls) { const b = wall.bounds; if (!b) continue; context.strokeStyle = '#f05'; context.strokeRect(b.x, b.y, b.width, b.height); }
      for (const rope of world.ropes) { const b = rope.bounds; if (!b) continue; context.strokeStyle = '#ffdb00'; context.strokeRect(b.x, b.y, b.width, b.height); }
    }
    context.restore(); layer(true); cursor();
    if (diagnostics) diagnostics.textContent = `${world.id} · tick ${tick} · ${paused ? 'paused' : 'running'}\nx ${player.x.toFixed(2)} · y ${player.y.toFixed(2)} · vx ${player.vx.toFixed(2)} · vy ${player.vy.toFixed(2)}\n${player.animationLabel} +${player.animationTick} · ${player.climbing ? 'climbing' : player.grounded ? 'grounded' : 'airborne'} · facing ${player.facing}\ncamera ${camera.x.toFixed(1)}, ${camera.y.toFixed(1)} · ${approach ? `approaching ${approach.target.id}` : 'free movement'}\n${traceStatus}`;
    shell.update(performance.now());
  }
  let last = 0, accumulator = 0;
  function frame(now: number) {
    if (!last) last = now;
    accumulator += Math.min(100, now - last); last = now;
    while (accumulator >= 1000 / SOURCE_FPS) {
      if (canPlay() && !paused && !document.hidden) step();
      accumulator -= 1000 / SOURCE_FPS;
    }
    draw(); requestAnimationFrame(frame);
  }
  async function start() {
    try {
      const assets = new Set<string>(world.layers.map(layer => layer.src));
      for (const state of ['side', 'up', 'down', 'none'] as const) { assets.add(city2.cursors[state].src); assets.add(city2.cursors[state].head.src); }
      assets.add(city2.cursors.tail.src); assets.add(city2.cursors.up.tail.src);
      for (const item of Object.values(adventure.items)) assets.add(item.iconSprite);
      await Promise.all([loadCharacterAssets(), ...[...assets].map(image)]);
      if (!started) { started = true; requestAnimationFrame(frame); }
      try {
        let saved = await store.load(adventure);
        if (!saved) {
          const previous = createProfileStore();
          try { const old = await previous.load(earlyAdventure); if (old) saved = migrateProfileToWorld(old); } finally { await previous.close(); }
          if (saved) await store.save(saved, adventure, { expectedRevision: null });
        }
        if (saved) {
          savedRevisions.set(saved.id, saved.revision);
          profile = saved;
          shell.showTitle({ canContinue: true, copy: `Welcome back, ${saved.name}. Your adventure is ready to continue.` });
          shell.setSaveStatus('A saved guest was found in this browser.');
        } else {
          profile = createProfile(adventure);
          shell.showTitle({ canContinue: false });
        }
      } catch (error) {
        console.error(error);
        shell.showTitle({ canContinue: false, copy: `${error instanceof Error ? error.message : 'Browser storage is unavailable.'} You can explicitly start another guest.` });
        shell.setSaveStatus('Your existing save has not been changed.');
      }
    } catch (error) {
      console.error(error); shell.showLoadError(() => location.reload());
    }
  }
  void start();

}
