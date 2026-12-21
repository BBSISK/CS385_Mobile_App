import { expect, test } from '@playwright/test';

test('opens the web app and logs in as the demo user', async ({ page }) => {
  const firebaseRequests: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (
      /firebaseio\.com|firebasestorage|firebasedatabase|cloudfunctions\.net|firestore\.googleapis\.com|identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com/i.test(
        url,
      )
    ) {
      firebaseRequests.push(url);
    }
  });

  await page.goto('/login');
  await expect(page.getByText('Welcome back', { exact: true })).toBeVisible();
  await expect(page.getByText(/Demo mode: there are no real accounts/)).toBeVisible();

  await page.getByLabel('Student email').fill('e2e.student@mumail.ie');
  await page.getByLabel('Password').fill('e2e-password');
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText('Denim jacket')).toBeVisible();
  expect(firebaseRequests).toEqual([]);
});
