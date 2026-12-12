import { test, expect, type Page } from '@playwright/test';

const uid = () => `u${Math.random().toString(36).slice(2, 10)}`;

/** テスト専用ログイン（ローカルかつ DEV_LOGIN=true のときだけ存在するルート） */
async function login(page: Page, u = uid()) {
  await page.goto(`/auth/dev-login?u=${u}`);
  await expect(page.getByTestId('app')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByTestId('avatar')).toBeVisible();
  return u;
}

async function serverChecks(page: Page): Promise<Record<string, { checked: boolean; note: string }>> {
  const res = await page.request.get('/api/checklist');
  expect(res.status()).toBe(200);
  return (await res.json()).checks;
}

test('ログインしていないときは Google ログインだけが出る', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('login')).toBeVisible();
  await expect(page.getByTestId('google-login')).toHaveText('Googleでログイン');
  await expect(page.getByTestId('next')).toHaveCount(0);
});

test('JS 到着前から全画面スケルトンが出て、React の画面に置き換わる', async ({ page }) => {
  await page.route('**/assets/app-*.js', async (route) => {
    await new Promise((r) => setTimeout(r, 1200));
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.getByTestId('boot')).toBeVisible();
  await expect(page.getByTestId('boot').locator('.sk-row')).toHaveCount(6);
  await expect(page.getByTestId('boot')).toHaveCount(0, { timeout: 10_000 });
});

test('入国までの日数・進捗・次にやること・結果メモの欄が出る', async ({ page }) => {
  await login(page);
  await expect(page.getByTestId('days')).toContainText('日後に入国');
  await expect(page.getByTestId('progress')).toHaveText('0%');
  await expect(page.getByTestId('next').locator('.cl-item')).toHaveCount(5);
  await expect(page.getByTestId('memos')).toContainText('ここにまとまります');
  // 「行く前」「ほぼ必須」「着いたあと」の3つに分かれ、最初のセクションだけ開いている
  await expect(page.locator('.cl-section-title')).toHaveText(['カナダに行く前に絶対やること', 'ほぼ必須', '着いたあとに絶対やること']);
  await expect(page.getByTestId('section-before')).toHaveAttribute('data-open', 'true');
  await expect(page.getByTestId('section-almost')).toHaveAttribute('data-open', 'false');
  await expect(page.getByTestId('section-after')).toHaveAttribute('data-open', 'false');
});

test('項目を開くとやり方と公式ページが読め、結果メモを書いて完了にできる', async ({ page }) => {
  await login(page);
  await page.getByTestId('next').getByTestId('item-entry-insurance').click();
  const sheet = page.getByTestId('sheet');
  await expect(sheet).toBeVisible();
  await expect(page.getByTestId('sheet-label')).toHaveText('滞在全期間分の保険に入る');
  await expect(page.getByTestId('sheet-how')).toContainText('本国送還');
  await expect(page.getByTestId('sheet-how').locator('a.cl-source').first()).toHaveAttribute('href', /canada\.ca/);

  await page.getByTestId('sheet-note').fill('ABC保険 証券番号 12345');
  await page.getByTestId('sheet-done').click();

  const row = page.getByTestId('section-before').getByTestId('item-entry-insurance');
  await expect(row).toHaveAttribute('data-done', 'true');
  await expect(row.locator('.cl-item-note')).toHaveText('ABC保険 証券番号 12345');
  await expect(page.getByTestId('memo-entry-insurance')).toContainText('ABC保険 証券番号 12345');
  await expect(page.getByTestId('done-count')).toHaveText(/^1\/\d+ 完了$/);

  await expect
    .poll(async () => (await serverChecks(page))['entry-insurance'])
    .toEqual(expect.objectContaining({ checked: true, note: 'ABC保険 証券番号 12345' }));
});

test('完了した項目は未完了に戻せる。閉じただけでもメモは残る', async ({ page }) => {
  await login(page);
  await page.getByTestId('next').getByTestId('item-entry-passport').click();
  await page.getByTestId('sheet-done').click();
  const row = page.getByTestId('section-before').getByTestId('item-entry-passport');
  await expect(row).toHaveAttribute('data-done', 'true');

  await row.click();
  await expect(page.getByTestId('sheet-reopen')).toBeVisible();
  await page.getByTestId('sheet-reopen').click();
  await expect(row).toHaveAttribute('data-done', 'false');

  // 完了にせず閉じても、書いたメモは残る
  await row.click();
  await page.getByTestId('sheet-note').fill('期限 2031年8月まで');
  await page.keyboard.press('Escape');
  await expect(row).toHaveAttribute('data-done', 'false');
  await expect(row.locator('.cl-item-note')).toHaveText('期限 2031年8月まで');
  await expect
    .poll(async () => (await serverChecks(page))['entry-passport'])
    .toEqual(expect.objectContaining({ checked: false, note: '期限 2031年8月まで' }));
});

test('チェックとメモは再読み込みしても、別の端末でも残る', async ({ page, browser }) => {
  const u = await login(page);
  await page.getByTestId('next').getByTestId('item-entry-flight').click();
  await page.getByTestId('sheet-note').fill('ANA 4/1 成田→トロント');
  await page.getByTestId('sheet-done').click();
  await expect.poll(async () => (await serverChecks(page))['entry-flight']?.checked).toBe(true);

  await page.reload();
  await expect(page.getByTestId('memo-entry-flight')).toContainText('ANA 4/1');

  const other = await browser.newContext();
  const p2 = await other.newPage();
  await login(p2, u);
  await expect(p2.getByTestId('memo-entry-flight')).toContainText('ANA 4/1');
  await expect(p2.getByTestId('section-before').getByTestId('item-entry-flight')).toHaveAttribute('data-done', 'true');
  await other.close();
});

test('セクションは開いたり閉じたりできる', async ({ page }) => {
  await login(page);
  const almost = page.getByTestId('section-almost');
  await almost.locator('.cl-section-head').click();
  await expect(almost).toHaveAttribute('data-open', 'true');
  await expect(almost.getByTestId('item-health-check')).toBeVisible();
  await almost.locator('.cl-section-head').click();
  await expect(almost).toHaveAttribute('data-open', 'false');
});

test('小さなチェックを全部つけると項目も完了になり、1つ外すと未完了に戻る', async ({ page }) => {
  await login(page);
  const row = page.getByTestId('section-before').getByTestId('item-entry-statement');
  await expect(row.getByTestId('steps-count-entry-statement')).toHaveText('0/3');
  await row.click();

  await page.getByTestId('step-entry-statement-ask').click();
  await expect(page.getByTestId('step-entry-statement-ask')).toHaveAttribute('data-done', 'true');
  await expect(page.getByTestId('sheet-steps-count')).toHaveText('1/3');
  await expect(page.getByTestId('sheet-done')).toBeVisible();

  await page.getByTestId('step-entry-statement-issue').click();
  await page.getByTestId('step-entry-return').click();
  await expect(page.getByTestId('sheet-reopen')).toBeVisible();
  await expect(page.getByTestId('toast')).toContainText('完了にしました');
  await expect(row).toHaveAttribute('data-done', 'true');

  // 1つ外すと、項目も未完了に戻る
  await page.getByTestId('step-entry-statement-issue').click();
  await expect(page.getByTestId('sheet-done')).toBeVisible();
  await expect(row).toHaveAttribute('data-done', 'false');
  await page.keyboard.press('Escape');
  await expect(row.getByTestId('steps-count-entry-statement')).toHaveText('2/3');

  await expect
    .poll(async () => {
      const c = await serverChecks(page);
      return ['entry-statement', 'entry-statement-ask', 'entry-statement-issue', 'entry-return'].map((id) => c[id]?.checked);
    })
    .toEqual([false, true, false, true]);
});

test('右上のボタンからフレーズを開き、タップで大きく表示できる', async ({ page }) => {
  await login(page);
  await page.getByTestId('phrase-button').click();
  const sheet = page.getByTestId('sheet');
  await expect(sheet).toHaveClass(/\bopen\b/);
  await expect(page.getByTestId('sheet-label')).toContainText('聴き取りにくいので');
  await expect(page.getByTestId('sheet-phrases').locator('.cl-phrase')).toHaveCount(4);

  await page.getByTestId('phrase-0').click();
  const show = page.getByTestId('phrase-show');
  await expect(show).toBeVisible();
  await expect(show).toContainText('hard of hearing');
  await show.click();
  await expect(show).toHaveCount(0);
  await expect(sheet).toHaveClass(/\bopen\b/);

  // Esc でも閉じられ、下のシートは開いたまま
  await page.getByTestId('phrase-1').click();
  await expect(page.getByTestId('phrase-show')).toContainText('write it down');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('phrase-show')).toHaveCount(0);
  await expect(sheet).toHaveClass(/\bopen\b/);
});

