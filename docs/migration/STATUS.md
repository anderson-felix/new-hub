# Estado da avaliação do Code

**18 de dezembro de 2026.** A criação dos dois modos foi corrigida e testada localmente. Continuam pendentes a validação na API publicada, os ensaios em aparelho e placa, a homologação da AWS e a publicação das alterações.

## Criação de projetos SB3

Alterações locais em `new-hub` na branch `poc/code-direto` sobre `d92938d84712de8fd4169b1491c07098400ddd9a` e em `hub-api` na branch `dev` sobre `8b07b6ba6dac0cfe9a2874a34f4854ea5f7ff5da`.

- O frontend está configurado para uma API remota. A consulta pública a `/docs.json` retornou 404. A revisão publicada e a resposta original ao usuário permanecem desconhecidas. Não foram criados projetos remotos. A configuração local do servidor não indicava bucket privado de Code.
- O validador do contrato anterior recusava `engineMode` na raiz para ambos os modos. O serviço local exigia o bucket no POST de criação, embora a revisão zero abra um arquivo que acompanha o editor. [Comportamento atual](ANALYSIS.md#criação-de-rascunhos).
- [verify-api.cjs](../../experiments/code/verify-api.cjs) passou com PostgreSQL temporário e S3 emulado. Sem bucket, os dois registros nasceram privados, terceiros receberam 403 e a tentativa de obter URL de gravação recebeu 503 sem alteração do registro. A criação não grava um objeto vazio.
- [verify-storage.cjs](../../experiments/code/verify-storage.cjs) passou no Chrome com a build normal do Vite, os motores locais e o roteador de Code do servidor. Sem bucket e com respostas da API anterior simuladas, o teste abriu os dois modelos, confirmou um registro por clique duplo, exportou os arquivos e verificou os ZIPs. Após passar o rascunho antigo à API atual com S3 emulado, o primeiro salvamento confirmou a revisão 1. Um erro 503 simulado manteve o diálogo com nome, modo e erro visível. A criação, edição, gravação e reabertura normais também passaram.
- `npm.cmd test` passou em 17 testes. O typecheck manteve os três erros anteriores em Comunidade e Projetos Recentes. O ESLint manteve os oito usos de `any` anteriores em `FolderDetailView.tsx` e passou nos demais arquivos TypeScript alterados.

Para repetir, seguir a [reprodução local no Windows](#reprodução-local-no-windows). Em homologação, verificar o contrato do POST, o retorno do GET, a configuração do bucket e a reabertura após salvar. Não interpretar a existência de um registro sem revisão publicada como confirmação de que as edições estão no S3.

## Integração com a WebView

Alterações locais do `new-hub` na branch `poc/code-direto` sobre `d92938d84712de8fd4169b1491c07098400ddd9a` e do `hub-mobile` em `master` sobre `4ad4dc8586c2dad36fcc43480116969a4057c82a`. O checkout do app estava limpo ao iniciar a etapa. O `hub-api` em `dev` sobre `8b07b6ba6dac0cfe9a2874a34f4854ea5f7ff5da` forneceu o contrato de compilação e o ambiente de regressão local. Preservamos suas alterações. Nenhum manifesto ou lockfile foi alterado nesta etapa.

| Ensaio | Resultado e alcance |
|---|---|
| Android | `yarn.cmd install --frozen-lockfile --ignore-scripts` e `android\gradlew.bat -p android :app:assembleDebug` concluídos. APK em `hub-mobile/android/app/build/outputs/apk/debug/app-debug.apk`. A build de depuração requer Metro. Avisos de build tools antigos e Gradle obsoleto. |
| Metro | `react-native bundle` com `--entry-file index.js --dev true` e `--platform android` ou `ios`. Os dois bundles têm a origem local configurada e o novo canal. Somente Android contém o driver serial. O parser de projeto Xcode identificou o módulo de arquivos. Sem compilação nativa iOS no Windows. |
| App | `node node_modules/jest/bin/jest.js --runInBand` passou em oito testes. [Tela](../../../hub-mobile/src/pages/code/screen.test.js) renderizou o componente React Native com a WebView simulada e conferiu Voltar, retomada, origem e remoção de listeners. [Ponte](../../../hub-mobile/src/pages/code/bridge.test.js) exercitou origem, sessão, bytes inválidos, recusa sem USB, concorrência, cancelamento, tamanho e compatibilidade legada. [Gravador](../../../hub-mobile/src/pages/code/board.test.js) conferiu comandos STK500 com respostas simuladas, rejeição de OK sem sincronismo, desconexão e remoção seletiva dos listeners. |
| [verify-mobile.cjs](../../experiments/code/verify-mobile.cjs) | Chrome local em 1024 × 600 com motores reais e o receptor TypeScript do app. Eventos em `document` e `window`, reanúncio na retomada, Voltar com edição e durante gravação, cancelamento do seletor, exportação com verificação de CRC nos dois modos e reabertura do texto de Upload. O cliente solicitou Uno com o código digitado e o receptor recebeu uma imagem de teste uma vez. Sem chamada ao compilador no cenário sem USB. Sistema de arquivos nativo, compilador e placa foram simulados. |
| Regressão do hub | `npm.cmd run build -- --outDir .code-poc/engine-dist`, `npm.cmd test` (sete testes) e `node experiments/code/verify-storage.cjs` passaram. Criação, persistência, nova sessão, troca de conta e conflitos usaram API local, PostgreSQL temporário e S3 emulado. |
| Tipos e lint | ESLint dos arquivos TypeScript alterados passou nos dois projetos. O TypeScript fixado no app falha ao interpretar `react-router/index.d.ts:151`. A verificação complementar no app com `node ../new-hub/node_modules/typescript/bin/tsc --noEmit --skipLibCheck` passou. O typecheck do hub continua apontando os três erros anteriores de Comunidade e Projetos Recentes. |

**Reproduzir o ensaio da ponte.** Com os dois checkouts irmãos, Node 24, dependências e Chrome local, executar no `new-hub` em PowerShell. A porta 4192 deve estar livre. O teste inicia e encerra o preview. A URL do compilador local é interceptada pelo teste.

```powershell
$env:VITE_API_ADDRESS='http://127.0.0.1:4414'
npm.cmd run engines:build
node node_modules/vite/bin/vite.js build --mode code-poc --outDir .code-poc/mobile-dist
node experiments/code/verify-mobile.cjs
```

**Limites e próxima tarefa.** ADB sem dispositivo. O emulador Pixel disponível informou ausência do driver de aceleração e encerrou antes de conectar ao ADB nas duas tentativas temporárias sem aceleração. A porta serial do Windows não fornece um Android USB host. Não houve instalação em aparelho, escrita física em placa, teste de seletor nativo ou compilação real com Arduino CLI. O [roteiro do app](../../../hub-mobile/README.md#code-in-the-hub-webview) e a [etapa de bancada](PLAN.md#2-validar-a-ponte-de-upload-no-aplicativo-real) detalham a próxima validação. Conferir também login, links externos, arquivos grandes, interrupção de processo e revogação de sessão. [Contrato atual](ANALYSIS.md#contrato-móvel-dos-projetos-sb3).

Os registros abaixo são históricos e preservam os resultados de cada etapa.

## Navegação e salvamento

Trabalho local sobre `new-hub` em `poc/code-direto`, HEAD `d92938d84712de8fd4169b1491c07098400ddd9a`, com as alterações da incorporação já presentes. Nesta etapa foram alterados apenas arquivos do `new-hub`. O ensaio usou o roteador de Code do checkout local do `hub-api`, PostgreSQL temporário e S3 emulado. [Fluxo atual](ANALYSIS.md#navegação-e-gravação) · [Escolhas técnicas](DECISIONS.md#navegação-e-salvamento-no-desktop).

| Verificação executada | Resultado em 15 de dezembro |
|---|---|
| Build e Vitest | `npm.cmd run build -- --outDir .code-poc/engine-dist` compilou os dois motores e a SPA. `npm.cmd test` passou em sete testes, seis novos para confirmação, mudança de sessão, revisão divergente e isolamento ou falha do rascunho. |
| [verify-storage.cjs](../../experiments/code/verify-storage.cjs) | Chrome 158 abriu e salvou nos dois modos, sem recarregar o documento. Cancelou a recarga pelo aviso nativo. Interrompeu um PUT, descartou duas respostas após a confirmação no servidor e concluiu “Salvar e sair” pelo histórico sem outro PUT. Voltar durante o PUT do Palco ou durante o sinal simulado de placa ocupada manteve o projeto. A primeira execução revelou interferência das entradas de histórico dos modais. Após removê-las, o teste passou. |
| Sessão e concorrência no mesmo ensaio | Em duas abas, a versão desatualizada recebeu 409 e pôde exportar. A troca simulada de credencial gerou nova autorização, resposta 403 e remoção da VM para outra conta. O dono recuperou o texto e confirmou a revisão 3 com Ctrl + S. A sessão limpa não criou o banco `TW_RestorePoints`. A reabertura conferiu ZIP, mídias, código do Upload e execução de 37 passos no Palco. |
| [verify-folder.cjs](../../experiments/code/verify-folder.cjs) | Com HTTP simulado, cinco ciclos no mesmo documento, voltar e cancelar, exportar com a edição, sair sem salvar e sem opção de gravar para leitor. Erros de leitura, renovação de URL, saída durante o GET e IDE antiga passaram. Ao voltar à pasta, cada ciclo terminou com 29 listeners na janela e 32 no documento. O heap variou de 45,9 a 50,8 MiB. A medição curta não descarta retenção de memória. |
| [verify.cjs](../../experiments/code/verify.cjs) | Vite em modo `code-poc` com saída em `.code-poc/nav-local`, usando os motores recém-compilados. Cancelar a substituição por outro arquivo preservou o texto. Alternância, exportação e reabertura pelo motor original passaram. A abertura cruzada do arquivo de Upload no Palco continua falhando por `uploadControl`. |
| Análise estática | ESLint dos arquivos React e TypeScript selecionados para a integração e testes passou. `npm.cmd run typecheck` continua falhando nos três erros anteriores de `ComunidadeView.tsx` (511 e 578, `title`) e `RecentProjects.tsx` (47, `name`). |

**Reprodução.** Usar o [preparo da API de teste](#reprodução-local-no-windows) e a [rota por arquivo](#reproduzir). O verificador da pasta precisa das amostras exportadas por `verify.cjs` e do preview da build normal na porta 4192. A execução de `verify-storage.cjs` administra a mesma porta, portanto execute os dois em sequência. O roteiro de API isolada `verify-api.cjs` foi executado na etapa de persistência.

**Limites e próxima tarefa.** A recuperação guarda apenas o último rascunho interrompido na memória da aba. Sem garantia após fechamento ou falha da captura. A verificação usou o callback de atividade da placa, sem hardware. A próxima tarefa é [validar a saída e os downloads na WebView](PLAN.md#próxima-tarefa-de-desenvolvimento) e [homologar a persistência na AWS](PLAN.md#próxima-tarefa-de-persistência). Nenhuma publicação ou alteração do acervo.

## Incorporação dos motores

Em `new-hub`, branch `poc/code-direto` sobre `d92938d84712de8fd4169b1491c07098400ddd9a`, foram integradas as fontes dos dois forks nas revisões da tabela abaixo. Ambos os checkouts de origem permaneceram limpos. O pacote interno tem [instruções, proveniência e lockfile próprios](../../code-engines/README.md). Os resultados foram obtidos com as alterações locais.

| Ensaio | Resultado |
|---|---|
| Instalação isolada | Cópia temporária sem `.env`, `node_modules`, pacotes gerados, histórico Git ou checkouts irmãos. Windows x64 com Node 24.21.0 e npm 11.19.0. `npm ci --legacy-peer-deps` e `npm run build -- --mode code-poc` instalaram 609 pacotes da SPA e 1.083 do módulo e geraram os dois editores. O npm 11 exportava a política de scripts do host durante o install aninhado. O preparo agora executa o npm isolado com `--ignore-scripts`. |
| Chrome 158 nas cópias isoladas | [verify.cjs](../../experiments/code/verify.cjs) passou com a build minificada e, depois da retirada da ponte do iframe, numa segunda instalação limpa com `npm run predev` e Vite em modo `code-poc`. Editou, exportou e reabriu cada projeto no motor correto, alternou no mesmo documento e conferiu saída. O teste cruzado continua detectando `Unknown extension: uploadControl` na abertura da amostra de Upload pelo Palco. |
| Build padrão final | `npm.cmd run build -- --outDir .code-poc/engine-dist` executou os dois Webpacks e o Vite. Entradas JS com 7.804.935 bytes no Upload e 7.902.153 no Palco antes do gzip. Os workers têm nomes distintos da entrada. Avisos de tamanho do Vite, dados antigos do Browserslist e dependências legadas permanecem. |
| Navegação e persistência na build padrão | [verify-storage.cjs](../../experiments/code/verify-storage.cjs) passou com a API local. O dashboard não carregou nenhum motor. Cada editor foi solicitado ao abrir o respectivo projeto. O erro 503 forçado preservou o nome e o modo no diálogo. Houve reabertura nas novas sessões, conferência das mídias e tratamento do conflito 409. [verify-folder.cjs](../../experiments/code/verify-folder.cjs) passou com HTTP simulado, cinco ciclos, tratamento de erros e IDE antiga sem script dos novos motores. Após cada ciclo, 28 listeners na janela e 32 no documento. Heap de 45,7 a 50,6 MiB. |
| Verificações adicionais | Vitest passou no único teste de exemplo. A verificação de tipos continua apontando três erros em Comunidade e Projetos Recentes. O ESLint dos arquivos tocados do host encontrou os mesmos oito usos de `any` anteriores em `FolderDetailView.tsx`. Docker Desktop não disponibilizou o daemon Linux. Dockerfile e Nginx foram revisados sem execução da imagem. |

O teste local por arquivo continua em [Reproduzir](#reproduzir). Para verificar a rota padrão com o backend local, seguir [Reprodução local no Windows](#reprodução-local-no-windows). A build normal já inclui os motores. As referências a builds sem motores nas seções históricas descrevem o estado anterior à incorporação. O diretório de fontes e ferramentas do pacote contém cerca de 88 MB, sem contar dependências instaladas ou saídas geradas. Os checkouts de origem permaneceram limpos. A sinalização de atividade da placa e a comunicação no aplicativo ainda exigem ensaio em dispositivo.

## Referências locais

Os cinco checkouts da investigação inicial estavam limpos no primeiro inventário. Na revisão, os cinco Markdown de planejamento já estavam presentes como arquivos não rastreados em `new-hub`. O sexto repositório, `hub-mobile`, foi encontrado na raiz com árvore limpa. Os commits abaixo são HEADs locais. Não houve atualização de remotos.

| Repositório | Branch | Commit completo | Tracking exibido |
|---|---|---|---|
| `new-hub` | `master` | `d92938d84712de8fd4169b1491c07098400ddd9a` | sem upstream exibido |
| `picode-palco` | `main` | `f5a413b3aea98e2e1c941c3e496457fa610767b8` | `origin/main` |
| `code_hub` | `master` | `ec8d772d31e8ef253b703a3d84c5fbadb4f38df6` | `origin/master` |
| `web-teste-frame-hub` | `main` | `e87cd3c26627502851caf21ef129e213b29539b6` | `origin/main` |
| `hub-web` | `master` | `58746d2b121bbbc54cc25b84bdd93cb7ac032468` | `origin/master` |
| `hub-mobile` | `master` | `4ad4dc8586c2dad36fcc43480116969a4057c82a` | `origin/master` |

## Verificações da investigação documental de 9 de dezembro

| Verificação | Resultado observado |
|---|---|
| Inventário de diretórios, instruções e documentação | Seis repositórios independentes nesta revisão. O README do `hub-mobile` e o `AGENTS.md` criado no `new-hub` foram lidos. A busca de `AGENTS.md` no mobile (inclusive caminhos ocultos de fonte) não encontrou arquivo aplicável. Na investigação inicial foram consultados os cinco README web, os guias de arquitetura, os planos, os documentos RN e os `CLAUDE.md` disponíveis. |
| Estado inicial e referências | Conferidos `git status --short --branch --untracked-files=all` e `git rev-parse HEAD` em cada checkout. Preservados o código e a documentação preexistente. Sem checkout de branch, commit ou push. |
| Entradas, dependências e contratos | Leitura dirigida por `rg`, `Get-Content -LiteralPath` e manifestos. Seguidos roteamento, montagem, ações de navbar, persistência, bridge, handlers dos dois lados web, upload e dependências de compilador e firmware. Comparadas a rota histórica, a SPA e a página do protótipo. Resultados e divergências em [ANALYSIS.md](ANALYSIS.md). |
| Comparação de fontes e assets | `Get-FileHash` (SHA-256) igual nos forks para `src/lib/iframe-bridge.js`, `src/playground/render-gui.jsx`, `src/lib/board-serial/web-serial.js` e o binário ESP32. As extensões PiBoard e ESP32 e os arquivos de projeto padrão diferem. O firmware tem 1.790.544 bytes por cópia. Isso identifica conteúdo, sem testar hardware. |
| Estrutura das amostras | Abertura de cinco arquivos por `ZipFile.OpenRead` e inspeção de `project.json`, sem extração. SHA-256 abreviado `C314F35D7AD3` para o padrão Palco e suas duas cópias no mock, `CDAB9034B9BC` para o padrão Upload e sua cópia. Não foi executado import/export pela interface. |
| Inventário de ambiente e scripts | Lidos os manifestos, diretórios de builds dos motores e os caminhos do protótipo. `npm.cmd --prefix new-hub run` listou scripts na investigação inicial. Nenhum script de instalação, teste, build, Docker ou sync foi executado nesta avaliação. |
| Contrato do app e plataformas | Seguidos `index.js → src/pages → Code.handleMessage → Serial → writeSerialCode` e o retorno por `webviewRef.postMessage`. Conferidos tipos, ciclo USB, registro/remoção de listeners, estado, manifesto e Gradle Android, Podfile e plist iOS. O `yarn.lock` aponta WebView 11.16.0. Os alvos DOM do retorno foram conferidos no fonte upstream **dessa versão**, citado na análise. |
| Persistência e montagem | Comparados DTO/serviço de assets do host, SB3 da VM e mock local. Conferidos a entrada de biblioteca e o caminho de compilação/decodificação de HEX no fork Upload. A documentação do S3 foi consultada quanto à expiração das URLs pré-assinadas. |
| Documentação de destino | [AGENTS.md](../../AGENTS.md), [ANALYSIS.md](ANALYSIS.md), [PLAN.md](PLAN.md), [DECISIONS.md](DECISIONS.md) e este estado concentram as instruções, evidências, decisões e o plano revisado. |

O estado Git final mostrou somente os cinco Markdown de planejamento no `new-hub` e as cinco árvores de consulta limpas. As seis revisões e os 34 links locais dos documentos foram conferidos. O diagrama Mermaid é fornecido como texto.

## Limitações registradas na investigação documental

- O fonte RN está disponível. Falta confirmar qual binário está distribuído, a versão do WebView do aparelho e o comportamento real com placa e cabo. O checkout referencia uma origem fixa, exige preparar homologação e não comprova gravação ou reconexão física. Não se verificou driver USB equivalente no iOS. Controle serial ao vivo e upload ESP32 não têm handler na ponte atual.
- Na investigação de 9 de dezembro, o backend de negócio, o compilador 2.0 e a infraestrutura AWS estavam fora dos seis checkouts. Nenhum endpoint de aplicação, bucket ou banco foi acessado nessa ocasião. O sétimo checkout, `hub-api`, passou a integrar os testes locais de 15 de dezembro.
- Os artefatos esperados em `picode-palco/build`, `code_hub/build` e os `editor.html` correspondentes no mock não estão disponíveis. O código do sincronizador e as amostras permitem reconstruir o fluxo lógico. O exame não mediu bundle, tempo de carga, latência da ponte, firmware ou restauração.
- Os dados disponíveis cobrem dois projetos padrão distintos. Projetos de produção, round-trip do texto manual, operação nas duas modalidades do mesmo projeto, extensões e anexos precisam de amostras autorizadas. A análise de licença foi inventário dos avisos encontrados.
- O diagnóstico das chaves públicas do compilador decorre dos imports, nomes de variáveis e configuração do bundler. Não foi necessário inspecionar ou reproduzir valores de credenciais.

## Prova de conceito desktop

Executada em 10 de dezembro na branch local `poc/code-direto`, com base no mesmo HEAD do `new-hub` da tabela. Os dois forks permanecem nas revisões registradas. Ambiente Windows, Node 24.21.0, Chrome 158.0.8127.108 headless com WebGL por software, janela 1440 × 900 e locale pt-BR. Os arquivos produzidos são cópias das amostras locais com edições de ensaio.

### O que foi exercitado

| Verificação | Resultado |
|---|---|
| Fronteira de execução | O router React 18 monta uma GUI React 16.14 por vez no DOM principal. Webpack 4 de cada fork empacota seus reducers, VM e loaders. O host passa um ArrayBuffer; o VM manager do fork restaura o projeto e o estado de edição. A exportação usa `vm.saveProjectSb3()`. Os bundles vêm dos checkouts irmãos e são carregados sob demanda. [Rota](../../src/pages/CodeProjectPage.tsx) · [Montagem](../../code-engines/mount.js) · [Build dos motores](../../code-engines/build.cjs) |
| Upload | A GUI abriu a amostra com blocos. Na interface foram selecionados ESP32, modo texto e Python e foi digitado um comentário identificável. Após exportar, trocar de modo e carregar novamente a amostra padrão, importar o arquivo exportado trouxe o texto ao CodeMirror e restaurou `esp32`, `text` e `micropython` nos reducers. O teste verificou o comentário persistido em `project.json`, o CRC do ZIP e a presença dos arquivos de fantasia e som referidos. |
| Palco | O teste criou no workspace Blockly renderizado o evento da bandeira ligado a “mova 37 passos”. O clique na bandeira mudou a coordenada x do personagem em 37. Depois de exportar, sair, abrir a amostra sem blocos e importar o arquivo exportado, o bloco reapareceu no workspace e a bandeira produziu novamente o deslocamento de 37. A edição do bloco usou a API do workspace. O teste não simulou arrastar com o mouse. |
| Navegação | Upload → Palco → Upload → pasta → Palco → pasta. Os botões de troca guardaram o rascunho de cada modo em memória. A referência a `document` permaneceu idêntica. Voltar ao dashboard sem sessão conduziu a `/` pelo fluxo de autenticação do host. A navegação em pasta autenticada com projeto real ainda requer homologação. |
| Limpeza | O loop de frames do motor anterior estava parado após cada troca verificada. Ao sair, nenhum `canvas` ou SVG de workspace permaneceu no documento. Folhas de estilo identificadas do fork foram desativadas. Tema inline, meta de tema, handler de saída e globals conhecidos voltaram aos valores iniciais. Os módulos, suas VMs por motor e respectivos recursos em cache permanecem em memória. Câmera, microfone, workers de extensões e a liberação total de memória/GPU não foram validados. |
| Listeners | Na build servida, o Chrome contou 10 listeners em `window` e 18 em `document` antes da edição completa; depois contou 31 e 47. Em controle separado, com três ciclos Upload → Palco → pasta sem edição, o total combinado foi 60 após cada ciclo. Apareceram handlers de React, menus de contexto e teclado/toque do Blockly. A estabilidade nos três ciclos simples não comprova descarte integral nem o comportamento de sessões longas de edição. |
| Abertura no modo oposto | Palco recusou o SB3 de Upload com `Unknown extension: uploadControl`. O mesmo arquivo produziu o mesmo erro no playground standalone original de Palco, que abriu normalmente o SB3 de controle do Palco. O fork Upload registra essa extensão em `src/reducers/vm.js`. Na direção inversa o Upload reexportou a amostra de Palco com o opcode `motion_movesteps` presente. Esse ensaio não cobre a execução do palco dentro de Upload nem conversão geral de arquivos. |
| Build e diagnósticos | Os dois pacotes de ensaio foram gerados. As entradas JS não minificadas mediram 15.530.286 e 16.077.596 bytes (Upload e Palco). O Vite gerou a build normal e a de ensaio em diretórios isolados. A normal ficou sem `code-engines` e sem chunk `CodeExperiment`. O fluxo principal no Chrome terminou sem exceção de página ou resposta HTTP 4xx/5xx das URLs locais dos motores. No diagnóstico inicial, uma folha de fontes externa falhou e houve avisos de tradução/PropTypes. `npm run typecheck` reportou três erros em arquivos alheios à PoC, dois em `ComunidadeView.tsx` (campo `title`) e um em `RecentProjects.tsx` (campo `name`). |

### Reproduzir

Os comandos atuais partem do `new-hub` com Chrome local. A preparação inicial da PoC dependia do npm 10.9.4, de dois checkouts e dos scripts de pré-publicação. A versão incorporada usa o [pacote interno](../../code-engines/README.md).

```powershell
npm.cmd ci --legacy-peer-deps
npm.cmd run dev -- --mode code-poc --host 127.0.0.1 --port 4187 --strictPort
```

Abrir [a pasta de projetos da PoC](http://127.0.0.1:4187/experimentos/code). Em outro terminal do `new-hub`, executar `node experiments/code/verify.cjs`. Para reproduzir na build, executar `npm.cmd run build -- --mode code-poc --outDir .code-poc/dist`, servir com `npm.cmd run preview -- --mode code-poc --outDir .code-poc/dist --host 127.0.0.1 --port 4188 --strictPort` e apontar o verificador para `http://127.0.0.1:4188`. O [verificador](../../experiments/code/verify.cjs) salva os arquivos em `.code-poc/results`. A build normal foi verificada com `npm.cmd run build -- --outDir .code-poc/release-check`.

## Piloto de leitura por ID

Em 14 de dezembro de 2026, na branch local `poc/code-direto`, com base em `d92938d84712de8fd4169b1491c07098400ddd9a`, a rota do Code Lab passou a abrir o leitor experimental quando a build usa `--mode code-poc`. A [página](../../src/pages/CodeProjectPage.tsx) espera a validação da sessão e o contexto de escola dos professores. O [leitor](../../src/pages/code/readProject.ts) usa o [serviço do hub](../../src/_base/services/codeProject/getCodeProject.ts) e valida os IDs antes de baixar o arquivo. A URL de leitura e o modo seguem a proposta da [análise](ANALYSIS.md). O servidor precisa decidir o acesso a cada projeto. Os seis checkouts consultados não forneceram um projeto de homologação identificado com esse contrato.

### Cenário do navegador

O [verificador da pasta](../../experiments/code/verify-folder.cjs) usa um perfil de Chrome temporário com Playwright. Ele intercepta as chamadas da sessão, do catálogo e do arquivo, incluindo o download a partir de uma origem diferente. Os arquivos são os SB3 reais exportados pelo verificador de 10 de dezembro. O token fictício e os registros simulados existem apenas no teste. A execução cobre o cliente HTTP do hub, o router, a pasta, os editores e as VMs. As permissões reais do backend, a assinatura das URLs, o CORS do bucket e o conteúdo do banco dependem de homologação.

1. Abrir o link sem sessão, verificar o retorno à entrada e a ausência de consulta de projeto. Carregar uma sessão de professor com escola ativa. Conferir o erro de modo incompatível e o retorno à pasta.
2. Entrar pelo Code Lab e abrir os cartões de Upload e Palco, um após o outro, cinco vezes. Em cada abertura conferir uma consulta de projeto e um GET de arquivo, com autenticação apenas na API. Alterar o texto no CodeMirror e exportar uma cópia no primeiro ciclo. Confirmar na próxima abertura o texto original do registro. No Palco verificar o deslocamento de 37 passos a cada execução.
3. Após cada saída verificar o mesmo documento, o tema, a tipografia da pasta, o diálogo Novo Projeto, foco e digitação. Conferir a parada do loop, a remoção dos alvos da VM e a ausência de workspace, canvas ou folhas da GUI ativas. A [montagem](../../code-engines/mount.js) limpa os alvos e a referência ao store e repassa erros de carga ao host.
4. Exercitar erros 401, 403 e 404, ID ou pasta divergente, modo desconhecido, URL imprópria ou ausente e arquivo sem cabeçalho ZIP. Na recusa do arquivo verificar nova consulta por ID e nova URL. Sair durante o download e abrir o outro projeto. Confirmar que um registro apenas com `source_code` abre a IDE legada usando a mesma consulta.

### Resultados do piloto

O cenário passou em desenvolvimento e na build servida pelo preview, com Chrome 158.0.8127.108 headless, 1440 × 900, pt-BR e WebGL por software. Foram dez aberturas pela pasta em cada execução, além dos casos de exceção. Em todas as voltas verificadas a VM tinha zero alvos e o loop de frames estava parado. O erro de extensão do Palco inicialmente escapava para o navegador. A montagem passou a detectar o erro no estado Redux antes de renderizar a GUI em falha. O teste final confirmou o retorno à pasta sem exceções de página.

Na build compilada, a tabela registra os listeners diretos e o heap JS após solicitação de coleta de lixo pelo Chrome DevTools Protocol. Cada ciclo compreende uma ida ao Upload e outra ao Palco com retorno à mesma pasta. A medida inicial vem de uma navegação nova para o catálogo, depois do controle de incompatibilidade.

| Momento | Listeners em window | Listeners em document | Heap JS em MiB | Nós DOM contabilizados pelo Chrome |
|---|---:|---:|---:|---:|
| Pasta inicial | 20 | 6 | 19,2 | 1.193 |
| Ciclo 1 | 28 | 32 | 57,1 | 5.247 |
| Ciclo 2 | 28 | 32 | 59,5 | 7.849 |
| Ciclo 3 | 28 | 32 | 60,9 | 7.855 |
| Ciclo 4 | 28 | 32 | 61,4 | 7.768 |
| Ciclo 5 | 28 | 32 | 62,4 | 7.868 |

Os pacotes e as VMs de cada modo ficam em cache. Os listeners aumentaram na primeira rodada e permaneceram estáveis nas quatro seguintes. O heap cresceu 5,3 MiB entre o primeiro e o quinto ciclo. No servidor de desenvolvimento passou de 64,6 a 70,2 MiB nesse intervalo. A contagem DOM do Chrome inclui nós fora da árvore visível. É preciso verificar a tendência em sessões mais longas e examinar os objetos retidos antes de concluir sobre vazamento ou aprovar a distribuição. A prova não mediu o total de memória de processo nem recursos nativos de dispositivos.

A build padrão foi gerada com `npm.cmd run build -- --outDir .code-poc/pilot-release-check`. O ESLint passou nos arquivos verificados de roteamento, página experimental e leitura. O `npm.cmd test` passou no único teste de exemplo do repositório. O teste funcional deste piloto é o verificador de navegador. O `npm.cmd run typecheck` retornou os mesmos três erros registrados em 10 de dezembro nos componentes Comunidade e Projetos Recentes.

### Reprodução do piloto

Preparar os motores e executar o verificador desktop da seção anterior para gerar `.code-poc/results/upload.sb3` e `.code-poc/results/palco.sb3`. Compilar e servir a partir do `new-hub`.

```powershell
npm.cmd run build -- --mode code-poc --outDir .code-poc/pilot-dist
npm.cmd run preview -- --mode code-poc --outDir .code-poc/pilot-dist --host 127.0.0.1 --port 4192 --strictPort
```

Em outro terminal, executar `node experiments/code/verify-folder.cjs http://127.0.0.1:4192`. Para desenvolvimento, usar `npm.cmd run dev -- --mode code-poc --host 127.0.0.1 --port 4191 --strictPort` e o mesmo verificador com a porta 4191. Abrir a rota manualmente usa a API configurada no hub e requer uma sessão válida.

## Persistência com o hub-api

Em 15 de dezembro de 2026, `new-hub` em `poc/code-direto` sobre `d92938d84712de8fd4169b1491c07098400ddd9a` e `hub-api` em `dev` sobre `8b07b6ba6dac0cfe9a2874a34f4854ea5f7ff5da`, oito commits à frente de `origin/dev`. Os resultados abrangem as mudanças locais. As alterações anteriores do piloto e do backend foram preservadas. Sem alteração nos manifestos ou lockfiles das aplicações.

**Ambiente executado.** Windows x64, Node 24.21.0, Chrome local, PostgreSQL 19 temporário e S3rver 3.7.1 em loopback. [local-api.cjs](../../experiments/code/local-api.cjs) monta o roteador Express do Code, a autenticação JWT, os serviços, os repositórios e cinco migrations de Code. Os usuários, a sessão externa ao Code e as tabelas de usuários/grupos são de teste. O carregamento padrão do TypeORM não encontrou `hub_user` nessa execução em Windows. O verificador carrega classes concretas em um DataSource isolado. O servidor completo e a infraestrutura externa não foram exercitados.

| Verificação executada | Resultado |
|---|---|
| [verify-api.cjs](../../experiments/code/verify-api.cjs) | Aprovada. JWT ausente, bucket ausente, autorização por dono e compartilhamento, tentativa de compartilhar sem ser dono, metadados reservados, PUT ausente, arquivo inválido, tamanho incorreto, confirmação repetida, reaproveitamento do PUT, renomeação e projeto legado. A rejeição forçada no PostgreSQL manteve a chave anterior. Duas confirmações concorrentes deram um 200 e um 409. A URL e a permissão transitórias ficaram fora do banco. |
| [verify-storage.cjs](../../experiments/code/verify-storage.cjs) | Aprovada. Criou, editou e salvou pela pasta em ambos os modos no mesmo documento. Em contextos novos do Chrome, recuperou o texto no Upload e executou o deslocamento de 37 passos no Palco. Conferiu CRC e presença das fantasias e sons referenciados nos arquivos baixados. Sem cookie, bearer ou referrer do hub no S3. Simulou PUT interrompido e perda da resposta de confirmação. Uma aba gravou a revisão 2 e a outra recebeu conflito mantendo a exportação disponível. |
| Regressão de [verify-folder.cjs](../../experiments/code/verify-folder.cjs) com HTTP simulado | Aprovada em cinco ciclos, incluindo IDE anterior, modo incorreto, erros de leitura, renovação simulada e saída durante GET. No fim de cada ciclo, 28 listeners na janela e 32 no documento. Heap de 57,2 a 62,5 MiB. Sessões prolongadas seguem pendentes. |
| Builds e verificações estáticas | Builds Vite do piloto e padrão concluídas com aviso de tamanho dos pacotes. Ausência de `code-engines` conferida na saída padrão. Vitest passou no único teste de exemplo. Babel compilou 801 arquivos da API em diretório temporário. ESLint passou nos arquivos TypeScript tocados da API e nos serviços, interface e página do piloto. `FolderDetailView.tsx` reportou os mesmos oito usos de `any` do HEAD. |
| Tipos | `npm.cmd run typecheck` do host manteve os três erros em `ComunidadeView` e `RecentProjects`. `tsc --noEmit --skipLibCheck` do backend reportou 17 erros fora dos arquivos alterados, em populate, estoque, Swagger, agendadores e mapeamento de séries. |

### Reprodução local no Windows

Com dependências dos dois checkouts, motores e Chrome preparados conforme a PoC desktop, gerar os arquivos de `verify.cjs` antes de rodar `verify-api.cjs`. A partir da raiz que contém os checkouts, instalar os auxiliares somente no prefixo ignorado. Os verificadores usam as portas locais 4414, 4415 e 55414. O segundo também inicia e encerra seu próprio preview em 4192. Executar em sequência.

```powershell
Set-Location hub-api
npm.cmd install --prefix tmp/sb3-tools --no-fund --no-audit --ignore-scripts @embedded-postgres/windows-x64@19.0.0-beta.20 s3rver@3.7.1
Set-Location ../new-hub
$env:VITE_API_ADDRESS='http://127.0.0.1:4414'
npm.cmd run build -- --outDir .code-poc/engine-dist
node experiments/code/verify-api.cjs
node experiments/code/verify-storage.cjs
```

Usar um terminal dedicado para o endereço local. Respostas de erro deliberadas aparecem no log dos testes. O S3 emulado não comprova IAM, privacidade do bucket, expiração efetiva, CORS no ambiente da equipe ou as garantias de cópia condicional da AWS. Os testes não usaram dados de clientes. Nenhum projeto do acervo foi convertido.

### Próxima tarefa

[Homologar o fluxo de persistência](PLAN.md#próxima-tarefa-de-persistência) com API completa, bucket privado de teste e usuários autorizados. Revalidar o contrato de acesso, a renovação após expiração real e a recuperação de revisão. A build padrão agora inclui criação, leitura e salvamento de SB3.
