/* eslint-disable local/no-pt-pt -- os exemplos de pt-PT do último teste estão aqui de propósito. */
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

// O lint (regra no-pt-pt) cobre JS e JSX; este teste usa a mesma lista nos textos que o ESLint não lê: as traduções
// em JSON, o CSS (comentários e content) e a documentação.
const { findPtPt } = createRequire(import.meta.url)('../eslint-rules/pt-pt-words.cjs');

const ROOT = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), 'utf8');
const listDir = (dir, pattern) => readdirSync(new URL(dir, ROOT)).filter((name) => pattern.test(name)).map((name) => `${dir}${name}`);

/** As ocorrências de pt-PT de um texto, como "linha: trecho". */
function ptPtIn(text) {
  return text.split('\n').flatMap((line, index) => {
    // As linhas longas (JSON de uma linha só) são lidas por frase, para cada achado sair com o próprio trecho.
    const parts = line.length > 400 ? line.split(/(?<=[",.])/) : [line];
    return parts.map(findPtPt).filter(Boolean).map(({ match }) => `${index + 1}: ${match}`);
  });
}

const FILES = [
  ...listDir('public/data/translations/', /\.json$/),
  ...listDir('src/', /\.css$/),
  ...listDir('src/theme/', /\.css$/),
  ...listDir('src/styles/', /\.css$/),
  '../README.md',
  '../AGENTS.md',
  '../docs/convencoes.md',
  'index.html',
];

describe('textos em pt-BR, nunca pt-PT', () => {
  it.each(FILES)('%s', (file) => {
    expect(ptPtIn(read(file))).toEqual([]);
  });

  it('a lista acha as marcas de pt-PT e deixa o pt-BR passar', () => {
    expect(findPtPt('Guardar a equipa no ecrã')?.match).toBe('equipa');
    expect(findPtPt('Está a carregar os dados')).not.toBeNull();
    expect(findPtPt('numa camada fixa')?.match).toBe('numa camada');
    expect(findPtPt('Salvar o time na tela, carregando os dados em uma camada')).toBeNull();
    expect(findPtPt('O usuário descarrega a eletricidade')).toBeNull();
  });
});
