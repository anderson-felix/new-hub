# Registro de decisões sobre o módulo Code

Atualizado em 18 de dezembro de 2026 após a correção da criação de rascunhos. [Evidências](ANALYSIS.md) · [Revisões dos repositórios](STATUS.md)

## Decisões confirmadas pela equipe

- O `new-hub` é a aplicação principal e destino da integração. O `hub-web` esclarece contratos históricos. Os forks fornecem funcionalidades e o `web-teste-frame-hub` é referência de comparação.
- **Todos os projetos de Code serão armazenados como arquivos `.sb3` no AWS S3, com o vínculo para o arquivo no registro do projeto no banco.** Isso define o destino dos dados. Forma da referência, política de acesso, revisão, origem de cada SB3 legado e estratégia de carga ainda precisam de especificação técnica.
- Em 10 de dezembro de 2026 a equipe confirmou upload do SB3 ao S3 por URL pré-assinada e autorizou a PoC desktop de montagem direta. O precedente no host é [getPresignedUrl](../../src/_base/services/upload/getPresignedUrl.ts), que solicita a URL à API, e [uploadFile](../../src/_base/services/upload/uploadFile.ts), que envia o arquivo por PUT com seu tipo de conteúdo. A confirmação do vínculo no banco e a política de revisão do projeto completo ainda dependem da API.
- Em 15 de dezembro a equipe autorizou incorporar definitivamente os dois motores ao `new-hub`. O desenvolvimento passou a usar fontes locais e montagem direta. Publicação, distribuição e habilitação de dispositivos continuam pendentes.

## Recomendações técnicas propostas

### Criação independente da primeira gravação

O bloqueio na criação impedia abrir os dois modelos quando o servidor ainda não tinha armazenamento privado. Optamos por criar o registro privado de revisão zero e informar quando só há exportação. O S3 continua obrigatório para guardar as edições no hub. O bucket de assets não é usado como substituto. Para servidores anteriores, a compatibilidade pelo campo `metadata` só é acionada diante de uma rejeição inequívoca do campo novo. Remover esse caminho quando os ambientes estiverem atualizados e verificados.

### Integração da WebView

O desenvolvimento da etapa móvel foi solicitado pela equipe. As escolhas abaixo são técnicas e continuam pendentes de homologação.

**Comunicação.** As strings históricas descrevem estado global e podem se repetir na retomada. A nova integração usa `picode.code/1`, uma identificação por montagem, chave entregue à janela principal e respostas por pedido. Isso exige atualizar o app junto com a web. Em builds antigas, o editor sinaliza a ausência da ponte e evita confirmar um download que não consegue verificar. O fluxo legado de firmware passa por confirmação local no app atualizado.

**Saída e download.** O app entrega Voltar à SPA durante a edição e mantém os gestos de histórico do iOS desativados. Entre entregar um link Blob à WebView, publicar um arquivo intermediário no servidor ou usar o seletor do sistema, adotamos o seletor para que uma cópia local possa ser exportada sem publicar o rascunho. A implementação requer código nativo nas duas plataformas, espaço temporário e limite de 64 MiB por exportação. Rever esse teto com os projetos representativos.

**Placas.** O contrato nativo suporta uma imagem AVR. Adotamos o serviço de compilação existente por FQBN e a gravação USB do Android. Emular uma porta Web Serial por JSON exigiria outro protocolo para sinais, fluxos e controle de erros. O caminho atual limita a gravação a Uno e Nano com bootloader compatível e recusa anexos ZIP. Outras placas e controle ao vivo exigem validação separada. A proteção do compilador e o comportamento físico continuam pendentes.

### Navegação e salvamento no desktop

As escolhas abaixo foram implementadas localmente para avaliação. A aprovação de produto e a homologação continuam pendentes.

**Histórico do hub.** Os modais dos motores criavam entradas próprias no histórico e interferiam na volta durante uma transferência. Adotamos o bloqueador do React Router e retiramos as entradas dos modais. Isso permite preservar a navegação original após a confirmação. A alternativa de interceptar `popstate` em cada motor exigiria coordenar índices com o roteador. O botão Voltar segue a regra de saída do editor mesmo com um modal interno aberto.

**Confirmação idempotente.** Após perder a resposta da API, reenviar o arquivo pode duplicar transferências e encontrar uma revisão já avançada. A montagem atual retém o identificador do envio para repetir a confirmação. Uma edição feita depois da cópia permanece pendente. Outra sessão deve reler o registro e conferir a revisão.

