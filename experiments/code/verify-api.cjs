const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const withApi = require('./local-api.cjs');

// Supply a VM-exported project as the first argument. No remote accounts or credentials.
async function exercise({ api, storage, folder, owner, other, token, db }, bytes) {
  const project = api + '/user/code/project';
  assert.equal((await fetch(project + '/' + owner)).status, 401);
  async function request(resource, body, status = 200, user = owner, method = body ? 'POST' : 'GET') {
    const response = await fetch(project + resource, {
      method, headers: { Authorization: 'Bearer ' + token(user), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, status, method + ' ' + resource + ' HTTP ' + response.status + ', expected ' + status);
    const text = await response.text();
    return text && JSON.parse(text);
  }
  const params = { name: 'Piloto', folder_id: folder, engineMode: 'upload' };
  const bucket = process.env.AWS_CODE_S3_BUCKET;
  delete process.env.AWS_CODE_S3_BUCKET;
  try {
    for (const engineMode of ['upload', 'palco']) {
      const draft = await request('', { ...params, engineMode, private: false });
      assert.equal(draft.privacy_mode, 'private');
      assert.deepEqual(draft.metadata, { engineMode, sb3Revision: 0, sb3Key: null });
      const draftUrl = '/' + draft.id;
      const read = await request(draftUrl);
      assert.equal(read.metadata.sb3StorageAvailable, false);
      assert.equal(read.metadata.sb3CanWrite, true);
      await request(draftUrl, undefined, 403, other);
      await request(draftUrl + '/sb3/upload', { revision: 0 }, 503);
      assert.deepEqual((await request(draftUrl)).metadata, read.metadata);
    }
  } finally { process.env.AWS_CODE_S3_BUCKET = bucket; }
  await request('', { ...params, metadata: { sb3Key: 'arbitrary' } }, 400);
  await request('', { ...params, metadata: { sb3StorageAvailable: true } }, 400);
  const { id, privacy_mode } = await request('', params);
  assert.equal(privacy_mode, 'private');
  const route = '/' + id;
  const prepare = route + '/sb3/upload';
  const confirm = route + '/sb3/confirm';
  const patch = (body, status) => request(route, body, status, owner, 'PATCH');
  const get = async () => (await request(route)).metadata;
  assert.deepEqual(await get(), { engineMode: 'upload', sb3Revision: 0, sb3Key: null, sb3CanWrite: true });
  await request(route, undefined, 403, other);
  await request(prepare, { revision: 0 }, 403, other);
  await request('/share', { code_project_id: id, hub_user_id: owner }, 403, other);
  await patch({ metadata: { sb3Revision: 10 } }, 400);
  await patch({ metadata: { settings: {} } }, 403);
  const put = async (upload, data) => {
    const url = new URL(upload.url);
    assert.equal(url.origin, storage);
    assert.equal(url.searchParams.get('X-Amz-Expires'), '600');
    const res = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/x.scratch.sb3' }, body: data });
    assert.equal(res.status, 200);
  };
  const paramsFor = (upload, revision = 0) => ({ uploadId: upload.uploadId, size: bytes.length, revision });
  const u = await request(prepare, { revision: 0 });
  await request(confirm, paramsFor(u), 403, other);
  await request(confirm, paramsFor(u), 422);
  await put(u, Buffer.alloc(bytes.length));
  await request(confirm, paramsFor(u), 400);
  await put(u, bytes);
  await request(confirm, { ...paramsFor(u), size: bytes.length - 1 }, 422);
  assert.equal((await get()).sb3Revision, 0);
  for (let attempt = 0; attempt < 2; attempt++) assert.deepEqual(await request(confirm, paramsFor(u)), { revision: 1 });
  await put(u, Buffer.alloc(bytes.length));
  const first = await get();
  assert.equal(new URL(first.sb3Url).origin, storage);
  const read = await fetch(first.sb3Url);
  assert.equal(read.status, 200);
  assert.ok(Buffer.from(await read.arrayBuffer()).equals(bytes), 'Presigned PUT modified committed bytes');
  await patch({ name: 'Renomeado' }, 200);
  assert.equal((await get()).sb3Revision, 1);
  await request(route, undefined, 403, other);
  await db.query('INSERT INTO hub_user(id) VALUES ($1)', [other]);
  await request('/share', { code_project_id: id, hub_user_id: other });
  assert.equal((await request(route, undefined, 200, other)).metadata.sb3CanWrite, false);
  await request(prepare, { revision: 1 }, 403, other);
  await request(prepare, { revision: 0 }, 409);
  const uploads = await Promise.all([1, 2].map(() => request(prepare, { revision: 1 })));
  await Promise.all(uploads.map(upload => put(upload, bytes)));
  await db.query("ALTER TABLE code_project ADD CONSTRAINT reject_commit CHECK ((metadata->>'sb3Revision')::int <= 1)");
  await request(confirm, paramsFor(uploads[0], 1), 503);
  assert.equal((await get()).sb3Key, first.sb3Key);
  await db.query('ALTER TABLE code_project DROP CONSTRAINT reject_commit');
  const statuses = await Promise.all(uploads.map(async upload => (await fetch(project + confirm, {
    method: 'POST', headers: { Authorization: 'Bearer ' + token(owner), 'Content-Type': 'application/json' },
    body: JSON.stringify(paramsFor(upload, 1)),
  })).status));
  assert.deepEqual(statuses.sort(), [200, 409]);
  const [{ metadata }] = await db.query('SELECT metadata FROM code_project WHERE id=$1', [id]);
  assert.equal(metadata.sb3Revision, 2);
  assert.notEqual(metadata.sb3Key, first.sb3Key);
  assert.equal(metadata.sb3Url, undefined);
  assert.equal(metadata.sb3CanWrite, undefined);
  const legacy = await request('', { name: 'Anterior', folder_id: folder });
  await request('/' + legacy.id + '/sb3/upload', { revision: 0 }, 403);
  console.log('API OK: acesso, assinatura, validação, confirmação repetida, isolamento do PUT, PATCH, legado, falha no banco e corrida de revisões.');
}

if (require.main === module) {
  const bytes = fs.readFileSync(process.argv[2] || path.resolve(__dirname, '../../.code-poc/results/upload.sb3'));
  withApi(ctx => exercise(ctx, bytes)).catch(err => { console.error(err.message); process.exitCode = 1; });
}
module.exports = exercise;
