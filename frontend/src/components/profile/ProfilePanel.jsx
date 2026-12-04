import { memo, useCallback, useEffect, useId, useMemo, useState } from 'react';
import { Check, Loader2, LogOut, Pencil, TriangleAlert } from 'lucide-react';
import ProfilePickerModal from './ProfilePickerModal';
import ProfilePhoto from './ProfilePhoto';
import PokemonTypeBadge from '../PokemonTypeBadge';
import { fetchPokemonDetail } from '../../services/api';
import { formatSlug } from '../../utils/filters';
import { PROFILE_ICON_STYLES } from '../../utils/profilePokemon';
import { SaveStatus } from '../account/settingsUi';
import {
  DISPLAY_NAME_MAX, GENDERS, HEIGHT_CM_MAX, HEIGHT_CM_MIN, normalizeDisplayName,
} from '../../preferences/preferences';
import { humanFor } from '../../utils/heightScale';
import { usePreferenceSaver, usePreferences } from '../../preferences/usePreferences';

const SAVE_STATUS = {
  saving: { icon: <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />, text: 'Salvando...', className: 'text-ink-soft' },
  saved: { icon: <Check className="h-4 w-4" aria-hidden="true" />, text: 'Ícone salvo', className: 'text-accent-text' },
  error: { icon: <TriangleAlert className="h-4 w-4" aria-hidden="true" />, text: 'Não foi possível salvar; voltamos ao anterior.', className: 'text-danger' },
};

