/** Letra do tier list semanal do Pikalytics; o S em destaque. */
export function TierBadge({ tier }) {
  if (!tier) return null;
  return (
    <span className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm font-reading text-xs font-semibold ${
      tier === 'S' ? 'bg-ink text-surface' : 'border border-line text-ink'
    }`}
    >
      {tier}
    </span>
  );
}
