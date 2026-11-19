import { expect, test } from "@playwright/test";
import { expectVisibleTablesFitScrollAreas } from "./helpers/tableLayout.js";

async function mockCompensationApi(page, responses, requestedUrls = []) {
  await page.route("**/api/v1/placement/**", async (route) => {
    const url = new URL(route.request().url());
    requestedUrls.push(url);
    const endpoint = url.pathname.split("/").pop();
    const response =
      responses[endpoint] ||
      (endpoint === "by-graduation-year"
        ? {
            groups: [{ group: "graduation_year", value: 2025 }],
            missing_group_count: 0,
          }
        : {
            groups: [{ group: "branch", value: "Computer Science" }],
            missing_group_count: 0,
          });

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(response),
    });
  });
}

test("compensation page shows package coverage and role-level comparisons", async ({
  page,
}) => {
  const requestedUrls = [];
  await mockCompensationApi(
    page,
    {
      packages: {
        valid_package_count: 7,
        average_package_lpa: 8.5,
        median_package_lpa: 8,
        highest_package_lpa: 12,
      },
      "job-roles": {
        groups: [
          {
            category: "Software Engineer",
            placed_student_count: 8,
            valid_package_count: 5,
            average_package_lpa: 8.5,
            median_package_lpa: 7.75,
          },
          {
            category: "Data Analyst",
            placed_student_count: 3,
            valid_package_count: 0,
            average_package_lpa: null,
            median_package_lpa: null,
          },
        ],
        missing_category_count: 1,
      },
    },
    requestedUrls,
  );

  await page.goto("/compensation");

  await expect(
    page.getByRole("heading", { name: "Compensation", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByText("8.50 LPA", { exact: true }),
  ).toHaveCount(2);
  await expect(page.getByText("8.00 LPA", { exact: true })).toBeVisible();
  await expect(page.getByText("12.00 LPA", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Based on 7 valid packages from placed records.", {
      exact: true,
    }),
  ).toHaveCount(3);

  const rolePanel = page.getByRole("region", {
    name: "Compensation by job role",
  });
  await expect(
    rolePanel.getByRole("img", {
      name: "Average and median package by job role, in LPA",
    }),
  ).toBeVisible();
  const engineerRow = rolePanel
    .getByRole("row")
    .filter({ hasText: "Software Engineer" });
  await expect(engineerRow).toContainText("5");
  await expect(engineerRow).toContainText("8.50 LPA");
  await expect(engineerRow).toContainText("7.75 LPA");
  const analystRow = rolePanel
    .getByRole("row")
    .filter({ hasText: "Data Analyst" });
  await expect(analystRow).toContainText("0");
  await expect(analystRow).toContainText("—");
  await expectVisibleTablesFitScrollAreas(page);
  await expect(
    page.getByRole("navigation", {
      name: "Job role compensation table pagination",
    }),
  ).toHaveCount(0);

  await page.getByRole("combobox", { name: "Graduation year" }).click();
  await page.getByRole("option", { name: "2025" }).click();
  await expect
    .poll(() =>
      requestedUrls.some(
      (url) =>
        url.pathname.endsWith("/packages") &&
        url.searchParams.get("graduation_year") === "2025",
      ),
    )
    .toBe(true);
  await expect
    .poll(() =>
      requestedUrls.some(
      (url) =>
        url.pathname.endsWith("/job-roles") &&
        url.searchParams.get("graduation_year") === "2025",
      ),
    )
    .toBe(true);
});

test("compensation page explains when there are no valid packages", async ({
  page,
}) => {
  await mockCompensationApi(page, {
    packages: {
      valid_package_count: 0,
      average_package_lpa: null,
      median_package_lpa: null,
      highest_package_lpa: null,
    },
    "job-roles": {
      groups: [
        {
          category: "Graduate Trainee",
          placed_student_count: 2,
          valid_package_count: 0,
          average_package_lpa: null,
          median_package_lpa: null,
        },
      ],
      missing_category_count: 0,
    },
  });

  await page.goto("/compensation");

  await expect(
    page.getByText("No valid package values match the selected filters.", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("No valid package values are available by job role"),
  ).toBeVisible();
  await expect(page.getByText("Graduate Trainee", { exact: true })).toBeVisible();
});

test("compensation job-role table paginates after ten roles", async ({
  page,
}) => {
  const groups = Array.from({ length: 11 }, (_, index) => ({
    category: `Role ${index + 1}`,
    placed_student_count: 20 - index,
    valid_package_count: 20 - index,
    average_package_lpa: 8 + index,
    median_package_lpa: 7 + index,
  }));
  await mockCompensationApi(page, {
    packages: {
      valid_package_count: 11,
      average_package_lpa: 12,
      median_package_lpa: 12,
      highest_package_lpa: 18,
    },
    "job-roles": { groups, missing_category_count: 0 },
  });

  await page.goto("/compensation");

  const rolePanel = page.getByRole("region", {
    name: "Compensation by job role",
  });
  const rows = rolePanel.getByRole("row");
  await expect(rows).toHaveCount(11);
  await expect(rows.nth(1).getByRole("cell").first()).toHaveText("1");
  await expect(rows.nth(10)).toContainText("Role 10");
  await expect(
    rolePanel.getByText("Showing 1–10 of 11 job roles"),
  ).toBeVisible();

  await rolePanel
    .getByRole("button", { name: "Go to page 2" })
    .click();

  await expect(rows).toHaveCount(2);
  await expect(rows.nth(1)).toContainText("Role 11");
  await expect(rows.nth(1).getByRole("cell").first()).toHaveText("11");
  await expect(
    rolePanel.getByText("Showing 11–11 of 11 job roles"),
  ).toBeVisible();
});
