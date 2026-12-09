import { test, expect } from '@playwright/test';

const PAGES = [
  ['/', /dreamers|leaders/i],
  ['/about', /./],
  ['/programs', /./],
  ['/admissions', /./],
  ['/gallery', /./],
  ['/contact', /./],
  ['/login', /welcome/i],
];

test.beforeEach(async ({ page }) => {
  // Skip the once-per-visit intro so every test starts on the page itself
  await page.addInitScript(() => { try { sessionStorage.setItem('hll-intro-seen', '1'); } catch {} });
});

for (const [path, heading] of PAGES) {
  test(`${path} renders without script errors or sideways scroll`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(path);
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.locator('h1').first()).toHaveText(heading);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}

test('moving between pages lands at the top of the new page, fully shown', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.locator('footer a[href="/programs"]').first().click();
  await expect(page).toHaveURL(/\/programs$/);
  await expect(page.locator('main h1')).toHaveCount(1); // old page has left
  await expect(page.locator('main h1')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  // The page wrapper is left with no filter or transform once it has arrived,
  // so full-screen overlays inside pages (gallery lightbox) are not trapped
  const wrapper = page.locator('main > div').first();
  await expect.poll(() => wrapper.evaluate((el) => getComputedStyle(el).filter)).toBe('none');
  await expect.poll(() => wrapper.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
  // Scrolling down the new page uncovers every card grid
  for (let y = 0; y < 12; y += 1) {
    await page.mouse.wheel(0, 700);
    await page.waitForTimeout(120);
  }
  await expect.poll(() => page.locator('main [style*="opacity: 0"]').count(), { timeout: 5000 }).toBe(0);
  expect(errors).toEqual([]);
});

test('an unknown address shows the not-found page', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(page.getByText(/page not found/i)).toBeVisible();
});

test('account pages send signed-out visitors to the login page', async ({ page }) => {
  for (const path of ['/dashboard-admin', '/dashboard-teacher', '/dashboard-parent']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  }
});

test('the live build has no sample logins and a keyword password does not open an account', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByText(/sample logins/i)).toHaveCount(0);
  await page.getByLabel('Email').first().fill('anyone@example.com');
  await page.locator('input[type=password]').fill('admin123');
  await page.locator('form button.btn-primary').click();
  await expect(page.locator('form [role=alert]')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('hll_user'))).toBeNull();
});

test('an enquiry that cannot be delivered shows an error, never a success message', async ({ page }) => {
  await page.goto('/contact');
  await page.getByLabel('Parent Name').fill('Test Parent');
  await page.getByLabel('Child Name').fill('Test Child');
  await page.getByLabel('Child Age (years)').fill('3');
  await page.getByLabel('Phone Number').fill('9876543210');
  await page.getByRole('button', { name: 'Submit Enquiry' }).click();
  await expect(page.getByText(/enquiry submitted/i)).toHaveCount(0);
  await expect(page.getByText(/couldn't reach|failed|try again/i).first()).toBeVisible();
});

test('the enquiry form explains what is missing', async ({ page }) => {
  await page.goto('/contact');
  await page.getByRole('button', { name: 'Submit Enquiry' }).click();
  await expect(page.locator('form [role=alert]').first()).toBeVisible();
});
