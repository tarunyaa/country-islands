import {
  hasCharacterSave, readLastScene, writeLastScene, readPreferences,
  writePreferences, snapshotSave, validateSave, restoreSave, removeSave,
  readNewCharacterPending, writeNewCharacterPending,
} from './saves.js';
import { normalizeLegacySharedObject } from './amf-compat.js';
import { buildLaunchUrl } from '../services/launch-page.js';

/**
 * Host adapter for the preserved AS2 Flashpoint curation. The original SWFs
 * retain movement, rendering, scene scripts, inventory and character creation.
 * Startup/callback contract: preserved /base.php and /flashpoint/customSource/.
 * Ruffle API: https://github.com/ruffle-rs/ruffle/wiki/Using-Ruffle#javascript-api
 */
export const RUFFLE_VERSION = '0.8.0';
let mounted = false;
let ruffleLoading;

function sameOriginUrl(value, base = window.location.href) {
  const url = new URL(value, base);
  if (url.origin !== window.location.origin) throw new Error('Game and runtime files must be served from this site.');
  return url;
}

async function loadRuffle(settings) {
  if (ruffleLoading) return ruffleLoading;
  const scriptUrl = sameOriginUrl(settings.scriptUrl || '/ruffle/ruffle.js');
  const publicPath = sameOriginUrl(settings.publicPath || '/ruffle/').href;
  window.RufflePlayer = window.RufflePlayer || {};
  window.RufflePlayer.config = {
    ...window.RufflePlayer.config,
    publicPath,
    polyfills: false,
    favorFlash: false,
    autoplay: 'on',
    unmuteOverlay: 'visible',
    allowScriptAccess: true,
    quality: 'high',
    // Preserved base.php embeds with scale="noscale"; SWFs may still change it.
    scale: 'noScale',
    forceScale: false,
    // Keep original external links enabled. The patched room-change callback
    // uses a validated root GET to preserve document unload on static hosting.
    openUrlMode: 'allow',
    socketProxy: [],
    splashScreen: false,
  };
  ruffleLoading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = scriptUrl.href;
    script.dataset.classicRuffle = RUFFLE_VERSION;
    script.onload = () => {
      const source = window.RufflePlayer?.newest?.();
      if (!source) reject(new Error('Ruffle loaded without its player API.'));
      else resolve(source);
    };
    script.onerror = () => {
      ruffleLoading = undefined;
      reject(new Error(`Could not load the pinned Ruffle runtime (${scriptUrl.pathname}).`));
    };
    document.head.append(script);
  });
  return ruffleLoading;
}

