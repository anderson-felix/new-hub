const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const modes = ['upload', 'palco'];
const dev = process.argv.includes('--dev');
const work = path.join(__dirname, '.work');
const destination = path.resolve(__dirname, '../public/code-engines');

function copyMergeNoOverwrite(srcDir, destDir) {
    fs.mkdirSync(destDir, {recursive: true});
    for (const entry of fs.readdirSync(srcDir, {withFileTypes: true})) {
        const srcPath = path.join(srcDir, entry.name);
        const destPath = path.join(destDir, entry.name);
        if (entry.isDirectory()) {
            copyMergeNoOverwrite(srcPath, destPath);
        } else if (entry.isSymbolicLink()) {
            fs.symlinkSync(fs.readlinkSync(srcPath), destPath);
        } else {
            fs.copyFileSync(srcPath, destPath, fs.constants.COPYFILE_EXCL);
        }
    }
}

async function compile(mode) {
    process.chdir(__dirname);
    const webpack = require('webpack');
    const configure = require('./webpack.config.cjs');
    fs.mkdirSync(work, {recursive: true});
    const temp = fs.mkdtempSync(path.join(work, mode + '-'));
    try {
        // Reconstruct the original relative imports. Conflicting files must live in the two variants.
        const context = path.join(temp, 'source');
        const output = path.join(temp, 'output');
        // for (const source of ['shared', mode]) {
        //     fs.cpSync(path.join(__dirname, source), context, {recursive: true, force: false, errorOnExist: true});
        // }
        for (const source of ['shared', mode]) {
            copyMergeNoOverwrite(path.join(__dirname, source), context);
        }
        await new Promise((resolve, reject) => {
            webpack(configure(mode, context, output, dev), (error, stats) => {
                if (error) return reject(error);
                console.log(mode, stats.toString({all: false, errors: true, warnings: true, timings: true}));
                if (stats.hasErrors()) return reject(new Error('Falha ao compilar ' + mode));
                resolve();
            });
        });
        const target = path.join(destination, mode);
        fs.mkdirSync(destination, {recursive: true});
        if (fs.existsSync(target)) {
            if (!fs.existsSync(path.join(target, '.generated'))) throw new Error('Diretório sem marcador de build: ' + target);
            fs.rmSync(target, {recursive: true, force: true});
        }
        fs.writeFileSync(path.join(output, '.generated'), mode);
        fs.renameSync(output, target);
    } finally {
        fs.rmSync(temp, {recursive: true, force: true});
    }
}

const selected = process.argv[2];
if (modes.includes(selected)) {
    compile(selected).catch(error => { console.error(error); process.exitCode = 1; });
} else {
    require('./install.cjs');
    // A separate process per mode releases Webpack's module graph before the next build.
    for (const mode of modes) {
        execFileSync(process.execPath, [__filename, mode, ...(dev ? ['--dev'] : [])], {
            cwd: __dirname, windowsHide: true, stdio: 'inherit'
        });
    }
    for (const file of ['LICENSE', 'TRADEMARK', 'NOTICE.md']) {
        fs.copyFileSync(path.join(__dirname, file), path.join(destination, file));
    }
}
