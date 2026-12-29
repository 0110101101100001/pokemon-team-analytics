// Gera public/avatar-default.webp: a arte oficial do Pokémon padrão do perfil (DEFAULT_PROFILE_POKEMON) em 112 px,
// o dobro do avatar do header. A arte da PokéAPI tem 475 px e ~115 KB; toda conta que não escolheu outro vê este avatar.
// Uso: node scripts/build-default-avatar.mjs (rodar de novo se o Pokémon padrão mudar).
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// O id vem do código do site (os imports de src/ não têm extensão e não rodam direto no Node).
const source = await readFile(new URL('../src/utils/profilePokemon.js', import.meta.url), 'utf8');
const DEFAULT_PROFILE_POKEMON = Number(source.match(/DEFAULT_PROFILE_POKEMON = (\d+)/)[1]);

const SIZE = 112;
const url = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${DEFAULT_PROFILE_POKEMON}.png`;
const response = await fetch(url);
if (!response.ok) throw new Error(`${response.status} ${url}`);
const output = await sharp(Buffer.from(await response.arrayBuffer()))
  .resize(SIZE, SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .webp({ quality: 82, alphaQuality: 90 })
  .toBuffer();
const target = fileURLToPath(new URL('../public/avatar-default.webp', import.meta.url));
await writeFile(target, output);
console.log(`${target}: ${output.length} bytes`);
