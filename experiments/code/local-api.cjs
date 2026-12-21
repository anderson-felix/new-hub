// Windows integration fixture. Always initialize a new local cluster. Never load the project's .env.
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { once } = require('node:events');
const root = path.resolve(__dirname, '../../../hub-api');
const fromApi = require('node:module').createRequire(path.join(root, 'package.json'));
const tools = path.join(root, 'tmp/sb3-tools/node_modules');
const S3rver = require(path.join(tools, 's3rver'));
const host = '127.0.0.1';
const api = 'http://127.0.0.1:4414';
const storage = 'http://127.0.0.1:4415';

async function schema(db, owner, folder) {
  const user = db.getMetadata('hub_user');
  const fields = user.columns.filter(c => c.databaseName !== 'id').map(c => '"' + c.databaseName + '" text');
  await db.query('CREATE TABLE hub_user(id uuid PRIMARY KEY, ' + fields.join(', ') + ')');
  await db.query('CREATE TABLE hub_group(id uuid PRIMARY KEY)');
  await db.query('CREATE FUNCTION uuid_generate_v4() RETURNS uuid LANGUAGE SQL AS $$ SELECT gen_random_uuid() $$');
  const runner = db.createQueryRunner();
  try {
    for (const name of ['1635442317022-CreateCodeProjectFolderTable', '1635442317023-CreateCodeProjectTable',
      '1635442317024-CreateCodeProjectShareLinkTable', '1635442317039-ChangeCodeProjectShareLinkTable', '1635442317066-AddColumnsInCodeProjectTable']) {
      const [Migration] = Object.values(fromApi('./src/shared/infra/typeorm/migrations/' + name));
      await new Migration().up(runner);
    }
  } finally { await runner.release(); }
  await db.query('INSERT INTO hub_user(id, name) VALUES ($1, $2)', [owner, 'Pessoa de teste']);
  await db.query('INSERT INTO code_project_folder(id, hub_user_id, name) VALUES ($1,$2,$3)', [folder, owner, 'Oficina local']);
}

module.exports = async function withApi(test) {
  process.chdir(root);
  const tmp = fs.mkdtempSync(path.join(root, 'tmp/sb3-run-'));
  const pg = (exe, args) => execFileSync(path.join(tools, '@embedded-postgres/windows-x64/native/bin', exe + '.exe'), args,
    { windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'ignore', 'inherit'] });
  Object.assign(process.env, {
    DOTENV_CONFIG_PATH: path.join(tmp, 'no-env'), NODE_ENV: 'test', APP_SECRET: randomUUID(),
    DB_HOST: host, DB_PORT: '55414', DB_USER: 'postgres', DB_NAME: 'postgres', DB_PASS: randomUUID(),
    AWS_REGION: 'us-east-1', AWS_CODE_S3_BUCKET: 'hub-pilot', AWS_EC2_METADATA_DISABLED: 'true',
    AWS_ACCESS_KEY_ID: 'S3RVER', AWS_SECRET_ACCESS_KEY: 'S3RVER', AWS_SESSION_TOKEN: '',
  });
  const dataDir = path.join(tmp, 'pg');
  const password = path.join(tmp, 'pw');
  let started = false, db, s3, server;
  try {
    fs.writeFileSync(password, process.env.DB_PASS);
    pg('initdb', ['-D', dataDir, '-U', 'postgres', '-E', 'UTF8', '--locale=C', '-A', 'scram-sha-256', '--pwfile=' + password]);
    pg('pg_ctl', ['-D', dataDir, '-l', path.join(tmp, 'pg.log'), '-o', '-h ' + host + ' -p 55414', '-w', 'start']);
    started = true;
    s3 = new S3rver({ address: host, port: 4415, silent: true, directory: path.join(tmp, 'objects'),
      configureBuckets: [{ name: 'hub-pilot', configs: [Buffer.from(
        '<CORSConfiguration><CORSRule><AllowedOrigin>http://127.0.0.1:4192</AllowedOrigin><AllowedMethod>GET</AllowedMethod>' +
        '<AllowedMethod>PUT</AllowedMethod><AllowedHeader>Content-Type</AllowedHeader></CORSRule></CORSConfiguration>')] }],
    });
    await s3.run();
    fromApi('ts-node/register/transpile-only');
    fromApi('tsconfig-paths/register');
    fromApi('reflect-metadata');
    fromApi('express-async-errors');
    fromApi('aws-sdk').config.update({ s3: { endpoint: storage, s3ForcePathStyle: true } });
    const { Container } = fromApi('typedi');
    const express = fromApi('express');
    const owner = randomUUID(), other = randomUUID(), folder = randomUUID();
    // The TypeORM glob lookup did not resolve hub_user in this Windows fixture.
    const { DataSource } = fromApi('typeorm');
    db = new DataSource({ type: 'postgres', host, port: 55414, username: 'postgres', database: 'postgres',
      password: process.env.DB_PASS, installExtensions: false, entities: [] });
    const entry = fromApi.resolve('./src/shared/infra/typeorm');
    fromApi.cache[entry] = { loaded: true, exports: { AppDataSource: db } };
    db.options.entities.push(...fs.globSync('src/modules/**/infra/typeorm/entities/*.ts').flatMap(file =>
      Object.values(require(path.resolve(file))).filter(entity => typeof entity === 'function')));
    await db.initialize();
    await schema(db, owner, folder);
    for (const name of ['CodeProjectRepository', 'CodeProjectShareLinkRepository', 'CodeProjectFolderRepository']) {
      const Repository = fromApi('./src/modules/code/infra/typeorm/repositories/' + name).default;
      Container.set(name, new Repository());
    }
    const user = id => ({ id, name: 'Pessoa de teste', role: 'teacher', chosen_school_id: 'escola',
      schools: [{ hub_school_id: 'escola', display_name: 'Escola piloto' }] });
    Container.set('HubUserRepository', { checkIn: user, findById: user });
    Container.set('StorageProvider', {});
    const app = express();
    app.use(fromApi('cors')({ origin: 'http://127.0.0.1:4192' }));
    app.use(express.json());
    app.use(fromApi('./src/shared/infra/http/middlewares/getClientLanguage').getClientLanguage);
    app.get('/user/validate', fromApi('./src/modules/user/infra/http/middlewares/auth').default, (req, res) => res.json(req.user));
    app.get('/user/notification/list/escola', (_, res) => res.json({ stocks: [], notifications: { results: [] } }));
    app.get('/user/list_related', (_, res) => res.json([]));
    app.use('/user/code', fromApi('./src/modules/user/infra/http/routes/code.routes').default);
    app.use(fromApi('celebrate').errors());
    app.use(fromApi('./src/shared/infra/http/middlewares/appErrorHandler').appErrorHandler);
    server = app.listen(4414, host);
    await once(server, 'listening');
    const token = id => fromApi('jsonwebtoken').sign({}, process.env.APP_SECRET, { subject: id, expiresIn: '10m' });
    const fixture = { api, storage, folder, owner, other, token, db };
    await test(fixture);
  } finally {
    if (server) server.close();
    if (db?.isInitialized) await db.destroy();
    if (s3?.httpServer?.listening) await s3.close();
    if (started) pg('pg_ctl', ['-D', dataDir, '-m', 'fast', '-w', 'stop']);
    if (path.dirname(tmp) === path.join(root, 'tmp') && path.basename(tmp).startsWith('sb3-run-')) {
      fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
    }
  }
};
