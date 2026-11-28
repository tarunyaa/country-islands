import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { resolve, relative, join, extname } from 'node:path';
import { createHash } from 'node:crypto';

const out = resolve('dist');
const manifest = JSON.parse(await readFile('library-manifest.json', 'utf8'));
const library = resolve(manifest.libraryRoot);
if (!(await stat(join(library, 'framework.swf'))).isFile()) throw new Error('Run scripts/download-library.sh before building.');
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
let files = 0, bytes = 0;
const publishedFiles = [];
const skippedRoots = new Set(['video']);
const allowedIslands = new Set(['islandEarly', 'islandHome', 'Global']);
// Early Museum uses art/, map.swf uses maps/, and the retained global UI can
// request the other shared helpers. Island-specific popup trees are not needed
// when their scene directories are absent. Root popup files remain included.
const allowedPopupDirectories = new Set(['Early', 'Home', 'Global', 'art', 'maps', 'info', 'lso', 'BlimpGame', 'Demo', 'DrHare']);
async function copyLibrary(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const from = join(dir, entry.name);
    const path = relative(library, from).replaceAll('\\', '/');
    const parts = path.split('/');
    if (skippedRoots.has(parts[0])) continue;
    if (parts[0] === 'scenes' && parts.length > 1 && !allowedIslands.has(parts[1])) continue;
    if (parts[0] === 'popups' && parts.length > 1 && entry.isDirectory() && !allowedPopupDirectories.has(parts[1])) continue;
    if (parts[0] === 'flashpoint' && ['customSource', 'originalFiles', 'replacedAssets'].includes(parts[1])) continue;
    if (entry.isDirectory()) { await copyLibrary(from); continue; }
    if (!entry.isFile() || extname(path) === '.php' || path.endsWith('.fla')) continue;
    const target = join(out, path);
    await mkdir(resolve(target, '..'), { recursive: true });
    await cp(from, target);
    files++;
    bytes += (await stat(from)).size;
    publishedFiles.push({ path: `content/www.poptropica.com/${path}` });
  }
}
await copyLibrary(library);
const navigation = JSON.parse(await readFile('compat/char.manifest.json', 'utf8'));
const compatibleCharacter = await readFile('compat/char.swf');
const digest = value => createHash('sha256').update(value).digest('hex');
if (digest(await readFile(join(library, 'char.swf'))) !== navigation.sourceSha256 || digest(compatibleCharacter) !== navigation.sha256) {
  throw new Error('Navigation compatibility artifact does not match its verified source/derivative hashes.');
}
await writeFile(join(out, 'char.swf'), compatibleCharacter);
// A new module directory invalidates cached imports as one unit. An old cached
// launch module must not keep trying to register the retired service worker.
const appHash = createHash('sha256');
async function hashApp(dir) {
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await hashApp(path);
    else if (entry.isFile()) appHash.update(path).update(await readFile(path));
  }
}
await hashApp('src');
const html = await readFile('index.html', 'utf8');
appHash.update(html);
const appVersion = appHash.digest('hex').slice(0, 16);
await cp('styles.css', join(out, 'styles.css'));
await cp('src', join(out, 'app', appVersion), { recursive: true });
await writeFile(join(out, 'index.html'), html.replaceAll('/src/', `/app/${appVersion}/`));
await mkdir(join(out, 'ruffle'), { recursive: true });
for (const entry of await readdir('node_modules/@ruffle-rs/ruffle')) {
  if (!/\.(js|wasm)$/.test(entry) && !entry.startsWith('LICENSE_')) continue;
  await cp(join('node_modules/@ruffle-rs/ruffle', entry), join(out, 'ruffle', entry));
}
const publicManifest = {
  schema: manifest.schema,
  source: manifest.source,
  archive: manifest.archive,
  gameBase: '/',
  entry: manifest.entry,
  files: publishedFiles,
  ruffle: { version: '0.8.0', scriptUrl: '/ruffle/ruffle.js', publicPath: '/ruffle/' },
};
await writeFile(join(out, 'library-manifest.json'), JSON.stringify(publicManifest, null, 2) + '\n');
await writeFile(join(out, 'build-info.json'), JSON.stringify({
  archiveSha256: manifest.archive.sha256,
  ruffleVersion: '0.8.0',
  appVersion,
  libraryFiles: files,
  libraryBytes: bytes,
  includedSceneDirectories: [...allowedIslands],
  navigationCompatibility: navigation,
  services: 'Same-origin in-page legacy fetch adapter and root query navigation; no service worker required.',
}, null, 2) + '\n');
console.log(`Built ${files} preserved resource files (${(bytes / 1048576).toFixed(1)} MiB) plus pinned Ruffle and browser integration.`);