export async function mountClassicGame({ container, manifestUrl = '/library-manifest.json', manifest: suppliedManifest, initialScene, sourceDiagnostics = false, onStatus = () => {} } = {}) {
  if (!(container instanceof HTMLElement)) throw new TypeError('Provide a game container element.');
  if (mounted) throw new Error('Only one Classic game may be mounted on a page.');
  mounted = true;
  let manifest;
  try {
    if (suppliedManifest) manifest = suppliedManifest;
    else {
      const response = await fetch(sameOriginUrl(manifestUrl));
      if (!response.ok) throw new Error(`Game manifest could not load (${response.status}).`);
      manifest = await response.json();
    }
    if (manifest.schema !== 1 || !manifest.entry?.swf || !manifest.entry.flashvars) throw new Error('Unsupported game library manifest.');
  } catch (error) { mounted = false; throw error; }

  const gameBase = sameOriginUrl(manifest.gameBase || '/');
  if (!gameBase.pathname.endsWith('/')) gameBase.pathname += '/';
  const entry = manifest.entry;
  const fileSet = new Set((manifest.files || []).map((file) => file.path.replace(/^content\/www\.poptropica\.com\//, '')));
  const id = /^[A-Za-z][A-Za-z0-9_]{0,100}$/;
  const validScene = (value) => value && id.test(value.island) && id.test(value.scene || value.room) && (
    fileSet.has(`scenes/island${value.island}/scene${value.scene || value.room}.swf`) ||
    fileSet.has(`scenes/Global/scene${value.scene || value.room}.swf`)
  );
  const defaultScene = { island: entry.flashvars.island, scene: entry.flashvars.desc, startupPath: entry.flashvars.startup_path };
  if (!validScene(defaultScene)) { mounted = false; throw new Error('The manifest entry room is missing from the library.'); }
  const virtualScene = (value) => value && id.test(value.island) && id.test(value.scene) &&
    (value.scene === 'FlashpointIslandRestart' || value.scene.startsWith('Ad')) &&
    [...fileSet].some((file) => file.startsWith(`scenes/island${value.island}/`));
  const launchScene = initialScene ? {
    island: initialScene.island,
    scene: initialScene.scene || initialScene.room,
    startupPath: initialScene.startupPath || entry.flashvars.startup_path,
  } : null;
  if (launchScene && (!(validScene(launchScene) || virtualScene(launchScene)) || !id.test(launchScene.startupPath))) {
    mounted = false;
    throw new Error('The requested launch room is not installed in this game library.');
  }

  const root = document.createElement('div');
  root.className = 'classic-runtime';
  root.setAttribute('aria-label', 'Original Poptropica AS2 game');
  const stage = document.createElement('div');
  stage.className = 'classic-stage';
  const mainSlot = document.createElement('div');
  mainSlot.className = 'classic-main';
  const extraSlot = document.createElement('div');
  extraSlot.className = 'classic-extra';
  extraSlot.hidden = true;
  stage.append(mainSlot, extraSlot);
  root.append(stage);
  container.append(root);

  let destroyed = false;
  let mainPlayer;
  let extraPlayer;
  let generation = 0;
  let startMode = false;
  let awaitingNewCharacter = readNewCharacterPending();
  let currentScene = defaultScene;
  let preferences = readPreferences();
  let stageWidth = Number(entry.width) || 1010;
  let stageHeight = Number(entry.height) || 645;
  const history = [];
  const originals = new Map();
  const status = (type, detail = {}) => {
    if (destroyed) return;
    const event = { type, ...detail, time: new Date().toISOString() };
    history.push(event);
    if (history.length > 150) history.shift();
    onStatus(event);
    container.dispatchEvent(new CustomEvent('classic-status', { detail: event }));
  };
  const reportError = (error) => status('error', { message: error instanceof Error ? error.message : String(error) });
  const gameUrl = (path) => sameOriginUrl(path.replace(/^\//, ''), gameBase).href;
  const defer = (work) => { queueMicrotask(() => { if (!destroyed) Promise.resolve().then(work).catch(reportError); }); };
  const setGlobal = (name, value) => {
    if (!originals.has(name)) originals.set(name, Object.getOwnPropertyDescriptor(window, name));
    Object.defineProperty(window, name, { configurable: true, writable: true, value });
  };

  function fit() {
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    stage.style.width = `${stageWidth}px`;
    stage.style.height = `${stageHeight}px`;
    stage.style.transform = `scale(${Math.min(width / stageWidth, height / stageHeight)})`;
  }
  function dimensions(width, height, helperHeight = 0) {
    stageWidth = width;
    stageHeight = height + helperHeight;
    mainSlot.style.width = `${width}px`;
    mainSlot.style.height = `${height}px`;
    extraSlot.style.width = `${width}px`;
    extraSlot.style.height = `${helperHeight}px`;
    fit();
  }
  const resize = new ResizeObserver(fit);
  resize.observe(container);

  const ruffle = await loadRuffle(manifest.ruffle || {}).catch((error) => {
    mounted = false;
    resize.disconnect();
    root.remove();
    throw error;
  });
  const rewriteRules = [
    [/^https?:\/\/(?:www\.)?poptropica\.com\/(.*)$/i, `${gameBase.href}$1`],
    [/^https?:\/\/static\.poptropica\.com\/(.*)$/i, `${gameBase.href}$1`],
  ];
  // Opt-in local QA only; normal reference assets remain pinned and unchanged.
  const diagnosticMode = sourceDiagnostics === true && ['localhost', '127.0.0.1'].includes(window.location.hostname);
  if (diagnosticMode) {
    rewriteRules.unshift([/^https?:\/\/(?:(?:www\.)?poptropica\.com|(?:localhost|127\.0\.0\.1)(?::\d+)?)\/char\.swf(?:\?.*)?$/, `${gameBase.origin}/__source_diagnostics/char.swf`]);
    rewriteRules.unshift([/^https?:\/\/(?:(?:www\.)?poptropica\.com|(?:localhost|127\.0\.0\.1)(?::\d+)?)\/gameplay\.swf(?:\?.*)?$/, `${gameBase.origin}/__source_diagnostics/gameplay.swf`]);
  }

  function makePlayer(slot, kind) {
    slot.replaceChildren();
    const player = ruffle.createPlayer();
    player.setAttribute('aria-label', kind === 'game' ? 'Poptropica game' : 'Preserved game save controls');
    slot.append(player);
    player.addEventListener('loadedmetadata', () => status('metadata', { player: kind, metadata: player.ruffle().metadata }));
    player.addEventListener('loadeddata', () => status('swf-loaded', {
      player: kind,
      // This signal concerns the root SWF, not the completion of nested scene loads.
      gameplayReady: false,
      room: currentScene.scene,
      island: currentScene.island,
    }));
    player.ruffle().traceObserver = (message) => status('trace', { player: kind, message });
    return player;
  }

  function normalizeLegacySaves() {
    const storage = window.localStorage;
    const changes = [];
    for (const name of ['Char', 'TransitToken']) {
      const key = `${window.location.hostname}//${name}`;
      const original = storage.getItem(key);
      if (!original) continue;
      let normalized;
      try {
        normalized = normalizeLegacySharedObject(original);
        if (normalized.name !== name) throw new Error('The SharedObject name does not match its storage key.');
      }
      catch (error) { throw new Error(`The ${name} save could not be prepared for the original AS2 game. Its bytes were preserved.`, { cause: error }); }
      if (normalized.changed) changes.push({ name, key, original, ...normalized });
    }
    if (!changes.length) return;
    const createdBackups = [];
    try {
      // Keep the first pre-conversion bytes separately from the game's own LSOs.
      // The normal save exporter ignores these adapter recovery copies.
      for (const change of changes) {
        const backupKey = `poptropica-classic:amf-original:v1:${change.key}`;
        if (storage.getItem(backupKey) === null) {
          storage.setItem(backupKey, change.original);
          createdBackups.push(backupKey);
        }
      }
      for (const change of changes) storage.setItem(change.key, change.base64);
    } catch (error) {
      try {
        for (const change of changes) storage.removeItem(change.key);
        for (const key of createdBackups) storage.removeItem(key);
        for (const change of changes) storage.setItem(change.key, change.original);
      } catch (rollbackError) {
        throw new Error('Browser storage blocked save conversion and restoring all original bytes.', { cause: new AggregateError([error, rollbackError]) });
      }
      throw new Error('Browser storage could not hold the compatible save and its original backup. The original save was preserved.', { cause: error });
    }
    status('save-normalized', { objects: changes.map(({ name, sourceEncoding, targetEncoding }) => ({ name, sourceEncoding, targetEncoding })) });
  }

  async function loadMain(path, parameters) {
    const epoch = ++generation;
    mainPlayer?.remove();
    mainPlayer = undefined;
    if (path === entry.swf && parameters.desc !== 'Home') {
      // Let removed Ruffle players finish their teardown/SharedObject flush before
      // rewriting the AS3 helper's AMF3 bridge data for AVM1's AMF0 reader.
      await new Promise(resolve => setTimeout(resolve, 0));
      if (destroyed || epoch !== generation) return;
      normalizeLegacySaves();
    }
    mainPlayer = makePlayer(mainSlot, 'game');
    status('loading', { swf: path, parameters });
    await mainPlayer.ruffle().load({
      url: gameUrl(path),
      base: gameBase.href,
      parameters: diagnosticMode ? { ...parameters, classic_source_diagnostics: '1' } : parameters,
      allowScriptAccess: true,
      urlRewriteRules: rewriteRules,
    });
    if (destroyed || epoch !== generation) return;
    // load() resolves during SWF setup. Never promote this to gameplay-ready.
    status('swf-started', { swf: path, room: currentScene.scene, island: currentScene.island });
  }

  async function loadScene(island, scene, startupPath = entry.flashvars.startup_path) {
    if (island === 'Home' && scene === 'Home') return startScreen();
    if (!virtualScene({ island, scene }) && !validScene({ island, scene })) throw new Error(`This game library has no room ${island}/${scene}.`);
    if (!id.test(startupPath)) throw new Error('Invalid startup path.');
    currentScene = { island, scene, startupPath };
    startMode = false;
    extraPlayer?.remove();
    extraPlayer = undefined;
    extraSlot.hidden = true;
    dimensions(Number(entry.width) || 1010, Number(entry.height) || 645);
    const parameters = { ...entry.flashvars, desc: scene, island, startup_path: startupPath };
    if (preferences.charLazyLoad) parameters.charLazyLoad = '1';
    let swf = entry.swf;
    let helper = false;
    if (scene === 'FlashpointIslandRestart') { swf = 'flashpoint/restartIsland.swf'; helper = true; }
    else if (scene.startsWith('Ad') && !preferences.adsEnabled) { swf = 'flashpoint/adSkip.swf'; helper = true; }
    else if (awaitingNewCharacter) {
      awaitingNewCharacter = false;
      writeNewCharacterPending(false);
      swf = 'flashpoint/createUser.swf';
      helper = true;
    }
    if (!helper) {
      writeLastScene(currentScene);
      // Skip/restart helpers consume a transient token before calling this real
      // room. Reload the destination, not the now-consumed helper route.
      if (validScene(currentScene)) {
        window.history.replaceState(window.history.state, '', buildLaunchUrl(gameBase, currentScene).href);
      }
      status('room-requested', { room: scene, island, source: 'original-wrapper', gameplayReady: false });
    }
    await loadMain(swf, parameters);
  }

  async function startScreen() {
    generation++;
    mainPlayer?.remove();
    mainPlayer = undefined;
    extraPlayer?.remove();
    startMode = true;
    awaitingNewCharacter = false;
    currentScene = { island: 'Home', scene: 'Home', startupPath: entry.flashvars.startup_path };
    extraSlot.hidden = false;
    dimensions(800, 480, 58);
    extraPlayer = makePlayer(extraSlot, 'save-controls');
    status('loading', { swf: 'flashpoint/saveData.swf', startup: true });
    await extraPlayer.ruffle().load({
      url: gameUrl('flashpoint/saveData.swf'), base: gameBase.href,
      parameters: { desc: 'Home', island: 'Home', startup_path: entry.flashvars.startup_path, state: 'init' },
      allowScriptAccess: true, urlRewriteRules: rewriteRules,
    });
    // saveData.swf calls flashpointLoad(null,null) when its SharedObject backup is ready.
  }

  function finishStart() {
    startMode = false;
    root.dataset.interactive = 'true';
    extraPlayer?.remove();
    extraPlayer = undefined;
    extraSlot.hidden = true;
    dimensions(800, 480);
  }

  setGlobal('POSTToBase', (room, island, startupPath = entry.flashvars.startup_path) => {
    try {
      const destination = { island, scene: room };
      if (!(validScene(destination) || virtualScene(destination)) || !id.test(startupPath)) {
        throw new Error('The requested room is not installed in this game library.');
      }
      // A full navigation retains the original unload/save boundary while the
      // root query is served by private static hosting without PHP or a worker.
      window.location.assign(buildLaunchUrl(gameBase, { scene: room, island, startupPath }).href);
      return true;
    } catch (error) {
      reportError(error);
      return false;
    }
  });
  setGlobal('flashpointLoad', (island, scene, startupPath = entry.flashvars.startup_path) => {
    if (startMode && island == null && scene == null) {
      defer(() => loadMain(entry.swf, { desc: 'Home', island: 'Home', startup_path: startupPath, state: 'init' }));
    } else defer(() => loadScene(island, scene, startupPath));
    return true;
  });
  setGlobal('flashpointError', (recoverable) => reportError(new Error(recoverable ? 'The preserved game could not load a resource. Retry the room.' : 'The preserved game reported a fatal error.')));
  setGlobal('getAdStatus', () => preferences.adsEnabled);
  setGlobal('getCharLazyLoadStatus', () => preferences.charLazyLoad);
  setGlobal('setAdStatus', (enabled) => { preferences.adsEnabled = enabled === true; writePreferences(preferences); return preferences.adsEnabled; });
  setGlobal('setCharLazyLoadStatus', (enabled) => { preferences.charLazyLoad = enabled === true; writePreferences(preferences); return preferences.charLazyLoad; });
  setGlobal('getLastScene', () => {
    const last = readLastScene();
    return validScene(last) ? { island: last.island, scene: last.scene || last.room } : null;
  });
  setGlobal('sceneChange', (island, scene) => {
    if (validScene({ island, scene })) writeLastScene({ island, scene, startupPath: entry.flashvars.startup_path });
  });
  setGlobal('setInteractivity', (enabled) => { root.dataset.interactive = String(enabled !== false); });
  setGlobal('loadTrackingPixel', () => {
    if (startMode) {
      root.dataset.interactive = 'false';
      defer(() => extraPlayer?.ruffle().callExternalInterface('newUser'));
    }
  });
  setGlobal('newUserAccept', () => {
    awaitingNewCharacter = true;
    writeNewCharacterPending(true);
    defer(finishStart);
  });
  setGlobal('newUserReject', () => { defer(startScreen); });
  setGlobal('returnUser', () => {
    if (!startMode) return;
    // Unload after the caller's Flash stack unwinds, then let the helper restore
    // its backup. This mirrors the preserved wrapper's one-tick unload delay.
    defer(() => {
      mainPlayer?.remove();
      mainPlayer = undefined;
      setTimeout(() => {
        if (!destroyed && startMode) extraPlayer?.ruffle().callExternalInterface('returnUser');
      }, 1);
    });
  });
  setGlobal('returnUserAccept', () => {
    defer(() => {
      finishStart();
      const saved = readLastScene();
      const target = validScene(saved) ? saved : defaultScene;
      return loadScene(target.island, target.scene || target.room, target.startupPath || entry.flashvars.startup_path);
    });
  });
  setGlobal('returnUserReject', () => { defer(startScreen); });
  setGlobal('dbug', (message) => status('trace', { player: 'game', message: String(message) }));

  function stopPlayers() {
    generation++;
    mainPlayer?.remove();
    extraPlayer?.remove();
    mainPlayer = extraPlayer = undefined;
  }
  const api = {
    get element() { return root; },
    get player() { return mainPlayer; },
    get state() { return { room: currentScene.scene, island: currentScene.island, startScreen: startMode, ruffleVersion: RUFFLE_VERSION }; },
    getDiagnostics: () => history.slice(),
    restart: async () => {
      const saved = readLastScene();
      if (hasCharacterSave() && validScene(saved)) await loadScene(saved.island, saved.scene || saved.room, saved.startupPath || entry.flashvars.startup_path);
      else await startScreen();
    },
    exportSave: () => snapshotSave(manifest.archive?.sha256),
    importSave: async (value) => {
      validateSave(value, manifest.archive?.sha256, validScene);
      stopPlayers();
      restoreSave(value);
      preferences = readPreferences();
      awaitingNewCharacter = readNewCharacterPending();
      const target = value.lastScene || defaultScene;
      await loadScene(target.island, target.scene || target.room, target.startupPath || entry.flashvars.startup_path);
    },
    resetSave: async () => { stopPlayers(); removeSave(); preferences = readPreferences(); await startScreen(); },
    destroy: () => {
      stopPlayers();
      destroyed = true;
      resize.disconnect();
      for (const [name, descriptor] of originals) {
        if (descriptor) Object.defineProperty(window, name, descriptor);
        else delete window[name];
      }
      root.remove();
      mounted = false;
    },
  };
  try {
    const last = readLastScene();
    if (launchScene) await loadScene(launchScene.island, launchScene.scene, launchScene.startupPath);
    else if (hasCharacterSave() && validScene(last)) await loadScene(last.island, last.scene || last.room, last.startupPath || entry.flashvars.startup_path);
    else await startScreen();
  } catch (error) { api.destroy(); throw error; }
  return api;
}
