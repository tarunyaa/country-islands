import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { advanceCharacter, drawCharacter, loadCharacterAssets, resetCharacterPose,
  characterFrame, type CharacterRenderState } from '../src/render/character.ts';
import { multiplyMatrix, type Matrix } from '../src/render/character-face.ts';
import { classicLooks, recolorClassicPart } from '../src/render/classic-looks.ts';

function mockAssetFetch(data: unknown) {
  return (async (url: string) => {
    if (url === '/assets/character/classic-avatar.json') return { ok: true, json: async () => data };
    assert.match(url, /^\/assets\/character\/[a-zA-Z-]+\.svg$/);
    const source = await readFile(new URL(`../public${url}`, import.meta.url), 'utf8');
    return { ok: true, text: async () => source };
  }) as typeof fetch;
}

/** Captures draw transforms without pretending to test browser SVG pixels. */
class RecordingCanvas {
  matrix: Matrix = [1, 0, 0, 1, 0, 0];
  stack: Matrix[] = [];
  images: { src: string; matrix: Matrix }[] = [];
  save() { this.stack.push([...this.matrix]); }
  restore() { this.matrix = this.stack.pop()!; }
  transform(...matrix: Matrix) { this.matrix = multiplyMatrix(this.matrix, matrix); }
  translate(x: number, y: number) { this.transform(1, 0, 0, 1, x, y); }
  scale(x: number, y: number) { this.transform(x, 0, 0, y, 0, 0); }
  rotate(angle: number) { this.transform(Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0); }
  drawImage(image: { src: string }) { this.images.push({ src: image.src, matrix: [...this.matrix] }); }
  beginPath() {} moveTo() {} quadraticCurveTo() {} stroke() {} clip() {}
}

test('fixed-step character history survives skipped renders; same-tick drawing is idempotent', async () => {
  const original = { fetch: globalThis.fetch, Image: globalThis.Image, Path2D: globalThis.Path2D, random: Math.random };
  const data = JSON.parse(await readFile(new URL('../public/assets/character/classic-avatar.json', import.meta.url), 'utf8'));
  let randomCalls = 0;
  globalThis.fetch = mockAssetFetch(data);
  globalThis.Image = class { src = ''; async decode() {} } as typeof Image;
  globalThis.Path2D = class {} as typeof Path2D;
  Math.random = () => { randomCalls++; return 1; };
  try {
    await loadCharacterAssets();
    assert.equal(characterFrame('duck', 4), 596);
    assert.equal(characterFrame('duck', 9), 601);
    assert.equal(characterFrame('duckroll', 14), 457);
    assert.equal(characterFrame('duckroll', 18), 461);
    const history: CharacterRenderState[] = [{ x: 897, y: 1255.6, facing: 1, animationLabel: 'stand', animationTick: 0, tick: 0 }];
    for (let tick = 1; tick <= 8; tick++) history.push({ x: 897 + tick * 8, y: 1255.6 - tick * 10,
      facing: 1, rotation: -tick * 24, animationLabel: 'jump2', animationTick: tick - 1, tick,
      pointer: { x: 1300, y: 900 } });
    history.push({ x: 969, y: 1255.6, facing: 1, rotation: 0,
      animationLabel: 'land2', animationTick: 0, tick: 9, pointer: { x: 1300, y: 900 } });
    const simulate = (renderEveryTick: boolean) => {
      resetCharacterPose();
      const canvas = new RecordingCanvas();
      for (const state of history) {
        advanceCharacter(state);
        if (renderEveryTick) drawCharacter(canvas as unknown as CanvasRenderingContext2D, state);
      }
      canvas.images = [];
      drawCharacter(canvas as unknown as CanvasRenderingContext2D, history.at(-1)!);
      return { canvas, images: structuredClone(canvas.images) };
    };
    const withRenders = simulate(true);
    const withoutRenders = simulate(false);
    assert.deepEqual(withoutRenders.images, withRenders.images,
      'Spring transforms, face and pupil state must be independent of intermediate RAF draws');
    assert.ok(withoutRenders.images.some(image => image.src.endsWith('/mouth-26.svg')),
      'The original jump2 laugh timeline must persist through landing, even without a jump render');
    const beforeRepeatedDraws = randomCalls;
    withoutRenders.canvas.images = [];
    drawCharacter(withoutRenders.canvas as unknown as CanvasRenderingContext2D, history.at(-1)!);
    drawCharacter(withoutRenders.canvas as unknown as CanvasRenderingContext2D, history.at(-1)!);
    assert.equal(randomCalls, beforeRepeatedDraws, 'Repeated RAF calls must not advance blink RNG');
    assert.deepEqual(withoutRenders.canvas.images.slice(0, withoutRenders.images.length), withoutRenders.images);
    assert.ok(withoutRenders.images.every(image => image.src.startsWith('/assets/character/')),
      'The default player still uses the unmodified extracted images');
  } finally {
    globalThis.fetch = original.fetch; globalThis.Image = original.Image;
    globalThis.Path2D = original.Path2D; Math.random = original.random;
    resetCharacterPose();
  }
});

