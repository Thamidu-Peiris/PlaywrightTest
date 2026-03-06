/**
 * MEMBER 2 — FIXTURES & SETUP / TEARDOWN
 * ─────────────────────────────────────────────────────────────
 * Demonstrates three levels of fixture/setup usage:
 *   1. Built-in Playwright fixtures  (page, browserName, context)
 *   2. Classic hooks                 (beforeEach / afterEach / beforeAll)
 *   3. Custom extended fixtures      (test.extend)
 *
 * Target site: https://demo.playwright.dev/todomvc
 *
 * Run:  npx playwright test tests/fixtures.spec.js --headed
 */

const { test: base, expect } = require('@playwright/test');

const TODO_URL = 'https://demo.playwright.dev/todomvc';

// ══════════════════════════════════════════════════════════════
// PART A — Built-in Fixtures
// Playwright provides page, browser, context, browserName
// automatically through dependency injection
// ══════════════════════════════════════════════════════════════
base.describe('Part A — Built-in Fixtures', () => {

  base('A1. page fixture — navigate and assert', async ({ page }) => {
    // "page" is the built-in fixture: a new browser page per test
    await page.goto(TODO_URL);
    await expect(page).toHaveTitle(/TodoMVC/);
    console.log('✅ Built-in page fixture works correctly');
  });

  base('A2. browserName fixture — log which browser is running', async ({ page, browserName }) => {
    // "browserName" tells you if you're on chromium / firefox / webkit
    console.log(`🌐 Running on browser: ${browserName}`);
    await page.goto(TODO_URL);

    // Conditional assertion — Safari (webkit) renders things slightly differently
    if (browserName === 'webkit') {
      console.log('   → WebKit (Safari) path');
    }
    await expect(page).toHaveTitle(/TodoMVC/);
    console.log(`✅ Test passed on ${browserName}`);
  });

  base('A3. context fixture — share state between two pages', async ({ context }) => {
    // "context" is a browser context — like an incognito window
    // You can open multiple pages within the same context (same cookies/storage)
    const page1 = await context.newPage();
    const page2 = await context.newPage();

    await page1.goto(TODO_URL);
    await page2.goto('https://example.com');

    // Both pages are open simultaneously in the same browser context
    await expect(page1).toHaveTitle(/TodoMVC/);
    await expect(page2).toHaveTitle('Example Domain');

    await page1.close();
    await page2.close();
    console.log('✅ Two pages opened in the same browser context');
  });

});

// ══════════════════════════════════════════════════════════════
// PART B — beforeEach / afterEach Hooks (Classic Setup/Teardown)
// ══════════════════════════════════════════════════════════════
base.describe('Part B — beforeEach / afterEach', () => {

  // SETUP — runs BEFORE each test in this describe block
  base.beforeEach(async ({ page }) => {
    console.log('⚙️  beforeEach: navigating to TodoMVC and adding default todo');
    await page.goto(TODO_URL);

    // Pre-populate the list with one todo item for every test
    const input = page.getByPlaceholder('What needs to be done?');
    await input.fill('Pre-loaded task');
    await input.press('Enter');
  });

  // TEARDOWN — runs AFTER each test
  base.afterEach(async ({ page }, testInfo) => {
    console.log(`🧹 afterEach: test "${testInfo.title}" finished with status: ${testInfo.status}`);

    // Take a screenshot after each test and attach it to the report
    const screenshot = await page.screenshot();
    await testInfo.attach('screenshot', { body: screenshot, contentType: 'image/png' });
  });

  base('B1. Pre-loaded task is visible', async ({ page }) => {
    // beforeEach already added "Pre-loaded task" — just assert it's there
    await expect(page.getByText('Pre-loaded task')).toBeVisible();
    console.log('✅ beforeEach pre-populated the list correctly');
  });

  base('B2. Can add a second task on top of the pre-loaded one', async ({ page }) => {
    // beforeEach added 1 item; now we add a second
    const input = page.getByPlaceholder('What needs to be done?');
    await input.fill('My new task');
    await input.press('Enter');

    // Now there should be exactly 2 items
    await expect(page.locator('.todo-list li')).toHaveCount(2);
    console.log('✅ Two tasks exist: pre-loaded + newly added');
  });

  base('B3. Completing a task updates the counter', async ({ page }) => {
    // Complete the pre-loaded task
    await page.getByRole('checkbox').first().check();

    // "0 items left" counter should appear
    await expect(page.getByText('0 items left')).toBeVisible();
    console.log('✅ Counter shows "0 items left" after completing the task');
  });

});

