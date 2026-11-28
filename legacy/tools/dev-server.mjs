import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { handleLegacyService } from '../src/services/legacy-services.js';
import { renderLaunchPage } from '../src/services/launch-page.js';

const root = resolve('dist');
const port = Number(process.env.PORT ?? 4174);
const diagnostics = process.env.CLASSIC_SOURCE_DIAGNOSTICS_DIR ? resolve(process.env.CLASSIC_SOURCE_DIAGNOSTICS_DIR) : null;
if (diagnostics) {
  const manifest = JSON.parse(await readFile(resolve(diagnostics, 'manifest.json'), 'utf8'));
  if (manifest.schema !== 'classic-source-diagnostics/v1' || manifest.diagnosticOnly !== true) throw new Error('Invalid source diagnostics manifest.');
  for (const name of ['char', 'gameplay']) {
    const output = manifest.outputs[name];
    if (output.file !== `${name}.swf`) throw new Error('Unexpected diagnostic output path.');
    const bytes = await readFile(resolve(diagnostics, output.file));
    if (createHash('sha256').update(bytes).digest('hex') !== output.sha256) throw new Error(`Diagnostic ${name} hash mismatch.`);
  }
}
const types = { '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.css':'text/css','.wasm':'application/wasm','.swf':'application/x-shockwave-flash','.xml':'application/xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.ttf':'font/ttf','.mp3':'audio/mpeg','.flv':'video/x-flv' };
const server = createServer(async (incoming, outgoing) => {
  const url = new URL(incoming.url, `http://localhost:${port}`);
  try {
    if (url.pathname.startsWith('/__source_diagnostics/')) {
      const name = url.pathname.slice('/__source_diagnostics/'.length);
      if (!diagnostics || !['char.swf', 'gameplay.swf', 'manifest.json'].includes(name)) { outgoing.writeHead(404); return outgoing.end('Diagnostic artifact not enabled'); }
      const bytes = await readFile(resolve(diagnostics, name));
      console.log(`Source diagnostic served: ${name}`);
      outgoing.writeHead(200, { 'Content-Type': types[extname(name)], 'Cache-Control': 'no-store' });
      return outgoing.end(bytes);
    }
    if (['/base.php', '/index.php'].includes(url.pathname)) {
      const chunks = [];
      let length = 0;
      for await (const chunk of incoming) {
        length += chunk.length;
        if (length > 32768) { outgoing.writeHead(413); return outgoing.end('Launch request too large'); }
        chunks.push(chunk);
      }
      const method = incoming.method;
      const request = new Request(url, { method, headers: incoming.headers, ...(['GET','HEAD'].includes(method) ? {} : { body: Buffer.concat(chunks) }) });
      const response = await renderLaunchPage(request, await readFile(resolve(root, 'index.html'), 'utf8'));
      outgoing.writeHead(response.status, Object.fromEntries(response.headers));
      return outgoing.end(await response.text());
    }
    if (url.pathname.endsWith('.php') && !['/base.php','/index.php'].includes(url.pathname)) {
      const chunks = [];
      for await (const chunk of incoming) chunks.push(chunk);
      const method = incoming.method;
      const request = new Request(url, { method, headers: incoming.headers, ...(['GET','HEAD'].includes(method) ? {} : { body: Buffer.concat(chunks) }) });
      const response = await handleLegacyService(request);
      if (!response) { outgoing.writeHead(404); return outgoing.end('Unavailable legacy endpoint'); }
      outgoing.writeHead(response.status, Object.fromEntries(response.headers));
      return outgoing.end(Buffer.from(await response.arrayBuffer()));
    }
    const path = decodeURIComponent(url.pathname);
    const relative = ['/', '/base.php','/index.php'].includes(path) ? 'index.html' : path.slice(1);
    const file = resolve(root, relative);
    if (!file.startsWith(root + sep) || !(await stat(file)).isFile()) { outgoing.writeHead(404); return outgoing.end('Not found'); }
    const bytes = await readFile(file);
    outgoing.writeHead(200, { 'Content-Type': types[extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
    outgoing.end(bytes);
  } catch (error) {
    const missing = error.code === 'ENOENT';
    outgoing.writeHead(missing ? 404 : 500, { 'Content-Type':'text/plain' });
    outgoing.end(missing ? 'Not found' : 'Local server error');
    if (!missing) console.error(error);
  }
});
server.listen(port, '127.0.0.1', () => console.log(`Local: http://localhost:${port}`));
