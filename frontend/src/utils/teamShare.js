import { buildFromSet, entryForBuild, setFromBuild, speciesName, validateBuild } from './builds';
import { normalizeBattleSet } from './stats';
import { TEAM_SIZE, teamSlotFor } from './teamScore';

// Time no endereço (`#/times?time=...`): os sets como builds (o mesmo formato das builds salvas), em JSON comprimido
// e em base64url. Quem abre o link confere tudo de novo: o texto vem de fora.
export const SHARE_PARAM = 'time';
export const SHARE_MAX_LENGTH = 6000;
const COMPRESSED = 'z';
const PLAIN = 'j';

const toBase64Url = (bytes) => {
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (text) => {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
};

async function pipe(bytes, stream) {
  const response = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await response.arrayBuffer());
}

/** Membro do Team Builder → build (espécie no nome do Showdown, golpes pelos nomes). */
export const memberToBuild = (member) => buildFromSet(speciesName(member.name), member.set ?? {});

export async function encodeTeam(team) {
  const json = JSON.stringify(team.slice(0, TEAM_SIZE).map(memberToBuild));
  const bytes = new TextEncoder().encode(json);
  if (typeof CompressionStream === 'function') {
    return COMPRESSED + toBase64Url(await pipe(bytes, new CompressionStream('deflate-raw')));
  }
  return PLAIN + toBase64Url(bytes);
}

/** O texto do link → builds válidas. Texto estranho, grande demais ou quebrado devolve null. */
export async function decodeTeam(text) {
  if (typeof text !== 'string' || text.length < 2 || text.length > SHARE_MAX_LENGTH) return null;
  try {
    const kind = text[0];
    let bytes = fromBase64Url(text.slice(1));
    if (kind === COMPRESSED) bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    else if (kind !== PLAIN) return null;
    const builds = JSON.parse(new TextDecoder().decode(bytes));
    if (!Array.isArray(builds) || builds.length === 0) return null;
    const valid = builds.slice(0, TEAM_SIZE).filter((build) => validateBuild(build).length === 0);
    return valid.length ? valid : null;
  } catch {
    return null;
  }
}

/**
 * Builds → membros do Team Builder, na ordem, sem repetir espécie e no máximo seis. Os golpes vêm de `fetchMove`
 * (slug → resumo), como nas builds salvas. Devolve também quem ficou de fora e quantos golpes não foram achados.
 */
export async function membersFromBuilds(builds, pool, fetchMove) {
  const members = [];
  const skipped = [];
  let missingMoves = 0;
  for (const build of builds) {
    const { speciesSlug, moveSlugs, set } = setFromBuild(build);
    const entry = entryForBuild(pool, speciesSlug);
    if (!entry || teamSlotFor(members, entry) !== 'ok') {
      skipped.push(build.species);
      continue;
    }
    const moves = await Promise.all(moveSlugs.map((slug) => fetchMove(slug).catch(() => null)));
    missingMoves += moves.filter((move) => !move).length;
    members.push({ ...entry, set: normalizeBattleSet({ ...set, moves }) });
  }
  return { members, skipped, missingMoves };
}
