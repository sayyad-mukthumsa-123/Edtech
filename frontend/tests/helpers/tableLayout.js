import { expect } from "@playwright/test";

export async function expectVisibleTablesFitScrollAreas(page) {
  const tables = page.locator("table:visible");
  await expect(tables.first()).toBeVisible();

  for (let index = 0; index < (await tables.count()); index += 1) {
    const table = tables.nth(index);
    const tableBounds = await table.boundingBox();
    const scrollAreaBounds = await table.locator("xpath=..").boundingBox();
    const scrollAreaSize = await table.locator("xpath=..").evaluate((element) => ({
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
    }));
    const viewportWidth = await page.evaluate(
      () => document.documentElement.clientWidth,
    );

    expect(tableBounds).not.toBeNull();
    expect(scrollAreaBounds).not.toBeNull();
    expect(tableBounds.x).toBeGreaterThanOrEqual(scrollAreaBounds.x - 1);
    expect(tableBounds.x + tableBounds.width).toBeLessThanOrEqual(
      scrollAreaBounds.x + scrollAreaSize.scrollWidth + 1,
    );
    expect(scrollAreaBounds.x + scrollAreaBounds.width).toBeLessThanOrEqual(
      viewportWidth + 1,
    );
    expect(scrollAreaSize.scrollWidth).toBeGreaterThanOrEqual(
      scrollAreaSize.clientWidth,
    );
  }
}
