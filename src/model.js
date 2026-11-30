export const SERVER_KEY = 'project-estimator.serverUrl';

export function normalizeServerUrl(value) {
  const text = String(value ?? '').trim();
  if (!text) throw new Error('Введите адрес сервера.');
  const url = new URL(
    /^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `http://${text}`,
  );
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !url.hostname
  )
    throw new Error(
      'Укажите HTTP(S)-адрес без логина, пароля, параметров и #.',
    );
  if (url.pathname !== '/')
    throw new Error('Укажите адрес сервера без пути, например localhost:3000.');
  return url.origin;
}

export function loadServer(storage) {
  try {
    const value = storage.getItem(SERVER_KEY);
    return value ? normalizeServerUrl(value) : '';
  } catch {
    return '';
  }
}

export function saveServer(storage, value) {
  storage.setItem(SERVER_KEY, normalizeServerUrl(value));
}

export function makePayload(projectName, discount, quantities) {
  const name = projectName.trim();
  if (!name || name.length > 120)
    throw new Error('Название проекта должно содержать от 1 до 120 символов.');
  const discountPercent = Number(discount);
  if (
    String(discount).trim() === '' ||
    !Number.isInteger(discountPercent) ||
    discountPercent < 0 ||
    discountPercent > 100
  )
    throw new Error('Скидка должна быть целым числом от 0 до 100.');
  const items = [];
  for (const [serviceId, value] of Object.entries(quantities)) {
    const quantity = Number(value);
    if (
      String(value).trim() === '' ||
      !Number.isInteger(quantity) ||
      quantity < 0 ||
      quantity > 1000
    )
      throw new Error('Количество должно быть целым числом от 0 до 1000.');
    if (quantity > 0) items.push({ serviceId, quantity });
  }
  if (!items.length) throw new Error('Выберите хотя бы одну услугу.');
  return { projectName: name, items, discountPercent };
}

export const money = (kopecks) =>
  new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' }).format(
    kopecks / 100,
  );
