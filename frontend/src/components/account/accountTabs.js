// Abas das configurações da conta, na ordem da navegação. Os ids são os do endereço (`?conta=perfil`);
// `group` é o rótulo que abre um grupo (coleção, ajustes do site, conta), na barra lateral do computador e na lista
// de seções do celular.
// Ficam fora de AccountSettings para o App ler o endereço sem puxar o modal para o pacote inicial.
export const ACCOUNT_TABS = [
  { id: 'perfil', label: 'Perfil' },
  { id: 'favoritos', label: 'Favoritos', group: 'Coleção' },
  { id: 'dex', label: 'Minha dex' },
  { id: 'historico', label: 'Histórico' },
  { id: 'times', label: 'Times salvos' },
  { id: 'builds', label: 'Builds salvas' },
  { id: 'preferencias', label: 'Preferências', group: 'Site' },
  { id: 'aparencia', label: 'Aparência' },
  { id: 'seguranca', label: 'Segurança', group: 'Conta' },
  { id: 'dados', label: 'Meus dados' },
];

export const isAccountTab = (value) => ACCOUNT_TABS.some((tab) => tab.id === value);
