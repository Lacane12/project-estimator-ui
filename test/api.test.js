import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiClient } from '../src/api.js';
const reply = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
test('подключение проверяет health, каталог и список смет', async () => {
  const calls = [];
  const client = new ApiClient('localhost:3000', async (url) => {
    calls.push(url);
    return reply(
      url.endsWith('/health')
        ? { status: 'ok' }
        : url.endsWith('/services')
          ? [{ id: 'seo-audit', name: 'Аудит', priceKopecks: 1500000 }]
          : [],
    );
  });
  assert.equal((await client.connect()).services.length, 1);
  assert.equal(calls.length, 3);
});
test('несовместимый сервер отклоняется', async () => {
  const client = new ApiClient('localhost:3000', async () => reply({}));
  await assert.rejects(client.connect(), /не соответствует/);
});
test('POST preview/create, GET detail/list, DELETE и кодирование id', async () => {
  const calls = [];
  const client = new ApiClient('localhost:3000', async (url, options) => {
    calls.push({ url, ...options });
    return options.method === 'DELETE'
      ? new Response(null, { status: 204 })
      : reply({ ok: true });
  });
  const payload = {
    projectName: 'Магазин',
    items: [{ serviceId: 'seo-audit', quantity: 1 }],
    discountPercent: 0,
  };
  await client.preview(payload);
  await client.create(payload);
  await client.list();
  await client.get('a/b');
  assert.equal(await client.delete('a/b'), null);
  assert.equal(calls[0].url, 'http://localhost:3000/api/estimates/preview');
  assert.equal(calls[1].method, 'POST');
  assert.equal(calls[1].headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(calls[1].body), payload);
  assert.equal(calls[3].url, 'http://localhost:3000/api/estimates/a%2Fb');
  assert.equal(calls[4].method, 'DELETE');
  assert.ok(calls.every((c) => c.credentials === 'omit'));
});
test('ошибка сервера показывается пользователю', async () => {
  const client = new ApiClient('localhost:3000', async () =>
    reply({ error: 'Смета не найдена' }, 404),
  );
  await assert.rejects(client.get('missing'), /Смета не найдена/);
});
test('не-JSON ответ и сетевые ошибки различаются', async () => {
  await assert.rejects(
    new ApiClient('localhost:3000', async () => new Response('<html>')).list(),
    /некорректный JSON/,
  );
  await assert.rejects(
    new ApiClient('localhost:3000', async () => {
      throw new TypeError('fetch failed');
    }).list(),
    /Нет связи/,
  );
});
test('таймаут прерывает зависший запрос', async () => {
  const client = new ApiClient(
    'localhost:3000',
    (_url, { signal }) =>
      new Promise((_resolve, reject) =>
        signal.addEventListener('abort', () =>
          reject(new DOMException('Aborted', 'AbortError')),
        ),
      ),
    5,
  );
  await assert.rejects(client.list(), /Сервер не ответил/);
});
