const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('../../code-engines/node_modules/playwright-core');
const withApi = require('./local-api.cjs');
const JSZip = require('../../code-engines/node_modules/jszip');
const root = path.resolve(__dirname, '../..');
const base = 'http://127.0.0.1:4192';
const marker = '# edição persistida no hub';

async function edit(page, mode) {
    if (mode === 'upload') {
        await page.getByTitle('Escolher qual placa usar').click();
        await page.locator('[data-board-id="esp32"]').click();
        await page.locator('li').getByText('Código', {exact: true}).last().click();
        const confirm = page.locator('button').filter({hasText: /continuar|continue/i});
        if (await confirm.count()) await confirm.last().click();
        await page.getByRole('button', {name: 'Python'}).click();
        await page.locator('.CodeMirror-lines').click();
        await page.keyboard.press('Control+a');
        await page.keyboard.insertText(marker);
        await page.waitForFunction(text => window.ReduxStore.getState().scratchGui.manualCode.micropython === text, marker);
    } else {
        await page.waitForFunction(() => window.ScratchBlocks?.getMainWorkspace()?.getCanvas()?.isConnected);
        await page.evaluate(() => {
            const workspace = window.ScratchBlocks.getMainWorkspace();
            const flag = workspace.newBlock('event_whenflagclicked');
            const move = workspace.newBlock('motion_movesteps');
            const steps = workspace.newBlock('math_number');
            steps.setShadow(true);
            for (const block of [flag, move, steps]) { block.initSvg(); block.render(); }
            steps.setFieldValue('37', 'NUM');
            move.getInput('STEPS').connection.connect(steps.outputConnection);
            flag.nextConnection.connect(move.previousConnection);
        });
        await page.waitForFunction(() => Object.values(window.vm.editingTarget.blocks._blocks)
            .some(block => block.opcode === 'motion_movesteps' && block.parent));
    }
}

