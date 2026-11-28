import { handleLegacyService } from './legacy-services.js';

function abortReason(signal) {
  return signal.reason === undefined ? new DOMException('The operation was aborted.', 'AbortError') : signal.reason;
}

function checkAborted(signal) {
  if (signal.aborted) throw abortReason(signal);
}

// A synthetic Response has an empty URL by default. Ruffle uses response.url for
// loader diagnostics, so retain the original request URL without a network hop.
function withUrl(response, url) {
  Object.defineProperty(response, 'url', { value: url, configurable: true });
  return response;
}

function abortableResponse(response, request) {
  const options = { status: response.status, statusText: response.statusText, headers: response.headers };
  if (request.method === 'HEAD' || !response.body) {
    if (response.body) void response.body.cancel().catch(() => {});
    return withUrl(new Response(null, options), request.url);
  }
  const reader = response.body.getReader();
  const signal = request.signal;
  let controller;
  let finished = false;
  const cleanup = () => signal.removeEventListener('abort', abort);
  const abort = () => {
    if (finished) return;
    finished = true;
    const reason = abortReason(signal);
    controller.error(reason);
    cleanup();
    void reader.cancel(reason).catch(() => {});
  };
  const body = new ReadableStream({
    start(value) {
      controller = value;
      signal.addEventListener('abort', abort, { once: true });
      if (signal.aborted) abort();
    },
    async pull(value) {
      try {
        const chunk = await reader.read();
        if (finished) return;
        if (chunk.done) { finished = true; cleanup(); value.close(); }
        else value.enqueue(chunk.value);
      } catch (error) {
        if (!finished) { finished = true; cleanup(); value.error(error); }
      }
    },
    cancel(reason) { finished = true; cleanup(); return reader.cancel(reason); },
  });
  return withUrl(new Response(body, options), request.url);
}

async function serve(request) {
  const signal = request.signal;
  checkAborted(signal);
  let abort;
  const interrupted = new Promise((resolve, reject) => {
    abort = () => reject(abortReason(signal));
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
  });
  try {
    const response = await Promise.race([handleLegacyService(request), interrupted]);
    checkAborted(signal);
    return abortableResponse(response || new Response('Unavailable legacy endpoint', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    }), request);
  } finally {
    signal.removeEventListener('abort', abort);
  }
}

/**
 * Serve only same-origin .php data calls before Ruffle's window.fetch transport.
 * Asset and foreign-origin calls retain their original arguments and fetch path.
 * No private-site/service credentials are read, generated or forwarded here.
 */
export function installLegacyServices({ target = window, origin = target.location.origin } = {}) {
  const original = target.fetch;
  if (typeof original !== 'function') throw new TypeError('The browser fetch API is unavailable.');
  const descriptor = Object.getOwnPropertyDescriptor(target, 'fetch');
  const siteOrigin = new URL(origin).origin;
  const base = target.document?.baseURI || target.location?.href || `${siteOrigin}/`;
  const RequestType = target.Request || Request;

  async function legacyFetch(...args) {
    const [input, init] = args;
    const address = input instanceof RequestType ? input.url :
      input instanceof URL ? input.href : typeof input === 'string' ? input : null;
    let url;
    if (address !== null) {
      try { url = new URL(address, base); } catch { /* Let native fetch reject invalid URLs. */ }
    }
    if (!url || url.origin !== siteOrigin || !url.pathname.endsWith('.php')) {
      return Reflect.apply(original, target, args);
    }
    // Request construction implements RequestInit overrides, body ownership and
    // signal inheritance. Absolute resolution also works in Node-based tests.
    const request = new RequestType(input instanceof RequestType ? input : url.href, init);
    return serve(request);
  }

  target.fetch = legacyFetch;
  return () => {
    if (target.fetch !== legacyFetch) return;
    if (descriptor) Object.defineProperty(target, 'fetch', descriptor);
    else delete target.fetch;
  };
}
