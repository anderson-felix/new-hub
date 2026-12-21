const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require('../../code-engines/node_modules/playwright-core');
const JSZip = require('../../code-engines/node_modules/jszip');

// Use the actual SB3 exports produced by verify.cjs, including the text and movement edits.
const base = process.argv[2] || 'http://127.0.0.1:4192';
const results = path.resolve(__dirname, '../../.code-poc/results');
const folder = {id: 'oficina', name: 'Oficina de robótica'};
const folderPath = '/code/' + folder.id;
const storage = 'https://arquivos.invalid';
const projects = [
    {id: 'a', name: 'Aula de Python', mode: 'code'},
    {id: 'b', name: 'Passos do Tobi', mode: 'palco'},
];

async function observe(page) {
    const cdp = await page.context().newCDPSession(page);
    return async function measure() {
        const counts = {};
        for (const name of ['window', 'document']) {
            const {result} = await cdp.send('Runtime.evaluate', {expression: name});
            const {listeners} = await cdp.send('DOMDebugger.getEventListeners', {objectId: result.objectId});
            counts[name] = listeners.length;
            await cdp.send('Runtime.releaseObject', {objectId: result.objectId});
        }
        await cdp.send('HeapProfiler.collectGarbage');
        const {usedSize} = await cdp.send('Runtime.getHeapUsage');
        const {nodes} = await cdp.send('Memory.getDOMCounters');
        return {...counts, heapMiB: Number((usedSize / 1048576).toFixed(1)), nodes};
    };
}

async function exerciseDashboard(page) {
    await page.getByRole('heading', {name: folder.name}).waitFor();
    await page.getByRole('button', {name: 'Novo Projeto'}).click();
    const input = page.getByRole('dialog').getByRole('textbox');
    await input.fill('Teste de foco');
    await input.press('End');
    await page.keyboard.type(' 123');
    assert.equal(await input.inputValue(), 'Teste de foco 123');
    await page.getByRole('button', {name: 'Cancelar'}).click();
    await page.getByRole('dialog').waitFor({state: 'detached'});
    return page.getByRole('heading', {name: folder.name}).evaluate(node => {
        const style = getComputedStyle(node);
        return [style.color, style.fontSize, style.fontFamily, document.documentElement.style.cssText];
    });
}

