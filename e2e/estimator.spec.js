import { test, expect } from '@playwright/test';

test('конструктор работает с настоящим API ЛР6 и сохраняет адрес', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#workspace')).toBeHidden();
  await page
    .getByLabel('Адрес сервера', { exact: true })
    .fill('127.0.0.1:3007');
  await page.getByRole('button', { name: 'Подключиться', exact: true }).click();
  await expect(page.locator('#workspace')).toBeVisible();
  await expect(page.locator('#connection-status')).toContainText('Подключено');
  await page
    .getByLabel('Название проекта', { exact: true })
    .fill('Продвижение магазина <script>');
  await page
    .getByLabel('Количество: SEO-аудит сайта', { exact: true })
    .fill('1');
  await page
    .getByLabel('Количество: Настройка рекламной кампании', { exact: true })
    .fill('2');
  await page.getByLabel('Скидка, %', { exact: true }).fill('10');
  await page.getByRole('button', { name: 'Рассчитать', exact: true }).click();
  await expect(page.locator('#total')).toHaveText(/35\s*100,00/);
  await expect(page.locator('#saved')).toContainText(
    'Сохранённых смет пока нет',
  );
  await page.getByLabel('Скидка, %', { exact: true }).fill('20');
  await expect(page.locator('#result')).toBeHidden();
  await page.getByLabel('Скидка, %', { exact: true }).fill('10');
  await page
    .getByRole('button', { name: 'Сохранить смету', exact: true })
    .click();
  await expect(page.locator('#saved')).toContainText(
    'Продвижение магазина <script>',
  );
  await page.reload();
  await expect(page.getByLabel('Адрес сервера', { exact: true })).toHaveValue(
    'http://127.0.0.1:3007',
  );
  await page.getByRole('button', { name: 'Подключиться', exact: true }).click();
  await page.getByRole('button', { name: 'Открыть', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#details-content')).toContainText(/35\s*100,00/);
  await page.getByRole('button', { name: 'Закрыть', exact: true }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Удалить', exact: true }).click();
  await expect(page.locator('#saved')).toContainText(
    'Сохранённых смет пока нет',
  );
  expect(errors).toEqual([]);
});

test('мобильная ширина и ошибка подключения', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page
    .getByLabel('Адрес сервера', { exact: true })
    .fill('ftp://example.org');
  await page.getByRole('button', { name: 'Подключиться', exact: true }).click();
  await expect(page.locator('#message')).toContainText('HTTP(S)');
  await expect(page.locator('#workspace')).toBeHidden();
  await page
    .getByLabel('Адрес сервера', { exact: true })
    .fill('127.0.0.1:3007');
  await page.getByRole('button', { name: 'Подключиться', exact: true }).click();
  await expect(page.locator('#workspace')).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
});
