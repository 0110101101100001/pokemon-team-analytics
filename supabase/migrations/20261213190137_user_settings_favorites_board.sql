-- Quadro de favoritos (#/quadro) salvo na conta, para abrir o mesmo quadro em outro aparelho. É o objeto que a aba
-- guarda no localStorage (utils/favoritesBoard.js parseBoard): título, estilo, células, time, categorias e shiny.
-- Nulo: a conta nunca salvou um quadro (o do navegador sobe no primeiro acesso). Um quadro limpo é gravado vazio.
-- Um quadro cheio tem uns 10 KB; o teto barra um objeto gigante mandado pela API.
alter table public.user_settings
  add column favorites_board jsonb
    constraint user_settings_favorites_board_check check (
      favorites_board is null or (jsonb_typeof(favorites_board) = 'object' and pg_column_size(favorites_board) < 65536)
    );
