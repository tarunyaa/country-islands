import './shell.css';

export type ShellScreen = 'loading' | 'title' | 'playing' | 'menu' | 'map' | 'travel' | 'boundary';

export type MapIsland = {
  id: string;
  name: string;
  mapPosition: { x: number; y: number };
  mapImage: string;
};

export interface ShellActions {
  newGuest(name: string): void;
  continueGuest(): void;
  title(): void;
  save(): void;
  inventory(): void;
  cancelItem(): void;
  returnToEntrance(): void;
  menu(): void;
  resume(): void;
  map(): void;
  travel(islandId: string): void;
  closeMap(): void;
}

/** Native title, loading, HUD and travel screens. Gameplay owns the session. */
export function mountGameShell(app: HTMLElement) {
  app.innerHTML = `<main class="page">
    <header class="top">
      <a class="brand" href="/" aria-label="Poptropica title screen"><img src="/assets/classic-shell/logo.svg" alt="Poptropica" /></a>
      <span class="chapter-caption">POPTROPICA</span>
      <button id="menu" class="menu-button" disabled>MENU</button>
    </header>
    <div class="stage">
      <canvas width="640" height="480" tabindex="-1" aria-label="Poptropica adventure. Hold to move, aim above to jump or climb. Click characters, objects and doors."></canvas>
      <div class="loading" role="status">
        <img src="/assets/classic-shell/loading.svg" alt="" />
        <strong>Loading Poptropica</strong><span>Loading the island…</span>
        <button id="retry-loading" class="primary-button" hidden>RETRY</button>
      </div>
      <div class="room-notice" hidden role="status">
        <strong>The end of this path</strong><span></span>
        <button id="return-room">BACK TO THE ENTRANCE</button>
      </div>
      <div class="welcome" hidden>
        <img class="welcome-logo" src="/assets/classic-shell/logo.svg" alt="Poptropica" />
        <p id="welcome-copy">A world of adventure awaits.</p>
        <label class="guest-name">YOUR POPTROPICAN’S NAME<input id="guest-name" maxlength="24" value="Curious Traveler" autocomplete="nickname" /></label>
        <div class="welcome-actions">
          <button id="continue" class="primary-button" hidden>RETURNING PLAYER</button>
          <button id="new-guest" class="primary-button">NEW PLAYER</button>
        </div>
        <p class="title-note">Early Poptropica &amp; San Francisco • Your guest progress saves in this browser.</p>
      </div>
      <div class="travel-screen" hidden>
        <img src="/assets/classic-shell/blimp.svg" alt="" />
        <strong>Travelling by blimp</strong><span></span>
      </div>
      <div class="game-hud">
        <strong id="room-title">Main Street</strong>
        <div class="hud-actions">
          <button id="map" aria-label="Open Poptropica world map" disabled><img src="/assets/classic-shell/hud-map.svg" alt="" /><span>MAP</span></button>
          <button id="inventory" aria-label="Open backpack and island journal" disabled><img src="/assets/classic-shell/hud-inventory.svg" alt="" /><span>ITEMS <b id="item-count">0</b></span></button>
        </div>
      </div>
      <button id="cancel-item" class="selected-item" hidden disabled>Cancel item</button>
      <div class="toast" role="status" hidden></div>
      <div class="island-map" hidden role="dialog" aria-label="Poptropica world map">
        <h2>POPTROPICA MAP</h2>
        <div class="map-ocean"><div class="map-places"></div><img class="map-blimp" src="/assets/classic-shell/map-blimp.svg" alt="" /></div>
        <p class="map-instruction">Choose an island to travel there by blimp.</p>
        <button id="close-map" class="primary-button">BACK TO THE ISLAND</button>
      </div>
      <div class="pause-menu" hidden role="dialog" aria-label="Adventure menu">
        <h2>POPTROPICA</h2>
        <button id="resume" class="primary-button">KEEP PLAYING</button>
        <button id="save">SAVE PROGRESS</button>
        <button id="fullscreen">FULLSCREEN</button>
        <button id="another-guest">TITLE SCREEN</button>
        <button id="menu-map">WORLD MAP</button>
      </div>
      <button class="fullscreen-exit" aria-label="Exit fullscreen">EXIT FULLSCREEN</button>
    </div>
    <footer class="game-footer">
      <p class="help">HOLD to move · AIM ABOVE to jump · CLICK to talk or enter</p>
      <p class="save-status" role="status">Guest progress saves in this browser.</p>
    </footer>
  </main>`;

  function element<T extends HTMLElement>(selector: string): T {
    const found = app.querySelector<T>(selector);
    if (!found) throw new Error(`Missing game shell element ${selector}.`);
    return found;
  }

  const canvas = element<HTMLCanvasElement>('canvas');
  const stage = element<HTMLDivElement>('.stage');
  const loading = element<HTMLDivElement>('.loading');
  const title = element<HTMLDivElement>('.welcome');
  const menu = element<HTMLDivElement>('.pause-menu');
  const map = element<HTMLDivElement>('.island-map');
  const travel = element<HTMLDivElement>('.travel-screen');
  const boundary = element<HTMLDivElement>('.room-notice');
  const toast = element<HTMLDivElement>('.toast');
  const hud = element<HTMLDivElement>('.game-hud');
  const menuButton = element<HTMLButtonElement>('#menu');
  const mapButton = element<HTMLButtonElement>('#map');
  const inventoryButton = element<HTMLButtonElement>('#inventory');
  const cancelItem = element<HTMLButtonElement>('#cancel-item');
  const guestName = element<HTMLInputElement>('#guest-name');
  const continueButton = element<HTMLButtonElement>('#continue');
  const retryButton = element<HTMLButtonElement>('#retry-loading');
  const overlays = { loading, title, menu, map, travel, boundary };
  let screen: ShellScreen = 'loading';
  let actions: ShellActions | undefined;
  let retry: (() => void) | undefined;
  let selectedItemName: string | undefined;
  let toastUntil = 0;

  /** Exactly one shell overlay is visible; switching screens clears old notices. */
  function show(next: ShellScreen) {
    screen = next;
    for (const [name, overlay] of Object.entries(overlays)) overlay.hidden = name !== next;
    const playing = next === 'playing';
    hud.hidden = !playing;
    menuButton.disabled = !playing;
    mapButton.disabled = !playing;
    inventoryButton.disabled = !playing;
    cancelItem.disabled = !playing;
    cancelItem.hidden = !playing || !selectedItemName;
    canvas.tabIndex = playing ? 0 : -1;
    toast.hidden = true;
  }

  function onClick(selector: string, callback: () => void) {
    element(selector).addEventListener('click', callback);
  }

  element<HTMLAnchorElement>('.brand').addEventListener('click', event => {
    event.preventDefault();
    actions?.title();
  });
  onClick('#new-guest', () => actions?.newGuest(guestName.value.trim() || 'Curious Traveler'));
  onClick('#continue', () => actions?.continueGuest());
  onClick('#another-guest', () => actions?.title());
  onClick('#save', () => actions?.save());
  onClick('#inventory', () => actions?.inventory());
  onClick('#cancel-item', () => actions?.cancelItem());
  onClick('#return-room', () => actions?.returnToEntrance());
  onClick('#menu', () => actions?.menu());
  onClick('#resume', () => actions?.resume());
  onClick('#map', () => actions?.map());
  onClick('#menu-map', () => actions?.map());
  onClick('#close-map', () => actions?.closeMap());
  onClick('#retry-loading', () => retry?.());

  function toggleFullscreen() {
    const operation = document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen();
    void operation.catch(error => console.warn('Fullscreen unavailable', error));
  }
  onClick('#fullscreen', toggleFullscreen);
  onClick('.fullscreen-exit', toggleFullscreen);
  show('loading');

  return {
    canvas,
    stage,
    get screen(): ShellScreen { return screen; },
    get blocksGameplay(): boolean { return screen !== 'playing'; },
    bind(next: ShellActions) { actions = next; },
    showTitle(options: { copy?: string; canContinue: boolean }) {
      element('#welcome-copy').textContent = options.copy ?? 'A world of adventure awaits.';
      continueButton.hidden = !options.canContinue;
      show('title');
    },
    showLoading(heading: string, detail = 'Loading the island…') {
      element('.loading strong').textContent = heading;
      element('.loading > span').textContent = detail;
      retry = undefined;
      retryButton.hidden = true;
      show('loading');
    },
    showGame() { show('playing'); canvas.focus(); },
    showMenu() { show('menu'); },
    showMap(islands: readonly MapIsland[], currentIslandId?: string) {
      const places = element<HTMLDivElement>('.map-places');
      places.replaceChildren();
      for (const island of islands) {
        const pin = document.createElement('button');
        pin.className = 'map-island';
        pin.setAttribute('aria-label', `Travel to ${island.name}`);
        pin.classList.toggle('here', island.id === currentIslandId);
        pin.style.left = `${island.mapPosition.x / 640 * 100}%`;
        pin.style.top = `${island.mapPosition.y / 480 * 100}%`;
        const picture = document.createElement('img');
        picture.src = island.mapImage;
        picture.alt = '';
        const name = document.createElement('strong');
        name.textContent = island.name;
        const status = document.createElement('span');
        status.textContent = island.id === currentIslandId ? 'YOU ARE HERE' : 'TRAVEL';
        pin.append(picture, name, status);
        pin.addEventListener('click', () => actions?.travel(island.id));
        places.append(pin);
      }
      show('map');
    },
    showTravel(name: string) {
      element('.travel-screen strong').textContent = name;
      element('.travel-screen span').textContent = 'Travelling by blimp…';
      show('travel');
    },
    showBoundary(message: string) {
      element('.room-notice span').textContent = message;
      show('boundary');
    },
    showLoadError(retryLoading: () => void) {
      element('.loading strong').textContent = 'Couldn’t load the island';
      element('.loading > span').textContent = 'Please try loading it again.';
      retry = retryLoading;
      retryButton.hidden = false;
      show('loading');
    },
    updateHud(options: { roomName: string; islandName: string; itemCount: number; selectedItemName?: string }) {
      element('#room-title').textContent = options.roomName;
      element('.chapter-caption').textContent = options.islandName.toUpperCase();
      element('#item-count').textContent = String(options.itemCount);
      selectedItemName = options.selectedItemName;
      cancelItem.hidden = screen !== 'playing' || !selectedItemName;
      cancelItem.textContent = selectedItemName ? `Using ${selectedItemName} · Cancel` : 'Cancel item';
    },
    setSaveStatus(text: string) { element('.save-status').textContent = text; },
    notify(text: string) {
      toast.textContent = text;
      toast.hidden = false;
      toastUntil = performance.now() + 4500;
    },
    update(now: number) { if (!toast.hidden && now > toastUntil) toast.hidden = true; },
  };
}
