/** Fictional NPC palettes using the same extracted classic character parts. */
export interface ClassicLook {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  bald?: boolean;
}

export const classicLooks: Readonly<Record<string, ClassicLook>> = {
  'sf-sam': { skin: '#f4c6a2', hair: '#4b3528', shirt: '#73894b', pants: '#454849' },
  'sf-dario': { skin: '#f2c4a4', hair: '#332d29', shirt: '#555e79', pants: '#292d32' },
  'sf-dwarkesh': { skin: '#b77950', hair: '#211b18', shirt: '#628ea0', pants: '#3c414c' },
  'sf-dylan': { skin: '#dca77b', hair: '#292421', shirt: '#b8794d', pants: '#3f4436' },
  'sf-jensen': { skin: '#d5a77c', hair: '#39342f', shirt: '#24282a', pants: '#24282a', bald: true },
  'sf-luz': { skin: '#ba794e', hair: '#39241b', shirt: '#d65345', pants: '#4e6b82' },
  'sf-karpathy': { skin: '#edbc91', hair: '#3b3128', shirt: '#747e9a', pants: '#343a44' },
  'sf-fei-fei': { skin: '#ddb087', hair: '#201c1b', shirt: '#8a6188', pants: '#3b3c45' },
  'sf-attendant': { skin: '#d7a579', hair: '#58504a', shirt: '#4e7294', pants: '#35434b' },
};

/** Change fills only; paths, transforms, outlines and facial whites stay intact. */
export function recolorClassicPart(source: string, part: string, look: ClassicLook): string {
  const fills: Record<string, string> = { '#ffcc99': look.skin };
  if (part === 'hair') fills['#8e3d06'] = look.hair;
  if (part === 'shirt') fills['#ffffff'] = look.shirt;
  if (part === 'pants') fills['#000000'] = look.pants;
  return source.replace(/fill=(["'])(#[0-9a-f]{6})\1/gi, (match, quote: string, color: string) => {
    const replacement = fills[color.toLowerCase()];
    return replacement ? `fill=${quote}${replacement}${quote}` : match;
  });
}
