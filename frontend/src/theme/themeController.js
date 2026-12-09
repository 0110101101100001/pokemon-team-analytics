import { DEFAULT_THEME, defaultThemeFor, isThemeId, partyThemeFor } from './themes';

export const THEME_STORAGE_KEY = 'smearglepedia-theme';
// A resposta ao convite do dia de festa: "AAAA-M-D|try" (experimentar só hoje) ou "AAAA-M-D|no". Vale só no dia.
export const PARTY_STORAGE_KEY = 'smearglepedia-festa';
const localDay = (date) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

function readPartyAnswer(storage, date) {
  try {
    const [day, answer] = (storage?.getItem(PARTY_STORAGE_KEY) ?? '').split('|');
    return day === localDay(date) ? answer : null;
  } catch {
    return null;
  }
}

function writePartyAnswer(storage, date, answer) {
  try {
    storage?.setItem(PARTY_STORAGE_KEY, `${localDay(date)}|${answer}`);
  } catch {
    // Sem armazenamento, o convite pode voltar ao recarregar.
  }
}
// A classe que liga a transição de cor fica no <html> só durante a troca (themes.css).
const SWITCH_CLASS = 'theme-switching';
const SWITCH_MS = 220;
const CHECK_VIOLATION = '23514';

/** O tema guardado neste navegador, ou `fallback` (o padrão) se não houver, se for inválido ou se o armazenamento falhar. */
export function readStoredTheme(storage, fallback = DEFAULT_THEME) {
  try {
    const saved = storage?.getItem(THEME_STORAGE_KEY);
    return isThemeId(saved) ? saved : fallback;
  } catch {
    return fallback;
  }
}

function writeStoredTheme(storage, theme) {
  try {
    if (theme) storage?.setItem(THEME_STORAGE_KEY, theme);
    else storage?.removeItem(THEME_STORAGE_KEY);
  } catch {
    // Sem armazenamento, o tema vale só até recarregar.
  }
}

/**
 * Estado do tema, sem React: aplica o atributo no <html>, espelha no localStorage e salva na conta.
 * - O padrão depende do mês (defaultThemeFor): Páscoa em abril, Natal em dezembro, Smeargle no resto; `now` dá a data.
 * - Visitante (ou sessão encerrada): sempre o padrão, e a chave local é apagada.
 * - Conta: o tema de user_settings; sem linha, o padrão, sem gravar nada.
 * - Dia de festa (partyThemeFor): quem tem tema salvo e outro tema recebe o convite (partyOffer); "Experimentar"
 *   aplica o tema da festa só hoje (nada vai para user_settings nem para a chave do tema), "Agora não" só fecha.
 * - Escolha: aplica na hora, guarda e faz o upsert; se o upsert falhar, volta ao último tema confirmado (menos na
 *   violação do CHECK de temas, 23514: aí o tema fica aplicado neste navegador e só sai um aviso).
 * `api` = { fetch(userId), save(userId, theme) }; `root` é o <html> (dataset e classList); `onApply` recebe o id.
 */
export function createThemeController({ storage, root, api, onApply, onSaveError, schedule = setTimeout, now = () => new Date() }) {
  const fallback = () => defaultThemeFor(now());
  let theme = readStoredTheme(storage, fallback());
  let userId = null;
  let confirmed = fallback(); // o último tema que o banco tem para a conta (ou o padrão, sem linha)
  let hasRow = false;
  let account = 0; // muda a cada troca de conta: respostas atrasadas da conta anterior são ignoradas
  let choice = 0; // muda a cada escolha: só a última escolha que falhar reverte
  let switchTimer = 0;
  const listeners = new Set();
  const notify = () => listeners.forEach((listener) => listener());
  const party = () => partyThemeFor(now());
  // O tema da conta, ou o da festa se a pessoa aceitou experimentá-lo hoje.
  const withParty = (saved) => (party() && readPartyAnswer(storage, now()) === 'try' ? party() : saved);

  function apply(next, animate) {
    if (animate && root.classList) {
      root.classList.add(SWITCH_CLASS);
      clearTimeout(switchTimer);
      switchTimer = schedule(() => root.classList.remove(SWITCH_CLASS), SWITCH_MS);
    }
    root.dataset.theme = next;
    onApply?.(next);
    if (next === theme) return;
    theme = next;
    listeners.forEach((listener) => listener());
  }

  return {
    getTheme: () => theme,
    getUserId: () => userId,

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    /** Chamado quando a sessão é conhecida (inclusive a inicial): `null` = visitante ou logout. */
    async restore(nextUserId) {
      const mine = ++account;
      choice += 1;
      userId = nextUserId ?? null;
      hasRow = false;
      confirmed = fallback();
      if (!userId) {
        writeStoredTheme(storage, null);
        apply(confirmed, false);
        return;
      }
      try {
        const saved = await api.fetch(userId);
        if (mine !== account) return;
        if (isThemeId(saved)) {
          hasRow = true;
          confirmed = saved;
          writeStoredTheme(storage, saved);
          apply(withParty(saved), false);
          notify();
        } else {
          writeStoredTheme(storage, null);
          apply(confirmed, false);
        }
      } catch (error) {
        // Sem resposta do banco, fica o que este navegador já mostrava.
        if (mine === account) console.warn('Tema da conta indisponível:', error);
      }
    },

    /** O convite do dia de festa: só para conta com outro tema salvo, uma vez no dia (até responder). */
    partyOffer() {
      const today = party();
      return Boolean(userId && hasRow && today && confirmed !== today && !readPartyAnswer(storage, now()));
    },

    /** "Experimentar": o tema da festa só hoje, sem gravar na conta nem na chave do tema. */
    acceptParty() {
      const today = party();
      if (!today) return;
      writePartyAnswer(storage, now(), 'try');
      apply(today, true);
      notify();
    },

    /** "Agora não": o convite não volta hoje. */
    declineParty() {
      writePartyAnswer(storage, now(), 'no');
      notify();
    },

    /** Só para conta logada. Resolve true se o banco confirmou. */
    async choose(next) {
      if (!userId || !isThemeId(next)) return false;
      const mineAccount = account;
      const mine = ++choice;
      const owner = userId;
      // Escolher no seletor encerra o "experimentar só hoje": daqui em diante vale a escolha.
      if (readPartyAnswer(storage, now()) === 'try') writePartyAnswer(storage, now(), 'no');
      apply(next, true);
      writeStoredTheme(storage, next);
      try {
        await api.save(owner, next);
        if (mineAccount === account) {
          hasRow = true;
          confirmed = next;
        }
        return true;
      } catch (error) {
        if (mineAccount !== account || mine !== choice) return false;
        // O banco ainda não conhece o id (CHECK user_settings_theme_chk, 23514: migration não aplicada): o tema fica
        // neste navegador e a UI segue normal; só um aviso no console.
        if (error?.code === CHECK_VIOLATION) {
          console.warn(`Tema "${next}" aplicado só neste navegador: o banco ainda não aceita esse id.`, error);
          return false;
        }
        apply(confirmed, true);
        writeStoredTheme(storage, hasRow ? confirmed : null);
        onSaveError?.(error);
        return false;
      }
    },
  };
}
