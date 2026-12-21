/// <reference types="node" />
import { expect, Page, test } from '@playwright/test';
import path from 'node:path';

const PHOTO = path.resolve('assets/images/favicon.png');
const POINTS_FOR_TOPS = 36;
const KG_FOR_TOPS = 3.6;

async function signIn(page: Page, email: string) {
  await page.getByLabel('Student email').fill(email);
  await page.getByLabel('Password').fill('e2e-password');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function signOutFromHome(page: Page) {
  await page.getByLabel('Open menu').first().click();
  await page.getByText('Sign out', { exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
}

async function goToTab(page: Page, label: string, pathname: RegExp) {
  await page.getByRole('tab', { name: label }).click();
  await expect(page).toHaveURL(pathname);
}

async function leaveItemDetail(page: Page, title: string) {
  // Item detail hides the tab bar and its back button has no accessible label.
  // Scope to the detail screen's root so this does not click a mounted tab screen.
  const detailTitle = page.getByText(title, { exact: true }).last();
  await expect(detailTitle).toBeVisible();
  await detailTitle.locator('xpath=../../..').getByRole('button').first().click();
  await expect(page).toHaveURL(/\/(?:list|)$/);
}

async function openListing(page: Page, title: string) {
  await page.getByPlaceholder('Search for an item').fill(title);
  await page.getByText(title, { exact: true }).first().click();
  await expect(page.getByText(title, { exact: true }).last()).toBeVisible();
}

async function confirmSwap(page: Page, title: string) {
  const swap = page
    .getByRole('button', { name: `Open ${title}`, exact: true })
    .first()
    .locator('xpath=..');
  await swap.getByRole('button', { name: 'Confirm hand-over', exact: true }).click();
}

async function readStat(page: Page, label: string): Promise<number> {
  const statLabel = page.getByText(label, { exact: true });

  const valueLocator =
    label === 'Carbon Points Earned'
      ? statLabel.locator('xpath=preceding-sibling::*[1]')
      : statLabel.locator('xpath=preceding-sibling::*[1]/*[1]');

  const value = await valueLocator.innerText();

  return Number(value.trim().replaceAll(',', ''));
}

async function openAdminFromHome(page: Page) {
  await page.getByLabel('Open menu').first().click();
  await page.getByRole('button', { name: 'Admin dashboard', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Admin dashboard', exact: true })).toBeVisible();
  await expect(page.getByText('Saved (once per swap)', { exact: true })).toBeVisible();
}

test.setTimeout(120_000);

test('completes an exchange between two demo users in one browser page', async ({ page }) => {
  const title = `E2E exchange ${Date.now()}`;

  // Expo ImagePicker creates a temporary file input and dispatches a synthetic
  // click. Chromium cancels that synthetic picker in headless mode, causing
  // Expo to remove the input before Playwright can provide the test photo.
  // Keep the real app-created input mounted; setInputFiles still drives its
  // normal change event and the app's photo state remains exercised.
  await page.addInitScript(() => {
    const dispatchEvent = HTMLInputElement.prototype.dispatchEvent;
    HTMLInputElement.prototype.dispatchEvent = function (event) {
      if (this.type === 'file' && event.type === 'click') {
        return true;
      }
      return dispatchEvent.call(this, event);
    };
  });

  await page.goto('/login');
  await signIn(page, 'e2e.student@mumail.ie');
  await openAdminFromHome(page);
  const campusPointsBefore = await readStat(page, 'Credits issued (points)');
  const campusKgBefore = await readStat(page, 'Saved (once per swap)');
  await page.getByLabel('Go back').click();
  await expect(page).toHaveURL(/\/$/);

  await goToTab(page, 'List', /\/list$/);
  await page.getByTestId('title-input').fill(title);
  await page.getByTestId('pickup-input').fill('Library entrance, 5pm Friday');

  const fileInput = page.locator('input[data-testid="file-input"]');
  const inputAttached = fileInput.waitFor({ state: 'attached' });
  await page.getByRole('button', { name: 'Add photos' }).click({ force: true });
  await inputAttached;
  await fileInput.setInputFiles(PHOTO);
  await expect(page.getByText(/1 of 3 photos/)).toBeVisible();

  await page.getByText('Clothes', { exact: true }).last().click();
  await page.getByText('Tops', { exact: true }).last().click();
  await page.getByText('Men', { exact: true }).last().click();
  await page.getByText('Good', { exact: true }).last().click();
  await page.getByText('M', { exact: true }).last().click();
  await page.getByRole('button', { name: 'List item' }).click();
  await expect(page.getByText(title, { exact: true }).last()).toBeVisible();

  await leaveItemDetail(page, title);
  await goToTab(page, 'Home', /\/$/);
  await signOutFromHome(page);

  await signIn(page, 'randomuser99@mumail.ie');
  await openListing(page, title);
  await page.getByRole('button', { name: 'Request', exact: true }).click();
  await expect(page.getByText('Request sent to @username123', { exact: true })).toBeVisible();

  await leaveItemDetail(page, title);
  await goToTab(page, 'Home', /\/$/);
  await signOutFromHome(page);

  await signIn(page, 'e2e.student@mumail.ie');
  await goToTab(page, 'Wardrobe', /\/wardrobe(?:\?.*)?$/);
  await page.getByText('Scheduled', { exact: true }).click();
  await page.getByText('Requests', { exact: true }).click();
  await expect(page.getByText(`@randomuser99 wants your ${title}`, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Accept', exact: true }).first().click();

  await goToTab(page, 'Home', /\/$/);
  await signOutFromHome(page);

  await signIn(page, 'randomuser99@mumail.ie');
  await goToTab(page, 'Wardrobe', /\/wardrobe(?:\?.*)?$/);
  await page.getByText('Scheduled', { exact: true }).click();
  await page.getByText('Upcoming', { exact: true }).click();
  await expect(page.getByText(title, { exact: true }).last()).toBeVisible();
  await confirmSwap(page, title);
  await expect(
    page
      .getByText(`You’ve confirmed. Waiting for @username123 to confirm.`, { exact: true })
      .last(),
  ).toBeVisible();

  await goToTab(page, 'Home', /\/$/);
  await signOutFromHome(page);

  await signIn(page, 'e2e.student@mumail.ie');
  await goToTab(page, 'Wardrobe', /\/wardrobe(?:\?.*)?$/);
  await page.getByText('Scheduled', { exact: true }).click();
  await page.getByText('Upcoming', { exact: true }).click();
  await confirmSwap(page, title);
  await page.getByText('History', { exact: true }).click();
  await expect(
    page.getByText(`Swapped · you both earned ${POINTS_FOR_TOPS} points`, { exact: true }).last(),
  ).toBeVisible();

  await page.getByText('My items', { exact: true }).click();
  await page.getByText('Completed', { exact: true }).click();
  await expect(page.getByText(title, { exact: true }).last()).toBeVisible();

  await goToTab(page, 'Profile', /\/profile(?:\?.*)?$/);
  await expect(page.getByText('Carbon Points Earned', { exact: true })).toBeVisible();
  const giverPoints = await readStat(page, 'Carbon Points Earned');
  expect(giverPoints).toBe(763 + POINTS_FOR_TOPS);

  await goToTab(page, 'Home', /\/$/);
  await signOutFromHome(page);
  await signIn(page, 'randomuser99@mumail.ie');
  await goToTab(page, 'Profile', /\/profile(?:\?.*)?$/);
  await expect(page.getByText('Carbon Points Earned', { exact: true })).toBeVisible();
  const receiverPoints = await readStat(page, 'Carbon Points Earned');
  expect(receiverPoints).toBe(122 + POINTS_FOR_TOPS);

  await goToTab(page, 'Home', /\/$/);
  await signOutFromHome(page);
  await signIn(page, 'e2e.student@mumail.ie');
  await openAdminFromHome(page);
  expect(await readStat(page, 'Credits issued (points)')).toBe(
    campusPointsBefore + POINTS_FOR_TOPS * 2,
  );
  expect(await readStat(page, 'Saved (once per swap)')).toBeCloseTo(
    campusKgBefore + KG_FOR_TOPS,
    5,
  );
});
