// Node 24. Real web editors and the RN message handler. Simulated OS, compiler and USB.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('../../code-engines/node_modules/playwright-core');
const JSZip = require('../../code-engines/node_modules/jszip');
const {createBridge} = require('../../../hub-mobile/src/pages/code/bridge.ts');
const base = 'http://127.0.0.1:4192';
const home = base + '/experimentos/code';
const api = 'http://127.0.0.1:4414';
const firmware = [20, 0, 255, 1];
const marker = 'void setup() {}\nvoid loop() {} // teste USB';

async function check(browser, android) {
    const page = await browser.newPage({viewport: {width: 1024, height: 600}, locale: 'pt-BR'});
    page.setDefaultTimeout(14500);
    const errors = [];
    const requests = [];
    const uploads = [];
    const saved = [];
    const calls = [];
    let parts = [];
    let cancel = true;
    let release;
    const hold = new Promise(resolve => { release = resolve; });
    const target = android ? 'document' : 'window';
    const bridge = createBridge({
        home, usb: android, confirmLegacy: async () => false,
        flash: async image => {
            uploads.push(image);
            await hold;
        },
        send: message => {
            if (page.isClosed()) return;
            page.evaluate(([key, data]) => window[key].dispatchEvent(new MessageEvent('message', {data})),
                [target, message]).catch(() => errors.push('dispatch'));
        },
        files: {
            nonce: 'local-test',
            append: async (data, first) => {
                if (first) parts = [];
                parts.push(Buffer.from(data, 'base64'));
            },
            save: async (name, size) => {
                if (cancel) {
                    cancel = false;
                    throw Object.assign(Error(), {code: 'cancelled'});
                }
                saved.push({name, size, file: Buffer.concat(parts)});
            },
            discard: () => { parts = []; },
        },
    });
    bridge.connection(android);
    await page.exposeFunction('deliver', (url, raw) => {
        calls.push(JSON.parse(raw).type);
        return bridge.receive(url, raw);
    });
    await page.addInitScript(() => {
        window.ReactNativeWebView = {postMessage: raw => window.deliver(location.href, raw)};
        window.firstDocument = document;
    });
    page.on('pageerror', error => errors.push(error.name));
    page.on('download', () => errors.push('browser download'));
    await page.route('**/*', async route => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.origin === api && url.pathname === '/user/code/compile') {
            const headers = {'Access-Control-Allow-Origin': base, 'Access-Control-Allow-Headers': 'Content-Type'};
            if (request.method() === 'OPTIONS') return route.fulfill({status: 204, headers});
            const body = request.postDataJSON();
            requests.push(body);
            return route.fulfill({headers, json: {board_fqbn: body.board_fqbn, build_data: firmware, compiler_message: ''}});
        }
        return url.origin === base ? route.continue() : route.abort();
    });
    const ready = () => page.getByText('Projeto aberto', {exact: true}).waitFor();
    const button = name => page.getByRole('button', {name, exact: true});
    const back = () => assert.equal(bridge.back(), true);
    const dialog = page.getByRole('alertdialog');
    const folder = page.getByRole('heading', {name: 'Projetos locais do Code'});
    try {
        await page.goto(home);
        await page.getByRole('link', {name: 'Abrir Upload'}).click();
        await ready();
        await page.getByText(android ? 'USB conectado' : 'USB indisponível no aplicativo').waitFor();
        await page.getByTitle('Escolher qual placa usar').click();
        await page.locator('[data-board-id="arduino-uno"]').click();
        await page.locator('li').getByText('Código', {exact: true}).last().click();
        const confirm = page.locator('button').filter({hasText: /continuar|continue/i});
        if (await confirm.count()) await confirm.last().click();
        await page.locator('.CodeMirror-lines').click();
        await page.keyboard.press('Control+a');
        await page.keyboard.insertText(marker);
        await page.waitForFunction(value => window.ReduxStore.getState().scratchGui.manualCode.cpp === value, marker);
        await page.getByText('Alterações não salvas', {exact: true}).waitFor();
        bridge.announce();
        await page.waitForFunction(value => document.querySelector('.CodeMirror').CodeMirror.getValue() === value, marker);
        const upload = page.getByRole('button', {name: /^(Carregar|Upload)$/i});
        await upload.click();
        if (android) {
            await page.waitForFunction(() => document.querySelector('nav [role=status]').textContent.includes('placa'));
            await new Promise((resolve, reject) => {
                const limit = Date.now() + 8000;
                function checkUpload() {
                    if (uploads.length) resolve();
                    else if (Date.now() > limit) reject(Error('Gravação não chegou ao app'));
                    else setTimeout(checkUpload, 50);
                }
                checkUpload();
            });
            assert.deepEqual(requests, [{board_fqbn: 'arduino:avr:uno', code: marker}]);
            assert.equal(uploads.length, 1);
            assert.deepEqual(uploads[0].build_data, firmware);
            back();
            await page.waitForFunction(() => document.querySelector('nav [role=status]').textContent.includes('placa'));
            assert.equal(await dialog.count(), 0);
            release();
        } else {
            await page.getByText(/não oferece gravação USB/).first().waitFor();
            assert.equal(uploads.length + requests.length, 0);
        }
        await page.getByText('Alterações não salvas', {exact: true}).waitFor();
        back();
        await dialog.waitFor();
        back();
        await dialog.waitFor({state: 'detached'});
        back();
        await dialog.getByRole('button', {name: 'Exportar e sair'}).click();
        await dialog.getByRole('alert').filter({hasText: 'Exportação cancelada'}).waitFor();
        assert.equal(saved.length, 0);
        await dialog.getByRole('button', {name: 'Exportar e sair'}).click();
        await folder.waitFor();
        assert.equal(saved.length, 1);
        assert.equal(saved[0].name, 'upload.sb3');
        assert.equal(saved[0].size, saved[0].file.length);
        const zip = await JSZip.loadAsync(saved[0].file, {checkCRC32: true});
        assert.match(await zip.file('project.json').async('string'), /teste USB/);
        await page.getByRole('link', {name: 'Abrir Upload'}).click();
        await ready();
        await page.locator('input[type=file][accept=".sb3"]').setInputFiles({
            name: saved[0].name, mimeType: 'application/x.scratch.sb3', buffer: saved[0].file,
        });
        await page.waitForFunction(text => document.querySelector('.CodeMirror')?.CodeMirror?.getValue() === text, marker);
        await ready();
        back();
        await folder.waitFor();
        await page.getByRole('link', {name: 'Abrir Palco'}).click();
        await ready();
        await button('Exportar .sb3').click();
        await page.getByText('Cópia exportada', {exact: true}).waitFor();
        assert.equal(saved[1].name, 'palco.sb3');
        await JSZip.loadAsync(saved[1].file, {checkCRC32: true});
        back();
        await folder.waitFor();
        assert.equal(await page.evaluate(() => document === window.firstDocument), true);
        assert.deepEqual(errors, []);
        assert.equal(calls.filter(type => type === 'flash').length, android ? 1 : 0);
        console.log(target, 'Voltar, cancelamento, SB3 nos dois motores e USB simulado OK.', calls.length, 'mensagens.');
    } catch (error) {
        console.error('Falha', target, calls.slice(-9), await page.locator('nav').first().innerText({timeout: 1000}).catch(() => ''));
        console.error((await page.locator('button[title]').allTextContents()).filter(Boolean).slice(0, 15));
        throw error;
    } finally { release(); await page.close(); }
}

(async () => {
    const vite = await import('vite');
    const root = path.resolve(__dirname, '../..');
    const server = await vite.preview({root, configFile: false, envFile: false,
        build: {outDir: '.code-poc/mobile-dist'}, preview: {host: '127.0.0.1', port: 4192, strictPort: true}});
    try {
        const browser = await chromium.launch({channel: 'chrome', headless: true,
            args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']});
        try { await check(browser, true); await check(browser, false); }
        finally { await browser.close(); }
    } finally { server.httpServer.close(); }
})().catch(error => {
    console.error(error.stack?.split('\n').slice(0, 12).join('\n'));
    process.exitCode = 1;
});
