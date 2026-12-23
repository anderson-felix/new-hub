import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import {requestVideoStream, requestDisableVideo} from '../video/camera';
import {isBoardConnected, writeToBoard} from '../board-connection';
import {setMlVisionExtension} from './instance';
import blockIconURI from '../libraries/extensions/mlVision/cerebro-bloco.svg';
import menuIconURI from '../libraries/extensions/mlVision/cerebro.svg';
import uiText from '../ui-text';

const EXTENSION_ID = 'mlVision';

// Envio pra placa (ver _sendToBoard): no mínimo este intervalo entre linhas, e
// o nome da classe cortado no tamanho do buffer que o sketch gerado reserva
// (ML_CLASS_SIZE em lib/cpp-generator/ml-vision.js).
const MIN_SEND_INTERVAL_MS = 200;
const MAX_CLASS_NAME_CHARS = 23;
const NO_MODEL_LABEL = '(nenhum modelo carregado)';
const IDENTIFIED_THRESHOLD = 80;
// Azul usado na arte do cérebro (cerebro.svg) — cor de destaque do modal de
// seleção de modelo, mantida separada do vermelho de marca dos blocos.
const MODAL_ACCENT_COLOR = '#0098DA';

// Modelos de demonstração já treinados, prontos para seleção sem precisar
// treinar/enviar arquivos manualmente. Servidos como assets estáticos.
const DEFAULT_MODEL_DEFS = [
    {
        id: 'model_especies',
        name: uiText('Classificador de Espécies'),
        jsonUrl: `${process.env.ROOT}mock-models/model_especies/teachable-machine-model.json`,
        binUrl: `${process.env.ROOT}mock-models/model_especies/teachable-machine-model.weights.bin`,
        metadataUrl: `${process.env.ROOT}mock-models/model_especies/metadata.json`
    }
];

// Loaded lazily on first use so @tensorflow/tfjs and the mobilenet model are
// only downloaded/evaluated when someone actually loads a model, not at app startup.
let tfPromise = null;
const loadTf = () => {
    if (!tfPromise) {
        tfPromise = import('@tensorflow/tfjs');
    }
    return tfPromise;
};

let mobilenetPromise = null;
const loadMobilenetModule = () => {
    if (!mobilenetPromise) {
        mobilenetPromise = import('@tensorflow-models/mobilenet');
    }
    return mobilenetPromise;
};

let mobileNetLoadPromise = null;
const getMobileNet = () => {
    if (!mobileNetLoadPromise) {
        mobileNetLoadPromise = (async () => {
            const tf = await loadTf();
            await tf.ready();
            const mobilenetModule = await loadMobilenetModule();
            return mobilenetModule.load();
        })();
    }
    return mobileNetLoadPromise;
};

class MLVisionExtension {
    constructor (runtime) {
        this.runtime = runtime;
        // A câmera é aberta pelo card "Câmera IA" do modal Monitores (ver
        // components/board-monitors/), não por bloco: abrir uma janela no
        // navegador é ação do computador e não teria tradução no código que
        // roda na placa. O modal precisa chegar nesta instância, e o
        // scratch-vm não expõe as instâncias das extensões - daí o registro.
        setMlVisionExtension(this);

        this.customModel = null;
        this.labels = [];
        this.predictions = {}; // label -> 0-100 confidence
        this.topClass = '';
        // Última classe enviada pela serial e quando - ver _sendToBoard.
        this.lastSentClass = '';
        this.lastSentAt = 0;

        this.videoEl = null;
        this.stream = null;
        this.rafId = null;

        this.windowEl = null;
        this.barsEl = null;

        this.loaderEl = null;
        this.loaderStatusEl = null;
        this.modelPanelBodyEl = null;
        this.modelPanelView = 'gallery'; // 'gallery' | 'upload'
        this.activeModelId = null; // id from DEFAULT_MODEL_DEFS, or 'custom'
        this.galleryGridEl = null;
        this.galleryStatus = null;

        // ── Camera window UI state ──────────────────────────────────────────
        this.activeTab = 'webcam'; // 'webcam' | 'arquivo'
        this.collapsed = false;
        this.uploadedImageUrl = null;
        this.position = {x: 350, y: 50};
        this.size = {width: 320, height: 480};
        this.scale = 1;

        // O modelo carregado não é salvo no projeto, então toda vez que a
        // extensão é adicionada (ou um projeto que já a usa é reaberto) não
        // há nenhum modelo em memória ainda. Pedimos um automaticamente,
        // com um pequeno atraso para não brigar com o fechamento da tela
        // de "Escolher Extensão".
        setTimeout(() => this.loadModel(), 400);
    }

    getInfo () {
        return {
            id: EXTENSION_ID,
            name: 'Vision Lab',
            blockIconURI,
            menuIconURI,
            color1: '#D94D4D',
            color2: '#B83D3D',
            blocks: [
                {
                    blockType: BlockType.BUTTON,
                    // Com um modelo já carregado, clicar aqui troca de modelo -
                    // o painel é o mesmo, mas "Carregar" sugeriria que não há
                    // nada carregado. Quem reexecuta este getInfo depois da
                    // troca é o requestToolboxExtensionsUpdate em
                    // _applyLoadedModel.
                    text: this.customModel ? uiText('Trocar modelo') : uiText('Carregar modelo'),
                    func: 'loadModel'
                },
                {
                    opcode: 'whenClassIdentified',
                    blockType: BlockType.CONDITIONAL,
                    text: uiText('quando receber classe [CLASS] executar'),
                    arguments: {
                        CLASS: {
                            type: ArgumentType.STRING,
                            menu: 'classesMenu'
                        }
                    }
                },
                {
                    opcode: 'isClassIdentified',
                    blockType: BlockType.BOOLEAN,
                    text: uiText('classe [CLASS] detectada'),
                    arguments: {
                        CLASS: {
                            type: ArgumentType.STRING,
                            menu: 'classesMenu'
                        }
                    }
                },
                {
                    opcode: 'getIdentifiedClass',
                    blockType: BlockType.REPORTER,
                    text: uiText('classe identificada')
                },
                {
                    opcode: 'getConfidence',
                    blockType: BlockType.REPORTER,
                    text: uiText('porcentagem de [CLASS]'),
                    arguments: {
                        CLASS: {
                            type: ArgumentType.STRING,
                            menu: 'classesMenu'
                        }
                    }
                }
            ],
            menus: {
                classesMenu: {
                    acceptReporters: false,
                    items: 'getClassMenuItems'
                }
            }
        };
    }

