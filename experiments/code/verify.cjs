const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require('../../code-engines/node_modules/playwright-core');
const JSZip = require('../../code-engines/node_modules/jszip');
const artifacts = path.resolve(__dirname, '../../.code-poc/results');
const base = process.argv[2] || 'http://127.0.0.1:4187';
const marker = '# ensaio local Code SB3';

async function inspectArchive(file) {
    const zip = await JSZip.loadAsync(await fs.readFile(file), {checkCRC32: true});
    const project = JSON.parse(await zip.file('project.json').async('string'));
    for (const target of project.targets) {
        for (const asset of [...target.costumes, ...target.sounds]) {
            assert.ok(zip.file(asset.md5ext), 'Asset ausente: ' + asset.md5ext);
        }
    }
    return project;
}

// A separate observation: do these two particular archives survive a save by
// the other GUI? Keep the originals to distinguish this from project conversion.
async function crossMode(browser) {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}, locale: 'pt-BR'});
    try {
        for (const [source, destination] of [['upload', 'palco'], ['palco', 'upload']]) {
            await page.goto(base + '/experimentos/code/' + destination);
            await page.getByText('Projeto aberto', {exact: true}).waitFor();
            await page.evaluate(() => { window.previousStore = window.ReduxStore; });
            await page.locator('input[type=file][accept=".sb3"]').setInputFiles(path.join(artifacts, source + '.sb3'));
            await page.waitForFunction(() => window.ReduxStore && window.ReduxStore !== window.previousStore &&
                ['ERROR', 'SHOWING_WITH_ID'].includes(window.ReduxStore.getState().scratchGui.projectState.loadingState));
            const state = await page.evaluate(() => {
                const {loadingState, error} = window.ReduxStore.getState().scratchGui.projectState;
                return {loadingState, error: String(error)};
            });
            if (state.loadingState === 'ERROR') {
                assert.equal(source, 'upload');
                assert.match(state.error, /Unknown extension: uploadControl/);
                await page.getByRole('status').filter({hasText: 'uploadControl'}).waitFor();
                console.log('Abertura cruzada', source, 'via', destination, state.error);
                continue;
            }
            const [download] = await Promise.all([page.waitForEvent('download'),
                page.getByRole('button', {name: 'Exportar .sb3', exact: true}).click()]);
            const file = path.join(artifacts, source + '-via-' + destination + '.sb3');
            await download.saveAs(file);
            const project = await inspectArchive(file);
            const markerKept = project.targets.some(t => Object.values(t.comments).some(c => c.text.includes(marker)));
            const motionKept = project.targets.some(t => Object.values(t.blocks).some(b => b.opcode === 'motion_movesteps'));
            assert.ok(source === 'upload' ? markerKept : motionKept);
            console.log('Reexportação', source, 'via', destination, {textoUpload: markerKept, movimentoPalco: motionKept});
        }
    } finally { await page.close(); }
}

