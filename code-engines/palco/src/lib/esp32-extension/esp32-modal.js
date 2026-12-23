/**
 * Tela de carregamento em tela cheia para verificação automática e preparação do ESP32 com MicroPython.
 * Alinhada visualmente com o RocketLoader (hub-web) e UploadAnimation (code_hub).
 */
import formatMessage from 'format-message';
import {setBoardBusy} from '../board-busy';
import rocketImage from './rocket.png';
import uiText from '../ui-text';

const STYLE_ID = 'picode-esp32-loader-style';
const AUTO_CLOSE_MS = 2000;

const t = (id, defaultMsg, description) => formatMessage({id, default: defaultMsg, description});

const LOADER_CSS = `
@keyframes picodeFloatPulse {
    0% { transform: translateY(0) scale(1); filter: drop-shadow(0 0 15px rgba(76, 151, 255, 0.4)); }
    50% { transform: translateY(-10px) scale(1.02); filter: drop-shadow(0 0 30px rgba(76, 151, 255, 0.8)); }
    100% { transform: translateY(0) scale(1); filter: drop-shadow(0 0 15px rgba(76, 151, 255, 0.4)); }
}
@keyframes picodeFlyAway {
    0% { transform: translateY(0) scale(1); opacity: 1; }
    40% { transform: translateY(20px) scale(0.9); opacity: 1; }
    100% { transform: translateY(-150vh) scale(0.5); opacity: 0; }
}
@keyframes picodeShake {
    0%, 100% { transform: translateX(0) translateY(0); }
    25% { transform: translateX(-2px) translateY(2px) rotate(-1deg); }
    75% { transform: translateX(2px) translateY(-2px) rotate(1deg); }
}
@keyframes picodeFadeInScale {
    from { opacity: 0; transform: scale(0.9); }
    to { opacity: 1; transform: scale(1); }
}
@keyframes picodeStarFall {
    from { transform: translateY(-50%); }
    to { transform: translateY(0); }
}
@keyframes picodeNebulaPulse {
    from { opacity: 0.2; transform: translate(-50%, -50%) scale(1); }
    to { opacity: 0.5; transform: translate(-50%, -50%) scale(1.1); }
}
@keyframes picodeFlameFlicker {
    0% { transform: scaleY(1) scaleX(1); opacity: 0.9; }
    50% { transform: scaleY(1.2) scaleX(0.9); opacity: 1; }
    100% { transform: scaleY(0.9) scaleX(1.1); opacity: 0.8; }
}
@keyframes picodeFailurePulse {
    0%, 100% { background-color: rgba(30, 5, 5, 0.95); }
    50% { background-color: rgba(45, 5, 5, 0.98); }
}
@keyframes picodeProgressSlide {
    from { transform: translateX(-110%); }
    to { transform: translateX(320%); }
}
@keyframes picodeSpin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
}
.picode-esp32-mini {
    position: fixed;
    left: 50%;
    bottom: 28px;
    transform: translateX(-50%);
    z-index: 100000;
    display: none;
    align-items: center;
    gap: 10px;
    padding: 12px 18px;
    border-radius: 14px;
    background: rgba(15, 23, 42, 0.94);
    border: 1px solid rgba(76, 151, 255, 0.45);
    box-shadow: 0 12px 32px rgba(2, 6, 23, 0.4);
    color: #ffffff;
    font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
    pointer-events: none;
}
.picode-esp32-mini-spinner {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    border: 2.5px solid rgba(147, 197, 253, 0.3);
    border-top-color: #60a5fa;
    animation: picodeSpin 0.8s linear infinite;
    flex-shrink: 0;
}
.picode-esp32-mini-text {
    font-size: 13.5px;
    font-weight: 600;
    letter-spacing: 0.2px;
    white-space: nowrap;
}
.picode-esp32-overlay {
    position: fixed;
    inset: 0;
    z-index: 999999;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background-color: rgba(2, 2, 8, 1);
    color: #ffffff;
    text-align: center;
    padding: 20px;
    font-family: "Outfit", "Helvetica Neue", Helvetica, Arial, sans-serif;
    opacity: 0;
    pointer-events: none;
    visibility: hidden;
    transition: opacity 0.6s ease-in-out, visibility 0.6s ease-in-out, background-color 0.8s ease;
}
.picode-esp32-overlay[data-visible="true"] {
    opacity: 1;
    pointer-events: auto;
    visibility: visible;
}
.picode-esp32-overlay[data-phase="failure"] {
    background-color: rgba(30, 5, 5, 0.95);
    animation: picodeFailurePulse 2s infinite;
}
.picode-esp32-galaxy {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    z-index: 1;
    opacity: 0;
    transition: opacity 1s ease;
}
.picode-esp32-overlay[data-galaxy="true"] .picode-esp32-galaxy {
    opacity: 1;
}
.picode-esp32-nebula {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 100vw;
    height: 100vh;
    background:
        radial-gradient(circle at 30% 70%, rgba(76, 151, 255, 0.15) 0%, transparent 50%),
        radial-gradient(circle at 70% 30%, rgba(139, 92, 246, 0.1) 0%, transparent 50%);
    filter: blur(60px);
    animation: picodeNebulaPulse 8s ease-in-out infinite alternate;
}
.picode-esp32-stars {
    position: absolute;
    top: -100%;
    left: 0;
    width: 100%;
    height: 200%;
    background-repeat: repeat;
}
.picode-esp32-stars-1 {
    background-image:
        radial-gradient(1px 1px at 20px 30px, #fff, rgba(0, 0, 0, 0)),
        radial-gradient(1px 1px at 40px 70px, #fff, rgba(0, 0, 0, 0)),
        radial-gradient(1px 1px at 50px 160px, #fff, rgba(0, 0, 0, 0)),
        radial-gradient(1px 1px at 90px 40px, #fff, rgba(0, 0, 0, 0)),
        radial-gradient(1px 1px at 130px 80px, #fff, rgba(0, 0, 0, 0));
    background-size: 200px 200px;
    animation: picodeStarFall 2s linear infinite;
}
.picode-esp32-stars-2 {
    background-image:
        radial-gradient(2px 2px at 50px 50px, #8bb0f6, rgba(0, 0, 0, 0)),
        radial-gradient(2px 2px at 100px 150px, #8bb0f6, rgba(0, 0, 0, 0)),
        radial-gradient(1.5px 1.5px at 150px 200px, #fff, rgba(0, 0, 0, 0));
    background-size: 300px 300px;
    animation: picodeStarFall 1s linear infinite;
}
.picode-esp32-rocket-scene {
    position: relative;
    margin-bottom: 40px;
    z-index: 10;
}
.picode-esp32-rocket {
    width: 120px;
    height: auto;
    position: relative;
    z-index: 10;
    transition: all 0.5s ease;
    filter: drop-shadow(0 0 15px rgba(76, 151, 255, 0.4));
}
.picode-esp32-overlay[data-phase="connecting"] .picode-esp32-rocket,
.picode-esp32-overlay[data-phase="checking"] .picode-esp32-rocket {
    animation: picodeFloatPulse 1.5s ease-in-out infinite;
}
.picode-esp32-overlay[data-phase="preparing"] .picode-esp32-rocket,
.picode-esp32-overlay[data-phase="flashing"] .picode-esp32-rocket,
.picode-esp32-overlay[data-phase="rebooting"] .picode-esp32-rocket {
    animation: picodeShake 0.2s infinite;
    filter: drop-shadow(0 0 40px rgba(76, 151, 255, 0.9));
}
.picode-esp32-overlay[data-phase="success"] .picode-esp32-rocket {
    animation: picodeFlyAway 1.2s cubic-bezier(0.55, 0.055, 0.675, 0.19) forwards;
}
.picode-esp32-overlay[data-phase="failure"] .picode-esp32-rocket {
    filter: grayscale(1) opacity(0.5);
}
.picode-esp32-flames {
    position: absolute;
    bottom: -35px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    opacity: 0;
    transition: opacity 0.3s;
    z-index: 5;
}
.picode-esp32-overlay[data-phase="preparing"] .picode-esp32-flames,
.picode-esp32-overlay[data-phase="flashing"] .picode-esp32-flames,
.picode-esp32-overlay[data-phase="rebooting"] .picode-esp32-flames {
    opacity: 1;
}
.picode-esp32-flame-core {
    width: 12px;
    height: 35px;
    background: #ffffff;
    border-radius: 50%;
    box-shadow: 0 0 20px #ffffff, 0 0 40px #4c97ff;
    animation: picodeFlameFlicker 0.1s infinite alternate;
}
.picode-esp32-flame-mid {
    width: 22px;
    height: 50px;
    background: #4c97ff;
    border-radius: 50%;
    margin-top: -25px;
    filter: blur(2px);
    opacity: 0.8;
    animation: picodeFlameFlicker 0.15s infinite alternate-reverse;
}
.picode-esp32-flame-outer {
    width: 35px;
    height: 70px;
    background: #8b5cf6;
    border-radius: 50%;
    margin-top: -40px;
    filter: blur(5px);
    opacity: 0.5;
    animation: picodeFlameFlicker 0.2s infinite alternate;
}
.picode-esp32-feedback {
    min-height: 120px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    z-index: 20;
    max-width: min(560px, 92vw);
}
.picode-esp32-title {
    margin: 0;
    font-weight: normal;
    letter-spacing: 1px;
    text-shadow: 0 0 15px rgba(255, 255, 255, 0.3);
    font-size: clamp(1.2rem, 4vw, 1.8rem);
}
.picode-esp32-subtitle {
    margin: 10px auto 0;
    max-width: min(520px, 80vw);
    font-size: clamp(0.9rem, 2.4vw, 1.05rem);
    line-height: 1.4;
    opacity: 0.85;
    color: #ffffff;
    text-shadow: 0 0 12px rgba(255, 255, 255, 0.2);
}
.picode-esp32-progress-bar {
    width: min(320px, 70vw);
    height: 6px;
    margin-top: 18px;
    border-radius: 3px;
    background: rgba(255, 255, 255, 0.18);
    overflow: hidden;
}
.picode-esp32-progress-fill {
    height: 100%;
    border-radius: 3px;
    background: #ffffff;
    box-shadow: 0 0 12px #ffffff, 0 0 24px #4c97ff;
    transition: width 200ms ease-out;
}
.picode-esp32-progress-bar[data-indeterminate="true"] .picode-esp32-progress-fill {
    width: 35%;
    transition: none;
    animation: picodeProgressSlide 1.3s cubic-bezier(0.65, 0, 0.35, 1) infinite;
}
.picode-esp32-result {
    animation: picodeFadeInScale 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
    display: flex;
    flex-direction: column;
    align-items: center;
    position: relative;
    z-index: 20;
}
.picode-esp32-result .picode-esp32-title {
    font-weight: normal;
    margin-bottom: 10px;
}
.picode-esp32-result .picode-esp32-subtitle {
    color: rgba(255, 255, 255, 0.5);
    opacity: 1;
    text-shadow: none;
    margin-top: 0;
}
.picode-esp32-result-icon {
    display: inline-block;
    padding: 15px;
    border-radius: 50%;
    margin-bottom: 15px;
}
.picode-esp32-result-icon[data-kind="success"] {
    background-color: rgba(46, 204, 113, 0.2);
    color: #2ecc71;
}
.picode-esp32-result-icon[data-kind="failure"] {
    background-color: rgba(231, 76, 60, 0.2);
    color: #e74c3c;
}
.picode-esp32-error-box {
    background-color: rgba(0, 0, 0, 0.5);
    border: 1px solid rgba(231, 76, 60, 0.3);
    border-radius: 12px;
    padding: 15px 25px;
    color: #ff7979;
    font-size: 0.95rem;
    max-width: 90vw;
    margin: 0 auto 20px;
}
.picode-esp32-close-btn {
    background: rgba(255, 255, 255, 0.14);
    border: 1px solid rgba(255, 255, 255, 0.28);
    color: #ffffff;
    border-radius: 10px;
    padding: 9px 22px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 150ms ease;
}
.picode-esp32-close-btn:hover {
    background: rgba(255, 255, 255, 0.24);
}
`;

