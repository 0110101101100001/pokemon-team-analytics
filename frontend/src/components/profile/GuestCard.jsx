import { memo } from 'react';

/**
 * Cartão do visitante no header: "Visitante", o convite para entrar e o botão Entrar (`action`). Abaixo de 640px o
 * convite some e, abaixo de 360px, fica só o botão (index.css). Quem está logado vê o AccountMenu.
 */
function GuestCard({ action }) {
  return (
    <div className="account-card" data-guest="">
      <span className="account-text">
        <span className="account-name">Visitante</span>
        <span className="account-detail">Entre para salvar</span>
      </span>
      {action}
    </div>
  );
}

export default memo(GuestCard);
