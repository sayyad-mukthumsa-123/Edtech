import { expect, test } from "@playwright/test";
import { expectVisibleTablesFitScrollAreas } from "./helpers/tableLayout.js";

const dashboardResponses = {
  summary: {
    graduation_year: null,
    branch: null,
    total_students: 12,
    placed_count: 8,
    not_placed_count: 3,
    known_status_count: 11,
    unknown_status_count: 1,
    placement_rate: 72.73,
  },
  "status-counts": {
    graduation_year: null,
    branch: null,
    counts: [
      { status: "Placed", student_count: 8 },
      { status: "Not Placed", student_count: 3 },
      { status: null, student_count: 1 },
    ],
  },
  "by-graduation-year": {
    graduation_year: null,
    branch: null,
    missing_group_count: 0,
    groups: [
      {
        group: "graduation_year",
        value: 2025,
        total_students: 12,
        placed_count: 8,
        not_placed_count: 3,
        known_status_count: 11,
        unknown_status_count: 1,
        placement_rate: 72.73,
      },
    ],
  },
  packages: {
    graduation_year: null,
    branch: null,
    valid_package_count: 8,
    average_package_lpa: 7.25,
    median_package_lpa: 6.5,
    highest_package_lpa: 12,
  },
  companies: {
    graduation_year: null,
    branch: null,
    missing_category_count: 0,
    groups: [
      {
        category: "Example Labs",
        placed_student_count: 4,
        valid_package_count: null,
        average_package_lpa: null,
        median_package_lpa: null,
      },
    ],
  },
  "by-branch": {
    graduation_year: null,
    branch: null,
    missing_group_count: 0,
    groups: [
      {
        group: "branch",
        value: "Computer Science",
        total_students: 12,
        placed_count: 8,
        not_placed_count: 3,
        known_status_count: 11,
        unknown_status_count: 1,
        placement_rate: 72.73,
      },
    ],
  },
};

test("dashboard shows API data and keeps unknown statuses visible", async ({
  page,
}) => {
  await page.route("**/api/v1/placement/**", async (route) => {
    const url = new URL(route.request().url());
    const endpoint = url.pathname.split("/").pop();
    const response = dashboardResponses[endpoint];

    if (!response) {
      await route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ detail: "Not found" }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(response),
    });
  });

  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Dashboard", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("12", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Placement summary" }).getByText("72.73%"),
  ).toBeVisible();
  await expect(page.getByText("Missing status")).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Placement status" })
      .getByRole("rowheader", { name: "Placed", exact: true })
      .locator('[aria-hidden="true"]'),
  ).toHaveCSS("background-color", "rgb(22, 163, 74)");
  await expect(
    page
      .getByRole("region", { name: "Placement status" })
      .getByRole("rowheader", { name: "Not Placed", exact: true })
      .locator('[aria-hidden="true"]'),
  ).toHaveCSS("background-color", "rgb(249, 115, 22)");
  await expect(page.getByText("Example Labs")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Graduation year" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Branch" })).toBeVisible();
  await expect(
    page.getByRole("navigation", {
      name: "Graduation year table pagination",
    }),
  ).toHaveCount(0);

  const chartHeights = await page
    .locator(
      'section[aria-label="Placement status"] canvas, section[aria-label="Graduation year"] canvas',
    )
    .evaluateAll((canvases) =>
      canvases.map((canvas) => canvas.getBoundingClientRect().height),
    );
  expect(chartHeights).toEqual([256, 256]);
  await expectVisibleTablesFitScrollAreas(page);

  const statusCard = await page
    .getByRole("region", { name: "Placement status" })
    .boundingBox();
  const graduationCard = await page
    .getByRole("region", { name: "Graduation year" })
    .boundingBox();
  expect(graduationCard.y).toBeGreaterThan(statusCard.y);

  for (const width of [443, 700]) {
    await page.setViewportSize({ width, height: 720 });
    const yearFilter = await page
      .getByRole("combobox", { name: "Graduation year" })
      .boundingBox();
    const branchFilter = await page
      .getByRole("combobox", { name: "Branch" })
      .boundingBox();
    expect(yearFilter.width).toBeGreaterThanOrEqual(176);
    expect(branchFilter.width).toBeGreaterThanOrEqual(208);
  }
  await expect(page.getByRole("button", { name: "Clear" })).toBeVisible();
});

test("dashboard paginates graduation years after ten cohorts", async ({
  page,
}) => {
  const graduationYearGroups = Array.from({ length: 16 }, (_, index) => ({
    ...dashboardResponses["by-graduation-year"].groups[0],
    value: 2011 + index,
  }));

  await page.route("**/api/v1/placement/**", async (route) => {
    const url = new URL(route.request().url());
    const endpoint = url.pathname.split("/").pop();
    const response =
      endpoint === "by-graduation-year"
        ? {
            ...dashboardResponses[endpoint],
            groups: graduationYearGroups,
          }
        : dashboardResponses[endpoint];

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(response),
    });
  });

  await page.goto("/");

  const yearPanel = page.getByRole("region", { name: "Graduation year" });
  const yearRows = yearPanel.getByRole("rowheader");
  await expect(yearRows).toHaveCount(10);
  await expect(yearRows.first()).toHaveText("2011");
  await expect(yearRows.last()).toHaveText("2020");
  await expect(yearPanel.getByText("Showing 1–10 of 16 cohorts")).toBeVisible();

  await page
    .getByRole("button", { name: "Go to page 2" })
    .click();

  await expect(yearRows).toHaveCount(6);
  await expect(yearRows.first()).toHaveText("2021");
  await expect(yearRows.last()).toHaveText("2026");
  await expect(yearPanel.getByText("Showing 11–16 of 16 cohorts")).toBeVisible();
});