**Recuperação na troca de conta.** Os pontos de restauração dos forks são compartilhados por origem. Desativamos a montagem desse histórico e preservamos os dados preexistentes. Entre descartar toda edição ao trocar de conta, armazenar permanentemente no dispositivo e reter um único rascunho em memória, adotamos a terceira opção com nova autorização. A recuperação depende de manter a aba e concluir a captura. Histórico persistente por usuário exigiria definir retenção e revogação para dispositivos compartilhados.

### Escolhas de implementação da incorporação

**Organização das fontes.** Os dois forks têm milhares de arquivos idênticos e diferenças nos caminhos relativos da GUI. Entre manter duas árvores completas, unificar todas as decisões em condicionais ou separar fontes comuns e variantes, foi adotada a terceira opção. O Webpack reconstrói cada árvore durante o build. Um arquivo comum tem um único ponto de manutenção e cada versão especializada precisa ser testada nos dois modos.

**Execução.** A montagem direta foi mantida pelos resultados de edição e reabertura. O pacote interno evita resolver os peers de React 16 com o manifesto React 18 da SPA. A alternativa de portar imediatamente os componentes para a stack do host exigiria atualizar as dependências junto com as regras dos motores. O custo atual inclui dois builds Webpack sequenciais e dependências antigas. A comparação com iframe continua como referência histórica.

**Ativação.** A rota normal aceita SB3 e o seletor permite criar nos dois modos. Entre mudar imediatamente o padrão para Upload e preservar o padrão anterior, foi mantida a criação legada pré-selecionada até a homologação do backend. Essa é uma escolha técnica reversível. Os arquivos que já estiverem em SB3 exigem um leitor compatível mesmo em caso de reversão.

### Escolhas do piloto de 15 de dezembro, pendentes de homologação

| Contexto | Alternativas e opção testada | Consequência |
|---|---|---|
| Projeto completo com URL de operação temporária | Entre uma tabela de versões e o JSONB existente, o piloto mantém no registro uma chave privada por revisão, modo, número e último envio. O GET emite um link de leitura novo. | Sem migration adicional se o esquema estiver atualizado. O vínculo depende da configuração do bucket. Recuperar revisões antigas requer inventário ou histórico separado. |
| Um PUT pré-assinado pode ser reutilizado até expirar | Entre apontar para o próprio upload, fixar uma versão S3 ou copiar depois de verificar o objeto, o piloto copia para uma chave nova e faz UPDATE condicionado à revisão. | Uma cópia extra e necessidade de reconciliação. Evita sobrescrita por reuso da URL. Retry da confirmação mais recente é idempotente. |
| O modelo distingue dono, modos de privacidade e compartilhamento | Piloto com criação privada e gravação exclusiva do dono. Para terceiros com leitura, exportar cópia. Escrita colaborativa e aceitação explícita de convite exigem definição de produto. | Conferir regras de acesso com contas reais, inclusive projetos legados. Rascunho sem arquivo usa o modelo do motor até o primeiro salvamento. |

### Histórico da avaliação

**Contrato provisório de leitura em 14 de dezembro.** Para testar a navegação pela pasta sem depender de um novo endpoint, o piloto consome `metadata.engineMode` e `metadata.sb3Url` na resposta de `getCodeProject`. O protótipo usa `code` e `palco`. O piloto também reconhece `upload`. Uma alternativa é a API resolver a chave em uma segunda consulta autorizada por ID. Ambas exigem uma decisão de backend sobre o vínculo durável, autorização e expiração. Uma chave isolada é insuficiente para este leitor. O contrato definitivo de GET continua aberto. A decisão do PUT pré-assinado vale para a etapa de gravação.