const makeEl = (tag, className, parent) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (parent) parent.appendChild(el);
    return el;
};

const makeSvg = (color, innerHtml) => {
    const span = document.createElement('span');
    span.innerHTML = `<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${innerHtml}</svg>`;
    return span.firstChild;
};

export class Esp32PrepOverlay {
    constructor () {
        this._overlay = null;
        this._mini = null;
        this._miniText = null;
        this._phase = 'connecting';
        this._busy = false;
        this._autoCloseTimer = null;
        this._onKeyDown = this._onKeyDown.bind(this);
    }

    _syncBusy (busy) {
        const next = Boolean(busy);
        if (this._busy === next) return;
        this._busy = next;
        setBoardBusy(next);
    }

    showChecking (text) {
        if (typeof document === 'undefined') return;
        this._syncBusy(true);
        this._ensureStyle();
        if (!this._mini) {
            this._mini = makeEl('div', 'picode-esp32-mini', document.body);
            makeEl('div', 'picode-esp32-mini-spinner', this._mini);
            this._miniText = makeEl('span', 'picode-esp32-mini-text', this._mini);
        }
        this._miniText.textContent = text || '';
        this._mini.style.display = 'flex';
    }

    hideChecking (keepBusy = false) {
        if (this._mini) this._mini.style.display = 'none';
        if (!keepBusy && (!this._overlay || this._overlay.getAttribute('data-visible') !== 'true')) {
            this._syncBusy(false);
        }
    }