    getClassMenuItems () {
        return this.labels.length > 0 ? this.labels : [NO_MODEL_LABEL];
    }

    // ── Blocks ──────────────────────────────────────────────────────────────

    whenClassIdentified (args) {
        return this.isClassIdentified(args);
    }

    isClassIdentified (args) {
        const confidence = this.predictions[args.CLASS];
        return typeof confidence === 'number' && confidence >= IDENTIFIED_THRESHOLD;
    }

    getIdentifiedClass () {
        return this.topClass || '';
    }

    getConfidence (args) {
        return this.predictions[args.CLASS] || 0;
    }

    // ── Carregar modelo ─────────────────────────────────────────────────────

    loadModel () {
        this._ensureModelPanel();
        this.modelPanelView = 'gallery';
        this.loaderEl.style.display = 'flex';
        this._renderModelPanelBody();
    }

    _ensureModelPanel () {
        if (this.loaderEl) return;

        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed; inset: 0; z-index: 100000;
            background: rgba(0,0,0,0.5); backdrop-filter: blur(2px);
            display: none; align-items: center; justify-content: center; padding: 24px;
            font-family: Helvetica, Arial, sans-serif;
        `;

        const panel = document.createElement('div');
        panel.style.cssText = `
            background: #fff; border-radius: 16px; overflow: hidden;
            width: min(900px, 95vw); max-height: 90vh;
            display: flex; flex-direction: column;
            box-shadow: 0 20px 50px rgba(0,0,0,0.35);
        `;

        // ── Header ───────────────────────────────────────────────────────
        const header = document.createElement('div');
        header.style.cssText = `
            display: flex; align-items: center; justify-content: space-between;
            padding: 22px 28px; border-bottom: 1px solid #f1f5f9; flex-shrink: 0; gap: 12px;
        `;

        const titleWrap = document.createElement('div');
        titleWrap.style.cssText = 'display: flex; flex-direction: column;';
        const title = document.createElement('h2');
        title.textContent = 'Vision Lab';
        title.style.cssText = 'margin: 0; font-size: 1.5rem; font-weight: 800; color: #1e293b;';
        const subtitle = document.createElement('p');
        subtitle.textContent = uiText('ESCOLHA SEU MODELO');
        subtitle.style.cssText =
            `margin: 3px 0 0 0; font-size: 11px; font-weight: 800; color: ${MODAL_ACCENT_COLOR}; ` +
            'letter-spacing: 0.08em;';
        titleWrap.appendChild(title);
        titleWrap.appendChild(subtitle);
        header.appendChild(titleWrap);

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.textContent = '✕';
        closeBtn.style.cssText = `
            width: 36px; height: 36px; flex-shrink: 0; border-radius: 10px; border: 1px solid #e2e8f0;
            background: #f1f5f9; color: #64748b; font-size: 15px; cursor: pointer;
        `;
        closeBtn.onclick = () => {
            this.loaderEl.style.display = 'none';
        };
        header.appendChild(closeBtn);
        panel.appendChild(header);

        // ── Body (rebuilt per view) ─────────────────────────────────────
        const body = document.createElement('div');
        body.style.cssText = 'padding: 28px; overflow-y: auto; flex: 1; background: #F8FAFC;';
        panel.appendChild(body);
        this.modelPanelBodyEl = body;

        overlay.appendChild(panel);
        document.body.appendChild(overlay);
        this.loaderEl = overlay;
    }

    _renderModelPanelBody () {
        const body = this.modelPanelBodyEl;
        if (!body) return;
        body.innerHTML = '';

        if (this.modelPanelView === 'upload') {
            body.appendChild(this._buildUploadView());
        } else {
            body.appendChild(this._buildGalleryView());
        }
    }

    _buildGalleryView () {
        const wrap = document.createElement('div');

        const grid = document.createElement('div');
        // auto-fit + justify-content: center pra linha ficar centralizada com
        // qualquer quantidade de card - auto-fill deixaria faixas vazias à
        // direita e jogaria tudo pra esquerda quando há menos card que coluna.
        // O teto de 280px é porque o card é quadrado (aspect-ratio: 1): sem
        // ele, dois cards esticariam pra ~440px de lado e estourariam a altura
        // do modal.
        grid.style.cssText = 'display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 280px)); ' +
            'gap: 20px; justify-content: center;';
        wrap.appendChild(grid);
        this.galleryGridEl = grid;

        DEFAULT_MODEL_DEFS.forEach(def => {
            grid.appendChild(this._buildModelCard({
                title: def.name,
                subtitle: uiText('Modelos Padrão'),
                selected: this.activeModelId === def.id,
                onClick: () => this._selectDefaultModel(def)
            }));
        });

        grid.appendChild(this._buildModelCard({
            title: uiText('Carregar do Computador'),
            subtitle: uiText('Arquivos .json / .bin'),
            selected: this.activeModelId === 'custom',
            onClick: () => {
                this.modelPanelView = 'upload';
                this._renderModelPanelBody();
            }
        }));

        if (this.galleryStatus) {
            const status = document.createElement('div');
            status.style.cssText = 'margin-top: 14px; font-size: 11px; color: #dc3545; text-align: center;';
            status.textContent = this.galleryStatus;
            wrap.appendChild(status);
        }

        return wrap;
    }

    _buildModelCard ({title, subtitle, selected, onClick, loading}) {
        const card = document.createElement('button');
        card.type = 'button';
        card.style.cssText = `
            display: flex; flex-direction: column; align-items: center; justify-content: center;
            gap: 10px; text-align: center; aspect-ratio: 1; padding: 20px; cursor: pointer;
            border-radius: 18px; border: 2px solid ${selected ? MODAL_ACCENT_COLOR : '#f1f5f9'};
            background: ${selected ? 'rgba(0,152,218,0.06)' : '#ffffff'};
        `;
        card.disabled = Boolean(loading);
        card.onclick = onClick;

        const icon = document.createElement('div');
        icon.style.cssText = `
            width: 60px; height: 60px; border-radius: 18px; display: flex; align-items: center;
            justify-content: center; font-size: 26px; padding: 10px; box-sizing: border-box;
            flex-shrink: 0; background: ${selected ? MODAL_ACCENT_COLOR : '#f1f5f9'};
        `;
        if (loading) {
            icon.textContent = '⏳';
        } else {
            const iconImg = document.createElement('img');
            iconImg.src = menuIconURI;
            iconImg.alt = '';
            iconImg.style.cssText = 'width: 100%; height: 100%; object-fit: contain;';
            icon.appendChild(iconImg);
        }
        card.appendChild(icon);

        const nameEl = document.createElement('span');
        nameEl.textContent = loading ? uiText('Carregando...') : title;
        nameEl.style.cssText = 'font-size: 15px; font-weight: 700; color: #475569; line-height: 1.25;';
        card.appendChild(nameEl);

        const subEl = document.createElement('span');
        subEl.textContent = subtitle;
        subEl.style.cssText = 'font-size: 10px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em;';
        card.appendChild(subEl);

        const badge = document.createElement('span');
        badge.textContent = selected ? uiText('Em Uso') : uiText('Selecionar');
        badge.style.cssText = `
            font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em;
            padding: 5px 14px; border-radius: 999px; margin-top: 4px;
            background: ${selected ? MODAL_ACCENT_COLOR : '#f1f5f9'}; color: ${selected ? '#fff' : '#64748b'};
        `;
        card.appendChild(badge);

        return card;
    }

    _buildUploadView () {
        const wrap = document.createElement('div');

        const backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.textContent = uiText('← Voltar aos modelos');
        backBtn.style.cssText = `
            background: transparent; border: none; color: #64748b; font-size: 11px;
            font-weight: 700; cursor: pointer; padding: 0 0 14px 0;
        `;
        backBtn.onclick = () => {
            this.modelPanelView = 'gallery';
            this._renderModelPanelBody();
        };
        wrap.appendChild(backBtn);

        const makeFileRow = (labelText, accept) => {
            const row = document.createElement('div');
            row.style.cssText = 'margin-bottom: 10px;';
            const label = document.createElement('label');
            label.textContent = labelText;
            label.style.cssText = 'display: block; font-size: 11px; color: #555; margin-bottom: 4px;';
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = accept;
            input.style.cssText = 'width: 100%; font-size: 11px;';
            row.appendChild(label);
            row.appendChild(input);
            wrap.appendChild(row);
            return input;
        };

        const jsonInput = makeFileRow('model.json', '.json');
        const binInput = makeFileRow('weights.bin', '.bin');
        const metaInput = makeFileRow('metadata.json (opcional)', '.json');

        const status = document.createElement('div');
        status.style.cssText = 'font-size: 11px; min-height: 16px; margin: 8px 0; color: #555;';
        wrap.appendChild(status);
        this.loaderStatusEl = status;

        const loadBtn = document.createElement('button');
        loadBtn.type = 'button';
        loadBtn.textContent = uiText('Carregar');
        loadBtn.style.cssText = `
            width: 100%; padding: 10px; border-radius: 8px; border: none; margin-top: 4px;
            background: ${MODAL_ACCENT_COLOR}; color: #fff; cursor: pointer; font-weight: 700;
        `;
        loadBtn.onclick = () => {
            this._handleLoadModel(jsonInput.files[0], binInput.files[0], metaInput.files[0]);
        };
        wrap.appendChild(loadBtn);

        return wrap;
    }

    _applyLoadedModel (loaded, labels, modelId) {
        if (this.customModel) {
            this.customModel.dispose();
        }
        this.customModel = loaded;
        this.labels = labels;
        this.activeModelId = modelId;
        this.predictions = {};
        this.topClass = '';
        this._renderBars();
        // Faz o scratch-vm chamar getInfo() de novo e reemitir a paleta, pro
        // botão deixar de dizer "Carregar modelo" e passar a dizer "Trocar
        // modelo" (ver getInfo). O caminho é esse porque a extensão só tem o
        // runtime em mãos: quem escuta este pedido e chama
        // extensionManager.refreshBlocks() é o próprio virtual-machine.js.
        this.runtime.requestToolboxExtensionsUpdate();
    }

    async _selectDefaultModel (def) {
        this.galleryStatus = null;
        this.modelPanelView = 'gallery';
        this._renderModelPanelBody();
        this._setGalleryCardLoading(def.id, true);

        try {
            const tf = await loadTf();

            const [modelJson, weightData, meta] = await Promise.all([
                fetch(def.jsonUrl).then(r => r.json()),
                fetch(def.binUrl).then(r => r.arrayBuffer()),
                fetch(def.metadataUrl)
                    .then(r => r.json())
                    .catch(() => null)
            ]);
            const weightSpecs = (modelJson.weightsManifest && modelJson.weightsManifest[0] &&
                modelJson.weightsManifest[0].weights) || [];

            const [loaded] = await Promise.all([
                tf.loadLayersModel(tf.io.fromMemory(modelJson.modelTopology, weightSpecs, weightData)),
                getMobileNet()
            ]);

            let labels = (meta && meta.labels) || [];
            if (labels.length === 0) {
                const outShape = loaded.outputs[0].shape;
                const n = outShape[outShape.length - 1] || 2;
                labels = Array.from({length: n}, (_, i) => `Classe ${i + 1}`);
            }

            this._applyLoadedModel(loaded, labels, def.id);
            this._renderModelPanelBody();
            setTimeout(() => {
                if (this.loaderEl) this.loaderEl.style.display = 'none';
            }, 400);
        } catch (err) {
            console.error('[Vision Lab] Erro ao carregar modelo padrão', err);
            this.galleryStatus = uiText('Erro ao carregar "{0}".', def.name);
            this._renderModelPanelBody();
        }
    }

    _setGalleryCardLoading (modelId, loading) {
        const grid = this.galleryGridEl;
        if (!grid) return;
        grid.innerHTML = '';
        DEFAULT_MODEL_DEFS.forEach(def => {
            grid.appendChild(this._buildModelCard({
                title: def.name,
                subtitle: uiText('Modelos Padrão'),
                selected: this.activeModelId === def.id,
                loading: loading && def.id === modelId,
                onClick: () => this._selectDefaultModel(def)
            }));
        });
        grid.appendChild(this._buildModelCard({
            title: uiText('Carregar do Computador'),
            subtitle: uiText('Arquivos .json / .bin'),
            selected: this.activeModelId === 'custom',
            onClick: () => {
                this.modelPanelView = 'upload';
                this._renderModelPanelBody();
            }
        }));
    }

    async _handleLoadModel (jsonFile, binFile, metaFile) {
        if (!jsonFile || !binFile) {
            this.loaderStatusEl.textContent = uiText('Selecione o model.json e o weights.bin.');
            return;
        }

        this.loaderStatusEl.textContent = uiText('Carregando...');

        try {
            const tf = await loadTf();

            const loaded = await tf.loadLayersModel(tf.io.browserFiles([jsonFile, binFile]));
            // Modelo que espera imagem (o export normal do Teachable Machine)
            // faz a extração de características sozinho: baixar a MobileNet
            // aqui seriam megabytes por nada.
            const inputShape = loaded.inputs[0].shape;
            if (!Array.isArray(inputShape) || inputShape.length !== 4) await getMobileNet();

            let labels = [];
            if (metaFile) {
                const raw = await metaFile.text();
                const meta = JSON.parse(raw);
                labels = meta.labels || [];
            }
            if (labels.length === 0) {
                const outShape = loaded.outputs[0].shape;
                const n = outShape[outShape.length - 1] || 2;
                labels = Array.from({length: n}, (_, i) => `Classe ${i + 1}`);
            }

            this._applyLoadedModel(loaded, labels, 'custom');

            this.loaderStatusEl.textContent = uiText('Modelo carregado! {0} classes.', labels.length);
            setTimeout(() => {
                if (this.loaderEl) this.loaderEl.style.display = 'none';
            }, 600);
        } catch (err) {
            console.error('[Vision Lab] Erro ao carregar modelo', err);
            this.loaderStatusEl.textContent = uiText('Erro ao carregar. Verifique os arquivos selecionados.');
        }
    }

    // ── Janela "Câmera IA" ───────────────────────────────────────────────────

    openWindow () {
        this._ensureCameraWindow();
        this.windowEl.style.display = 'flex';
        if (this.activeTab === 'webcam' && !this.collapsed) this._startCamera();
        this._renderBars();
    }

    closeWindow () {
        this._stopCamera();
        if (this.windowEl) this.windowEl.style.display = 'none';
    }

    _ensureBlinkStyle () {
        if (document.getElementById('vision-lab-blink-style')) return;
        const style = document.createElement('style');
        style.id = 'vision-lab-blink-style';
        style.textContent = `
            @keyframes vision-lab-blink {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.25; }
            }
            .vision-lab-blink-dot { animation: vision-lab-blink 1.2s ease-in-out infinite; }
        `;
        document.head.appendChild(style);
    }

    _ensureCameraWindow () {
        if (this.windowEl) return;
        this._ensureBlinkStyle();

        const win = document.createElement('div');
        win.style.cssText = `
            position: fixed; z-index: 99999;
            background: #ffffff; border-radius: 16px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.25); overflow: hidden;
            display: none; flex-direction: column;
            font-family: Helvetica, Arial, sans-serif; color: #1e293b;
            transform-origin: top left;
        `;
        this.windowEl = win;
        this._applyGeometry();

        // ── Header ───────────────────────────────────────────────────────
        const header = document.createElement('div');
        header.style.cssText = `
            display: flex; align-items: center; justify-content: space-between;
            padding: 8px 10px; min-height: 44px; cursor: move; user-select: none;
            border-bottom: 1px solid #f1f5f9; flex-shrink: 0; gap: 6px;
        `;

        const titleWrap = document.createElement('div');
        titleWrap.style.cssText = 'display: flex; align-items: center; gap: 4px; overflow: hidden;';
        const dot = document.createElement('span');
        dot.style.cssText = 'font-size: 8px; color: #cbd5e1; flex-shrink: 0;';
        dot.textContent = '●';
        const title = document.createElement('h6');
        title.textContent = uiText('Câmera IA');
        title.style.cssText = 'margin: 0; font-weight: 600; font-size: 0.85rem; white-space: nowrap;';
        titleWrap.appendChild(dot);
        titleWrap.appendChild(title);
        header.appendChild(titleWrap);
        this.dotEl = dot;

        const controls = document.createElement('div');
        controls.style.cssText = 'display: flex; align-items: center; gap: 4px; flex-shrink: 0;';

        const tabGroup = document.createElement('div');
        tabGroup.style.cssText =
            'display: flex; background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 6px; ' +
            'padding: 2px; gap: 2px;';
        const makeTabBtn = (tab, label) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = label;
            btn.style.cssText = `
                border: none; border-radius: 4px; padding: 2px 8px; font-size: 11px;
                cursor: pointer; line-height: 1.2;
            `;
            btn.onmousedown = e => e.stopPropagation();
            btn.onclick = () => this._switchTab(tab);
            return btn;
        };
        this.tabWebcamBtn = makeTabBtn('webcam', 'Webcam');
        this.tabArquivoBtn = makeTabBtn('arquivo', uiText('Arquivo'));
        tabGroup.appendChild(this.tabWebcamBtn);
        tabGroup.appendChild(this.tabArquivoBtn);
        controls.appendChild(tabGroup);

        const makeIconBtn = (label, onClick) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.title = label;
            btn.style.cssText = `
                width: 24px; height: 24px; padding: 0; display: flex; align-items: center; justify-content: center;
                background: #f1f5f9; border: 1px solid #e2e8f0; color: #64748b; border-radius: 6px; cursor: pointer;
            `;
            btn.onmousedown = e => e.stopPropagation();
            btn.onclick = e => {
                e.stopPropagation();
                onClick();
            };
            return btn;
        };
        this.collapseBtn = makeIconBtn(uiText('Minimizar'), () => this._setCollapsed(!this.collapsed));
        this.collapseBtn.textContent = '–';
        const closeBtn = makeIconBtn(uiText('Fechar Vídeo'), () => this.closeWindow());
        closeBtn.textContent = '✕';
        controls.appendChild(this.collapseBtn);
        controls.appendChild(closeBtn);
        header.appendChild(controls);

        win.appendChild(header);
        this._makeDraggable(win, header);

        // ── Body ─────────────────────────────────────────────────────────
        const body = document.createElement('div');
        body.style.cssText = 'display: flex; flex-direction: column; overflow-y: auto; flex: 1; min-height: 0;';
        win.appendChild(body);
        this.bodyEl = body;

        const viewportPad = document.createElement('div');
        viewportPad.style.cssText = 'padding: 12px 12px 0 12px;';
        body.appendChild(viewportPad);

        const viewport = document.createElement('div');
        viewport.style.cssText = `
            position: relative; width: 100%; aspect-ratio: 4 / 3; background: #111827;
            border-radius: 1.2rem; border: 4px solid #ffffff; overflow: hidden;
            box-shadow: inset 0 0 0 1px rgba(0,0,0,0.05);
        `;
        viewportPad.appendChild(viewport);
        this.viewportEl = viewport;

        const video = document.createElement('video');
        video.autoplay = true;
        video.playsInline = true;
        video.muted = true;
        video.style.cssText = 'width: 100%; height: 100%; object-fit: cover; transform: scaleX(-1); display: none;';
        viewport.appendChild(video);
        this.videoEl = video;

        const statusOverlay = document.createElement('div');
        statusOverlay.style.cssText = `
            position: absolute; inset: 0; display: none; flex-direction: column; align-items: center;
            justify-content: center; text-align: center; font-size: 10px; font-weight: 900;
            text-transform: uppercase; letter-spacing: 0.08em; padding: 0 16px;
        `;
        viewport.appendChild(statusOverlay);
        this.statusOverlayEl = statusOverlay;

        const fileImg = document.createElement('img');
        fileImg.style.cssText = 'width: 100%; height: 100%; object-fit: contain; display: none;';
        fileImg.onload = () => this._handleFileImageLoad();
        viewport.appendChild(fileImg);
        this.fileImgEl = fileImg;

        const dropzone = document.createElement('button');
        dropzone.type = 'button';
        dropzone.style.cssText = `
            position: absolute; inset: 0; display: none; flex-direction: column; align-items: center;
            justify-content: center; gap: 6px; background: transparent; border: none; color: #9ca3af; cursor: pointer;
        `;
        dropzone.innerHTML =
            '<span style="font-size: 28px;">⭱</span>' +
            '<span style="font-size: 10px; font-weight: 900; letter-spacing: 0.08em; ' +
            `text-transform: uppercase;">${uiText('Escolher Imagem')}</span>`;
        dropzone.onmousedown = e => e.stopPropagation();
        dropzone.onclick = () => this.fileInputEl.click();
        viewport.appendChild(dropzone);
        this.dropzoneEl = dropzone;

        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/png,image/jpeg,image/webp,image/gif';
        fileInput.style.display = 'none';
        fileInput.onchange = e => this._handleFileChange(e);
        viewportPad.appendChild(fileInput);
        this.fileInputEl = fileInput;