**Após a PoC desktop.** Prosseguir com a execução direta em homologação para projetos com modo identificado. Usar o arquivo com o motor de origem e sinalizar erro ao encontrar extensão incompatível. A alternativa de abrir qualquer SB3 indistintamente nas duas GUIs falhou para a amostra de Upload. O formato de arquivo compartilhado permite reaproveitar armazenamento e transferência. Converter projetos entre motores exigiria uma decisão e critérios de fidelidade próprios. O registro abaixo mantém as alternativas arquiteturais consideradas. [Evidência no Chrome](STATUS.md#prova-de-conceito-desktop)

| Proposta | Contexto e alternativas | Consequências e critério para rever |
|---|---|---|
| **Manter e executar o novo Code como módulo do `new-hub`. Confiança moderada.** Incorporar os componentes dos forks com origem e revisão identificadas. Montar um modo por vez na rota da IDE. | A executa builds independentes em iframe e reaproveita a bridge existente. B porta funcionalidades diretamente para os componentes da SPA. C preserva GUI/VM e geradores Scratch atrás de uma interface local e permite atender à preferência pela execução direta. O SB3 é o formato dos dois motores. | C permite callbacks locais para navegação, salvar e gravar em placa. Exige compatibilizar React 16/18, estado global, estilos, workers e descarte. A volta a ser preferível se a PoC reproduzir problema específico de montagem/fidelidade e o editor isolado passar no mesmo caso. B exige demonstrar paridade dos blocos e do formato. |
| **Concentrar a ponte com o app no host e escolher o transporte por operação.** | `hub-mobile` aceita orientação e imagem AVR compilada, envia `mobile-app` e estados. Seu serviço USB grava via STK500. O fallback serial do `new-hub` espera mensagens de seleção/escrita que o app não implementa. Em iframe seria preciso também traduzir chamadas entre editor e host. | Para AVR, verificar a entrega do binário ao app. No desktop, manter Web Serial. Nenhuma dessas escolhas fornece por si o controle ao vivo ou o upload ESP32 no móvel. Cada capacidade adicional exige levantamento e teste nativo. Revisar se a build distribuída divergir do checkout ou o controle histórico falhar na bancada. |
| **Guardar vínculo S3 durável e confirmar o salvamento só depois de atualizar o banco.** | O armazenamento em S3 está decidido. Uma chave/URI estável com acesso autorizado permite usar URLs de operação com validade limitada. O mock base64 e o presign existente para assets individuais não são uma implementação do contrato de projeto inteiro. | Recomenda-se objeto privado por revisão, controle de concorrência, autorização por projeto e reabertura pelo ID. Retentar uma escrita parcial deve manter a última revisão legível. Definir os campos e os endpoints em conjunto com o backend. |
| **Migrar o acervo com reconciliação por ID.** | O leitor atual aceita metadados JSON, enquanto amostras dos motores já são SB3. Projetos existentes podem ter palco e upload, extensões, texto ou assets por URL. | Se o SB3 correspondente for fornecido e passar na validação, subir e vincular. Onde só houver DTO/código, definir conversão por cópia e comprovar fidelidade. Manter os leitores e originais necessários à transição. Critério final é cobertura de todos os registros em escopo. |

## Questões em aberto e encaminhamento

| Questão | Evidência necessária | Impacto |
|---|---|---|
| A convivência das GUIs se sustenta em sessões longas? | O piloto local cobriu a ida e volta pela pasta. Repetir com arquivos reais, avaliar retenção de memória, áudio, câmera e comportamento na WebView. | Aprovar C, adaptar o módulo ou recorrer a A com o mesmo contrato de dados. |
| Quais builds, placas e plataformas precisam de upload, controle ao vivo e ESP32? | Identificar binário de homologação e requisitos de produto, executar ensaios físicos por capacidade. O contrato do checkout RN já está mapeado. | Delimitar o que pode usar o app existente e o que exigirá evolução nativa. |
| De onde virá cada SB3 legado e como representar projetos que usam os dois modos? | Acervo autorizado com associação ID/arquivo, exemplos de texto e anexos, avaliação de blocos sem equivalente. | Definir validação, conversão e cobertura por lote. |
| A política do piloto atende a produção? | Validar modos de link, convites, revogação, grupos, leitores, escrita colaborativa, limites de tamanho, retenção e restauração na AWS. | Delimitar a liberação e as regras de recuperação antes de migrar o acervo. |
| Quais avisos, fontes e licenças acompanham os componentes incorporados, firmware e assets? | Revisão da distribuição efetiva e das revisões dos forks. | Condiciona distribuição e manutenção do módulo. |

A proposta anterior de ensaiar primeiro o iframe foi revista porque o app já controla a gravação AVR e a equipe quer integrar diretamente os motores. A alternativa permanece na [comparação](ANALYSIS.md) e nos critérios de reversão do [plano](PLAN.md). Registrar uma aprovação futura com data, responsável, revisão e combinações efetivamente testadas.
