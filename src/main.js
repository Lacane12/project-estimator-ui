import './style.css';
import { ApiClient } from './api.js';
import { loadServer, saveServer, makePayload, money } from './model.js';

const $ = (selector) => document.querySelector(selector);
const connectionForm = $('#connection-form');
const form = $('#estimate-form');
let client;
let busy = false;

function element(tag, text, className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}
function message(text, error = false) {
  $('#message').textContent = text;
  $('#message').classList.toggle('error', error);
}
async function perform(action) {
  if (busy) return;
  busy = true;
  const controls = [...document.querySelectorAll('button,input')];
  const states = controls.map((node) => node.disabled);
  controls.forEach((node) => (node.disabled = true));
  document.body.setAttribute('aria-busy', 'true');
  try {
    await action();
  } catch (error) {
    message(error.message, true);
  } finally {
    controls.forEach((node, i) => (node.disabled = states[i]));
    busy = false;
    document.body.removeAttribute('aria-busy');
  }
}
function invalidate() {
  $('#result').hidden = true;
  const count = [...document.querySelectorAll('[data-service]')].filter(
    (node) => Number(node.value) > 0,
  ).length;
  $('#selection').textContent = count
    ? `Выбрано услуг: ${count}`
    : 'Выберите хотя бы одну услугу';
}
function renderServices(services) {
  $('#services').replaceChildren();
  for (const category of new Set(services.map((service) => service.category))) {
    const group = element('section', '', 'service-group');
    group.append(element('h4', category));
    for (const service of services.filter(
      (item) => item.category === category,
    )) {
      const label = element('label', '', 'service-row');
      const info = element('span', service.name);
      info.append(
        element('small', `${money(service.priceKopecks)} / ${service.unit}`),
      );
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.max = '1000';
      input.step = '1';
      input.value = '0';
      input.required = true;
      input.dataset.service = service.id;
      input.setAttribute('aria-label', `Количество: ${service.name}`);
      label.append(info, input);
      group.append(label);
    }
    $('#services').append(group);
  }
}
function lines(result) {
  return result.items.map((line) =>
    element(
      'p',
      `${line.name} × ${line.quantity}: ${money(line.totalKopecks)}`,
      'result-line',
    ),
  );
}
function renderResult(result) {
  $('#result-lines').replaceChildren(...lines(result));
  $('#subtotal').textContent = money(result.subtotalKopecks);
  $('#discount-total').textContent = money(result.discountKopecks);
  $('#total').textContent = money(result.totalKopecks);
  $('#result').hidden = false;
}
function renderSaved(estimates) {
  if (!Array.isArray(estimates))
    throw new Error('Сервер вернул некорректный список смет.');
  $('#saved').replaceChildren();
  if (!estimates.length)
    $('#saved').append(
      element(
        'p',
        'Сохранённых смет пока нет. Создайте первую в форме выше.',
        'empty',
      ),
    );
  for (const estimate of [...estimates].reverse()) {
    const row = element('article', '', 'saved-row');
    const info = element('div', '', 'saved-info');
    info.append(
      element('h3', estimate.projectName),
      element(
        'p',
        `${new Date(estimate.createdAt).toLocaleDateString('ru-RU')} · ${estimate.items.length} услуг`,
      ),
    );
    const actions = element('div', '', 'saved-actions');
    actions.append(element('strong', money(estimate.totalKopecks)));
    const open = element('button', 'Открыть', 'secondary');
    open.type = 'button';
    open.addEventListener('click', () =>
      perform(async () => {
        const result = await client.get(estimate.id);
        $('#details-title').textContent = result.projectName;
        $('#details-content').replaceChildren(
          ...lines(result),
          element(
            'p',
            `Скидка: ${result.discountPercent}% · ${money(result.discountKopecks)}`,
          ),
          element('p', `Итого: ${money(result.totalKopecks)}`, 'details-total'),
        );
        $('#details').showModal();
      }),
    );
    const remove = element('button', 'Удалить', 'text-button danger');
    remove.type = 'button';
    remove.addEventListener('click', () => {
      if (!confirm(`Удалить смету "${estimate.projectName}"?`)) return;
      perform(async () => {
        await client.delete(estimate.id);
        renderSaved(await client.list());
        message('Смета удалена.');
      });
    });
    actions.append(open, remove);
    row.append(info, actions);
    $('#saved').append(row);
  }
}
connectionForm.addEventListener('submit', (event) => {
  event.preventDefault();
  perform(async () => {
    message('Подключение к серверу…');
    const candidate = new ApiClient($('#server-url').value);
    const data = await candidate.connect();
    client = candidate;
    let storageWarning = '';
    try {
      saveServer(localStorage, client.base);
    } catch {
      storageWarning = ' Браузер запретил сохранение адреса.';
    }
    $('#server-url').value = client.base;
    $('#connection-status').textContent = `Подключено: ${client.base}`;
    $('#connection-status').className = 'connected';
    form.reset();
    renderServices(data.services);
    renderSaved(data.estimates);
    invalidate();
    $('#workspace').hidden = false;
    message(`Сервер подключён.${storageWarning}`);
  });
});
form.addEventListener('input', invalidate);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const save = event.submitter?.value === 'save';
  perform(async () => {
    $('#result').hidden = true;
    const quantities = Object.fromEntries(
      [...document.querySelectorAll('[data-service]')].map((node) => [
        node.dataset.service,
        node.value,
      ]),
    );
    const payload = makePayload(
      $('#project-name').value,
      $('#discount').value,
      quantities,
    );
    const result = await (save
      ? client.create(payload)
      : client.preview(payload));
    renderResult(result);
    if (save) {
      message('Смета сохранена на сервере.');
      renderSaved(await client.list());
    } else message('Расчёт готов.');
  });
});
$('#clear-form').addEventListener('click', () => {
  form.reset();
  invalidate();
  message('Форма очищена.');
});
$('#refresh').addEventListener('click', () =>
  perform(async () => {
    renderSaved(await client.list());
    message('Список обновлён.');
  }),
);
$('#close-details').addEventListener('click', () => $('#details').close());
try {
  $('#server-url').value = loadServer(localStorage);
} catch {
  /* Storage may be unavailable in private browsing. */
}
