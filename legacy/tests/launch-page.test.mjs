import test from 'node:test';
import assert from 'node:assert/strict';
import { renderLaunchPage, parseLaunchUrl, buildLaunchUrl } from '../src/services/launch-page.js';
const shell = '<body><!-- legacy-launch --></body>';

test('original movie POST preserves the requested room, island and startup path', async () => {
  const request = new Request('https://example.test/base.php', { method: 'POST', body: 'room=City2&island=Early&startup_path=gameplay&unrelated=value' });
  const response = await renderLaunchPage(request, shell);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /\{"scene":"City2","island":"Early","startupPath":"gameplay"\}/);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});
test('query launch and empty startup route preserve original behavior', async () => {
  const launch = await renderLaunchPage(new Request('https://example.test/base.php?room=Pit&island=Early'), shell);
  assert.match(await launch.text(), /"scene":"Pit"/);
  const empty = await renderLaunchPage(new Request('https://example.test/base.php'), shell);
  assert.match(await empty.text(), />null<\/script>/);
  const home = await renderLaunchPage(new Request('https://example.test/index.php'), shell);
  assert.match(await home.text(), /"scene":"Home","island":"Home"/);
});
test('navigation data cannot inject markup or partially specify a room', async () => {
  for (const query of ['room=%3Cscript%3E&island=Early', 'room=Pit', 'room=Pit&island=Early&startup_path=..%2Fother']) {
    const response = await renderLaunchPage(new Request(`https://example.test/base.php?${query}`), shell);
    assert.equal(response.status, 400);
  }
});
test('an empty legacy POST fails explicitly instead of starting Home and clearing an unready character', async () => {
  const response = await renderLaunchPage(new Request('https://example.test/base.php', { method: 'POST', body: '' }), shell);
  assert.equal(response.status, 422);
  assert.match(await response.text(), /omitted its destination/);
});

test('root GET launches round-trip scene parameters and index.php still starts Home', () => {
  const url = buildLaunchUrl('https://example.test/old/path?old=1#fragment', { scene: 'City2', island: 'Early' });
  assert.equal(url.origin, 'https://example.test');
  assert.equal(url.pathname, '/');
  assert.equal(url.hash, '');
  assert.equal(url.searchParams.has('old'), false);
  assert.deepEqual(parseLaunchUrl(url), { scene: 'City2', island: 'Early', startupPath: 'gameplay' });
  assert.deepEqual(parseLaunchUrl('/?room=Pit&island=Early'), { scene: 'Pit', island: 'Early', startupPath: 'gameplay' });
  assert.deepEqual(parseLaunchUrl('https://example.test/index.php'), { scene: 'Home', island: 'Home', startupPath: 'gameplay' });
  assert.equal(parseLaunchUrl('https://example.test/?unrelated=value'), null);
});

test('partial, empty, repeated and unsafe static launch parameters throw', () => {
  for (const query of ['room=Pit', 'island=Early', 'startup_path=gameplay', 'room=&island=',
    'room=Pit&island=Early&startup_path=', 'room=Pit&room=Dark&island=Early',
    'room=%3Cscript%3E&island=Early', 'room=Pit&island=Early&startup_path=../bad']) {
    assert.throws(() => parseLaunchUrl(`https://example.test/?${query}`), /Invalid room request/);
  }
  assert.throws(() => buildLaunchUrl('https://example.test/', { scene: '../bad', island: 'Early' }), /Invalid room request/);
});
