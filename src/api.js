import { normalizeServerUrl } from './model.js';

export class ApiClient {
  constructor(
    serverUrl,
    fetcher = globalThis.fetch.bind(globalThis),
    timeout = 10000,
  ) {
    this.base = normalizeServerUrl(serverUrl);
    this.fetcher = fetcher;
    this.timeout = timeout;
  }

  async request(path, { method = 'GET', body } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeout);
    try {
      const response = await this.fetcher(`${this.base}${path}`, {
        method,
        signal: controller.signal,
        credentials: 'omit',
        ...(body === undefined
          ? {}
          : {
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body),
            }),
      });
      if (response.status === 204) return null;
      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error(
          'Сервер вернул некорректный JSON. Проверьте адрес API.',
        );
      }
      if (!response.ok)
        throw new Error(
          data.error || `Ошибка сервера: HTTP ${response.status}`,
        );
      return data;
    } catch (error) {
      if (controller.signal.aborted)
        throw new Error(
          'Сервер не ответил за 10 секунд. Проверьте адрес и запуск контейнера.',
        );
      if (error instanceof TypeError)
        throw new Error(
          'Нет связи с сервером. Проверьте адрес, запуск контейнера, CORS и разрешение браузера на доступ к локальной сети.',
        );
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  async connect() {
    const [health, services, estimates] = await Promise.all([
      this.request('/health'),
      this.request('/api/services'),
      this.request('/api/estimates'),
    ]);
    if (
      health?.status !== 'ok' ||
      !Array.isArray(services) ||
      !services.length ||
      !services.every(
        (s) =>
          typeof s.id === 'string' &&
          typeof s.name === 'string' &&
          Number.isSafeInteger(s.priceKopecks) &&
          s.priceKopecks >= 0,
      ) ||
      !Array.isArray(estimates)
    )
      throw new Error('Ответ не соответствует API конструктора смет ЛР6.');
    return { services, estimates };
  }

  preview(payload) {
    return this.request('/api/estimates/preview', {
      method: 'POST',
      body: payload,
    });
  }
  create(payload) {
    return this.request('/api/estimates', { method: 'POST', body: payload });
  }
  list() {
    return this.request('/api/estimates');
  }
  get(id) {
    return this.request(`/api/estimates/${encodeURIComponent(id)}`);
  }
  delete(id) {
    return this.request(`/api/estimates/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }
}
