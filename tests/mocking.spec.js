/**
 * MEMBER 3 — MOCKING & NETWORK INTERCEPTION (Stubbing)
 * ─────────────────────────────────────────────────────────────
 * Demonstrates page.route() for:
 *   1. Intercepting and fulfilling with fake data (mocking)
 *   2. Simulating HTTP error responses (500, 404)
 *   3. Blocking specific request types (images, analytics)
 *   4. Modifying a real API response (stubbing)
 *   5. Monitoring requests without changing them (spying)
 *
 * HOW INTERCEPTION WORKS:
 *   page.route() intercepts requests made FROM the browser context.
 *   We use page.evaluate(() => fetch(url)) to trigger a fetch inside
 *   the browser, so the route handler catches it.
 *
 * Run:  npx playwright test tests/mocking.spec.js --headed
 */

const { test, expect } = require('@playwright/test');

// Helper: navigate to a blank page so the browser context is ready
// for intercepted fetch calls
async function openBlankPage(page) {
  await page.goto('data:text/html,<html><body>Mock Test Page</body></html>');
}

// Helper: perform a fetch() INSIDE the browser and return {status, body}
async function browserFetch(page, url, options = {}) {
  return page.evaluate(
    async ({ url, options }) => {
      const res = await fetch(url, options);
      const text = await res.text();
      let json = null;
      try { json = JSON.parse(text); } catch (_) {}
      return { status: res.status, text, json };
    },
    { url, options }
  );
}

// ══════════════════════════════════════════════════════════════
// MOCK 1 — Intercept API and return completely fake data
// page.route() + route.fulfill() replaces the real response
// ══════════════════════════════════════════════════════════════
test('Mock 1 — Return fake JSON data instead of real API', async ({ page }) => {
  // Set up the intercept BEFORE any browser fetch
  await page.route('**/api/users', async (route) => {
    console.log('🔀 Intercepted: /api/users — returning fake data');
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        { id: 1, name: 'Alice Mock', email: 'alice@mock.test' },
        { id: 2, name: 'Bob Mock',   email: 'bob@mock.test'   },
        { id: 3, name: 'Carol Mock', email: 'carol@mock.test' },
      ]),
    });
  });

  await openBlankPage(page);

  // Trigger fetch from inside the browser — this will be intercepted
  const result = await browserFetch(page, 'https://myapp.example.com/api/users');

  expect(result.status).toBe(200);
  expect(result.json).toHaveLength(3);
  expect(result.json[0].name).toBe('Alice Mock');
  expect(result.json[1].name).toBe('Bob Mock');

  console.log('✅ API returned 3 fake users instead of any real data');
});

// ══════════════════════════════════════════════════════════════
// MOCK 2 — Simulate a 404 Not Found response
// ══════════════════════════════════════════════════════════════
test('Mock 2 — Simulate 404 Not Found error', async ({ page }) => {

  await page.route('**/api/posts/9999', async (route) => {
    console.log('🔀 Intercepted: /api/posts/9999 — returning 404');
    await route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'Post not found' }),
    });
  });

  await openBlankPage(page);
  const result = await browserFetch(page, 'https://myapp.example.com/api/posts/9999');

  expect(result.status).toBe(404);
  expect(result.json.error).toBe('Post not found');

  console.log('✅ 404 error correctly simulated — no real request was made');
});

// ══════════════════════════════════════════════════════════════
// MOCK 3 — Simulate a 500 Server Error
// Perfect for testing your app's error-handling UI
// ══════════════════════════════════════════════════════════════
test('Mock 3 — Simulate 500 Internal Server Error', async ({ page }) => {

  await page.route('**/api/data', async (route) => {
    console.log('🔀 Intercepted: /api/data — returning 500');
    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Internal Server Error' }),
    });
  });

  await openBlankPage(page);
  const result = await browserFetch(page, 'https://myapp.example.com/api/data');

  expect(result.status).toBe(500);
  expect(result.json.message).toBe('Internal Server Error');

  console.log('✅ 500 server error simulated — app error handling can be tested');
});

