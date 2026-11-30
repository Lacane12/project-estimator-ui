import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeServerUrl,
  makePayload,
  loadServer,
  saveServer,
  SERVER_KEY,
  money,
} from '../src/model.js';

test('адрес сервера: схема, пробелы, слеш, https, IPv6', () => {
  for (const [input, expected] of [
    [' localhost:3000/ ', 'http://localhost:3000'],
    ['127.0.0.1:8080', 'http://127.0.0.1:8080'],
    ['https://api.example.org/', 'https://api.example.org'],
    ['http://[::1]:3000', 'http://[::1]:3000'],
  ])
    assert.equal(normalizeServerUrl(input), expected);
});
for (const input of [
  '',
  '   ',
  'ftp://example.org',
  'https://user:pass@example.org',
  'https://example.org/api',
  'https://example.org?q=1',
  'https://example.org/#token',
  'http://',
  'javascript:alert(1)',
])
  test(`отказ для адреса ${input}`, () =>
    assert.throws(() => normalizeServerUrl(input)));
test('localStorage: сохранение и восстановление', () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  assert.equal(loadServer(storage), '');
  saveServer(storage, 'localhost:3000/');
  assert.equal(values.get(SERVER_KEY), 'http://localhost:3000');
  assert.equal(loadServer(storage), 'http://localhost:3000');
  values.set(SERVER_KEY, 'ftp://invalid');
  assert.equal(loadServer(storage), '');
});
test('localStorage недоступен: чтение не ломает приложение', () => {
  assert.equal(
    loadServer({
      getItem() {
        throw new Error('blocked');
      },
    }),
    '',
  );
  assert.throws(() =>
    saveServer(
      {
        setItem() {
          throw new Error('blocked');
        },
      },
      'localhost:3000',
    ),
  );
});
test('payload: нулевые позиции исключены, цены не отправляются', () => {
  assert.deepEqual(
    makePayload(' Магазин ', '10', {
      'seo-audit': '1',
      'direct-setup': '2',
      'geo-audit': '0',
    }),
    {
      projectName: 'Магазин',
      discountPercent: 10,
      items: [
        { serviceId: 'seo-audit', quantity: 1 },
        { serviceId: 'direct-setup', quantity: 2 },
      ],
    },
  );
  assert.equal(makePayload('X', '100', { x: 1000 }).discountPercent, 100);
});
for (const [name, discount, quantities] of [
  ['', 0, { x: 1 }],
  ['x'.repeat(121), 0, { x: 1 }],
  ['X', -1, { x: 1 }],
  ['X', 101, { x: 1 }],
  ['X', '1.5', { x: 1 }],
  ['X', '', { x: 1 }],
  ['X', 0, {}],
  ['X', 0, { x: 0 }],
  ['X', 0, { x: -1 }],
  ['X', 0, { x: 1.5 }],
  ['X', 0, { x: 1001 }],
  ['X', 0, { x: '' }],
])
  test(`валидация payload ${JSON.stringify([name, discount, quantities])}`, () =>
    assert.throws(() => makePayload(name, discount, quantities)));
test('форматирование копеек', () => {
  assert.match(money(3510000), /35\s*100,00/);
  assert.match(money(1), /0,01/);
});
