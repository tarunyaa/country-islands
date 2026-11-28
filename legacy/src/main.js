import { mountClassicGame } from './runtime/index.js';
import { installLegacyServices } from './services/browser-services.js';
import { buildLaunchUrl, parseLaunchUrl } from './services/launch-page.js';

const status = document.querySelector('#status');
let game;
function show(message) { status.textContent = message; }
function requestedScene() {
  return parseLaunchUrl(location.href) || JSON.parse(document.querySelector('#legacy-launch')?.textContent || 'null');
}

async function retireLegacyWorker() {
  // Earlier local/reference builds registered this worker. Release its control
  // through a root GET; never replay an old POST or clear browser progress.
  const controller = navigator.serviceWorker?.controller;
  if (!controller) return false;
  const script = new URL(controller.scriptURL);
  if (script.origin !== location.origin || script.pathname !== '/service-worker.js') return false;
  const registration = await navigator.serviceWorker.getRegistration('/');
  if (registration) await registration.unregister();
  show('Updating game services…');
  const scene = requestedScene();
  location.replace(scene ? buildLaunchUrl(location.href, scene).href : '/');
  return true;
}

async function startGame() {
  installLegacyServices();
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const requestedQa = new URLSearchParams(location.search).get('qa');
  const requestedSourceTrace = new URLSearchParams(location.search).get('sourceTrace');
  // Save local opt-ins before original startup canonicalizes the room URL.
  if (local && requestedQa === 'controls') sessionStorage.setItem('classic-local-input-test', '1');
  if (local && requestedQa === 'off') sessionStorage.removeItem('classic-local-input-test');
  if (local && requestedSourceTrace === '1') sessionStorage.setItem('classic-source-diagnostics', '1');
  if (local && requestedSourceTrace === 'off') sessionStorage.removeItem('classic-source-diagnostics');
  const sourceDiagnostics = local && sessionStorage.getItem('classic-source-diagnostics') === '1';
  if (sourceDiagnostics) await (await import('./dev-source-diagnostics.js')).mountSourceDiagnostics();
  game = await mountClassicGame({
    container: document.querySelector('#game'),
    manifestUrl: '/library-manifest.json',
    initialScene: requestedScene(),
    sourceDiagnostics,
    onStatus(event) {
      const kind = event?.type ?? event?.state;
      if (kind === 'trace') return;
      if (kind === 'error') show(event.message ?? 'The preserved game encountered a loading error.');
      else if (kind === 'room-requested') show(event.message ?? `Loading ${event.room ?? event.scene ?? 'room'}…`);
      else if (kind === 'swf-loaded') show('Hold the mouse to move; aim above your character to jump. Progress saves in this browser.');
      else if (event?.message) show(event.message);
    },
  });
  if (['localhost', '127.0.0.1'].includes(location.hostname)) {
    if (sessionStorage.getItem('classic-local-input-test') === '1') {
      (await import('./dev-controls.js')).mountDevControls({ enabled: true });
    }
  }
}

try {
  if (!(await retireLegacyWorker())) await startGame();
} catch (error) {
  console.error(error);
  show(`Unable to start: ${error.message}`);
}

document.querySelector('#fullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (error) { show(error.message); }
});
document.querySelector('#restart').addEventListener('click', () => location.assign('/'));
document.querySelector('#backup').addEventListener('click', async () => {
  if (!game) return show('The player has not started yet.');
  try {
    const backup = await game.exportSave();
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `classic-poptropica-save-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    show('Progress backup downloaded.');
  } catch (error) { show(`Backup failed: ${error.message}`); }
});
document.querySelector('#view-backup').addEventListener('click', async () => {
  if (!game) return show('The player has not started yet.');
  try {
    const field = document.querySelector('#backup-text');
    field.value = JSON.stringify(await game.exportSave(), null, 2);
    field.hidden = false;
    field.select();
  } catch (error) { show(`Backup failed: ${error.message}`); }
});
document.querySelector('#restore').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file || !game) return;
  try {
    await game.importSave(JSON.parse(await file.text()));
    history.replaceState(null, '', '/');
    show('Backup restored.');
  } catch (error) { show(`Restore failed: ${error.message}`); }
  finally { event.target.value = ''; }
});
