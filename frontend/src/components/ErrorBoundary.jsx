import { Component } from 'react';
import { TriangleAlert } from 'lucide-react';

// Depois de um deploy, a aba aberta ainda pede os pacotes antigos, que não existem mais. Esse erro se resolve
// recarregando a página; os outros, tentando de novo ou contando para quem mantém o site.
const CHUNK_ERROR = /dynamically imported module|Importing a module script failed|error loading dynamically imported|ChunkLoadError/i;
export const isChunkLoadError = (error) => CHUNK_ERROR.test(String(error?.message ?? error ?? ''));

const RELOAD_KEY = 'smearglepedia-reloaded-for-chunk';

/**
 * Recarrega a página uma vez para buscar a versão nova do site. Devolve false se já recarregou há pouco (o pacote
 * continua faltando): aí quem chamou mostra o erro em vez de entrar em loop.
 */
export function reloadForNewVersion() {
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY));
    if (last && Date.now() - last < 60_000) return false;
    window.sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // Sem sessionStorage não dá para saber se já recarregou: não arrisca o loop.
    return false;
  }
  window.location.reload();
  return true;
}

/** O aviso padrão: o que aconteceu, e os botões de tentar de novo e de recarregar. */
export function ErrorPanel({ chunk, onRetry, onClose, className = '' }) {
  return (
    <div role="alert" className={`paper-card mx-auto max-w-lg p-5 font-reading text-ink ${className}`}>
      <p className="flex items-center gap-2 font-serif text-lg font-bold">
        <TriangleAlert className="h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
        {chunk ? 'O site foi atualizado' : 'Algo deu errado nesta tela'}
      </p>
      <p className="mt-2 text-sm text-ink-soft">
        {chunk
          ? 'Esta aba ainda está com a versão anterior. Recarregue a página para continuar.'
          : 'O resto do site continua funcionando. Você pode tentar de novo ou recarregar a página.'}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {!chunk && onRetry && (
          <button type="button" onClick={onRetry} className="btn-action min-h-11 px-4">Tentar de novo</button>
        )}
        <button type="button" onClick={() => window.location.reload()} className="btn-outline min-h-11 px-4">Recarregar a página</button>
        {onClose && <button type="button" onClick={onClose} className="btn-outline min-h-11 px-4">Fechar</button>}
      </div>
    </div>
  );
}

/** Aviso de erro de uma janela (ficha, comparar, login): por cima da página, com o botão de fechar. */
export function ModalErrorPanel({ chunk, onRetry, onClose }) {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-scrim/70 p-4">
      <ErrorPanel chunk={chunk} onRetry={onRetry} onClose={onClose} className="w-full" />
    </div>
  );
}

/**
 * Segura um erro de renderização dentro de um pedaço da tela, para ele não derrubar o site inteiro. `resetKey`
 * diferente (a seção, o Pokémon aberto) limpa o erro. `fallback({ error, chunk, reset })` troca o aviso padrão.
 * Pacote de uma versão antiga recarrega a página sozinho, uma vez.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null, resetKey: props.resetKey };
    this.reset = () => this.setState({ error: null });
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  static getDerivedStateFromProps(props, state) {
    if (props.resetKey !== state.resetKey) return { error: null, resetKey: props.resetKey };
    return null;
  }

  componentDidCatch(error, info) {
    if (isChunkLoadError(error) && reloadForNewVersion()) return;
    console.error(`Erro em ${this.props.name ?? 'uma tela'}:`, error, info?.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const chunk = isChunkLoadError(error);
    if (this.props.fallback) return this.props.fallback({ error, chunk, reset: this.reset });
    return <ErrorPanel chunk={chunk} onRetry={this.reset} className={this.props.className} />;
  }
}
