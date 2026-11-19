import { expect, test } from "@playwright/test";
import { expectVisibleTablesFitScrollAreas } from "./helpers/tableLayout.js";

test("employers page displays category tabs and job-role package metrics", async ({
  page,
}) => {
  await page.route("**/api/v1/placement/**", async (route) => {
    const url = new URL(route.request().url());
    const endpoint = url.pathname.split("/").pop();
    let response;

    if (endpoint === "companies") {
      response = {
        groups: [
          {
            category: "Northwind Systems",
            placed_student_count: 12,
            valid_package_count: null,
            average_package_lpa: null,
            median_package_lpa: null,
          },
        ],
        missing_category_count: 1,
      };
    } else if (endpoint === "job-roles") {
      response = {
        groups: [
          {
            category: "Software Engineer",
            placed_student_count: 8,
            valid_package_count: 7,
            average_package_lpa: 8.25,
            median_package_lpa: 7.5,
          },
        ],
        missing_category_count: 0,
      };
    } else if (endpoint === "locations") {
      response = {
        groups: [
          {
            category: "Bengaluru",
            placed_student_count: 5,
            valid_package_count: null,
            average_package_lpa: null,
            median_package_lpa: null,
          },
        ],
        missing_category_count: 0,
      };
    } else if (endpoint === "by-graduation-year") {
      response = {
        groups: [{ group: "graduation_year", value: 2025 }],
        missing_group_count: 0,
      };
    } else {
      response = {
        groups: [{ group: "branch", value: "Computer Science" }],
        missing_group_count: 0,
      };
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(response),
    });
  });

  await page.goto("/employers");

  await expect(
    page.getByRole("heading", {
      name: "Employers & Opportunities",
      level: 1,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Northwind Systems", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Placed records without a company: 1", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "companies table pagination" }),
  ).toHaveCount(0);
  await expectVisibleTablesFitScrollAreas(page);

  await page.getByRole("tab", { name: "Job Roles" }).click();

  await expect(
    page.getByRole("tabpanel", { name: "Job Roles" }),
  ).toBeVisible();
  await expect(
    page.getByText("Software Engineer", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("columnheader", { name: "Valid packages" }),
  ).toBeVisible();
  await expect(page.getByText("8.25 LPA", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "job roles table pagination" }),
  ).toHaveCount(0);
  await expectVisibleTablesFitScrollAreas(page);

  await page.getByRole("tab", { name: "Locations" }).click();
  await expect(page.getByText("Bengaluru", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "locations table pagination" }),
  ).toHaveCount(0);
  await expectVisibleTablesFitScrollAreas(page);
});

test("company table paginates results after ten companies", async ({ page }) => {
  const companies = Array.from({ length: 16 }, (_, index) => ({
    category: `Company ${index + 1}`,
    placed_student_count: 100 - index,
    valid_package_count: null,
    average_package_lpa: null,
    median_package_lpa: null,
  }));

  await page.route("**/api/v1/placement/**", async (route) => {
    const endpoint = new URL(route.request().url()).pathname.split("/").pop();
    const response =
      endpoint === "companies"
        ? { groups: companies, missing_category_count: 0 }
        : endpoint === "job-roles" || endpoint === "locations"
          ? { groups: [], missing_category_count: 0 }
          : {
              groups: [
                {
                  group: endpoint === "by-graduation-year" ? "graduation_year" : "branch",
                  value: endpoint === "by-graduation-year" ? 2025 : "Computer Science",
                },
              ],
              missing_group_count: 0,
            };

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(response),
    });
  });

  await page.goto("/employers");

  const companiesPanel = page.getByRole("region", {
    name: "Companies breakdown",
  });
  const companyRows = companiesPanel.getByRole("rowheader");
  await expect(companyRows).toHaveCount(10);
  await expect(companyRows.first()).toHaveText("Company 1");
  await expect(companyRows.last()).toHaveText("Company 10");
  await expect(companiesPanel.getByText("Showing 1–10 of 16 companies")).toBeVisible();

  await page.getByRole("button", { name: "Go to page 2" }).click();

  await expect(companyRows).toHaveCount(6);
  await expect(companyRows.first()).toHaveText("Company 11");
  await expect(companyRows.last()).toHaveText("Company 16");
  await expect(companiesPanel.getByText("Showing 11–16 of 16 companies")).toBeVisible();
  await expect(
    companiesPanel.getByRole("cell", { name: "11", exact: true }),
  ).toBeVisible();
});

test("job-role and location tables paginate results after ten categories", async ({
  page,
}) => {
  const jobRoles = Array.from({ length: 16 }, (_, index) => ({
    category: `Role ${index + 1}`,
    placed_student_count: 100 - index,
    valid_package_count: 100 - index,
    average_package_lpa: 8,
    median_package_lpa: 7,
  }));
  const locations = Array.from({ length: 16 }, (_, index) => ({
    category: `Location ${index + 1}`,
    placed_student_count: 100 - index,
    valid_package_count: null,
    average_package_lpa: null,
    median_package_lpa: null,
  }));

  await page.route("**/api/v1/placement/**", async (route) => {
    const endpoint = new URL(route.request().url()).pathname.split("/").pop();
    const responses = {
      companies: { groups: [], missing_category_count: 0 },
      "job-roles": { groups: jobRoles, missing_category_count: 0 },
      locations: { groups: locations, missing_category_count: 0 },
      "by-graduation-year": {
        groups: [{ group: "graduation_year", value: 2025 }],
        missing_group_count: 0,
      },
      "by-branch": {
        groups: [{ group: "branch", value: "Computer Science" }],
        missing_group_count: 0,
      },
    };

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(responses[endpoint]),
    });
  });

  await page.goto("/employers");

  await page.getByRole("tab", { name: "Job Roles" }).click();
  const jobRolesPanel = page.getByRole("region", {
    name: "Job Roles breakdown",
  });
  const jobRoleRows = jobRolesPanel.getByRole("rowheader");
  await expect(jobRoleRows).toHaveCount(10);
  await expect(jobRoleRows.first()).toHaveText("Role 1");
  await expect(jobRoleRows.last()).toHaveText("Role 10");
  await expect(
    jobRolesPanel.getByText("Showing 1–10 of 16 job roles"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Go to page 2" }).click();
  await expect(jobRoleRows.first()).toHaveText("Role 11");
  await expect(
    jobRolesPanel.getByRole("cell", { name: "11", exact: true }),
  ).toBeVisible();

  await page.getByRole("tab", { name: "Locations" }).click();
  const locationsPanel = page.getByRole("region", {
    name: "Locations breakdown",
  });
  const locationRows = locationsPanel.getByRole("rowheader");
  await expect(locationRows).toHaveCount(10);
  await expect(locationRows.first()).toHaveText("Location 1");
  await expect(
    locationsPanel.getByText("Showing 1–10 of 16 locations"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Go to page 2" }).click();
  await expect(locationRows).toHaveCount(6);
  await expect(locationRows.first()).toHaveText("Location 11");
  await expect(locationRows.last()).toHaveText("Location 16");
  await expect(
    locationsPanel.getByRole("cell", { name: "11", exact: true }),
  ).toBeVisible();
});