// ══════════════════════════════════════════════════════════════
// MOCK 4 — Block specific request types (images, trackers)
// route.abort() drops the request entirely
// ══════════════════════════════════════════════════════════════
test('Mock 4 — Block image requests for faster page load', async ({ page }) => {
  let blockedCount = 0;

  // Abort (block) all image requests
  await page.route('**/*.{png,jpg,jpeg,gif,webp,svg,ico}', (route) => {
    blockedCount++;
    console.log(`🚫 Blocked image: ${route.request().url()}`);
    route.abort();
  });

  // Navigate to a page that normally loads images
  await page.goto('https://example.com');

  // The page still loads successfully — just without images
  await expect(page).toHaveTitle('Example Domain');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  console.log(`✅ Page loaded without images. Blocked ${blockedCount} image request(s)`);
});

// ══════════════════════════════════════════════════════════════
// MOCK 5 — Stub: create a fake full JSON response
// Demonstrate modifying field values before returning
// ══════════════════════════════════════════════════════════════
test('Mock 5 — Stub: intercept and override specific JSON fields', async ({ page }) => {
  // Original data that the "server" would return
  const originalData = {
    id: 1,
    title: 'Original Title from server',
    body: 'Original body text',
    role: 'user',
  };

  await page.route('**/api/profile', async (route) => {
    // Simulate fetching "original" data then modifying it
    const modifiedData = {
      ...originalData,
      title: 'STUBBED TITLE — Modified by Playwright',
      body: 'This content was injected by the test.',
      role: 'admin',   // Override role to test admin UI
    };
    console.log(`🔀 Stubbed: title changed from "${originalData.title}" to "${modifiedData.title}"`);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(modifiedData),
    });
  });

  await openBlankPage(page);
  const result = await browserFetch(page, 'https://myapp.example.com/api/profile');

  expect(result.status).toBe(200);
  expect(result.json.id).toBe(1);
  expect(result.json.title).toBe('STUBBED TITLE — Modified by Playwright');
  expect(result.json.role).toBe('admin');

  console.log('✅ Response fields were stubbed — role elevated to "admin" for testing');
});

// ══════════════════════════════════════════════════════════════
// MOCK 6 — Spy on requests without modifying them
// Use page.on('request') and page.on('response') as observers
// ══════════════════════════════════════════════════════════════
test('Mock 6 — Spy: observe requests without intercepting', async ({ page }) => {
  const capturedRequests  = [];
  const capturedResponses = [];

  // Listen to ALL requests as a spy (no modification)
  page.on('request', (request) => {
    capturedRequests.push({
      url:    request.url(),
      method: request.method(),
    });
  });

  // Listen to ALL responses as a spy
  page.on('response', (response) => {
    capturedResponses.push({
      url:    response.url(),
      status: response.status(),
    });
  });

  await page.goto('https://example.com');

  // After navigation, verify we captured at least the main document request
  const mainRequest = capturedRequests.find(r => r.url.includes('example.com'));
  expect(mainRequest).toBeDefined();
  expect(mainRequest.method).toBe('GET');

  const mainResponse = capturedResponses.find(r => r.url.includes('example.com'));
  expect(mainResponse).toBeDefined();
  expect(mainResponse.status).toBe(200);

  console.log(`✅ Spied on ${capturedRequests.length} request(s) — no interception, just observation`);
  console.log(`   Main request: GET ${mainRequest.url} → ${mainResponse.status}`);
});

// ══════════════════════════════════════════════════════════════
// MOCK 7 — Simulate slow / delayed network response
// Useful for testing loading spinners and timeout behavior
// ══════════════════════════════════════════════════════════════
test('Mock 7 — Simulate network delay (slow connection)', async ({ page }) => {
  const DELAY_MS = 800;

  await page.route('**/api/slow-endpoint', async (route) => {
    console.log(`⏱️  Adding ${DELAY_MS}ms artificial delay to /api/slow-endpoint`);

    // Wait to simulate a slow server
    await new Promise(resolve => setTimeout(resolve, DELAY_MS));

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([{ id: 1, name: 'Slow response', body: 'Delivered late!' }]),
    });
  });

  await openBlankPage(page);

  const start  = Date.now();
  const result = await browserFetch(page, 'https://myapp.example.com/api/slow-endpoint');
  const elapsed = Date.now() - start;

  expect(result.status).toBe(200);
  expect(result.json[0].name).toBe('Slow response');

  // The response took at least DELAY_MS ms (some tolerance for test overhead)
  expect(elapsed).toBeGreaterThanOrEqual(DELAY_MS - 100);

  console.log(`✅ Response arrived after ${elapsed}ms delay (expected ≥ ${DELAY_MS}ms)`);
});
