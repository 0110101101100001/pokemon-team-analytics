import { memo } from 'react';
import { damagePercent } from '../../utils/knockout';
import { formatSlug } from '../../utils/filters';
import { barTone } from './BattleScoreboard';
import { usePreferences } from '../../preferences/usePreferences';
import { moveName } from '../../utils/moveNames';
import { WATER_MESSAGE, gotchaKnockout, useBirthdayTheme } from '../../theme/birthday';

const effectLabel = (multiplier) => {
  if (multiplier > 1) return `super efetivo ×${multiplier}`;
  if (multiplier < 1) return `pouco efetivo ×${multiplier.toLocaleString('pt-BR')}`;
  return 'efetividade neutra';
};

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const share = (value, hp) => `${Math.min((value / hp) * 100, 100)}%`;

/** Detalhe do golpe escolhido: faixa de dano, percentual do HP, veredito de nocaute e os 16 resultados. */
function DamageResult({ entry, hint }) {
  const inPoints = usePreferences().values.damage_display === 'hp';
  const birthday = useBirthdayTheme();
  if (!entry) {
    // Sem os dois Pokémon o painel do turno já diz o que falta: nada de um card só com a mesma frase.
    if (!hint) return null;
    return (
      <section className="paper-card px-5 py-5" aria-label="Resultado" aria-live="polite">
        <p className="font-reading text-base text-ink-soft">{hint}</p>
      </section>
    );
  }

  const { attackerName, defenderName, move, result, ko, rainWater } = entry;
  const { rolls, extraRolls, hits, min, max, hp, typeMultiplier, stabMultiplier = 1, crit, reason, variablePower } = result;

  // O tamanho do número acompanha a largura do card (container query), não a da tela: na coluna do meio do desktop o
  // card é mais estreito que no celular deitado.
  return (
    <section className="paper-card px-4 pb-4 pt-5 [container-type:inline-size]" aria-label="Resultado" aria-live="polite">
      <p className="font-hand text-lg leading-snug text-umber">
        {formatSlug(attackerName)} usa {move.name ?? moveName(move.slug)}{move.poweredFrom ? ` (${moveName(move.poweredFrom)})` : ''}{crit ? ' (crítico)' : ''} em {formatSlug(defenderName)}
      </p>

      {reason ? (
        <p className="mt-2 font-serif text-base font-bold text-vermilion-deep">{reason}</p>
      ) : (
        <>
          {/* O número grande segue a preferência (% do HP ou pontos); o outro fica como nota ao lado. */}
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
            {inPoints ? (
              <>
                <p className="font-serif text-4xl font-black tabular-nums tracking-tight text-ink [@container(min-width:26rem)]:text-5xl">
                  {min}–{max}<span className="ml-2 font-reading text-lg font-semibold [@container(min-width:26rem)]:text-xl">de {hp} HP</span>
                </p>
                <p className="font-mono text-sm font-bold tabular-nums text-umber">{damagePercent(min, hp)}–{damagePercent(max, hp)}%</p>
              </>
            ) : (
              <>
                <p className="font-serif text-4xl font-black tabular-nums tracking-tight text-ink [@container(min-width:26rem)]:text-5xl">
                  <span>{damagePercent(min, hp)}</span>–{damagePercent(max, hp)}<span className="text-2xl [@container(min-width:26rem)]:text-3xl">%</span>
                </p>
                <p className="font-mono text-sm font-bold tabular-nums text-umber">
                  {min}–{max}
                  <span className="ml-1 font-sans text-xs font-semibold">de {hp} HP</span>
                </p>
              </>
            )}
          </div>
          {/* Aniversário: o OHKO garantido vira o "Gotcha!" do Jaden (Yu-Gi-Oh! GX). */}
          <p className="mt-1 font-serif text-base font-bold text-ink">{birthday ? gotchaKnockout(ko.text) : ko.text}</p>
          <p className="font-reading text-xs text-smeargle-textDim">
            {variablePower && `Poder ${variablePower.power} (${variablePower.note}) · `}
            {variablePower ? effectLabel(typeMultiplier) : capitalize(effectLabel(typeMultiplier))}{stabMultiplier > 1 ? ` · STAB ×${String(stabMultiplier).replace('.', ',')}` : ''}{hits > 1 ? ` · ${hits} acertos` : ''}{extraRolls ? ' · Parental Bond (2º acerto ×0,25)' : ''}
          </p>

          {/* Barra de HP do alvo: o trecho escuro cai sempre; o listrado depende do fator aleatório. */}
          <div className={`hp-brush relative mt-3 h-4 overflow-hidden ${barTone(1 - max / hp)}`} role="img" aria-label={`O alvo perde de ${damagePercent(min, hp)}% a ${damagePercent(max, hp)}% do HP`}>
            <span className="absolute inset-y-0 right-0 bg-danger/25 [background-image:repeating-linear-gradient(135deg,transparent_0_4px,color-mix(in_srgb,var(--danger)_45%,transparent)_4px_7px)]" style={{ width: share(max, hp) }} />
            <span className="absolute inset-y-0 right-0 bg-vermilion-deep" style={{ width: share(min, hp) }} />
          </div>
          {/* Aniversário (Leclerc): o mínimo é o "Plano B"; na chuva, o golpe de Água ganha o "Must be the water". */}
          {birthday && (
            <p className="mt-1 font-reading text-xs text-smeargle-textDim">
              <span className="font-semibold text-ink">Plano A:</span> {damagePercent(max, hp)}% · <span className="font-semibold text-ink">Plano B:</span> {damagePercent(min, hp)}%
              {rainWater && <span className="ml-2 italic">{WATER_MESSAGE}</span>}
            </p>
          )}

          <details className="mt-2">
            <summary className="cursor-pointer font-hand text-base leading-none text-umber focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt">
              Ver os 16 resultados possíveis{hits > 1 ? ' (por acerto)' : ''}
            </summary>
            <p className="mt-1.5 font-mono text-xs tabular-nums leading-relaxed text-smeargle-text">{rolls.join(' · ')}</p>
            {extraRolls && (
              <p className="mt-1 font-mono text-xs tabular-nums leading-relaxed text-smeargle-textDim">
                <span className="font-reading font-semibold">2º acerto:</span> {extraRolls.join(' · ')}
              </p>
            )}
          </details>
        </>
      )}
    </section>
  );
}

export default memo(DamageResult);