    open (initialState = {}) {
        if (typeof document === 'undefined') return;
        this._syncBusy(true);
        this.hideChecking(true);
        this._clearAutoClose();
        this._ensureDom();
        this.update(initialState);
        this._overlay.setAttribute('data-visible', 'true');
        window.addEventListener('keydown', this._onKeyDown);
    }

    close () {
        this.hideChecking(true);
        this._clearAutoClose();
        if (this._overlay) {
            this._overlay.setAttribute('data-visible', 'false');
        }
        window.removeEventListener('keydown', this._onKeyDown);
        this._syncBusy(false);
    }

    update (state = {}) {
        if (!this._overlay) return;
        this._clearAutoClose();

        const phase = state.phase || 'connecting';
        this._phase = phase;
        this._overlay.setAttribute('data-phase', phase);
        const showGalaxy = phase === 'checking' || phase === 'preparing' ||
            phase === 'flashing' || phase === 'rebooting' || phase === 'success';
        this._overlay.setAttribute('data-galaxy', String(showGalaxy));

        const isWorking = phase === 'connecting' || phase === 'checking' ||
            phase === 'preparing' || phase === 'flashing' || phase === 'rebooting';

        this._workingBox.style.display = isWorking ? 'flex' : 'none';
        this._resultBox.style.display = isWorking ? 'none' : 'flex';

        if (isWorking) {
            this._titleEl.textContent = state.title || '';
            this._subtitleEl.textContent = state.subtitle || '';
            this._subtitleEl.style.display = state.subtitle ? 'block' : 'none';

            const pct = typeof state.progress === 'number' ? Math.max(0, Math.min(100, state.progress)) : null;
            this._progressBar.setAttribute('data-indeterminate', String(pct === null));
            this._progressFill.style.width = pct !== null ? `${pct}%` : '';
        } else if (phase === 'success') {
            this._resultIcon.setAttribute('data-kind', 'success');
            this._resultIcon.replaceChildren(makeSvg('#2ecc71', '<polyline points="20 6 9 17 4 12" />'));
            this._resultTitle.textContent = state.title || '';
            this._resultSubtitle.textContent = state.subtitle || '';
            this._resultSubtitle.style.display = state.subtitle ? 'block' : 'none';
            this._errorBox.style.display = 'none';
            this._closeBtn.style.display = 'none';

            this._autoCloseTimer = setTimeout(() => this.close(), AUTO_CLOSE_MS);
        } else if (phase === 'failure') {
            this._resultIcon.setAttribute('data-kind', 'failure');
            this._resultIcon.replaceChildren(makeSvg('#e74c3c', '<circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />'));
            this._resultTitle.textContent = state.title || t('esp32.loader.failureTitle', uiText('Não foi possível preparar a placa'), 'ESP32 loader failure title');
            this._resultSubtitle.style.display = 'none';
            this._errorBox.textContent = state.errorMessage || '';
            this._errorBox.style.display = state.errorMessage ? 'block' : 'none';
            this._closeBtn.textContent = t('esp32.loader.closeButton', uiText('Fechar'), 'Close button on ESP32 loader failure');
            this._closeBtn.style.display = 'inline-block';
        }
    }

