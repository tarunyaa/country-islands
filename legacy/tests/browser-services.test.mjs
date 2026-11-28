import test from 'node:test';
import assert from 'node:assert/strict';
import { installLegacyServices } from '../src/services/browser-services.js';

function fixture() {
  const calls = [];
  const original = function (...args) {
    calls.push({ receiver: this, args });
    return Promise.resolve(new Response('network'));
  };
  const target = { fetch: original, location: { origin: 'https://game.test', href: 'https://game.test/' } };
  const restore = installLegacyServices({ target });
  return { target, restore, calls, original };
}

test('relative legacy requests are local, fresh, and retain the response URL for Ruffle', async () => {
  const { target, restore, calls, original } = fixture();
  try {
    const before = Math.floor(Date.now() / 1000);
    const response = await target.fetch('time.php?cache=1');
    const value = Number(await response.text());
    assert.ok(value >= before && value <= Math.floor(Date.now() / 1000));
    assert.equal(response.url, 'https://game.test/time.php?cache=1');
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(calls.length, 0);
  } finally { restore(); }
  assert.equal(target.fetch, original);
  restore();
  assert.equal(target.fetch, original);
});

test('Request bodies and RequestInit overrides preserve dynamic POST categories', async () => {
  const { target, restore, calls } = fixture();
  try {
    const request = new Request('https://game.test/list_redeemable_items.php', {
      method: 'POST', body: new URLSearchParams({ cats: 'ignored' }),
    });
    const response = await target.fetch(request, { body: new URLSearchParams({ cats: '2001|A B&?' }) });
    const data = JSON.parse((await response.text()).slice('items_info='.length));
    assert.equal(data['2001'].length, 11);
    assert.equal(data['2001'][0].id, '3081');
    assert.deepEqual(data['A+B%26%3F'], []);
    const get = await target.fetch('/list_redeemable_items.php?cats=2001');
    assert.equal(await get.text(), 'items_info={"":[]}');
    assert.equal(calls.length, 0);
  } finally { restore(); }
});

test('asset and foreign-origin requests delegate with the original objects and arguments', async () => {
  const { target, restore, calls } = fixture();
  try {
    const controller = new AbortController();
    const input = new Request('https://game.test/framework.swf');
    const init = { signal: controller.signal, headers: { 'X-Test': 'asset' } };
    assert.equal(await (await target.fetch(input, init)).text(), 'network');
    const foreign = new URL('https://other.test/time.php');
    assert.equal(await (await target.fetch(foreign)).text(), 'network');
    assert.equal(calls.length, 2);
    assert.equal(calls[0].receiver, target);
    assert.equal(calls[0].args[0], input);
    assert.equal(calls[0].args[1], init);
    assert.deepEqual(calls[1].args, [foreign]);
  } finally { restore(); }
});

test('unknown same-origin PHP calls fail explicitly without touching the host', async () => {
  const { target, restore, calls } = fixture();
  try {
    const response = await target.fetch('/unavailable.php', { method: 'POST', body: 'value=1' });
    assert.equal(response.status, 404);
    assert.equal(response.url, 'https://game.test/unavailable.php');
    assert.match(await response.text(), /Unavailable legacy endpoint/);
    assert.equal(calls.length, 0);
    const head = await target.fetch('/time.php', { method: 'HEAD' });
    assert.equal(head.body, null);
    assert.equal(await head.text(), '');
  } finally { restore(); }
});

test('aborted input signals reject with their original reason; init signal overrides input', async () => {
  const { target, restore } = fixture();
  try {
    const controller = new AbortController();
    const reason = new Error('caller stopped the request');
    const request = new Request('https://game.test/time.php', { signal: controller.signal });
    controller.abort(reason);
    await assert.rejects(target.fetch(request), error => error === reason);
    assert.ok(Number(await (await target.fetch(request, { signal: null })).text()) > 0);
    const standard = new AbortController();
    standard.abort();
    await assert.rejects(target.fetch('/time.php', { signal: standard.signal }), { name: 'AbortError' });
  } finally { restore(); }
});

test('abort interrupts pending body parsing and unread response bodies', async () => {
  const { target, restore } = fixture();
  let body;
  try {
    const controller = new AbortController();
    const stream = new ReadableStream({ start(value) { body = value; } });
    const request = new Request('https://game.test/list_redeemable_items.php', {
      method: 'POST', body: stream, duplex: 'half', signal: controller.signal,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    const pending = target.fetch(request);
    controller.abort('stopped during body');
    await assert.rejects(pending, error => error === 'stopped during body');
    body.close();
    const afterHeaders = new AbortController();
    const response = await target.fetch('/time.php', { signal: afterHeaders.signal });
    afterHeaders.abort();
    await assert.rejects(response.text(), { name: 'AbortError' });
  } finally { restore(); }
});

test('restoration does not overwrite a later fetch owner', () => {
  const { target, restore } = fixture();
  const later = () => {};
  target.fetch = later;
  restore();
  assert.equal(target.fetch, later);
});