        const swapBtn = document.createElement('button');
        swapBtn.type = 'button';
        swapBtn.textContent = uiText('↺ Trocar imagem');
        swapBtn.style.cssText = `
            display: none; width: 100%; margin-top: 8px; padding: 4px 0; background: transparent; border: none;
            color: #9ca3af; font-size: 9px; font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase;
            cursor: pointer;
        `;
        swapBtn.onmousedown = e => e.stopPropagation();
        swapBtn.onclick = () => {
            this.uploadedImageUrl = null;
            this.fileImgEl.src = '';
            this.predictions = {};
            this.topClass = '';
            this._renderBars();
            this._updateViewport();
        };
        viewportPad.appendChild(swapBtn);
        this.swapBtnEl = swapBtn;

        const barsSection = document.createElement('div');
        barsSection.style.cssText =
            'margin-top: 12px; padding: 0 24px 20px 24px; display: flex; flex-direction: column; ' +
            'gap: 10px; overflow-y: auto; max-height: 160px;';
        body.appendChild(barsSection);
        this.barsEl = barsSection;

        // ── Resize handles ───────────────────────────────────────────────
        const handleStyle = 'position: absolute; z-index: 100000;';
        const eHandle = document.createElement('div');
        eHandle.style.cssText = `${handleStyle} top: 0; right: 0; width: 6px; height: 100%; cursor: e-resize;`;
        const wHandle = document.createElement('div');
        wHandle.style.cssText = `${handleStyle} top: 0; left: 0; width: 6px; height: 100%; cursor: w-resize;`;
        const sHandle = document.createElement('div');
        sHandle.style.cssText = `${handleStyle} bottom: 0; left: 0; width: 100%; height: 6px; cursor: s-resize;`;
        const seHandle = document.createElement('div');
        seHandle.style.cssText = `${handleStyle} bottom: 0; right: 0; width: 16px; height: 16px; cursor: nwse-resize;`;
        const swHandle = document.createElement('div');
        swHandle.style.cssText = `${handleStyle} bottom: 0; left: 0; width: 16px; height: 16px; cursor: nesw-resize;`;
        [[eHandle, 'e'], [wHandle, 'w'], [sHandle, 's'], [seHandle, 'se'], [swHandle, 'sw']].forEach(([el, dir]) => {
            win.appendChild(el);
            this._makeResizable(win, el, dir);
        });

