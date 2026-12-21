# Motores do Code

Este pacote é privado e fica dentro do `new-hub`. Contém as fontes dos dois editores. A SPA continua em React 18 e carrega sob demanda um pacote Webpack 4 com React 16 por modo. [CodeProjectPage](../src/pages/CodeProjectPage.tsx) seleciona o projeto e [ProjectEditor](../src/pages/code/ProjectEditor.tsx) monta o editor no documento do hub.

## Desenvolvimento

A partir da raiz do `new-hub`, use `npm ci --legacy-peer-deps` e `npm run dev`. O primeiro preparo baixa as dependências isoladas com `npm ci`, incluindo as de build, com scripts de instalação desativados. O arquivo `node_modules/.hub-lock` deste pacote guarda o hash do manifesto e lockfile. O preparo é repetido se esses arquivos mudarem. É necessário acesso a npm e codeload.github.com na primeira instalação ou um cache preenchido.

- `npm run engines:install` prepara só as dependências dos editores.
- `npm run engines:build` gera as duas variantes de produção. `npm run build` já executa essa etapa antes do Vite. O mesmo vale para `dev` e `build:dev`, com motores sem minificação.
- Para trabalhar nos motores com o Vite já aberto, execute `npm run engines:build -- --dev` e recarregue a página. O HMR do Vite cobre os componentes do host. Invocar o binário do Vite diretamente pula a preparação.
- [Testes e resultados](../docs/migration/STATUS.md#incorporação-dos-motores). Os testes de navegador usam Chrome local. Os testes de integração com persistência também precisam do `hub-api`.

## Onde editar

| Pasta ou arquivo | Responsabilidade |
|---|---|
| `shared/src` e `shared/static` | Arquivos idênticos nos dois forks, com adaptações comuns do hub. |
| `upload/` e `palco/` | Arquivos exclusivos ou diferentes para o mesmo caminho relativo, incluindo `src/reducers/vm.js`, extensões, traduções, GUI e o modelo inicial. |
| [mount.js](mount.js) | Recebe o elemento, bytes e callbacks de prontidão, alteração, erro e atividade da placa. Devolve `exportProject()`, `markSaved()` e `dispose()`. Cada montagem tem seu próprio ciclo de vida. |
| [build.cjs](build.cjs) e [webpack.config.cjs](webpack.config.cjs) | Reconstituem os caminhos relativos numa árvore temporária por modo, preservam os loaders do Scratch e geram scripts, workers, mídia, firmware, modelos e avisos sob `public/code-engines/`. A página carrega `editor.js` do modo indicado no registro. |

Nunca mantenha a mesma localização em `shared` e numa variante. A cópia falha em caso de colisão. Para especializar um arquivo comum, transfira-o para as duas variantes antes de divergir. Para unificar, confira a implementação e o comportamento nos dois motores. Não versione `.work/`, `node_modules/` ou a saída gerada em `public/code-engines/`.

O hub cuida do histórico de navegação, de `beforeunload` e do atalho de salvamento. Os modais dos motores não devem gravar entradas avulsas no histórico. Os pontos de restauração do editor independente usavam um IndexedDB comum à origem. A montagem integrada mantém esse gerenciador inativo. Consulte as [regras de recuperação](../docs/migration/ANALYSIS.md#navegação-e-gravação).

Na WebView, [hub-actions.js](shared/src/lib/hub-actions.js) recebe os callbacks da montagem. O menu dos dois motores entrega a exportação ao host. O botão de gravação do Upload delega a compilação e o envio ao [adaptador móvel](../src/pages/code/mobileCode.ts) antes da verificação de Web Serial. O motor não gerencia a porta USB nativa. O navegador desktop conserva o fluxo próprio.

## Origem e adaptações

| Modo | Repositório e branch de origem | Commit |
|---|---|---|
| Upload | `code_hub` · `master` | `ec8d772d31e8ef253b703a3d84c5fbadb4f38df6` |
| Palco | `picode-palco` · `main` | `f5a413b3aea98e2e1c941c3e496457fa610767b8` |

A importação de 15 de dezembro de 2026 comparou blobs Git por caminho. Foram aproveitados os fontes da GUI, firmware distribuído, modelos e mídia. Playgrounds, site standalone, serviços de publicação e testes de terceiros ficaram fora da montagem. A entrada do hub substitui a entrada standalone. Os botões e a ponte do iframe foram retirados. O contador de operações de placa passou para `shared/src/lib/board-busy.js`. As URLs dos modelos locais são relativas ao pacote de cada modo.

A base de dependências é a do Upload por incluir CodeMirror e react-codemirror2. A instalação única dos motores usa DOMPurify 3.4.8, enquanto o lock original do Palco usava 3.4.5. Os seis pacotes TurboWarp obtidos do GitHub usam os commits comuns aos dois lockfiles, com arquivos HTTPS e hashes no lock. A resolução de fontes segue o alias local `tw-scratch-render-fonts`. O asset micro:bit 1.2.0 preparado pelo script original foi preservado com SHA-256 `6a0cc7c2927ef53c8a8e8e26b8df06778f0a9896af49a98b285f51fff58c53e2`. O carregamento usa o próprio arquivo local. Credenciais do compilador ficam fora da configuração Webpack. As rotas de compilação na origem ainda precisam de serviço correspondente.

Consulte [LICENSE](LICENSE), [TRADEMARK](TRADEMARK), [NOTICE.md](NOTICE.md) e [o aviso do firmware](shared/static/firmware/README.md). Os avisos originais dos dois forks coincidem. Antes de distribuir, revisar fontes correspondentes, avisos de componentes e recursos e condições de uso de marcas.
