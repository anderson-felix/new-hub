const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');

const hash = createHash('sha256');
for (const file of ['package.json', 'package-lock.json']) hash.update(fs.readFileSync(path.join(__dirname, file)));
const expected = hash.digest('hex');
const stamp = path.join(__dirname, 'node_modules/.hub-lock');

if (!fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== expected) {
    if (!process.env.npm_execpath) throw new Error('Execute npm run engines:install na raiz do new-hub.');
    // npm 11 exports the host's allowScripts list as a CLI-only option. The nested install runs no scripts.
    const env = {...process.env};
    delete env.npm_config_allow_scripts;
    execFileSync(process.execPath, [process.env.npm_execpath, 'ci', '--include=dev', '--legacy-peer-deps',
        '--ignore-scripts', '--no-audit', '--no-fund', '--prefer-offline'], {
        cwd: __dirname, windowsHide: true, stdio: 'inherit', env
    });
    fs.writeFileSync(stamp, expected);
}