test('named NPC palettes retain the classic rig matrices and cache part variants without tinting player assets', async () => {
  const original = { fetch: globalThis.fetch, Image: globalThis.Image, Path2D: globalThis.Path2D, random: Math.random };
  const data = JSON.parse(await readFile(new URL('../public/assets/character/classic-avatar.json', import.meta.url), 'utf8'));
  let decodes = 0;
  globalThis.fetch = mockAssetFetch(data);
  globalThis.Image = class { src = ''; async decode() { decodes++; } } as typeof Image;
  globalThis.Path2D = class {} as typeof Path2D;
  Math.random = () => 1;
  try {
    await loadCharacterAssets();
    const state: CharacterRenderState = { x: 400, y: 758, facing: 1, animationLabel: 'stand', animationTick: 0, tick: 0 };
    const render = (id: string, appearance?: string) => {
      const canvas = new RecordingCanvas();
      drawCharacter(canvas as unknown as CanvasRenderingContext2D, { ...state, id, appearance });
      return canvas.images;
    };
    const player = render('default-player');
    const sam = render('sam', 'sf-sam');
    assert.deepEqual(sam.map(image => image.matrix), player.map(image => image.matrix),
      'Changing a palette cannot change the rig, registration, pose or proportions');
    const svgs = sam.filter(image => image.src.startsWith('data:image/svg+xml'))
      .map(image => decodeURIComponent(image.src.slice(image.src.indexOf(',') + 1)));
    assert.ok(svgs.some(source => source.includes(`fill="${classicLooks['sf-sam'].skin}"`)));
    assert.ok(svgs.some(source => source.includes(`fill="${classicLooks['sf-sam'].shirt}"`)));
    assert.ok(sam.some(image => image.src.endsWith('/eye-outline.svg')), 'facial outlines remain extracted source images');
    assert.deepEqual(render('unknown', 'unknown-look'), player, 'unknown palettes safely retain the original player');
    const jensen = render('jensen', 'sf-jensen');
    assert.equal(jensen.length, player.length - 1, 'the bald look omits only the hair bitmap');
    assert.deepEqual(jensen.map(image => image.matrix), player.slice(1).map(image => image.matrix));
    const loaded = decodes;
    assert.deepEqual(render('sam', 'sf-sam'), sam);
    assert.equal(decodes, loaded, 'drawing and revisiting an NPC use already decoded cached variants');
    assert.deepEqual(render('player-after-npcs'), player, 'NPC palettes cannot modify shared default-player images');
  } finally {
    globalThis.fetch = original.fetch; globalThis.Image = original.Image;
    globalThis.Path2D = original.Path2D; Math.random = original.random;
    resetCharacterPose();
  }
});

test('palette conversion changes only the intended fills and preserves source geometry and outlines', async () => {
  const look = classicLooks['sf-luz'];
  for (const [part, file] of [['headSkin', 'head-skin.svg'], ['eyeBase', 'eye-base.svg'], ['hair', 'hair.svg'], ['shirt', 'shirt.svg'], ['pants', 'pants.svg']]) {
    const source = await readFile(new URL(`../public/assets/character/${file}`, import.meta.url), 'utf8');
    const recolored = recolorClassicPart(source, part, look);
    const withoutFillColors = (svg: string) => svg.replace(/fill="#[0-9a-f]{6}"/gi, 'fill="COLOR"');
    assert.deepEqual(withoutFillColors(recolored), withoutFillColors(source), `${part} paths and outlines must stay intact`);
    assert.notEqual(recolored, source);
  }
  const sample = '<path fill="#ffffff" stroke="#000000"/><path fill="#000000"/>';
  assert.equal(recolorClassicPart(sample, 'pants', look), `<path fill="#ffffff" stroke="#000000"/><path fill="${look.pants}"/>`);
  assert.equal(Object.keys(classicLooks).length, 9);
  assert.equal(new Set(Object.values(classicLooks).map(palette => palette.shirt)).size, 9);
});
