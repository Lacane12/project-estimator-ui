# Смета проекта · ЛР7

**[Открыть конструктор](https://lacane12.github.io/project-estimator-ui/)**

Интерфейс для сервера ЛР6: расчёт, сохранение, просмотр и удаление смет SEO, GEO и Директа. Введите адрес сервера; после успешного подключения он сохраняется в localStorage.

Сервер: `ghcr.io/lacane12/project-estimator:latest`.

```sh
docker pull ghcr.io/lacane12/project-estimator:latest
docker run --rm -p 127.0.0.1:3000:3000 -v estimator-data:/app/data ghcr.io/lacane12/project-estimator:latest
```

Откройте сайт и введите `localhost:3000`. Если браузер запросит доступ к локальной сети, разрешите его для сайта. Запускайте обновлённый образ с поддержкой CORS для `https://lacane12.github.io`.

Разработка (Node.js 22.12+): `npm ci`, `npm run dev`. Сборка: `npm run build`. Проверки: `npm test`, `npm run check`, `npm run lint`. Браузерные тесты: `npx playwright install chromium`, `npm run build`, `npm run test:e2e` (сервер ЛР6 ожидается в соседней папке `project-estimator`, либо задайте `BACKEND_ENTRY`).

CI проверяет тесты, форматирование и браузерную интеграцию с настоящим API. После успешного CI на main приложение публикуется в Pages. [Сервер и OpenAPI](https://github.com/Lacane12/project-estimator). Код подготовлен с помощью публичной LLM OpenAI Codex.
