import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';

// Reuse the extracted classic island's clouds, land and shoreline only.
// The Ferry Building, suspension bridge, buildings and label below are new art.
const sourceUrl = new URL('../public/assets/classic-shell/early-island.svg', import.meta.url);
const targetUrl = new URL('../public/assets/islands/san-francisco/map-island.svg', import.meta.url);
const provenanceUrl = new URL('../public/assets/islands/san-francisco/map-island-provenance.json', import.meta.url);
const source = await readFile(sourceUrl, 'utf8');
const classic = JSON.parse(await readFile(new URL('../public/assets/classic-shell/provenance.json', import.meta.url), 'utf8'));
const sourceEntry = classic.entries.find(entry => entry.file === 'early-island.svg');
const sourceHash = createHash('sha256').update(source).digest('hex');
if (!sourceEntry || sourceEntry.sha256 !== sourceHash) throw new Error('Classic map provenance does not match its source SVG.');
const paths = [...source.matchAll(/<ns0:path\b[^>]*\/>/g)].map(([path]) => path.replaceAll('ns0:', ''));
const landIndex = paths.findIndex(path => path.includes('d="M80.35 -7.8') && path.includes('fill="#ab8e56"'));
const shoreline = paths.find(path => path.includes('stroke="#d4b46e"'));
if (landIndex < 0 || !shoreline) throw new Error('Classic map source geometry changed.');
const clouds = paths.slice(0, 3).join('\n');
const land = paths.slice(landIndex, landIndex + 2).join('\n');
const alphabet = {
  A: ['01110','11011','11011','11111','11011','11011','11011'],
  C: ['01111','11000','11000','11000','11000','11000','01111'],
  F: ['11111','11000','11000','11110','11000','11000','11000'],
  I: ['11111','00110','00110','00110','00110','00110','11111'],
  N: ['11001','11101','11101','11011','11011','11011','11001'],
  O: ['01110','11011','11011','11011','11011','11011','01110'],
  R: ['11110','11011','11011','11110','11100','11010','11011'],
  S: ['01111','11000','11000','01110','00011','00011','11110'],
};
function label(text, y, unit, fill) {
  const width = (text.length * 6 - 1) * unit;
  const x = (179.8 - width) / 2;
  let d = '';
  [...text].forEach((letter, i) => alphabet[letter].forEach((row, ry) => {
    [...row].forEach((pixel, rx) => {
      if (pixel === '1') d += `M${(x + (i * 6 + rx) * unit).toFixed(2)} ${(y + ry * unit).toFixed(2)}h${unit}v${unit}h-${unit}z`;
    });
  }));
  return `<path d="${d}" fill="${fill}"/>`;
}
const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="179.8" height="182.15" viewBox="0 0 179.8 182.15" role="img" aria-labelledby="title desc">
<title id="title">San Francisco Island</title>
<desc id="desc">A sepia floating island with the Ferry Building clock tower and a suspension bridge.</desc>
<metadata>Original San Francisco landmarks and label. Clouds, land outline and shoreline reused from classic-shell/early-island.svg, SHA-256 ${createHash('sha256').update(source).digest('hex')}; extracted classic AS2 travelmap.swf sprite145, shape141. Original Poptropica asset rights remain with their owners.</metadata>
<g transform="translate(92.3 104.7)">${clouds}</g>
<g transform="translate(92.3 104.7)">${land}</g>
<!-- Suspension bridge: original path geometry, deliberately small on the map. -->
<g stroke="#8a7345" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
  <path d="M8 104 69 100 88 105 27 111Z" fill="#bc9d5f"/>
  <path d="M10 102 70 98 87 103 27 108Z" fill="#dcbe7a"/>
  <path d="M25 104V69H29V104M61 101V65H65V101" fill="#bc9d5f"/>
  <path d="M23 75H31M23 82H31M59 71H67M59 78H67" fill="none"/>
  <path d="M8 99Q19 93 27 70Q45 96 63 66Q72 90 85 99" fill="none" stroke-width="1.5"/>
  <path d="M15 95V101M20 88V101M34 79V100M40 84V100M46 85V99M52 81V99M57 75V99M70 81V100M76 91V101" fill="none" stroke-width=".7"/>
