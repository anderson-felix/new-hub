# Trabalho no new-hub

Este repositório contém a SPA do hub. A pasta acima reúne checkouts Git independentes. Consulte o estado do repositório em que vai trabalhar e preserve edições locais.

- Siga a rota a partir de `src/main.tsx` e `src/App.tsx`. O dashboard usa `src/components/dashboard/`. A IDE legada abre em `src/pages/CodeIdePage.tsx`, com componentes em `src/pages/code/` e serviços, contextos, blocos e adaptadores em `src/_base/`.
- Use os aliases de `vite.config.ts` e `tsconfig.app.json`. O prefixo `@/` aponta para `src/`. Imports legados de `next/*` podem resolver para `src/_base/compat/`. Confira o chamador antes de atribuir comportamento a uma implementação.
- A SPA e o pacote `code-engines/` têm manifestos e lockfiles npm separados. Configurações com prefixo público entram no cliente. Mantenha valores de credenciais fora de exemplos, diagnósticos e documentos.
- Na rota de projeto, `src/pages/CodeProjectPage.tsx` escolhe o motor pelo registro e delega projetos antigos a `CodeIdePage.tsx`. Em `src/pages/code/`, `ProjectEditor.tsx` controla a saída e as alterações, `projectFile.ts` confirma a revisão e `projectSession.ts` delimita a sessão. Consulte a [navegação e gravação](docs/migration/ANALYSIS.md#navegação-e-gravação).
- Confira o [mapa das fontes](code-engines/README.md). Edite o que for comum em `shared/` e as diferenças em `upload/` ou `palco/`. A saída `public/code-engines/` é gerada.
- O destino definido para os projetos do Code é um `.sb3` no AWS S3 com vínculo no banco. Ao tratar integração móvel, confira `src/pages/code/mobileCode.ts`, o receptor `hub-mobile/src/pages/code/bridge.ts` e a versão da WebView no `yarn.lock`. [Ensaio da ponte](docs/migration/STATUS.md#integração-com-a-webview).
- Para mudanças no Code, consulte a [análise](docs/migration/ANALYSIS.md), o [registro de decisões](docs/migration/DECISIONS.md), o [plano](docs/migration/PLAN.md) e o [estado das verificações](docs/migration/STATUS.md). Registre validações no estado e a aprovação de uma escolha no registro de decisões.

## Comandos

Na investigação foram executados `git status --short --branch` (com opções de inventário), `git rev-parse HEAD` e a listagem `npm.cmd --prefix new-hub run` a partir da pasta pai. Dentro do repositório, o comando equivalente de listagem é `npm run`.

O manifesto define `npm run dev`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` e `npm run preview`. Esses scripts foram conferidos por leitura e listagem. A investigação documental não os executou. O [README](README.md) descreve Docker e App Runner.

Foram executados `npm run engines:build`, `npm run build`, `npm test`, `npm run typecheck` e os verificadores de navegador. `npm run dev` e `npm run build` preparam os motores automaticamente. Consulte a [incorporação dos motores](docs/migration/STATUS.md#incorporação-dos-motores).

O [teste da pasta](docs/migration/STATUS.md#piloto-de-leitura-por-id) usa os arquivos exportados pelo teste desktop. O modo `code-poc` acrescenta a rota local `/experimentos/code`. Projetos reais usam a rota padrão.

O [teste de persistência](docs/migration/STATUS.md#persistência-com-o-hub-api) usa o checkout irmão `hub-api`, PostgreSQL temporário e S3 local. Foram executados `node experiments/code/verify-api.cjs` e `node experiments/code/verify-storage.cjs` em sequência. Consulte o preparo da build e das ferramentas antes de repetir.
