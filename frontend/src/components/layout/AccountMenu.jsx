import { Suspense, lazy, memo } from 'react';
import { ChevronDown } from 'lucide-react';
import ProfilePhoto from '../profile/ProfilePhoto';
import { useLazyMenu } from '../ui/useLazyMenu';

const loadPanel = () => import('./AccountMenuPanel');
const AccountMenuPanel = lazy(loadPanel);

/**
 * Menu da conta no header (logado): só o avatar, que abre um menu ancorado à direita com o nome e o e-mail, os
 * atalhos para as configurações e Sair (AccountMenuPanel). O Radix só é baixado no primeiro uso (useLazyMenu).
 */
function AccountMenu({ profileId, iconStyle, account, compact, onOpenAccount, onSignOut, signingOut, buttonRef }) {
  const { armed, triggerProps } = useLazyMenu(loadPanel);
  const trigger = (props) => (
    <button
      ref={buttonRef}
      aria-label={`Menu da conta de ${account.name}`}
      title="Conta"
      data-compact={compact ? '' : undefined}
      className="profile-avatar account-avatar account-menu-avatar"
      {...props}
    >
      <ProfilePhoto id={profileId} initial={account.initial} iconStyle={iconStyle} />
    </button>
  );
  // Indício de que o avatar abre um menu: um ▾ no canto, fora do círculo (o recorte dele o cortaria).
  const caret = (open) => (
    <span aria-hidden="true" className="account-menu-caret">
      <ChevronDown className={`h-3 w-3 transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} strokeWidth={3} />
    </span>
  );
  const closed = (props) => <div className="relative">{trigger(props)}{caret(false)}</div>;

  if (!armed) return closed(triggerProps);
  return (
    <Suspense fallback={closed({ type: 'button', 'aria-haspopup': 'menu', 'aria-expanded': false })}>
      <AccountMenuPanel
        trigger={trigger({ type: 'button' })}
        caret={caret}
        profileId={profileId}
        iconStyle={iconStyle}
        account={account}
        onOpenAccount={onOpenAccount}
        onSignOut={onSignOut}
        signingOut={signingOut}
      />
    </Suspense>
  );
}

export default memo(AccountMenu);