</g>
<!-- Ferry Building and clock tower, drawn for this island. -->
<g stroke="#8a7345" stroke-width="1" stroke-linejoin="round" stroke-linecap="round">
  <path d="M70 92 130 87 153 95 94 102Z" fill="#dcbe7a"/>
  <path d="M94 102 153 95V109L94 116Z" fill="#a08650"/>
  <path d="M70 92 94 102V116L70 107Z" fill="#bc9d5f"/>
  <path d="M70 92 130 87 130 91 70 97Z" fill="#eecf87"/>
  <path d="M94 102 153 95 153 98 94 105Z" fill="#eecf87"/>
  <path d="M90 91V55L106 52V89Z" fill="#bc9d5f"/>
  <path d="M106 52 113 56V92L106 89Z" fill="#a08650"/>
  <path d="M88 54 105 50 115 55 98 59Z" fill="#dcbe7a"/>
  <path d="M91 52V43L103 40 111 44V53" fill="#bc9d5f"/>
  <path d="M90 44 102 32 112 43 102 46Z" fill="#dcbe7a"/>
  <path d="M102 32V28M100 32H104" fill="none"/>
  <path d="M91 70 106 67 113 71M90 85 106 82 113 85" fill="none"/>
  <ellipse cx="98.3" cy="63" rx="5.4" ry="6.1" fill="#eecf87"/>
  <path d="M98.3 59V63L101 64.2" fill="none"/>
  <path d="M95 77V72L101 71V76M94 87V82L101 81V86" fill="#8a7345" stroke="none"/>
  <path d="M96 111V107L101 106V111M105 110V105L110 104V110M114 109V104L119 103V109M123 108V103L128 102V108M132 107V102L137 101V107M141 106V101L146 100V106" fill="#695835" stroke="none"/>
  <path d="M75 101V97L80 99V104M84 105V101L89 103V108" fill="#8a7345" stroke="none"/>
</g>
<!-- Hills and waterfront foreground tie the landmarks to the original land. -->
<path d="M15 113Q29 104 43 111Q56 105 67 111M122 117Q137 111 155 112" fill="none" stroke="#8a7345" stroke-width="1" stroke-linecap="round"/>
<path d="M32 121Q42 119 50 121M132 124 144 122" fill="none" stroke="#d4b46e" stroke-width="1" stroke-linecap="round"/>
<g transform="translate(92.3 104.7)">${shoreline}</g>
${label('SAN', 142, 2.55, '#bc9d5f')}
${label('FRANCISCO', 165, 2.0, '#8a7345')}
</svg>
`;
await mkdir(new URL('.', targetUrl), { recursive: true });
await writeFile(targetUrl, svg);
await writeFile(provenanceUrl, `${JSON.stringify({
  file: 'map-island.svg', width: 179.8, height: 182.15, transparent: true,
  sha256: createHash('sha256').update(svg).digest('hex'),
  generator: 'tools/create-sf-map-art.mjs',
  borrowed: {
    source_file: 'public/assets/classic-shell/early-island.svg', source_sha256: sourceHash,
    source_swf: sourceEntry.source_swf, source_swf_sha256: sourceEntry.source_swf_sha256,
    exported_symbol: sourceEntry.exported_symbol,
    geometry_symbol: 'Shape 141, nested under DefineSprite_145 → DefineSprite_144 → DefineSprite_142',
    reused_geometry: 'Six unchanged path elements: three cloud paths, island land fill and outline, and shoreline. Source registration translated to (92.3,104.7). No Early buildings or label reused.',
  },
  original_art: 'New Ferry Building clock tower, waterfront building, suspension bridge, foreground hill strokes, and SAN FRANCISCO vector pixel lettering. Landmark paths are custom schematic drawings, not traced source-game landmarks.',
  license_status: 'Derivative asset contains original-game geometry. Original Poptropica rights and unresolved redistribution status retained; private prototype scope.',
}, null, 2)}\n`);
console.log('Created 179.8 × 182.15 San Francisco map island.');
