/**
 * MEMBER 1 — ASSERTIONS
 * ─────────────────────────────────────────────────────────────
 * Demonstrates Playwright's expect() API with web-specific
 * matchers against the live TodoMVC demo site.
 *
 * Target site: https://demo.playwright.dev/todomvc
 *
 * Run:  npx playwright test tests/assertions.spec.js --headed
 */

const { test, expect } = require('@playwright/test');

const TODO_URL = 'https://demo.playwright.dev/todomvc';

test.describe('Member 1 — Assertions', () => {

  // ── 1. PAGE-LEVEL ASSERTIONS ──────────────────────────────
  test('1. Page title and URL assertions', async ({ page }) => {
    await page.goto(TODO_URL);

    // toHaveTitle — checks the <title> tag value
    await expect(page).toHaveTitle(/TodoMVC/);

    // toHaveURL — checks the current address bar URL (regex for hash router)
    await expect(page).toHaveURL(/todomvc/);

    console.log('✅ Page title and URL match expected values');
  });

  // ── 2. ELEMENT VISIBILITY ASSERTIONS ─────────────────────
  test('2. Element visibility — heading and input are visible', async ({ page }) => {
    await page.goto(TODO_URL);

    // The main <h1> heading should be visible
    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toBeVisible();
    await expect(heading).toHaveText('todos');

    // The todo input box should be visible and empty on load
    const input = page.getByPlaceholder('What needs to be done?');
    await expect(input).toBeVisible();
    await expect(input).toBeEnabled();

    console.log('✅ Heading "todos" is visible, input is visible and enabled');
  });

  // ── 3. FORM INPUT VALUE ASSERTION ────────────────────────
  test('3. Input value assertion after typing', async ({ page }) => {
    await page.goto(TODO_URL);

    const input = page.getByPlaceholder('What needs to be done?');

    // Type a todo item
    await input.fill('Buy groceries');

    // toHaveValue — checks the current value of an input element
    await expect(input).toHaveValue('Buy groceries');

    console.log('✅ Input value correctly reflects typed text');
  });

  // ── 4. COUNT ASSERTION — LIST ITEMS ──────────────────────
  test('4. Count assertion — list has correct number of todos', async ({ page }) => {
    await page.goto(TODO_URL);

    const input = page.getByPlaceholder('What needs to be done?');

    // Add three todos one by one
    for (const todo of ['Task A', 'Task B', 'Task C']) {
      await input.fill(todo);
      await input.press('Enter');
    }

    // toHaveCount — verifies the exact number of matched elements
    // Use the specific .todo-list li selector (getByRole matches too broadly)
    await expect(page.locator('.todo-list li')).toHaveCount(3);

    console.log('✅ List contains exactly 3 items as expected');
  });

  // ── 5. TEXT CONTENT ASSERTION ────────────────────────────
  test('5. Text content assertion — todo appears in list', async ({ page }) => {
    await page.goto(TODO_URL);

    const input = page.getByPlaceholder('What needs to be done?');
    await input.fill('Write Playwright tests');
    await input.press('Enter');

    // toHaveText — checks visible text content inside an element
    await expect(page.getByRole('listitem').first()).toHaveText('Write Playwright tests');

    console.log('✅ New todo appears with correct text in the list');
  });

  // ── 6. NEGATIVE ASSERTION (not visible) ──────────────────
  test('6. Negative assertion — footer hidden when no todos exist', async ({ page }) => {
    await page.goto(TODO_URL);

    // .footer and .main should NOT exist when the list is empty
    // not.toBeVisible() — asserts the element is hidden or absent
    await expect(page.locator('.footer')).not.toBeVisible();
    await expect(page.locator('.main')).not.toBeVisible();

    console.log('✅ Footer and main section correctly hidden on empty list');
  });

  // ── 7. ATTRIBUTE ASSERTION ───────────────────────────────
  test('7. Attribute assertion — completed todo has checked class', async ({ page }) => {
    await page.goto(TODO_URL);

    const input = page.getByPlaceholder('What needs to be done?');
    await input.fill('Complete this task');
    await input.press('Enter');

    // Click the circle checkbox to mark it complete
    await page.getByRole('checkbox').first().check();

    // The <li> for a completed todo gets the class "completed"
    // toHaveClass — checks that the element has the given CSS class
    await expect(page.getByRole('listitem').first()).toHaveClass(/completed/);

    console.log('✅ Completed todo has "completed" CSS class');
  });

  // ── 8. SOFT ASSERTIONS (collect multiple failures) ───────
  test('8. Soft assertions — multiple checks without early fail', async ({ page }) => {
    await page.goto(TODO_URL);

    const input = page.getByPlaceholder('What needs to be done?');
    await input.fill('Soft assert item');
    await input.press('Enter');

    // Soft assertions do NOT stop the test on failure —
    // all checks run and failures are reported together at the end
    await expect.soft(page).toHaveTitle(/TodoMVC/);
    await expect.soft(page.locator('.todo-list li')).toHaveCount(1);
    await expect.soft(page.getByText('Soft assert item')).toBeVisible();

    console.log('✅ All soft assertions passed without early termination');
  });

});
