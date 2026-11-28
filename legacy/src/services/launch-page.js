const identifier = /^[A-Za-z][A-Za-z0-9_]{0,100}$/;

function launchFromParams(params, pathname) {
  const hasLaunch = ['room', 'island', 'startup_path'].some(name => params.has(name));
  if (!hasLaunch) return pathname === '/index.php' ? { scene: 'Home', island: 'Home', startupPath: 'gameplay' } : null;
  if (['room', 'island', 'startup_path'].some(name => params.getAll(name).length > 1)) throw new Error('Invalid room request');
  const scene = params.get('room');
  const island = params.get('island');
  const startupPath = params.has('startup_path') ? params.get('startup_path') : 'gameplay';
  if (![scene, island, startupPath].every(value => identifier.test(value || ''))) throw new Error('Invalid room request');
  return { scene, island, startupPath };
}

/** Read static-root launch queries; unrelated query parameters are ignored. */
export function parseLaunchUrl(input) {
  const url = new URL(input, globalThis.location?.href || 'https://legacy.invalid/');
  return launchFromParams(url.searchParams, url.pathname);
}

/** Build a root GET navigation while preserving full document/player unload. */
export function buildLaunchUrl(base, { scene, room, island, startupPath = 'gameplay' }) {
  const url = new URL('/', base);
  url.search = new URLSearchParams({ room: scene || room || '', island: island || '', startup_path: startupPath });
  parseLaunchUrl(url);
  return url;
}

export async function renderLaunchPage(request, html) {
  const url = new URL(request.url);
  let params = url.searchParams;
  if (request.method === 'POST') {
    const body = await request.text();
    if (body.length > 32768) return new Response('Launch request too large', { status: 413 });
    params = new URLSearchParams(body);
  } else if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
  const room = params.get('room');
  const island = params.get('island');
  if (request.method === 'POST' && !room && !island) {
    const keys = [...params.keys()].filter(key => identifier.test(key)).join(',');
    return new Response(`<p>The legacy room request omitted its destination. Progress has not been reset.</p><p>Method: POST. Fields: ${keys || '(none)'}</p>`, { status: 422, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  let launch;
  try { launch = launchFromParams(params, url.pathname); }
  catch { return new Response('Invalid room request', { status: 400 }); }
  const keys = [...params.keys()].filter(key => identifier.test(key)).join(',');
  const bootstrap = `<script id="legacy-launch" type="application/json" data-method="${request.method}" data-fields="${keys}">${JSON.stringify(launch)}</script>`;
  return new Response(html.replace('<!-- legacy-launch -->', bootstrap), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