async function run(browser, {folder, token, owner, other, api, storage, db}) {
    const files = [];
    const errors = [];
    const urls = [];
    let interruptPut = true;
    let loseConfirmation = 2;
    let holdPut;
    const session = async () => {
        const page = await browser.newPage({viewport: {width: 1440, height: 900}, locale: 'pt-BR'});
        page.setDefaultTimeout(18000);
        await page.addInitScript(value => localStorage.setItem('access_token', value), token(owner));
        // Exercise the host callback while keeping actual hardware out of the test.
        await page.addInitScript(() => {
            let engine;
            Object.defineProperty(window, 'PicodeEngine_upload', {
                configurable: true,
                get: () => engine,
                set: value => {
                    engine = {mount(node, bytes, events) {
                        window.testBoardBusy = events.onBoardBusy;
                        return value.mount(node, bytes, events);
                    }};
                },
            });
        });
        page.on('pageerror', () => errors.push('pageerror'));
        page.on('response', response => {
            if (response.status() >= 400) console.log('HTTP', response.status(), new URL(response.url()).pathname);
        });
        await page.route('**/*', async route => {
            const request = route.request();
            const url = new URL(request.url());
            if (url.origin === storage) {
                const headers = await request.allHeaders();
                if (headers.authorization || headers.cookie || headers.referer) errors.push('storage credentials');
                files.push(request.method());
                if (holdPut && request.method() === 'PUT') await holdPut;
                if (interruptPut && request.method() === 'PUT') {
                    interruptPut = false;
                    return route.abort();
                }
            }
            if (url.origin === api && url.pathname.endsWith('/sb3/confirm') && loseConfirmation) {
                loseConfirmation--;
                const response = await route.fetch();
                if (response.status() !== 200) errors.push('first confirmation');
                return route.abort();
            }
            return [api, storage, base].includes(url.origin) ? route.continue() : route.abort();
        });
        return page;
    };
    const ready = page => page.getByText('Projeto aberto', {exact: true}).waitFor();
    const save = page => page.getByRole('button', {name: 'Salvar projeto'}).click();
    const dirty = page => page.getByRole('navigation', {name: 'Projeto do Code'}).getByRole('status')
        .filter({hasText: 'Alterações não salvas'}).waitFor();
    const guarded = page => page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', {cancelable: true})));
    const backWhileBusy = async page => {
        const before = page.url();
        assert.equal(await guarded(page), true);
        await page.evaluate(() => {
            window.popCount = 0;
            const count = () => {
                window.popCount++;
                if (window.popCount === 2) window.removeEventListener('popstate', count);
            };
            window.addEventListener('popstate', count);
            history.back();
        });
        await page.waitForFunction(() => window.popCount >= 2, undefined, {timeout: 5000}).catch(async error => {
            console.log('Back interrompido', await page.evaluate(() => ({
                events: window.popCount, index: history.state?.idx, status: document.querySelector('nav [role=status]')?.textContent,
            })));
            throw error;
        });
        assert.equal(page.url(), before);
        assert.equal(await page.getByRole('alertdialog').count(), 0);
    };
    const page = await session();
    const engines = [];
    page.on('request', request => {
        const match = new URL(request.url()).pathname.match(/^\/code-engines\/(upload|palco)\/editor\.js$/);
        if (match) engines.push(match[1]);
    });
    await page.goto(base + '/code/' + folder);
    await page.evaluate(() => { window.pilotDocument = document; });
    for (const mode of ['upload', 'palco']) {
        await page.getByRole('heading', {name: 'Oficina local'}).waitFor();
        assert.deepEqual(engines, mode === 'upload' ? [] : ['upload']);
        await page.getByRole('button', {name: 'Novo Projeto'}).click();
        const dialog = page.getByRole('dialog');
        await dialog.getByRole('textbox').fill('Teste ' + mode);
        await dialog.getByRole('combobox').selectOption(mode);
        if (mode === 'upload') {
            await page.route(api + '/user/code/project', route => route.fulfill({
                status: 503, headers: {'Access-Control-Allow-Origin': base}, json: {error: 'codeStorageUnavailable'},
            }), {times: 1});
            await dialog.getByRole('button', {name: 'Criar Projeto'}).click();
            await dialog.getByRole('alert').filter({hasText: /sem armazenamento/}).waitFor();
            assert.equal(await dialog.getByRole('textbox').inputValue(), 'Teste upload');
            assert.equal(await dialog.getByRole('combobox').inputValue(), 'upload');
            assert.deepEqual(await db.query('SELECT id FROM code_project'), []);
        }
        await dialog.getByRole('button', {name: 'Criar Projeto'}).click();
        await ready(page);
        assert.deepEqual(engines, mode === 'upload' ? ['upload'] : ['upload', 'palco']);
        urls.push(page.url());
        if (mode === 'upload') {
            await page.evaluate(() => window.testBoardBusy(true));
            await page.getByText(/Operação com a placa em andamento/).waitFor();
            assert.ok(await page.getByRole('button', {name: 'Salvar projeto'}).isDisabled());
            await backWhileBusy(page);
            await page.evaluate(() => window.testBoardBusy(false));
            await ready(page);
        }
        const index = await page.evaluate(() => history.state?.idx);
        assert.ok(Number.isInteger(index));
        await edit(page, mode);
        assert.equal(await page.evaluate(() => history.state?.idx), index);
        await dirty(page);
        assert.equal(await guarded(page), true);
        if (interruptPut) {
            const dialog = page.waitForEvent('dialog');
            const reload = page.reload().catch(() => null);
            const prompt = await dialog;
            assert.equal(prompt.type(), 'beforeunload');
            await prompt.dismiss();
            await reload;
            assert.equal(await page.evaluate(() => document === window.pilotDocument), true);
            await dirty(page);
            await save(page);
            await page.getByText(/Não foi possível confirmar/).waitFor();
            const [row] = await db.query('SELECT metadata FROM code_project');
            assert.equal(row.metadata.sb3Revision, 0);
        }
        if (mode === 'upload') {
            const confirmation = page.getByRole('alertdialog');
            await page.evaluate(() => history.back());
            await confirmation.getByRole('button', {name: 'Salvar e sair'}).click();
            await confirmation.getByRole('alert').filter({hasText: /Não foi possível confirmar/}).waitFor();
            const puts = files.filter(method => method === 'PUT').length;
            await confirmation.getByRole('button', {name: 'Salvar e sair'}).click();
            await page.getByRole('heading', {name: 'Oficina local'}).waitFor();
            assert.equal(files.filter(method => method === 'PUT').length, puts, 'Repetiu o envio após perda de resposta');
        } else {
            let release;
            holdPut = new Promise(resolve => { release = resolve; });
            const started = page.waitForRequest(req => req.method() === 'PUT');
            await save(page);
            await started;
            try { await backWhileBusy(page); } finally { release(); holdPut = null; }
            await page.getByText('Revisão 1 salva', {exact: true}).waitFor();
            assert.equal(await guarded(page), false);
            await page.getByRole('link', {name: 'Voltar à pasta'}).click();
        }
        assert.equal(await page.evaluate(() => document === window.pilotDocument), true);
        console.log(mode, 'criado, editado e salvo sem recarregar o hub');
    }
    await page.close();
    for (const [i, url] of urls.entries()) {
        const next = await session();
        const download = next.waitForResponse(res => new URL(res.url()).origin === storage && res.request().method() === 'GET');
        await next.goto(url);
        const zip = await JSZip.loadAsync(await (await download).body(), {checkCRC32: true});
        const project = JSON.parse(await zip.file('project.json').async('string'));
        for (const target of project.targets) {
            for (const asset of [...target.costumes, ...target.sounds]) assert.ok(zip.file(asset.md5ext));
        }
        await ready(next);
        if (i === 0) {
            await next.locator('.CodeMirror-lines').waitFor();
            assert.equal(await next.evaluate(() => document.querySelector('.CodeMirror').CodeMirror.getValue()), marker);
            const stale = await session();
            await stale.goto(url);
            await ready(stale);
            await stale.locator('.CodeMirror-lines').click();
            await stale.keyboard.insertText('revisão de outra aba');
            await dirty(stale);
            await save(next);
            await next.getByText('Revisão 2 salva', {exact: true}).waitFor();
            await save(stale);
            await stale.getByText(/Outra revisão já foi salva/).waitFor();
            assert.ok(await stale.getByRole('button', {name: 'Exportar .sb3'}).isEnabled());
            assert.equal(await guarded(stale), true);
            await stale.close();
            const recovered = '# rascunho da conta inicial';
            await next.locator('.CodeMirror-lines').click();
            await next.keyboard.press('Control+a');
            await next.keyboard.insertText(recovered);
            await dirty(next);
            assert.equal(await next.getByText('Revisão 2 salva', {exact: true}).count(), 0);
            const changeAccount = who => next.evaluate(value => {
                localStorage.setItem('access_token', value);
                window.dispatchEvent(new StorageEvent('storage', {key: 'access_token'}));
            }, token(who));
            await changeAccount(other);
            await next.getByRole('alert').filter({hasText: /permissão/}).waitFor();
            assert.equal(await next.locator('.CodeMirror, .blocklySvg').count(), 0);
            assert.equal(await next.evaluate(() => Boolean(window.vm)), false);
            await changeAccount(owner);
            await next.getByText('Rascunho recuperado nesta aba.').waitFor();
            await dirty(next);
            assert.equal(await next.evaluate(() => document.querySelector('.CodeMirror').CodeMirror.getValue()), recovered);
            await next.keyboard.press('Control+s');
            await next.getByText('Revisão 3 salva', {exact: true}).waitFor();
            assert.equal(await guarded(next), false);
            assert.equal(await next.evaluate(async () => (await indexedDB.databases())
                .some(db => db.name === 'TW_RestorePoints')), false);
            console.log('Troca de conta, autorização e recuperação do rascunho conferidas.');
        } else {
            const x = await next.evaluate(() => window.vm.editingTarget.x);
            await next.locator('img[class*="green-flag_green-flag"]').first().click();
            await next.waitForFunction(start => window.vm.editingTarget.x === start + 37, x);
        }
        await next.close();
    }
    // New installations without a bucket and older APIs should still create
    // private drafts. The latter reject the top-level mode before inserting.
    const bucket = process.env.AWS_CODE_S3_BUCKET;
    const drafts = await session();
    const endpoint = api + '/user/code/project';
    const headers = {'Access-Control-Allow-Origin': base};
    const oldRecords = new Set();
    let old = false;
    let attempts = 0;
    await drafts.route(endpoint, async route => {
        attempts++;
        if (!old) return route.continue();
        const body = route.request().postDataJSON();
        if ('engineMode' in body) return route.fulfill({status: 400, headers, json: {
            validation: {body: {keys: ['engineMode'], message: '"engineMode" is not allowed'}},
        }});
        assert.equal(body.private, true);
        assert.equal(body.folder_id, folder);
        assert.deepEqual(body.metadata, {engineMode: body.name, sb3Revision: 0, sb3Key: null});
        const [project] = await db.query(
            "INSERT INTO code_project (name, folder_id, privacy_mode, source_code, metadata) VALUES ($1,$2,'private','{}',$3) RETURNING *",
            [body.name, folder, JSON.stringify(body.metadata)]);
        oldRecords.add(project.id);
        return route.fulfill({headers, json: project});
    });
    await drafts.route(endpoint + '/*', async route => {
        const id = new URL(route.request().url()).pathname.split('/').pop();
        if (!old || !oldRecords.has(id)) return route.continue();
        const result = await route.fetch();
        const record = await result.json();
        delete record.metadata.sb3CanWrite;
        return route.fulfill({response: result, json: record});
    });
    try {
        await drafts.goto(base + '/code/' + folder);
        for (const legacyApi of [false, true]) {
            old = legacyApi;
            if (old) process.env.AWS_CODE_S3_BUCKET = bucket;
            else delete process.env.AWS_CODE_S3_BUCKET;
            for (const mode of ['upload', 'palco']) {
                await drafts.getByRole('button', {name: 'Novo Projeto'}).click();
                const dialog = drafts.getByRole('dialog');
                await dialog.getByRole('textbox').fill(mode);
                await dialog.getByRole('combobox').selectOption(mode);
                attempts = 0;
                const model = drafts.waitForResponse(base + '/code-engines/' + mode + '/exemplo.sb3');
                await dialog.getByRole('button', {name: 'Criar Projeto'}).evaluate(button => {
                    button.click();
                    button.click();
                });
                assert.equal((await model).status(), 200);
                await ready(drafts);
                assert.equal(attempts, old ? 2 : 1);
                await drafts.getByText(/Salvamento no hub indisponível/).waitFor();
                assert.equal(await drafts.getByRole('button', {name: 'Salvar projeto'}).count(), 0);
                const [file] = await Promise.all([drafts.waitForEvent('download'),
                    drafts.getByRole('button', {name: 'Exportar .sb3'}).click()]);
                const zip = await JSZip.loadAsync(await require('node:fs/promises').readFile(await file.path()), {checkCRC32: true});
                assert.ok(zip.file('project.json'));
                await drafts.getByRole('link', {name: 'Voltar à pasta'}).click();
            }
        }
        assert.equal((await db.query('SELECT id FROM code_project')).length, 6);
        old = false;
        await drafts.goto(base + '/code/' + folder + '/' + [...oldRecords][0]);
        await ready(drafts);
        await save(drafts);
        await drafts.getByText('Revisão 1 salva', {exact: true}).waitFor();
        console.log('Upload e Palco sem bucket e com API anterior simulada. Exportação, clique duplo e primeiro salvamento após atualização OK.');
    } finally {
        process.env.AWS_CODE_S3_BUCKET = bucket;
        await drafts.close();
    }
    assert.deepEqual(errors, []);
    assert.equal(loseConfirmation, 0);
    assert.ok(files.filter(method => method === 'GET').length >= 3);
    console.log('Novas sessões OK. Texto Upload, execução de 37 passos, PUT interrompido, perda da resposta e conflito de duas abas.');
}

(async () => {
    const vite = await import('vite');
    const server = await vite.preview({root, configFile: false, envFile: false,
        build: {outDir: '.code-poc/engine-dist'}, preview: {host: '127.0.0.1', port: 4192, strictPort: true}});
    try {
        const browser = await chromium.launch({channel: 'chrome', headless: true,
            args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']});
        try { await withApi(ctx => run(browser, ctx)); }
        finally { await browser.close(); }
    } finally { server.httpServer.close(); }
})().catch(error => {
    console.error(error.message.split('?')[0], error.stack?.split('\n').filter(line => line.includes('verify-storage.cjs')));
    process.exitCode = 1;
});
