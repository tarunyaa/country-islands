// Explicit local QA fixture. It sends DOM input only; it never calls the game API.
let mounted;

export function mountDevControls({ enabled = new URLSearchParams(location.search).get('qa') === 'controls' } = {}) {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (!local || !enabled) return null;
  if (mounted) return mounted;

  const panel = document.createElement('form');
  panel.setAttribute('aria-label', 'Local input test');
  panel.style.cssText = 'position:fixed;z-index:10000;bottom:10px;right:10px;width:252px;box-sizing:border-box;padding:10px;border:2px solid #77c7ff;border-radius:6px;background:#102b44;color:#fff;font:13px/1.35 Arial,sans-serif;box-shadow:0 3px 12px #0007';
  const details = document.createElement('details');
  const title = document.createElement('summary');
  title.textContent = 'Local input test';
  title.style.cssText = 'font-weight:bold;cursor:pointer';
  const note = document.createElement('p');
  note.textContent = 'Client coordinates in CSS pixels. Hold for 0.05–15 seconds.';
  note.style.cssText = 'margin:6px 0 8px;font-size:12px';
  const fields = document.createElement('div');
  fields.style.cssText = 'display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px';
  details.append(title, note, fields);
  panel.append(details);

  function field(label, value, min, max, step = '1') {
    const row = document.createElement('label');
    row.style.cssText = 'display:grid;gap:3px;font-size:12px';
    row.append(document.createTextNode(label));
    const input = document.createElement('input');
    input.type = 'number'; input.value = String(value); input.min = String(min); input.max = String(max); input.step = step; input.required = true;
    input.style.cssText = 'box-sizing:border-box;min-width:0;width:100%;padding:5px;border:1px solid #9bb7cd;border-radius:3px;background:#fff;color:#102b44;font:inherit';
    row.append(input); fields.append(row);
    return input;
  }
  const xInput = field('X', Math.round(innerWidth / 2), 0, Math.max(0, innerWidth - 1));
  const yInput = field('Y', Math.round(innerHeight / 2), 0, Math.max(0, innerHeight - 1));
  const secondsInput = field('Hold seconds', 3, 0.05, 15, '0.05');
  const button = document.createElement('button');
  button.type = 'submit'; button.textContent = 'Hold mouse';
  button.style.cssText = 'display:block;width:100%;margin-top:8px;padding:7px;border:1px solid #b5dfff;border-radius:4px;background:#1673b5;color:#fff;font:bold 13px Arial,sans-serif;cursor:pointer';
  const result = document.createElement('output');
  result.setAttribute('role', 'status'); result.setAttribute('aria-live', 'polite');
  result.style.cssText = 'display:block;margin-top:8px;overflow-wrap:anywhere;font-size:12px';
  result.textContent = 'Ready. Synthetic pointer test.';
  const traceDetails = document.createElement('details');
  traceDetails.style.cssText = 'margin-top:6px;font-size:12px';
  const traceTitle = document.createElement('summary');
  traceTitle.textContent = 'Pointer trace'; traceTitle.style.cursor = 'pointer';
  const trace = document.createElement('pre');
  trace.setAttribute('aria-label', 'Last pointer trace');
  trace.style.cssText = 'margin:6px 0 0;padding:6px;background:#071c2d;color:#cceaff;max-height:100px;overflow:auto;white-space:pre-wrap;font:11px/1.4 monospace';
  trace.textContent = 'No input sent.';
  traceDetails.append(traceTitle, trace);
  details.append(button, traceDetails);
  panel.append(result);
  document.body.append(panel);

  let cancelActive;
  function canvases() {
    const found = [];
    const visit = root => {
      for (const element of root.querySelectorAll('*')) {
        if (element instanceof HTMLCanvasElement) found.push(element);
        if (element.shadowRoot) visit(element.shadowRoot);
      }
    };
    // Inspect only the public DOM of Ruffle players, never their runtime internals.
    for (const player of document.querySelectorAll('ruffle-player,ruffle-object,ruffle-embed')) {
      if (player.shadowRoot) visit(player.shadowRoot);
    }
    return found;
  }

  panel.addEventListener('submit', async event => {
    event.preventDefault();
    if (cancelActive) return;
    const x = Number(xInput.value), y = Number(yInput.value), seconds = Number(secondsInput.value);
    const lines = [];
    trace.textContent = '';
    const log = line => { lines.push(line); trace.textContent = lines.slice(-12).join('\n'); };
    try {
      if (typeof PointerEvent !== 'function') throw new Error('This browser has no PointerEvent support. No input sent.');
      if (![x, y, seconds].every(Number.isFinite) || seconds < 0.05 || seconds > 15 || x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) {
        throw new Error('Use visible client coordinates and a duration from 0.05 to 15 seconds.');
      }
      const target = canvases().find(canvas => {
        const rect = canvas.getBoundingClientRect();
        const style = getComputedStyle(canvas);
        return canvas.isConnected && rect.width > 0 && rect.height > 0 && style.visibility === 'visible' && Number(style.opacity) !== 0 &&
          x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom;
      });
      if (!target) throw new Error('No visible Ruffle canvas contains those coordinates. No input sent.');
      const rect = target.getBoundingClientRect();
      log(`Canvas: ${rect.width.toFixed(1)}×${rect.height.toFixed(1)} CSS px`);
      log(`Client: ${x}, ${y}; hold ${seconds.toFixed(2)}s`);
      let down = false, frames = 0, animation, timer, finish;
      const started = performance.now();
      const send = (type, buttons, detail = false) => {
        const input = new PointerEvent(type, {
          bubbles: type !== 'pointerenter' && type !== 'pointerleave',
          cancelable: true, composed: true, view: window,
          pointerId: 1, pointerType: 'mouse', isPrimary: true,
          clientX: x, clientY: y, button: type === 'pointermove' ? -1 : 0,
          buttons, pressure: buttons ? 0.5 : 0, width: 1, height: 1,
        });
        let offset;
        const observe = received => { offset = `${received.offsetX.toFixed(1)},${received.offsetY.toFixed(1)}`; };
        if (detail) target.addEventListener(type, observe, { once: true });
        target.dispatchEvent(input);
        if (detail) {
          target.removeEventListener(type, observe);
          log(`${type}: offset ${offset ?? '?'}; canceled=${input.defaultPrevented}`);
        }
        return input.defaultPrevented;
      };
      cancelActive = () => finish?.('interrupted');
      button.disabled = true;
      details.open = false;
      result.textContent = 'Holding mouse…';
      try {
        send('pointerenter', 0);
        send('pointermove', 0, true);
        down = true;
        if (!send('pointerdown', 1, true)) throw new Error('Ruffle did not acknowledge pointerdown. Treat this test as failed.');
        const completed = await new Promise(resolve => {
          let ended = false;
          finish = reason => {
            if (ended) return;
            ended = true; cancelAnimationFrame(animation); clearTimeout(timer); resolve(reason);
          };
          const tick = () => {
            if (!target.isConnected) return finish('canvas unloaded');
            send('pointermove', 1); frames++;
            animation = requestAnimationFrame(tick);
          };
          animation = requestAnimationFrame(tick);
          timer = setTimeout(() => finish('completed'), seconds * 1000);
        });
        log(`Held ${(performance.now() - started).toFixed(0)}ms; ${frames} move frames`);
        if (completed !== 'completed') throw new Error(`Input ${completed}; inspect the game before retrying.`);
        result.textContent = 'Hold completed. Verify movement in the game.';
      } finally {
        cancelAnimationFrame(animation); clearTimeout(timer);
        if (down) send('pointerup', 0, true);
        send('pointerleave', 0);
        cancelActive = undefined;
        button.disabled = false;
      }
    } catch (error) {
      result.textContent = `Failed: ${error.message}`;
      log(result.textContent);
    }
  });
  const stop = () => cancelActive?.();
  addEventListener('pagehide', stop);
  mounted = {
    element: panel,
    destroy() { stop(); removeEventListener('pagehide', stop); panel.remove(); mounted = undefined; },
  };
  return mounted;
}