test('以前の版の項目に書いたメモも、結果メモに残る', async ({ page }) => {
  await login(page);
  const put = (id: string, note: string) =>
    page.request.put(`/api/checklist/${id}`, { headers: { 'x-gt': '1' }, data: { checked: true, note, updatedAt: Date.now() } });
  expect((await put('tax-income', '税務署で相談済み')).status()).toBe(200);
  expect((await put('city-move-out', '3/20 区役所で提出')).status()).toBe(200);

  await page.reload();
  await expect(page.getByTestId('app')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByTestId('memo-tax-income')).toContainText('以前の項目');
  await expect(page.getByTestId('memo-tax-income')).toContainText('税務署で相談済み');

  // 小さなチェックになった項目のメモは、親の項目から開ける
  await expect(page.getByTestId('memo-city-move-out')).toContainText('国外転出届');
  await page.getByTestId('memo-city-move-out').click();
  await expect(page.getByTestId('sheet-label')).toHaveText('日本側の手続きを休職結果に合わせて確定する');
  await expect(page.getByTestId('step-city-move-out')).toHaveAttribute('data-done', 'true');
});

test('ほかの人のデータは見えない', async ({ page, browser }) => {
  await login(page);
  await page.getByTestId('next').getByTestId('item-entry-flight').click();
  await page.getByTestId('sheet-note').fill('自分だけのメモ');
  await page.getByTestId('sheet-done').click();
  await expect.poll(async () => (await serverChecks(page))['entry-flight']?.note).toBe('自分だけのメモ');

  const other = await browser.newContext();
  const p2 = await other.newPage();
  await login(p2);
  await expect(p2.getByTestId('memos')).toContainText('ここにまとまります');
  expect((await serverChecks(p2))['entry-flight']).toBeUndefined();
  await other.close();
});

test('書き込み API はカスタムヘッダーがないと拒否する（CSRF 対策）', async ({ page }) => {
  await login(page);
  const res = await page.request.put('/api/checklist/entry-flight', {
    data: { checked: true, note: '', updatedAt: Date.now() },
  });
  expect(res.status()).toBe(403);
});

test('ログアウトするとログイン画面に戻り、ローカルのデータも消える', async ({ page }) => {
  await login(page);
  await page.getByTestId('avatar').click();
  await expect(page.getByTestId('menu-email')).toContainText('@example.com');
  await page.getByTestId('logout').click();
  await expect(page.getByTestId('login')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('ca.v1.checks'))).toBeNull();
});