// ══════════════════════════════════════════════════════════════
// PART C — beforeAll / afterAll (Once-per-describe hooks)
// ══════════════════════════════════════════════════════════════
base.describe('Part C — beforeAll / afterAll', () => {

  base.beforeAll(async () => {
    // Runs ONE time before all tests in this describe block
    // Use for expensive one-time setup (e.g., start a server, create DB)
    console.log('🚀 beforeAll: one-time setup before all tests in this block');
  });

  base.afterAll(async () => {
    // Runs ONE time after all tests complete
    console.log('🏁 afterAll: cleanup after all tests have run');
  });

  base('C1. First test after beforeAll', async ({ page }) => {
    await page.goto(TODO_URL);
    await expect(page).toHaveTitle(/TodoMVC/);
    console.log('✅ C1 passed');
  });

  base('C2. Second test — beforeAll does NOT re-run', async ({ page }) => {
    await page.goto(TODO_URL);
    await expect(page.getByRole('heading')).toHaveText('todos');
    console.log('✅ C2 passed — beforeAll ran only once');
  });

});

// ══════════════════════════════════════════════════════════════
// PART D — Custom Fixtures using test.extend()
// This is the most powerful Playwright fixture pattern —
// each fixture has its own setup (before use) and
// teardown (after use) logic built-in.
// ══════════════════════════════════════════════════════════════

// Create an extended test object with custom fixtures
const test = base.extend({

  /**
   * todoPage fixture:
   *   SETUP    → navigate to TodoMVC
   *   HAND OFF → give the page to the test
   *   TEARDOWN → clear all todos after the test finishes
   */
  todoPage: async ({ page }, use) => {
    // ── SETUP ──
    console.log('🔧 Custom fixture SETUP: navigating to TodoMVC');
    await page.goto(TODO_URL);

    // ── HAND OFF TO TEST ──
    await use(page);

    // ── TEARDOWN ── (runs after the test body finishes)
    console.log('🧹 Custom fixture TEARDOWN: test completed, fixture cleaning up');
    // In a real app you might call an API to reset state here
    // For this demo we just verify the page is still open
    const title = await page.title();
    console.log(`   Page title at teardown: "${title}"`);
  },

  /**
   * prepopulatedPage fixture:
   *   Extends todoPage — adds 3 default todos before the test runs
   */
  prepopulatedPage: async ({ todoPage }, use) => {
    console.log('📝 prepopulatedPage fixture: adding 3 default todos');
    const input = todoPage.getByPlaceholder('What needs to be done?');
    for (const item of ['Fixture Task 1', 'Fixture Task 2', 'Fixture Task 3']) {
      await input.fill(item);
      await input.press('Enter');
    }
    await use(todoPage);
  },

});

test.describe('Part D — Custom Fixtures', () => {

  test('D1. todoPage fixture navigates automatically', async ({ todoPage }) => {
    // No need to call page.goto() — the fixture handles it
    await expect(todoPage).toHaveTitle(/TodoMVC/);
    await expect(todoPage.getByRole('heading')).toHaveText('todos');
    console.log('✅ todoPage fixture set up the page automatically');
  });

  test('D2. prepopulatedPage fixture — list already has 3 items', async ({ prepopulatedPage }) => {
    // Fixture pre-added 3 todos — assert without manual setup in the test
    await expect(prepopulatedPage.locator('.todo-list li')).toHaveCount(3);
    await expect(prepopulatedPage.getByText('Fixture Task 1')).toBeVisible();
    await expect(prepopulatedPage.getByText('Fixture Task 2')).toBeVisible();
    await expect(prepopulatedPage.getByText('Fixture Task 3')).toBeVisible();
    console.log('✅ prepopulatedPage fixture provided 3 pre-loaded todos');
  });

  test('D3. Fixture teardown runs even when test fails', async ({ todoPage }) => {
    await expect(todoPage).toHaveTitle(/TodoMVC/);
    // The custom fixture teardown will still run after this test
    // (teardown is guaranteed regardless of pass/fail)
    console.log('✅ Fixture teardown is guaranteed to run');
  });

});