async function run(browser) {
    const files = {
        a: await fs.readFile(path.join(results, 'upload.sb3')),
        b: await fs.readFile(path.join(results, 'palco.sb3')),
    };
    const page = await browser.newPage({viewport: {width: 1440, height: 900}, locale: 'pt-BR'});
    page.setDefaultTimeout(18000);
    const requests = [];
    const faults = [];
    const errors = [];
    const engines = [];
    page.on('request', request => {
        const match = new URL(request.url()).pathname.match(/^\/code-engines\/(upload|palco)\/editor\.js$/);
        if (match) engines.push(match[1]);
    });
    let retry = 0;
    let releaseSlow;
    const held = new Promise(resolve => { releaseSlow = resolve; });
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', async route => {
        const req = route.request();
        const url = new URL(req.url());
        const cors = {'Access-Control-Allow-Origin': base};
        if (url.origin === storage) {
            const headers = await req.allHeaders();
            if (headers.authorization || headers.cookie || headers.referer || req.method() !== 'GET') faults.push('GET SB3');
            const id = url.pathname.slice(1);
            requests.push('file/' + id);
            if (id === 'slow') await held;
            if (id === 'expired') return route.fulfill({headers: cors, status: 403});
            return route.fulfill({headers: cors, body: files[id] || 'invalid'});
        }
        const apiPath = url.pathname.match(/\/user\/(.+)$/);
        if (apiPath && ['xhr', 'fetch'].includes(req.resourceType())) {
            if (req.headers().authorization !== 'Bearer pilot-local' || req.method() !== 'GET') faults.push('API');
            const endpoint = apiPath[1];
            requests.push(endpoint);
            const answer = (json, status = 200) => route.fulfill({headers: cors, json, status});
            if (endpoint === 'validate') return answer({
                id: 'prof', name: 'Pessoa de teste', role: 'teacher', chosen_school_id: 'escola',
                schools: [{hub_school_id: 'escola', display_name: 'Escola piloto'}],
            });
            if (endpoint === 'notification/list/escola') return answer({stocks: [], notifications: {results: []}});
            if (endpoint === 'code/folders') return answer({results: [{...folder, projects_count: projects.length}]});
            if (endpoint === 'code/folder/oficina') return answer({...folder, projects});
            if (endpoint.startsWith('code/project/') && endpoint !== 'code/project/shared/me') {
                const id = endpoint.split('/').pop();
                if (['401', '403', '404'].includes(id)) return answer({}, Number(id));
                const entry = projects.find(project => project.id === id);
                const record = {id, folder_id: folder.id, name: entry?.name || id};
                if (id === 'legacy') return answer({...record, source_code: {mode: 'block', code: ''}});
                const metadata = {engineMode: entry?.mode || 'upload', sb3Url: storage + '/' + id};
                if (id === 'mode') metadata.engineMode = 'desconhecido';
                if (id === 'missing') delete metadata.sb3Url;
                if (id === 'mismatch') record.id = 'outro';
                if (id === 'other-folder') record.folder_id = 'outra';
                if (id === 'unsafe') metadata.sb3Url = 'http://arquivos.invalid/privado';
                if (id === 'wrong-engine') {
                    metadata.engineMode = 'palco';
                    metadata.sb3Url = storage + '/a';
                }
                if (id === 'retry') metadata.sb3Url = storage + (retry++ ? '/a' : '/expired');
                return answer({...record, metadata});
            }
            return answer([]);
        }
        if (url.origin === base) return route.continue();
        return route.abort();
    });
    const open = id => page.goto(base + folderPath + '/' + id, {waitUntil: 'domcontentloaded'});
    const ready = () => page.getByText('Projeto aberto', {exact: true}).waitFor();
    const exit = () => page.getByRole('link', {name: 'Voltar à pasta'}).click();
    const protectedExit = () => page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', {cancelable: true})));
    const confirmation = page.getByRole('alertdialog');
    await open('a');
    await page.waitForURL(base + '/');
    assert.deepEqual(requests, []);
    await page.evaluate(() => localStorage.setItem('access_token', 'pilot-local'));
    await open('wrong-engine');
    await page.getByRole('status').filter({hasText: 'Verifique o modo'}).waitFor();
    assert.equal(await page.getByRole('button', {name: 'Exportar .sb3'}).isDisabled(), true);
    await exit();
    await page.getByRole('heading', {name: folder.name}).waitFor();
    assert.deepEqual(errors, []);
    console.log('Modo incompatível tratado pelo host. Retorno à pasta confirmado.');
    await page.goto(base + '/code');
    await page.getByText(folder.name, {exact: true}).click();
    const initial = await exerciseDashboard(page);
    engines.length = 0;
    await page.evaluate(() => { window.pilotDocument = document; });
    const sample = await observe(page);
    console.log('Pasta inicial', await sample());
    for (let i = 1; i <= 5; i++) {
        for (const project of projects) {
            const start = requests.length;
            await page.getByRole('heading', {name: project.name}).click();
            await ready();
            assert.equal(new URL(page.url()).pathname, folderPath + '/' + project.id);
            assert.deepEqual(requests.slice(start).filter(s => /^(code\/project|file)\//.test(s)),
                ['code/project/' + project.id, 'file/' + project.id]);
            await page.evaluate(() => { window.pilotVm = window.vm; });
            assert.equal(await protectedExit(), false, 'Sem edição não deve haver aviso');
            if (project.id === 'a') {
                const editor = page.locator('.CodeMirror-lines');
                await editor.waitFor();
                assert.equal(await page.evaluate(() => document.querySelector('.CodeMirror').CodeMirror.getValue()),
                    '# ensaio local Code SB3');
                await editor.click();
                await page.keyboard.press('Control+a');
                await page.keyboard.insertText('# alteração local ' + i);
                await page.waitForFunction(text => window.ReduxStore.getState().scratchGui.manualCode.micropython === text,
                    '# alteração local ' + i);
                await page.getByText('Alterações não salvas', {exact: true}).waitFor();
                assert.equal(await protectedExit(), true);
                if (i === 1) {
                    await page.evaluate(() => history.back());
                    await confirmation.waitFor();
                    assert.equal(await confirmation.getByRole('button', {name: 'Salvar e sair'}).count(), 0);
                    await confirmation.getByRole('button', {name: 'Continuar editando'}).click();
                    await confirmation.waitFor({state: 'detached'});
                    assert.equal(new URL(page.url()).pathname, folderPath + '/a');
                    const [file] = await Promise.all([page.waitForEvent('download'),
                        page.getByRole('button', {name: 'Exportar .sb3'}).click()]);
                    const archive = await JSZip.loadAsync(await fs.readFile(await file.path()), {checkCRC32: true});
                    assert.match(await archive.file('project.json').async('string'), /# alteração local 1/);
                    assert.equal(await protectedExit(), false);
                }
            } else {
                const startX = await page.evaluate(() => window.vm.editingTarget.x);
                await page.locator('img[class*="green-flag_green-flag"]').first().click();
                await page.waitForFunction(x => window.vm.editingTarget.x === x + 37, startX);
            }
            await exit();
            if (project.id === 'a' && i > 1) {
                await confirmation.waitFor();
                if (i === 2) {
                    const [file] = await Promise.all([page.waitForEvent('download'),
                        confirmation.getByRole('button', {name: 'Exportar e sair'}).click()]);
                    const archive = await JSZip.loadAsync(await fs.readFile(await file.path()), {checkCRC32: true});
                    assert.match(await archive.file('project.json').async('string'), /# alteração local 2/);
                } else {
                    await confirmation.getByRole('button', {name: 'Sair sem salvar'}).click();
                }
            }
            assert.deepEqual(await exerciseDashboard(page), initial);
            assert.equal(await protectedExit(), false);
            assert.deepEqual(await page.evaluate(() => {
                const runtime = window.pilotVm.runtime;
                delete window.pilotVm;
                return [runtime.targets.length, runtime.frameLoop.running];
            }), [0, false]);
            assert.equal(await page.evaluate(() => window.pilotDocument === document), true);
            assert.equal(await page.locator('canvas, .blocklySvg, [data-code-engine]:not([media="not all"])').count(), 0);
        }
        console.log('Ciclo', i, await sample());
    }
    assert.deepEqual(errors, []);
    console.log('Pasta e editores no mesmo documento. Cancelamento, exportação e descarte em leitura conferidos.');
    for (const [id, message] of [
        ['401', 'Sessão expirada'], ['403', 'permissão'], ['404', 'Projeto não encontrado'],
        ['mode', 'modo de origem'], ['missing', 'link de leitura'], ['mismatch', 'não corresponde'],
        ['other-folder', 'não corresponde'], ['unsafe', 'não é permitido'],
        ['invalid', 'não é um projeto'], ['retry', 'Acesso ao arquivo recusado'],
    ]) {
        await open(id);
        await page.getByRole('alert').filter({hasText: message}).waitFor();
        assert.equal(await page.locator('canvas, .blocklySvg, .CodeMirror').count(), 0);
    }
    await page.getByRole('button', {name: 'Tentar novamente'}).click();
    await ready();
    assert.equal(retry, 2);
    await exit();
    await page.getByRole('heading', {name: folder.name}).waitFor();
    const waiting = page.waitForRequest(storage + '/slow');
    await open('slow');
    await waiting;
    await exit();
    await page.getByRole('heading', {name: folder.name}).waitFor();
    releaseSlow();
    await page.getByRole('heading', {name: projects[1].name}).click();
    await ready();
    assert.equal(await page.locator('.CodeMirror').count(), 0);
    await exit();
    await page.getByRole('heading', {name: folder.name}).waitFor();
    await open('legacy');
    await page.getByText('legacy', {exact: true}).first().waitFor();
    assert.deepEqual(engines.slice(0, 2), ['upload', 'palco']);
    assert.equal(await page.locator('script[src*="/code-engines/"]').count(), 0);
    assert.equal(requests.filter(s => s === 'code/project/legacy').length, 1);
    assert.deepEqual(faults, []);
    assert.deepEqual(errors, []);
    console.log('Sessão, autorização, arquivos inválidos, nova URL, saída durante GET e IDE legada conferidos.');
}

(async () => {
    const browser = await chromium.launch({channel: 'chrome', headless: true,
        args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']});
    try {
        console.log('Chrome', browser.version());
        await run(browser);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