/** Arte oficial ou sprite 2D: o estilo do ícone em todo o site (header, menu da conta e aqui). */
function IconStylePicker({ value, onChange }) {
  return (
    <div role="group" aria-label="Estilo do ícone" className="mt-3 inline-flex overflow-hidden rounded-sm border-[1.5px] border-ink">
      {PROFILE_ICON_STYLES.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange?.(option.value)}
            className={`h-11 cursor-pointer px-3 font-reading text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt ${
              selected ? 'bg-accent-fill font-semibold text-accent-on' : 'bg-paper text-ink hover:bg-ink/[0.06]'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** Nome e tipos do escolhido, pela PokéAPI (com cache); até chegar, ou se ela falhar, valem os do índice local. */
function useProfileDetail(id, entry) {
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    if (id == null) return undefined;
    let active = true;
    fetchPokemonDetail(id)
      .then((data) => active && setDetail({ id, name: data.species.name, types: data.types.map(({ type }) => type.name) }))
      .catch((error) => console.warn('Dados do perfil indisponíveis:', error));
    return () => { active = false; };
  }, [id]);

  return detail?.id === id ? detail : { name: entry?.species ?? '', types: entry?.types ?? [] };
}

// Rótulo e controle únicos da coluna da conta: mesmo rótulo em todos os campos e controles de 44px (a altura mínima
// de toque do site), com a mesma borda.
const FIELD_LABEL = 'mb-1.5 block font-reading text-[13px] leading-tight text-umber';
const FIELD_CONTROL = 'h-11 w-full rounded-sm border-[1.5px] px-3 font-reading text-[15px]';

/** Campo de texto que salva ao sair dele ou com Enter (`commit` recebe o rascunho). */
function useDraft(saved) {
  const [draft, setDraft] = useState(saved);
  // Outra aba ou a carga inicial trouxe um valor novo: o campo acompanha, se não estiver sendo editado.
  useEffect(() => setDraft(saved), [saved]);
  return [draft, setDraft];
}

/**
 * Nome de exibição: salva ao sair do campo ou com Enter. Vazio volta ao nome automático (o do e-mail),
 * que aparece como sugestão no campo.
 */
function DisplayNameField({ fallbackName }) {
  const id = useId();
  const { values } = usePreferences();
  const [draft, setDraft] = useDraft(values.display_name ?? '');
  const [status, save] = usePreferenceSaver();

  const commit = async () => {
    const next = normalizeDisplayName(draft);
    setDraft(next ?? '');
    if (next === (values.display_name ?? null)) return;
    await save({ display_name: next });
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        commit();
      }}
    >
      <label htmlFor={id} className={FIELD_LABEL}>Nome</label>
      <input
        id={id}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        maxLength={DISPLAY_NAME_MAX}
        placeholder={fallbackName}
        autoComplete="nickname"
        className={`paper-field ${FIELD_CONTROL} font-semibold`}
      />
      <SaveStatus status={status} savedText="Nome salvo" />
    </form>
  );
}

/** Sexo do perfil, em dois botões de largura igual: troca a silhueta da escala de altura na ficha (Red ou Leaf). */
function GenderField() {
  const labelId = useId();
  const { values } = usePreferences();
  const [status, save] = usePreferenceSaver();
  const choose = (gender) => {
    if (gender !== values.gender) save({ gender });
  };
  const onKeyDown = (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = GENDERS.findIndex((option) => option.value === values.gender);
    const next = GENDERS[(index + step + GENDERS.length) % GENDERS.length];
    choose(next.value);
    event.currentTarget.querySelector(`[data-value="${next.value}"]`)?.focus();
  };

  return (
    <div>
      <p id={labelId} className={FIELD_LABEL}>Sexo</p>
      <div role="radiogroup" aria-labelledby={labelId} onKeyDown={onKeyDown} className="grid grid-cols-2 overflow-hidden rounded-sm border-[1.5px] border-ink">
        {GENDERS.map((option, index) => {
          const checked = option.value === values.gender;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              data-value={option.value}
              onClick={() => choose(option.value)}
              className={`h-11 cursor-pointer font-reading text-[15px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt ${
                index ? 'border-l-[1.5px] border-ink' : ''
              } ${checked ? 'bg-accent-fill font-semibold text-accent-on' : 'bg-paper text-ink hover:bg-ink/[0.06]'}`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      <SaveStatus status={status} savedText="Sexo salvo" />
    </div>
  );
}

/** Altura de quem usa, em cm: a silhueta da escala na ficha passa a medir isso. Vazio volta à altura da silhueta. */
function HeightField() {
  const id = useId();
  const hintId = useId();
  const { values } = usePreferences();
  const [draft, setDraft] = useDraft(values.height_cm == null ? '' : String(values.height_cm));
  const [status, save] = usePreferenceSaver();
  const reference = humanFor(values.gender);

  const commit = async () => {
    const number = Math.round(Number(draft.replace(',', '.')));
    const next = draft.trim() && Number.isFinite(number)
      ? Math.min(HEIGHT_CM_MAX, Math.max(HEIGHT_CM_MIN, number))
      : null;
    setDraft(next == null ? '' : String(next));
    if (next === (values.height_cm ?? null)) return;
    await save({ height_cm: next });
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        commit();
      }}
    >
      <label htmlFor={id} className={FIELD_LABEL}>Sua altura</label>
      <div className="relative">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={HEIGHT_CM_MIN}
          max={HEIGHT_CM_MAX}
          step={1}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          placeholder={String(Math.round(reference.heightM * 100))}
          aria-describedby={hintId}
          className={`paper-field ${FIELD_CONTROL} pr-10 tabular-nums`}
        />
        <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink-soft">cm</span>
      </div>
      <p id={hintId} className="mt-1 text-xs text-ink-soft">
        Usada na escala de altura da ficha. Vazio, vale a altura da silhueta ({reference.name}).
      </p>
      <SaveStatus status={status} savedText="Altura salva" />
    </form>
  );
}

/** E-mail da conta: só leitura, no desenho de um campo desabilitado. */
function EmailField({ email }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={FIELD_LABEL}>E-mail</label>
      <input
        id={id}
        value={email}
        readOnly
        className={`${FIELD_CONTROL} cursor-default truncate border-ink/30 bg-ink/[0.05] text-ink-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt`}
      />
    </div>
  );
}

/**
 * Perfil da conta: o Pokémon do ícone (o avatar abre a escolha em ProfilePickerModal), o nome de exibição editável, o
 * sexo, a altura, o e-mail e o botão Sair.
 * A escolha vale na hora, inclusive no avatar do header; a gravação é do useProfilePokemon.
 */
function ProfilePanel({
  account, pool, favorites, selectedId, saveStatus, onChoose, iconStyle, onChooseIconStyle, onSignOut, signingOut,
}) {
  const species = useMemo(() => pool.filter((entry) => !entry.isForm), [pool]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const closePicker = useCallback(() => setPickerOpen(false), []);
  // Escolher fecha a tela de escolha; o foco volta ao avatar (useModalBehavior), que já mostra o novo Pokémon.
  const choose = useCallback((id) => {
    onChoose(id);
    setPickerOpen(false);
  }, [onChoose]);
  const current = useProfileDetail(selectedId, species.find((entry) => entry.id === selectedId));
  const status = SAVE_STATUS[saveStatus];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Identidade: o Pokémon do perfil à esquerda e a conta à direita, os dois a partir do topo; no celular, um embaixo do outro. */}
      <div className="grid grid-cols-1 items-start gap-8 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-10">
        <section aria-label="Pokémon do perfil" className="flex flex-col items-center text-center sm:items-start sm:text-left">
          <p className={FIELD_LABEL}>Pokémon do perfil</p>
          {/* O avatar abre a escolha do Pokémon em outra tela: o lápis fica sempre à vista (toque) e o hover escurece o círculo. */}
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            aria-haspopup="dialog"
            aria-label="Trocar o Pokémon do perfil"
            title="Trocar o Pokémon do perfil"
            className="group relative cursor-pointer rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt focus-visible:ring-offset-2"
          >
            <span className="profile-avatar profile-avatar-preview transition-[border-color] group-hover:border-accent-text">
              <ProfilePhoto id={selectedId} initial={account.initial} iconStyle={iconStyle} />
              <span
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-center bg-ink/60 font-reading text-sm font-semibold text-paper opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
              >
                Trocar
              </span>
            </span>
            <span
              aria-hidden="true"
              className="absolute bottom-1 right-1 flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-ink bg-paper text-ink transition-colors group-hover:bg-accent-fill group-hover:text-accent-on"
            >
              <Pencil className="h-4 w-4" />
            </span>
          </button>
          <p className="mt-3 flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1 sm:justify-start" aria-live="polite">
            <span className="font-serif text-xl font-black leading-tight text-ink">{formatSlug(current.name)}</span>
            {current.types.map((type) => <PokemonTypeBadge key={type} type={type} />)}
          </p>
          <IconStylePicker value={iconStyle} onChange={onChooseIconStyle} />
          {status && (
            <p className={`mt-1.5 flex items-center gap-1.5 text-sm ${status.className}`}>
              {status.icon}
              {status.text}
            </p>
          )}
        </section>

        <section aria-label="Conta" className="w-full sm:max-w-[420px]">
          {/* Cada campo traz a linha de "salvo" embaixo (min-h-5): o espaço entre eles fica igual. */}
          <div className="flex flex-col">
            <DisplayNameField fallbackName={account.fallbackName} />
            <GenderField />
            <HeightField />
            {account.email && <EmailField email={account.email} />}
          </div>
          <div className="mt-6 flex justify-end border-t border-ink/15 pt-6">
            <button type="button" onClick={onSignOut} disabled={signingOut} className="btn-outline w-full sm:w-auto">
              {signingOut ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LogOut className="h-4 w-4" aria-hidden="true" />}
              Sair
            </button>
          </div>
        </section>
      </div>
      {pickerOpen && (
        <ProfilePickerModal
          species={species}
          favorites={favorites}
          selectedId={selectedId}
          onChoose={choose}
          onClose={closePicker}
        />
      )}
    </div>
  );
}

export default memo(ProfilePanel);
