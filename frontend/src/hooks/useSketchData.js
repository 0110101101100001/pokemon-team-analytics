import { useEffect, useState } from 'react';
import { loadBattleData } from '../utils/battleData';
import { loadCalcEngine } from '../utils/calcEngine';
import { loadTierSets } from '../utils/smogonSets';
import { tierKeyOf } from '../utils/tiers';

/**
 * Builds da Smogon do tier (`tier`: 'gen9ou'…) e dados de batalha do esboço e da comparação: baixados quando a aba
 * abre e de novo só ao trocar para um tier ainda não visto. 'ready' também espera o motor de dano (@smogon/calc), que
 * o teste do meta usa de forma síncrona.
 */
export function useSketchData(tier) {
  const [data, setData] = useState({ status: 'loading', battleData: null, allSets: null });
  useEffect(() => {
    let active = true;
    setData((current) => ({ ...current, status: 'loading' }));
    Promise.all([loadBattleData(), loadTierSets(tierKeyOf(tier)), loadCalcEngine()])
      .then(([battleData, allSets]) => active && setData({ status: 'ready', battleData, allSets }))
      .catch(() => active && setData({ status: 'error', battleData: null, allSets: null }));
    return () => { active = false; };
  }, [tier]);
  return data;
}
