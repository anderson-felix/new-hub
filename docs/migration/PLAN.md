# Plano incremental do módulo Code

**Atualizado em 18 de dezembro de 2026.** A [criação de rascunhos](STATUS.md#criação-de-projetos-sb3) e o [ensaio da ponte móvel](STATUS.md#integração-com-a-webview) passaram localmente. Homologação em aparelho, armazenamento real e publicação continuam pendentes. [Análise e evidências](ANALYSIS.md) · [Decisões](DECISIONS.md) · [Estado das verificações](STATUS.md)

## Navegação e salvamento no desktop

**Implementada sobre as etapas 3 a 5.** Distinguir uma edição pendente de uma revisão confirmada nos dois modos. Proteger a saída, cancelar navegação durante transferências ou atividade sinalizada da placa, oferecer cópia ao leitor e isolar a troca de conta. Conferir a IDE antiga, cancelamento, descarte, retomada, confirmação repetida e conflito de revisão. [Resultados e limites](STATUS.md#navegação-e-salvamento).

**Reversão.** Restaurar em conjunto o roteador e os controles anteriores à proteção, mantendo o leitor SB3, a validação da revisão na API e o isolamento dos usuários. Preservar os objetos e vínculos já confirmados. Se a edição estiver em risco, manter apenas leitura e exportação até repetir os testes.

## Próxima tarefa de desenvolvimento

**Homologar primeiro o Android.** Usar o [roteiro do app](../../../hub-mobile/README.md#code-in-the-hub-webview) e uma origem de teste explícita. Registrar versões do aparelho, WebView, app e hub. Com Upload e Palco, editar e acionar Voltar, cancelar a saída, voltar do segundo plano, trocar de conta, cancelar o seletor e exportar novamente. Reabrir o arquivo escolhido pelo sistema e conferir texto, blocos e mídia. Repetir durante envio interrompido. Conferir login e redirecionamentos externos sob a regra de origem.

**Em seguida**, verificar a proteção do compilador e a imagem da placa com o servidor de teste. Executar a etapa 2 com uma Uno. Repetir separadamente com uma Nano e registrar o bootloader. No iOS, compilar no Xcode e testar o seletor, retomada, controle de saída e aviso de USB indisponível. Em paralelo, executar a [homologação de armazenamento](#próxima-tarefa-de-persistência).

**Aceite e reversão.** Nenhuma saída involuntária com alterações pendentes durante a navegação controlável pelo app. Sem envio duplicado, acesso de outra conta ou indicação de sucesso após falha. Registrar separadamente encerramento forçado do processo e limitações de download por plataforma. Se a WebView não atender aos critérios, preservar o fluxo desktop e limitar a liberação móvel até ajustar e testar a ponte. A atividade real da placa segue na etapa 2.

## Próxima tarefa de persistência

Conferir a versão da API que atende ao frontend. Criar um projeto em cada modo e verificar pasta, ID, privacidade e modelo. Em ambiente sem gravação, exigir aviso de exportação e nenhum falso sucesso. Após ativar o armazenamento privado, reabrir o registro vazio e confirmar a primeira revisão. Preservar os rascunhos existentes em caso de reversão.

**Objetivo.** Homologar a criação, a leitura e a gravação de dois projetos descartáveis, um por motor, com o servidor completo e um bucket privado de teste. Usar o [contrato exercitado](ANALYSIS.md#persistência-no-piloto).

1. **Preparar.** Verificar o esquema JSONB, o carregamento de entidades na build da API, contas de teste, origem do piloto, região e `AWS_CODE_S3_BUCKET`. Conferir permissões mínimas para leitura, gravação e cópia nos prefixos previstos, bloqueio de leitura pública, CORS de GET/PUT e `Content-Type`. Definir retenção de `pending/` e como reconciliar cópias sem vínculo e projetos removidos. Evitar URLs assinadas em logs.
2. **Validar.** Repetir os [casos locais](STATUS.md#persistência-com-o-hub-api) e esperar expirar uma URL real. Conferir que o objeto é privado, a URL antiga falha e um GET autorizado produz outra válida. Repetir com dono, usuário sem acesso e convidado antes/depois de revogação. Verificar links, grupos, acesso legado, cópia condicionada ao ETag e retomada após falha de rede. Conferir integridade e limites com projetos representativos.
3. **Aceite e reversão.** Exigir acesso restrito, conteúdo reaberto e execução preservados, conflito sem perda, reconciliação e recuperação de uma revisão anterior demonstradas. Em falha, suspender novas gravações, manter o leitor compatível e preservar chaves e objetos referenciados. Restaurar o vínculo por revisão conferida, sem sobrescrever um arquivo publicado. Versões antigas do host sem os motores não abrem os novos arquivos.

A migração do acervo segue condicionada a esse aceite e à validação por formato. A verificação da WebView e das placas continua em trilha própria.

## 1. Prova de conceito de montagem direta

**Execução em 10 de dezembro de 2026.** O ciclo desktop com um projeto por modo passou na branch `poc/code-direto`. O plano abaixo preserva os critérios originais. A extensão `uploadControl` é uma restrição observada para abertura cruzada. Antes de promover a rota, definir o modo no registro de cada projeto, manter o arquivo original ao encontrar uma extensão incompatível e concluir a avaliação dos listeners e recursos persistentes. [Resultados e reprodução](STATUS.md#prova-de-conceito-desktop)

**Hipótese.** A rota Vite/React 18 consegue montar, usar e descartar uma GUI Scratch por vez, preservando os blocos e o estado de edição sem interferir no dashboard ou no motor aberto em seguida. Esta é a primeira incerteza que distingue execução direta de iframe. O teste pode começar em desktop, sem acesso à AWS, ao compilador ou a uma placa.

**Escopo e dependências.** Em trabalho posterior, usar uma branch de ensaio do `new-hub`, os commits registrados, a rota real em modo de desenvolvimento e um navegador desktop. Usar `code_hub` primeiro para testar o caso mais sensível, com código manual, e depois `picode-palco` para testar a troca. Usar a GUI, os reducers, middleware e VM dos forks em uma fronteira com montagem, abertura, exportação e descarte. Preparar cópias locais dos dois projetos padrão e uma amostra de Upload com placa, linguagem e texto identificáveis. As amostras padrão sozinhas não exercitam esse estado.

| Fluxo | Validação e evidência de aceite |
|---|---|
| Montar Upload em tela cheia pelo router, carregar bytes `.sb3`, selecionar placa/linguagem, editar, exportar e reabrir em nova montagem. | Registrar o artefato e a resolução do React, ReactDOM e assets. Verificar conteúdo após nova carga pela UI, incluindo texto manual e restauração do Redux além de `vm.loadProject`. Comparar `project.json`, estado esperado e recursos referenciados. Um ZIP legível sozinho não basta. |
| Voltar à pasta, abrir Palco, executar um bloco com efeito visível, editar mídia/bloco e repetir o ciclo Palco → Upload → dashboard. | Roteamento, menus, foco, estilos, callbacks e dados correspondem à montagem atual. VM anterior interrompida, listeners removidos e recursos de áudio, câmera, workers e DOM liberados quando usados. Conferir ausência de requisições de assets quebradas, inclusive no build servido como SPA. |
| Abrir a mesma amostra no motor standalone de controle quando um resultado divergir. | Se o erro ocorre nos dois, investigar amostra ou motor. Se apenas a montagem direta falhar por peers, estado global, inicialização ou descarte, registrar o menor caso reproduzível e a adaptação necessária. |

**Critério de decisão.** Dois modos com reabertura fiel e navegação repetida sem interferência sustentam C. Se a montagem exigir acoplar o host a detalhes globais sem ciclo de vida controlável, ou ocorrer perda de dados específica da montagem, repetir o caso com o iframe de referência. O mesmo formato e serviço de projetos servem às duas opções. Concluir separadamente sobre os anexos do modo texto, que hoje não são salvos pelo middleware do motor.

**Reversão.** Descartar a rota experimental e os arquivos de ensaio. O projeto original e a rota de produção continuam disponíveis. O aceite desta etapa vale para a GUI desktop e a persistência em memória/arquivo.

### 1.1. Abrir pela pasta do Code Lab

- **Objetivo e escopo.** Usar a navegação normal da pasta até `/code/:folderId/:projectId` no modo de ensaio. Carregar o modo na consulta por ID. Permitir edição em memória e exportação de uma cópia. Isolar os rascunhos da demonstração local.
- **Verificação local.** O piloto cobre a sessão do host, a consulta do registro, o download e a saída para a pasta com dados simulados no navegador. [Evidências e comandos](STATUS.md#piloto-de-leitura-por-id)
- **Dependências de homologação.** Confirmar o contrato de leitura com a API, obter uma pasta autorizada e amostras dos dois modos, uma conta com acesso e outra sem acesso e configurar a origem de teste. Verificar se o registro contém o modo e uma referência durável. Obter nova URL de leitura a partir do ID quando necessário.
- **Aceite.** Conferir pelo cartão e por link direto o ID, a pasta, o modo, o texto/blocos e as mídias. Testar sessão expirada, recusa, objeto ausente e nova consulta após expirar a URL. Medir memória e listeners em sessões prolongadas. Confirmar navegação, teclado, tema e ausência de conteúdo do projeto anterior após sair ou trocar de conta.
- **Reversão.** Servir a build normal do host. A PoC faz leitura e exporta cópias locais. Os registros e objetos de origem não precisam de reversão.

## 2. Validar a ponte de upload no aplicativo real

**Hipótese.** Na montagem direta, o host consegue entregar ao app o firmware AVR de um projeto aberto e reconhecer o resultado de uma única operação. O teste da ponte cobre os emissores e receptores em ambiente simulado. O teste físico verificará a combinação de aplicativo, WebView, placa e bootloader.

**Dependências e ambiente.** Resultado da etapa 1 para o motor Upload, Android físico com USB host, cabo/adaptador e placa AVR identificada. Preparar a build do `hub-mobile` com `APP_FRONTEND_URL` de homologação e Metro acessível mesmo usando a porta USB para a placa. Preparar firmware com efeito observável e uma imagem de referência.

1. Conferir o anúncio `mobile-app` e a sequência `hello`, `ready`, `open` ao abrir e reentrar pela rota. Verificar o alvo DOM de cada plataforma, desconexão, retomada e momento de registro dos listeners.
2. Primeiro testar a página de controle com uma imagem AVR conhecida. Na GUI integrada, gerar o mesmo sketch, compilar via servidor de homologação ou usar a mesma imagem para isolar a ponte. Declarar qual parte foi de fato exercitada. Comparar os bytes planos com uma referência para a placa. Enviar um único `ICompiledCode` e observar os estados até o término. O arquivo `.sb3` segue o caminho de projeto, separado do firmware.
3. Verificar o efeito físico após reinicializar, sair, reentrar e repetir. Exercitar falta de placa, recusa e reconexão. Conferir um único `flash` e a resposta `ok` ou `error` do mesmo editor e pedido. Não iniciar outra operação com a anterior indefinida.

**Aceite, falha e reversão.** Aceitar somente a família e a plataforma testadas, com firmware correto, resultado físico, erro visível e ausência de dupla gravação ou sucesso atribuído ao projeto seguinte. Falha também na página histórica indica problema a isolar no app, estado, placa ou bancada. Falha exclusiva da nova rota pede verificar o alvo DOM, o payload e a seleção de transporte. Este ensaio não cobre Firmata ao vivo ou ESP32, que precisam de capacidades específicas. Desativar o caminho experimental, restaurar a placa de bancada e preservar evidências por versão.

## Etapas condicionais de integração

Prosseguir com a montagem direta se a etapa 1 for aceita e a escolha registrada. Habilitar cada função de hardware apenas após seu teste. O trabalho de preparação dos arquivos S3 é independente da escolha de execução.

| Etapa e objetivo | Escopo e dependências | Critérios de aceite e validação | Reversão |
|---|---|---|---|
| 3. Incorporar os motores e integrar a rota | [Implementada e exercitada localmente](STATUS.md#incorporação-dos-motores). Fontes identificadas, pacotes isolados, montagem por modo e geração de assets. | Confirmar em homologação a imagem Docker, link direto, navegação e licença da distribuição incluindo firmware e terceiros. | Suspender novas criações SB3 e manter o leitor das revisões emitidas. |
| 4. Definir o vínculo estável projeto ↔ S3 | Acordar com a API de negócio bucket/chave ou URI permanente, revisão e modo, identidades autorizadas e acesso ao objeto privado. Testar com um projeto de homologação existente em ambos os motores. | API autoriza por ID e permissão de leitura/escrita. Usuário autorizado reabre depois de expirar a URL temporária. Usuário sem acesso não lê nem substitui o objeto. | Retirar leitura do piloto e preservar registro, objeto e revisão de referência. |
| 5. Salvar e confirmar uma revisão do `.sb3` | Exportar o projeto inteiro, solicitar URL pré-assinada à API do hub e enviar os bytes diretamente ao S3 por PUT. Confirmar a referência durável no registro após o upload e a verificação da revisão esperada. Reutilizar o padrão de presign do host conforme o contrato da etapa 4. | Simular PUT interrompido, expiração, atualização de banco rejeitada, retry, conflito entre duas sessões e falta de acesso. Exibir “salvo” só após confirmar o vínculo. Reabrir em outra sessão com blocos, mídia e texto preservados. | Manter ou restaurar a referência para a última revisão íntegra. Reconciliar uploads sem vínculo. |
| 6. Vincular todo o acervo | Inventariar IDs, donos, compartilhamentos, modos e formatos. Vincular diretamente cada SB3 fornecido após verificá-lo. Para itens só em JSON/`source_code`, obter SB3 correspondente ou converter cópia com mapeamento. Tratar projetos mistos e blocos sem equivalente explicitamente. | Piloto com projetos representativos, reabertura nos motores de destino e comparação com original. Reconciliar por ID o total de vinculados, falhas e pendências. Concluir migração do acervo quando cada registro em escopo tiver SB3 válido recuperável com suas permissões. | Preservar snapshots dos registros originais e vínculo anterior. Manter leitor de transição até reconciliação. Reverter por lote/ID, conservando edições novas como revisões. |
| 7. Integrar compilação e gravação AVR | Após a bancada, expor ao módulo uma operação de gravar por placa. Desktop usa Web Serial, app usa a imagem compilada pelo contrato nativo. Extrair a seleção do transporte antes da guarda de Web Serial no fork. Usar proxy autenticado no servidor para o compilador. | Validar mapeamento de FQBN, HEX para bytes, uma gravação por vez, erros de compilação, ZIP quando pertinente, timeout e reconexão. Sem chave do compilador no bundle. Repetir com cada placa habilitada. | Desabilitar o caminho por placa/plataforma. Preservar a edição de projetos. Firmware já gravado requer recuperação física validada. |
| 8. Habilitar capacidades adicionais | Levantar quais recursos são obrigatórios por plataforma. Validar Palco/Firmata em tempo real, monitor, câmera/ML, ESP32 C++/MicroPython e módulos Python, separadamente. Para capacidades móveis ausentes, planejar extensão pequena/versionada do contrato RN com proprietário de porta, erros, cancelamento e correlação. | Testar comando/resposta observável, troca de projeto e liberação. Para gravação, testar firmware correto e recuperação. Homologar iOS separadamente antes de expor hardware nessa plataforma. | Desativar apenas a capacidade com falha e conservar os arquivos dos projetos. |
| 9. Liberar por coorte | Após aceite por capacidade, autorizar publicação das versões compatíveis de hub, backend e app, com leitor disponível para todas as revisões emitidas. | Medir erros de abertura, salvamento, navegação e gravação por versão/plataforma. Ensaiar retorno de versão depois de novas edições. | Congelar a expansão, voltar ao conjunto validado e manter acesso a cada revisão S3. |