    _clearAutoClose () {
        if (this._autoCloseTimer) {
            clearTimeout(this._autoCloseTimer);
            this._autoCloseTimer = null;
        }
    }

    _onKeyDown (e) {
        if (e.key === 'Escape' && this._phase === 'failure') this.close();
    }

    _ensureStyle () {
        if (!document.getElementById(STYLE_ID)) {
            const style = document.createElement('style');
            style.id = STYLE_ID;
            style.textContent = LOADER_CSS;
            document.head.appendChild(style);
        }
    }

    _ensureDom () {
        this._ensureStyle();
        if (this._overlay) return;

        this._overlay = makeEl('div', 'picode-esp32-overlay', document.body);
        this._overlay.setAttribute('data-visible', 'false');

        const galaxy = makeEl('div', 'picode-esp32-galaxy', this._overlay);
        makeEl('div', 'picode-esp32-nebula', galaxy);
        makeEl('div', 'picode-esp32-stars picode-esp32-stars-1', galaxy);
        makeEl('div', 'picode-esp32-stars picode-esp32-stars-2', galaxy);

        const scene = makeEl('div', 'picode-esp32-rocket-scene', this._overlay);
        const rocket = makeEl('img', 'picode-esp32-rocket', scene);
        rocket.src = rocketImage;
        rocket.draggable = false;
        rocket.alt = '';

        const flames = makeEl('div', 'picode-esp32-flames', scene);
        makeEl('div', 'picode-esp32-flame-core', flames);
        makeEl('div', 'picode-esp32-flame-mid', flames);
        makeEl('div', 'picode-esp32-flame-outer', flames);

        const feedback = makeEl('div', 'picode-esp32-feedback', this._overlay);

        this._workingBox = makeEl('div', '', feedback);
        this._workingBox.style.cssText = 'display: flex; flex-direction: column; align-items: center;';
        this._titleEl = makeEl('h3', 'picode-esp32-title', this._workingBox);
        this._subtitleEl = makeEl('p', 'picode-esp32-subtitle', this._workingBox);

        this._progressBar = makeEl('div', 'picode-esp32-progress-bar', this._workingBox);
        this._progressBar.setAttribute('data-indeterminate', 'true');
        this._progressFill = makeEl('div', 'picode-esp32-progress-fill', this._progressBar);

        this._resultBox = makeEl('div', 'picode-esp32-result', feedback);
        this._resultIcon = makeEl('div', 'picode-esp32-result-icon', this._resultBox);
        this._resultTitle = makeEl('h2', 'picode-esp32-title', this._resultBox);
        this._resultSubtitle = makeEl('p', 'picode-esp32-subtitle', this._resultBox);
        this._errorBox = makeEl('div', 'picode-esp32-error-box', this._resultBox);
        this._closeBtn = makeEl('button', 'picode-esp32-close-btn', this._resultBox);
        this._closeBtn.type = 'button';
        this._closeBtn.addEventListener('click', () => this.close());
    }
}

export const Esp32ConnectionModal = Esp32PrepOverlay;
