import uiText from '../ui-text';
/**
 * Janela flutuante que mostra a prévia da câmera usada pela extensão nativa
 * "Video Sensing" (Detecção de Vídeo), no mesmo estilo visual da janela
 * "Câmera IA" do Vision Lab — em vez de desenhar o vídeo por cima do palco.
 *
 * Este módulo não é dono da câmera: quem liga/desliga o stream é o
 * VideoProvider (compartilhado com a detecção de movimento). Aqui só
 * mostramos/escondemos uma prévia do mesmo MediaStream.
 */

class CameraPreviewWindow {
    constructor () {
        this.windowEl = null;
        this.bodyEl = null;
        this.videoEl = null;
        this.dotEl = null;
        this.collapseBtn = null;

        this.onRequestClose = null;

        this.collapsed = false;
        this.position = {x: 350, y: 50};
        this.size = {width: 320, height: 240};
        this.scale = 1;
        // Guardado à parte porque a extensão pode chamar setOpacity antes de
        // a janela existir (ex.: "set transparency" é restaurado antes de
        // "turn video on" ao carregar um projeto) — sem isso o valor inicial
        // se perderia.
        this.opacity = 1;
    }

    show (mediaStream, {mirror = true} = {}) {
        this._ensureWindow();
        this.videoEl.srcObject = mediaStream;
        this.videoEl.style.transform = mirror ? 'scaleX(-1)' : 'none';
        this.videoEl.style.opacity = this.opacity;
        this.windowEl.style.display = 'flex';
        this._updateDot();
    }

    hide () {
        if (!this.windowEl) return;
        this.windowEl.style.display = 'none';
        this.videoEl.srcObject = null;
        this._updateDot();
    }

    setOpacity (opacity) {
        this.opacity = Math.max(0, Math.min(1, opacity));
        if (this.videoEl) this.videoEl.style.opacity = this.opacity;
    }

    get isOpen () {
        return Boolean(this.windowEl && this.windowEl.style.display !== 'none');
    }

    _ensureBlinkStyle () {
        if (document.getElementById('camera-preview-blink-style')) return;
        const style = document.createElement('style');
        style.id = 'camera-preview-blink-style';
        style.textContent = `
            @keyframes camera-preview-blink {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.25; }
            }
            .camera-preview-blink-dot { animation: camera-preview-blink 1.2s ease-in-out infinite; }
        `;
        document.head.appendChild(style);
    }

    _ensureWindow () {
        if (this.windowEl) return;
        this._ensureBlinkStyle();

        const win = document.createElement('div');
        win.style.cssText = `
            position: fixed; z-index: 99998;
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
        title.textContent = uiText('Câmera');
        title.style.cssText = 'margin: 0; font-weight: 600; font-size: 0.85rem; white-space: nowrap;';
        titleWrap.appendChild(dot);
        titleWrap.appendChild(title);
        header.appendChild(titleWrap);
        this.dotEl = dot;

        const controls = document.createElement('div');
        controls.style.cssText = 'display: flex; align-items: center; gap: 4px; flex-shrink: 0;';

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
        const closeBtn = makeIconBtn(uiText('Desligar câmera'), () => {
            if (this.onRequestClose) this.onRequestClose();
        });
        closeBtn.textContent = '✕';
        controls.appendChild(this.collapseBtn);
        controls.appendChild(closeBtn);
        header.appendChild(controls);

        win.appendChild(header);
        this._makeDraggable(win, header);

        // ── Body ─────────────────────────────────────────────────────────
        const body = document.createElement('div');
        body.style.cssText = 'display: flex; flex-direction: column; flex: 1; min-height: 0; padding: 12px;';
        win.appendChild(body);
        this.bodyEl = body;

        const viewport = document.createElement('div');
        viewport.style.cssText = `
            position: relative; width: 100%; flex: 1; background: #111827;
            border-radius: 1.2rem; border: 4px solid #ffffff; overflow: hidden;
            box-shadow: inset 0 0 0 1px rgba(0,0,0,0.05);
        `;
        body.appendChild(viewport);

        const video = document.createElement('video');
        video.autoplay = true;
        video.playsInline = true;
        video.muted = true;
        video.style.cssText = 'width: 100%; height: 100%; object-fit: cover; transform: scaleX(-1);';
        viewport.appendChild(video);
        this.videoEl = video;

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
    }

    _setCollapsed (collapsed) {
        this.collapsed = collapsed;
        this.bodyEl.style.display = collapsed ? 'none' : 'flex';
        this.collapseBtn.textContent = collapsed ? '▢' : '–';
        this.collapseBtn.title = collapsed ? uiText('Expandir') : uiText('Minimizar');
        this._updateDot();
        this._applyGeometry();
    }

    _updateDot () {
        if (!this.dotEl) return;
        const isLive = this.isOpen && !this.collapsed;
        this.dotEl.style.color = isLive ? '#22c55e' : '#cbd5e1';
        this.dotEl.classList.toggle('camera-preview-blink-dot', isLive);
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

    // Mantém a proporção largura/altura original ao redimensionar pela
    // quina, para não "esticar" a janela de forma desproporcional.
    _clampProportional (rawWidth, start) {
        const ratio = start.height / start.width;
        let width = Math.max(240, Math.min(800, rawWidth));
        let height = width * ratio;
        if (height < 180) {
            height = 180;
            width = height / ratio;
        } else if (height > 700) {
            height = 700;
            width = height / ratio;
        }
        width = Math.max(240, Math.min(800, width));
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
                    width = Math.max(240, Math.min(800, start.width + dx));
                }
                if (dir.includes('w')) {
                    const possible = start.width - dx;
                    if (possible >= 240 && possible <= 800) {
                        width = possible;
                        x = start.x + dx;
                    } else if (possible < 240) {
                        width = 240;
                        x = start.x + (start.width - 240);
                    }
                }
                if (dir.includes('s')) {
                    height = Math.max(180, Math.min(700, start.height + dy));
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
}

export default CameraPreviewWindow;