async function check(page) {
    page.setDefaultTimeout(20000);
    const ready = async mode => {
        await page.waitForURL(base + '/experimentos/code/' + mode);
        await page.getByText('Projeto aberto', {exact: true}).waitFor();
    };
    const button = name => page.getByRole('button', {name, exact: true});
    const download = async mode => {
        const [file] = await Promise.all([page.waitForEvent('download'), button('Exportar .sb3').click()]);
        const dest = path.join(artifacts, mode + '.sb3');
        await file.saveAs(dest);
        return dest;
    };
    const errors = [];
    const assets = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
        if (response.url().startsWith(base + '/code-engines/') && response.status() >= 400) {
            assets.push(new URL(response.url()).pathname);
        }
    });
    await page.goto(base + '/experimentos/code');
    await page.evaluate(() => {
        window.pocDocument = document;
        window.pocInitialGlobals = ['vm', 'ReduxStore', 'ScratchBlocks', 'Recolor', 'onbeforeunload']
            .map(key => [key, window[key]]);
        window.pocHostTheme = [document.documentElement.style.cssText,
            document.querySelector('meta[name="theme-color"]')?.content];
    });
    const cdp = await page.context().newCDPSession(page);
    async function listenerCounts() {
        const counts = {};
        for (const name of ['window', 'document']) {
            const {result} = await cdp.send('Runtime.evaluate', {expression: name});
            const {listeners} = await cdp.send('DOMDebugger.getEventListeners', {objectId: result.objectId});
            counts[name] = listeners.length;
            await cdp.send('Runtime.releaseObject', {objectId: result.objectId});
        }
        return counts;
    }
    const initialListeners = await listenerCounts();
    const sample = mode => path.resolve(__dirname, '../../public/code-engines', mode, 'exemplo.sb3');
    const input = page.locator('input[type=file][accept=".sb3"]');
    await page.getByRole('link', {name: 'Abrir Upload'}).click();
    await ready('upload');
    await page.getByTitle('Escolher qual placa usar').click();
    await page.locator('[data-board-id="esp32"]').click();
    await page.locator('li').getByText('Código', {exact: true}).last().click();
    const confirm = page.locator('button').filter({hasText: /continuar|continue/i});
    if (await confirm.count()) await confirm.last().click();
    await button('Python').click();
    await page.locator('.CodeMirror-lines').click();
    await page.keyboard.press('Control+a');
    await page.keyboard.insertText(marker);
    await page.waitForFunction(text => window.ReduxStore.getState().scratchGui.manualCode.micropython === text, marker);
    await page.getByText('Alterações não salvas', {exact: true}).waitFor();
    await input.setInputFiles(sample('upload'));
    const replacing = page.getByRole('alertdialog');
    await replacing.getByRole('button', {name: 'Descartar e abrir'}).waitFor();
    await replacing.getByRole('button', {name: 'Continuar editando'}).click();
    await replacing.waitFor({state: 'detached'});
    assert.equal(await page.evaluate(() => document.querySelector('.CodeMirror').CodeMirror.getValue()), marker);
    const upload = await download('upload');
    const archive = await inspectArchive(upload);
    assert.ok(archive.targets.some(target => Object.values(target.comments).some(c => c.text.includes(marker))));
    await page.evaluate(() => { window.pocUploadVm = window.ReduxStore.getState().scratchGui.vm; });
    await button('Ir para Palco').click();
    await ready('palco');
    assert.equal(await page.evaluate(() => window.pocUploadVm.runtime.frameLoop.running), false);
    console.log('Upload editado e exportado; Palco montado em seguida.');

    // Use the actual rendered Blockly workspace. Its change events update the VM.
    await page.waitForFunction(() => window.ScratchBlocks?.getMainWorkspace()?.getCanvas()?.isConnected);
    await page.evaluate(() => {
        const ws = window.ScratchBlocks.getMainWorkspace();
        const flag = ws.newBlock('event_whenflagclicked');
        const move = ws.newBlock('motion_movesteps');
        const steps = ws.newBlock('math_number');
        steps.setShadow(true);
        for (const b of [flag, move, steps]) { b.initSvg(); b.render(); }
        steps.setFieldValue('37', 'NUM');
        move.getInput('STEPS').connection.connect(steps.outputConnection);
        flag.nextConnection.connect(move.previousConnection);
        flag.moveBy(70, 70);
    });
    await page.waitForFunction(() => Object.values(window.ReduxStore.getState().scratchGui.vm.editingTarget.blocks._blocks)
        .some(block => block.opcode === 'motion_movesteps' && block.parent));
    const spriteX = () => page.evaluate(() => window.ReduxStore.getState().scratchGui.vm.editingTarget.x);
    const x = await spriteX();
    await page.locator('img[class*="green-flag_green-flag"]').first().click();
    await page.waitForFunction(expected => window.ReduxStore.getState().scratchGui.vm.editingTarget.x === expected, x + 37);
    const stage = await download('palco');
    const stageProject = await inspectArchive(stage);
    assert.ok(stageProject.targets.some(target => Object.values(target.blocks).some(b => b.opcode === 'motion_movesteps')));
    await page.evaluate(() => { window.pocStageVm = window.ReduxStore.getState().scratchGui.vm; });
    await button('Ir para Upload').click();
    await ready('upload');
    assert.equal(await page.evaluate(() => window.pocStageVm.runtime.frameLoop.running), false);
    await input.setInputFiles(sample('upload'));
    await page.waitForFunction(() => window.ReduxStore?.getState().scratchGui.projectState.loadingState === 'SHOWING_WITH_ID'
        && window.ReduxStore.getState().scratchGui.editorMode === 'block');
    await input.setInputFiles(upload);
    await page.waitForFunction(text => document.querySelector('.CodeMirror')?.CodeMirror?.getValue() === text, marker);
    assert.deepEqual(await page.evaluate(() => {
        const {selectedBoard, editorMode, esp32Language} = window.ReduxStore.getState().scratchGui;
        return [selectedBoard, editorMode, esp32Language];
    }), ['esp32', 'text', 'micropython']);
    await button('Voltar à pasta').click();
    await page.getByRole('link', {name: 'Abrir Palco'}).click();
    await ready('palco');
    await input.setInputFiles(sample('palco'));
    await page.waitForFunction(() => window.ReduxStore?.getState().scratchGui.projectState.loadingState === 'SHOWING_WITH_ID'
        && !Object.values(window.ReduxStore.getState().scratchGui.vm.editingTarget.blocks._blocks)
            .some(b => b.opcode === 'motion_movesteps'));
    await input.setInputFiles(stage);
    await ready('palco');
    await page.waitForFunction(() => window.ScratchBlocks?.getMainWorkspace()?.getAllBlocks(false)
        .some(b => b.type === 'motion_movesteps'));
    const before = await spriteX();
    await page.locator('img[class*="green-flag_green-flag"]').first().click();
    await page.waitForFunction(expected => window.ReduxStore.getState().scratchGui.vm.editingTarget.x === expected, before + 37);
    await button('Voltar à pasta').click();
    await page.getByRole('heading', {name: 'Projetos locais do Code'}).waitFor();
    assert.equal(await page.evaluate(() => window.pocDocument === document), true);
    assert.equal(await page.locator('canvas, .blocklySvg').count(), 0);
    assert.equal(await page.locator('[data-code-engine]:not([media="not all"])').count(), 0);
    assert.equal(await page.evaluate(() => window.pocInitialGlobals.every(([key, value]) => window[key] === value)), true);
    assert.deepEqual(await page.evaluate(() => [document.documentElement.style.cssText,
        document.querySelector('meta[name="theme-color"]')?.content]), await page.evaluate(() => window.pocHostTheme));
    console.log('Listeners', {antes: initialListeners, depois: await listenerCounts()});
    await page.getByRole('link', {name: 'Dashboard'}).click();
    await page.waitForURL(url => !url.pathname.startsWith('/experimentos/'));
    assert.equal(await page.evaluate(() => window.pocDocument === document), true);
    console.log('Saída para host:', new URL(page.url()).pathname);
    assert.deepEqual(assets, []);
    assert.deepEqual(errors, []);
    console.log('SB3 reabertos; placa, linguagem, texto, bloco e movimento conferidos. Mesmo documento, sem canvas/workspace ao sair.');
}

(async () => {
    await fs.mkdir(artifacts, {recursive: true});
    const browser = await chromium.launch({channel: 'chrome', headless: true,
        args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']});
    try {
        console.log('Chrome', browser.version());
        const page = await browser.newPage({viewport: {width: 1440, height: 900}, locale: 'pt-BR'});
        try { await check(page); }
        catch (error) {
            console.error('Tela:', (await page.locator('body').innerText()).slice(0,950));
            throw error;
        }
        await crossMode(browser);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