        document.body.appendChild(win);

        window.addEventListener('resize', () => this._updateScale());
        this._updateScale();
        this._switchTab(this.activeTab, {skipStartStop: true});
        this._renderBars();
    }

    _switchTab (tab, {skipStartStop = false} = {}) {
        this.activeTab = tab;
        [[this.tabWebcamBtn, 'webcam'], [this.tabArquivoBtn, 'arquivo']].forEach(([btn, t]) => {
            const active = t === tab;
            btn.style.background = active ? '#ffffff' : 'transparent';
            btn.style.color = active ? '#1e293b' : '#64748b';
            btn.style.boxShadow = active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none';
        });

        if (!skipStartStop) {
            if (tab === 'arquivo') {
                this._stopCamera();
            } else if (this.windowEl.style.display !== 'none' && !this.collapsed) {
                this._startCamera();
            }
        }

        this.predictions = {};
        this.topClass = '';
        this.cameraError = null;
        this._updateViewport();
        this._renderBars();
    }

    _setCollapsed (collapsed) {
        // Minimizar esconde tudo abaixo do cabeçalho — só ficam visíveis o
        // título "Câmera IA", as abas Webcam/Arquivo e os botões de
        // minimizar/fechar. A câmera é desligada enquanto minimizado.
        this.collapsed = collapsed;
        this.bodyEl.style.display = collapsed ? 'none' : 'flex';
        this.collapseBtn.textContent = collapsed ? '▢' : '–';
        this.collapseBtn.title = collapsed ? uiText('Expandir') : uiText('Minimizar');
        if (collapsed) {
            this._stopCamera();
        } else if (this.activeTab === 'webcam') {
            this._startCamera();
        }
        this._updateViewport();
        this._applyGeometry();
    }

    _updateViewport () {
        const showWebcam = this.activeTab === 'webcam';
        this.videoEl.style.display = showWebcam && !this.cameraError ? 'block' : 'none';
        this.fileImgEl.style.display = !showWebcam && this.uploadedImageUrl && !this.cameraError ? 'block' : 'none';
        this.dropzoneEl.style.display = !showWebcam && !this.uploadedImageUrl && !this.cameraError ? 'flex' : 'none';
        this.swapBtnEl.style.display = !showWebcam && this.uploadedImageUrl ? 'block' : 'none';

        if (this.cameraError) {
            this.statusOverlayEl.style.display = 'flex';
            this.statusOverlayEl.style.color = '#f87171';
            this.statusOverlayEl.textContent = this.cameraError;
        } else if (showWebcam && !this.cameraReady) {
            this.statusOverlayEl.style.display = 'flex';
            this.statusOverlayEl.style.color = '#9ca3af';
            this.statusOverlayEl.textContent = uiText('Ligando...');
        } else {
            this.statusOverlayEl.style.display = 'none';
        }

        const isLive = this.cameraReady && showWebcam && !this.collapsed;
        this.dotEl.style.color = this.cameraError ? '#dc3545' : (isLive ? '#22c55e' : '#cbd5e1');
        this.dotEl.classList.toggle('vision-lab-blink-dot', isLive);
    }

    _handleFileChange (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        e.target.value = '';

        this.uploadedImageUrl = window.URL.createObjectURL(file);
        this.predictions = {};
        this.topClass = '';
        this.fileImgEl.src = this.uploadedImageUrl;
        this._updateViewport();
        this._renderBars();
    }

    async _handleFileImageLoad () {
        if (!this.customModel || !this.uploadedImageUrl) return;
        try {
            await this._runInference(this.fileImgEl);
        } catch (err) {
            console.error('[Vision Lab] Erro na inferência do arquivo', err);
            this.cameraError = uiText('Erro na inferência');
            this._updateViewport();
        }
    }

    _updateScale () {
        if (!this.windowEl) return;
        const threshold = 650;
        const vh = window.innerHeight;
        this.scale = vh < threshold ? vh / threshold : 1;
        this.windowEl.style.transform = `scale(${this.scale})`;
    }

    _applyGeometry () {
        if (!this.windowEl) return;
        this.windowEl.style.left = `${this.position.x}px`;
        this.windowEl.style.top = `${this.position.y}px`;
        this.windowEl.style.width = `${this.size.width}px`;
        this.windowEl.style.height = this.collapsed ? 'auto' : `${this.size.height}px`;
    }

    _makeDraggable (win, handle) {
        let offsetX = 0;
        let offsetY = 0;

        const onMouseMove = e => {
            this.position = {x: e.clientX - offsetX, y: e.clientY - offsetY};
            this._applyGeometry();
        };
        const onMouseUp = () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            document.body.style.userSelect = '';
            document.body.style.cursor = '';
        };
        handle.addEventListener('mousedown', e => {
            const rect = win.getBoundingClientRect();
            offsetX = e.clientX - rect.left;
            offsetY = e.clientY - rect.top;
            document.body.style.userSelect = 'none';
            document.body.style.cursor = 'move';
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        });
    }

    // Mantém a proporção largura/altura original ao redimensionar pela quina,
    // para não "esticar" a janela de forma desproporcional.
    _clampProportional (rawWidth, start) {
        const ratio = start.height / start.width;
        let width = Math.max(280, Math.min(800, rawWidth));
        let height = width * ratio;
        if (height < 300) {
            height = 300;
            width = height / ratio;
        } else if (height > 900) {
            height = 900;
            width = height / ratio;
        }
        width = Math.max(280, Math.min(800, width));
        height = width * ratio;
        return {width, height};
    }

    _makeResizable (win, handleEl, dir) {
        let start = null;
        const isCorner = dir.length === 2;

        const onMouseMove = e => {
            if (!start) return;
            const dx = (e.clientX - start.mouseX) / this.scale;
            const dy = (e.clientY - start.mouseY) / this.scale;

            let {width, height} = this.size;
            let {x, y} = this.position;

            if (isCorner) {
                const rawWidth = dir.includes('w') ? start.width - dx : start.width + dx;
                const sized = this._clampProportional(rawWidth, start);
                width = sized.width;
                height = sized.height;
                if (dir.includes('w')) {
                    x = start.x + (start.width - width);
                }
            } else {
                if (dir.includes('e')) {
                    width = Math.max(280, Math.min(800, start.width + dx));
                }
                if (dir.includes('w')) {
                    const possible = start.width - dx;
                    if (possible >= 280 && possible <= 800) {
                        width = possible;
                        x = start.x + dx;
                    } else if (possible < 280) {
                        width = 280;
                        x = start.x + (start.width - 280);
                    }
                }
                if (dir.includes('s')) {
                    height = Math.max(300, Math.min(900, start.height + dy));
                }
            }

            this.size = {width, height};
            this.position = {x, y};
            this._applyGeometry();
        };
        const onMouseUp = () => {
            start = null;
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            document.body.style.userSelect = '';
            document.body.style.cursor = '';
        };
        handleEl.addEventListener('mousedown', e => {
            e.stopPropagation();
            e.preventDefault();
            start = {
                width: this.size.width,
                height: this.size.height,
                mouseX: e.clientX,
                mouseY: e.clientY,
                x: this.position.x,
                y: this.position.y
            };
            document.body.style.userSelect = 'none';
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        });
    }

    _renderBars () {
        if (!this.barsEl) return;
        this.barsEl.innerHTML = '';

        if (!this.customModel) {
            this.barsEl.appendChild(this._buildPlaceholder('Sem Modelo'));
            return;
        }

        const labels = this.labels.length > 0 ? this.labels : [];
        const hasPredictions = Object.keys(this.predictions).length > 0;
        const items = labels.map(label => ({label, value: hasPredictions ? (this.predictions[label] || 0) : 0}));

        if (items.length === 0) {
            const waitingText = this.activeTab === 'webcam' ? uiText('Aguardando vídeo...') : uiText('Envie uma imagem...');
            this.barsEl.appendChild(this._buildPlaceholder(waitingText));
            return;
        }

        items.forEach(({label, value}) => {
            const row = document.createElement('div');
            row.style.cssText = 'display: flex; align-items: center; gap: 10px; width: 100%;';

            const nameEl = document.createElement('span');
            nameEl.textContent = label;
            // Alinhado à esquerda: os nomes das classes começam todos na
            // mesma coluna, que é por onde o olho desce a lista. Alinhado à
            // direita, cada nome começava num lugar diferente.
            nameEl.style.cssText = `
                font-size: 9px; font-weight: 900; color: #9ca3af; width: 48px; flex-shrink: 0;
                text-align: left; text-transform: uppercase; white-space: nowrap; overflow: hidden;
                text-overflow: ellipsis;
            `;
            row.appendChild(nameEl);

            const track = document.createElement('div');
            track.style.cssText = `
                flex: 1; background: #f3f4f6; border-radius: 999px; position: relative; overflow: hidden;
                height: 20px; box-shadow: inset 0 1px 2px rgba(0,0,0,0.04);
            `;
            const barColor = value > 80 ? '#FFD93D' : (value > 40 ? '#4C97FF' : '#004bb3');
            const fill = document.createElement('div');
            fill.style.cssText = `
                position: absolute; top: 0; left: 0; height: 100%; border-radius: 999px;
                background: ${barColor}; transition: width 0.3s ease-out; width: ${Math.max(value, 5)}%;
            `;
            track.appendChild(fill);

            const label2 = document.createElement('span');
            label2.style.cssText = `
                position: relative; z-index: 1; display: flex; align-items: center; justify-content: center;
                height: 100%; font-size: 9px; font-weight: 900; color: ${value > 20 ? '#ffffff' : 'transparent'};
            `;
            label2.textContent = `${value}%`;
            track.appendChild(label2);

            row.appendChild(track);
            this.barsEl.appendChild(row);
        });
    }

    _buildPlaceholder (text) {
        const el = document.createElement('div');
        el.style.cssText = `
            text-align: center; padding: 24px 0; font-size: 10px; font-weight: 900; color: #9ca3af;
            text-transform: uppercase; letter-spacing: 0.08em; font-style: italic; width: 100%;
        `;
        el.textContent = text;
        return el;
    }

    async _startCamera () {
        if (this.stream) return; // already running

        this.cameraError = null;
        this.cameraReady = false;
        this._updateViewport();

        try {
            this.stream = await requestVideoStream({
                width: {ideal: 640},
                height: {ideal: 480}
            });
            try {
                this.videoEl.srcObject = this.stream;
            } catch (e) {
                this.videoEl.src = window.URL.createObjectURL(this.stream);
            }
            this.videoEl.play();
            this.cameraReady = true;
            this._updateViewport();
        } catch (err) {
            console.error('[Vision Lab] Erro ao acessar a câmera', err);
            this.cameraError = err instanceof Error ? err.message : uiText('Erro ao acessar câmera');
            this._updateViewport();
            return;
        }

        const loop = async () => {
            if (!this.stream) return; // stopped
            if (this.customModel && this.videoEl.readyState >= 2) {
                await this._runInference(this.videoEl);
            }
            this.rafId = requestAnimationFrame(loop);
        };
        this.rafId = requestAnimationFrame(loop);
    }

    _stopCamera () {
        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
        if (this.stream) {
            this.stream = null;
            requestDisableVideo();
        }
        if (this.videoEl) {
            this.videoEl.srcObject = null;
        }
        this.cameraReady = false;
        if (this.windowEl) this._updateViewport();
    }

    /*
     * DOIS FORMATOS DE MODELO, DECIDIDOS PELA ENTRADA QUE O MODELO PEDE.
     *
     * Os modelos de demonstração daqui são só a "cabeça" da rede: esperam as
     * 1024 características que a MobileNet extrai da imagem. Já o que o
     * Teachable Machine exporta é o modelo INTEIRO - ele quer a imagem
     * (1x224x224x3) e faz a extração por conta própria.
     *
     * Mandar embedding pra um e imagem pro outro é exatamente o erro
     * "expected input_1 to have 4 dimension(s), but got array with shape
     * [1,1024]". Então quem decide é o próprio modelo: entrada de 4 dimensões
     * = imagem; qualquer outra = passar pela MobileNet antes.
     */
    _expectsImageInput () {
        const shape = this.customModel &&
            this.customModel.inputs &&
            this.customModel.inputs[0] &&
            this.customModel.inputs[0].shape;
        return Array.isArray(shape) && shape.length === 4;
    }

    async _runInference (source) {
        const tf = await loadTf();
        const expectsImage = this._expectsImageInput();
        // A MobileNet só é carregada (alguns MB) quando o modelo precisa dela.
        const mobileNet = expectsImage ? null : await getMobileNet();

        // O modelo diz de que tamanho quer a imagem (o Teachable Machine usa
        // 224, mas nada obriga); sem essa informação, 224 é o da MobileNet.
        const size = (expectsImage && this.customModel.inputs[0].shape[1]) || 224;

        const formatted = tf.tidy(() => {
            const imgTensor = tf.browser.fromPixels(source);
            const resized = tf.image.resizeBilinear(imgTensor, [size, size]);
            let output;
            if (expectsImage) {
                // Normalização do Teachable Machine: 0..255 -> -1..1, e o lote
                // de uma imagem só que o modelo espera.
                const normalized = resized.div(127.5).sub(1)
                    .expandDims(0);
                output = this.customModel.predict(normalized);
            } else {
                output = this.customModel.predict(mobileNet.infer(resized, true));
            }
            const data = output.dataSync();
            return Array.from(data).map((value, i) => [this.labels[i] || `Classe ${i}`, Math.round(value * 100)]);
        });

        const predictions = {};
        let topClass = '';
        let topValue = -1;
        formatted.forEach(([label, value]) => {
            predictions[label] = value;
            if (value > topValue) {
                topValue = value;
                topClass = label;
            }
        });

        this.predictions = predictions;
        this.topClass = topClass;
        this._sendToBoard(topClass, topValue);
        this._renderBars();
    }

    /**
     * Manda a classe reconhecida pra placa, no formato que o código gerado
     * espera: `classe:porcentagem` numa linha (ver cpp-generator/ml-vision.js).
     *
     * Quem reconhece é o computador - a placa só recebe o resultado.
     *
     * As duas travas abaixo existem por causa da MEMÓRIA DA PLACA, não daqui:
     *
     * 1. só manda quando a classe MUDA - a câmera classifica dezenas de vezes
     *    por segundo e repetir a mesma linha não informa nada de novo;
     * 2. respeita um intervalo mínimo entre envios - o buffer de recepção do
     *    Arduino tem 64 bytes, e numa cena ambígua (a classificação oscilando
     *    entre duas classes) as linhas chegariam mais rápido do que o `loop()`
     *    consegue ler, e o hardware descartaria o excesso no meio de uma linha.
     * @param {string} topClass - classe mais provável agora.
     * @param {number} confidence - porcentagem dela (0-100).
     * @returns {void}
     */
    _sendToBoard (topClass, confidence) {
        if (!topClass || !isBoardConnected()) return;
        if (topClass === this.lastSentClass) return;

        const now = Date.now();
        if (now - this.lastSentAt < MIN_SEND_INTERVAL_MS) return;

        this.lastSentClass = topClass;
        this.lastSentAt = now;
        // Nome maior que o buffer da placa é cortado aqui: melhor mandar o que
        // cabe do que uma linha que vai chegar picada lá.
        const name = String(topClass).slice(0, MAX_CLASS_NAME_CHARS);
        writeToBoard(`${name}:${Math.round(confidence)}\n`).catch(() => {
            // Cabo arrancado no meio do reconhecimento: a próxima leitura
            // tenta de novo, não vale interromper a câmera por isso.
            this.lastSentClass = '';
        });
    }
}

export default MLVisionExtension;
