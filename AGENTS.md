# Smearglepedia

Antes de mudar código, banco ou workflow, leia [docs/convencoes.md](docs/convencoes.md): as regras de lá valem para o repositório inteiro. A arquitetura, as variáveis e as tarefas agendadas estão no [README.md](README.md).

Um push na `main` só sai com estes comandos passando:

- em `frontend/`: `npm run lint`, `npm test` e `npm run build`;
- em `backend/`: `ruff check .` e `pytest`.

Tela, comentários, documentação e commits são em português do Brasil. O commit segue `tipo(escopo): resumo`, como `fix(ficha): volta o botão de forma`.
