import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import AccountMenu from './AccountMenu';

// Sem DOM nos testes: confere o gatilho leve, antes do primeiro uso. A abertura (que baixa o Radix e monta o menu já
// aberto) foi conferida no navegador com o menu Referência, que usa o mesmo useLazyMenu.
describe('AccountMenu', () => {
  it('começa como um botão comum de menu, sem o Radix montado', () => {
    const html = renderToStaticMarkup(
      <AccountMenu profileId={null} account={{ name: 'Ana', initial: 'A' }} onOpenAccount={() => {}} onSignOut={() => {}} />,
    );
    expect(html).toContain('aria-label="Menu da conta de Ana"');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('data-state');
    expect(html).not.toContain('role="menu"');
  });
});
