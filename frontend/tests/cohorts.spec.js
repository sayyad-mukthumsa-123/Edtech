import { expect, test } from "@playwright/test";
import { expectVisibleTablesFitScrollAreas } from "./helpers/tableLayout.js";

function summaryForFilters(url) {
  const isFiltered = url.searchParams.has("graduation_year") || url.searchParams.has("branch");

  return {
    total_students: isFiltered ? 8 : 18,
    placed_count: isFiltered ? 6 : 12,
    not_placed_count: isFiltered ? 2 : 5,
    known_status_count: isFiltered ? 8 : 17,
    unknown_status_count: isFiltered ? 0 : 1,
    placement_rate: isFiltered ? 75 : 70.59,
  };
}

function group(value, total, placed, notPlaced) {
  return {
    group: typeof value === "number" ? "graduation_year" : "branch",
    value,
    total_students: total,
    placed_count: placed,
    not_placed_count: notPlaced,
    known_status_count: placed + notPlaced,
    unknown_status_count: total - placed - notPlaced,
    placement_rate:
      placed + notPlaced === 0
        ? null
        : Math.round((placed / (placed + notPlaced)) * 10000) / 100,
  };
}

test("cohort page compares years and branches and explains filtered summaries", async ({
  page,
}) => {
  const requestedUrls = [];

  await page.route("**/api/v1/placement/**", async (route) => {
    const url = new URL(route.request().url());
    requestedUrls.push(url);
    const endpoint = url.pathname.split("/").pop();
    let response;

    if (endpoint === "summary") {
      response = summaryForFilters(url);
    } else if (endpoint === "by-graduation-year") {
      response = {
        missing_group_count: 0,
        groups: url.searchParams.has("graduation_year")
          ? [group(2025, 8, 6, 2)]
          : [group(2025, 8, 6, 2), group(2024, 10, 6, 3)],
      };
    } else if (endpoint === "by-branch") {
      response = {
        missing_group_count: 1,
        groups: url.searchParams.has("branch")
          ? [group("Computer Science", 8, 6, 2)]
          : [group("Computer Science", 8, 6, 2), group("Mechanical", 9, 6, 3)],
      };
    } else {
      response = { detail: "Not found" };
    }

    await route.fulfill({
      status: endpoint === "summary" || endpoint.startsWith("by-") ? 200 : 404,
      contentType: "application/json",
      body: JSON.stringify(response),
    });
  });

  await page.goto("/cohorts");

  await expect(
    page.getByRole("heading", { name: "Cohort Comparison", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("Computer Science", { exact: true })).toBeVisible();
  await expect(page.getByText("70.59%", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("navigation", {
      name: "graduation year table pagination",
    }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Records missing branch: 1", { exact: true }),
  ).toBeVisible();
  await expectVisibleTablesFitScrollAreas(page);

  await page.getByRole("combobox", { name: "Graduation year" }).click();
  await page.getByRole("option", { name: "2025" }).click();

  await expect(
    page.getByText(
      "The graduation-year filter is set to 2025. This is a filtered cohort summary, not a comparison across years.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByText("Compare branches within the 2025 graduation cohort.", {
      exact: true,
    }),
  ).toBeVisible();
  expect(
    requestedUrls.some(
      (url) =>
        url.pathname.endsWith("/by-branch") &&
        url.searchParams.get("graduation_year") === "2025",
    ),
  ).toBe(true);
});

test("cohort graduation-year table paginates after ten cohorts", async ({
  page,
}) => {
  const graduationYearGroups = Array.from({ length: 16 }, (_, index) =>
    group(2011 + index, 20, 10, 5),
  );

  await page.route("**/api/v1/placement/**", async (route) => {
    const url = new URL(route.request().url());
    const endpoint = url.pathname.split("/").pop();
    let response;

    if (endpoint === "summary") {
      response = summaryForFilters(url);
    } else if (endpoint === "by-graduation-year") {
      response = { missing_group_count: 0, groups: graduationYearGroups };
    } else if (endpoint === "by-branch") {
      response = {
        missing_group_count: 0,
        groups: [group("Computer Science", 20, 10, 5)],
      };
    } else {
      response = { detail: "Not found" };
    }

    await route.fulfill({
      status: endpoint === "summary" || endpoint.startsWith("by-") ? 200 : 404,
      contentType: "application/json",
      body: JSON.stringify(response),
    });
  });

  await page.goto("/cohorts");

  const yearPanel = page.getByRole("region", {
    name: "Graduation year comparison",
  });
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
