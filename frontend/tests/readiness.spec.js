import { expect, test } from "@playwright/test";
import { expectVisibleTablesFitScrollAreas } from "./helpers/tableLayout.js";

test("student readiness displays filtered comparisons and summary counts", async ({
  page,
}) => {
  const requestedDimensionUrls = [];

  await page.route("**/api/v1/placement/**", async (route) => {
    const url = new URL(route.request().url());
    const endpoint = url.pathname.split("/").pop();
    let response;

    if (url.pathname.includes("/by-group/")) {
      requestedDimensionUrls.push(url);
      const cgpaGroups = [
        { value: 10, total_students: 2, placed_count: 1, not_placed_count: 1 },
        { value: 9, total_students: 3, placed_count: 2, not_placed_count: 0 },
        { value: 8.99, total_students: 2, placed_count: 1, not_placed_count: 1 },
        { value: 8, total_students: 1, placed_count: 0, not_placed_count: 1 },
        { value: 7, total_students: 1, placed_count: 1, not_placed_count: 0 },
        { value: 6, total_students: 1, placed_count: 0, not_placed_count: 0 },
        { value: 5.99, total_students: 2, placed_count: 0, not_placed_count: 1 },
        { value: 10.01, total_students: 1, placed_count: 1, not_placed_count: 0 },
      ];
      response = {
        groups: [
          ...(endpoint === "cgpa"
            ? cgpaGroups.map((group) => ({
                group: "cgpa",
                ...group,
                known_status_count:
                  group.placed_count + group.not_placed_count,
                unknown_status_count:
                  group.total_students -
                  group.placed_count -
                  group.not_placed_count,
                placement_rate:
                  group.placed_count + group.not_placed_count === 0
                    ? null
                    : Math.round(
                        (group.placed_count /
                          (group.placed_count + group.not_placed_count)) *
                          10000,
                      ) / 100,
              }))
            : [
                {
                  group: endpoint,
                  value: endpoint === "internship" ? "Yes" : 1,
                  total_students: 8,
                  placed_count: 6,
                  not_placed_count: 1,
                  known_status_count: 7,
                  unknown_status_count: 1,
                  placement_rate: 85.71,
                },
              ]),
        ],
        missing_group_count: 2,
      };
    } else if (endpoint === "internship-gap") {
      response = {
        internship_groups: [
          {
            group: "internship",
            value: "Yes",
            total_students: 8,
            placed_count: 6,
            not_placed_count: 1,
            known_status_count: 7,
            unknown_status_count: 1,
            placement_rate: 85.71,
          },
          {
            group: "internship",
            value: "No",
            total_students: 5,
            placed_count: 2,
            not_placed_count: 3,
            known_status_count: 5,
            unknown_status_count: 0,
            placement_rate: 40,
          },
        ],
        placement_rate_gap_percentage_points: 45.71,
        excluded_internship_count: 2,
      };
    } else if (endpoint === "academic-summary") {
      response = {
        groups: [
          {
            placement_status: "Placed",
            student_count: 8,
            average_class_10_percentage: 82.5,
            class_10_count: 6,
            average_class_12_percentage: 78,
            class_12_count: 5,
            average_cgpa: 7.8,
            cgpa_count: 7,
          },
          {
            placement_status: null,
            student_count: 1,
            average_class_10_percentage: null,
            class_10_count: 0,
            average_class_12_percentage: null,
            class_12_count: 0,
            average_cgpa: null,
            cgpa_count: 0,
          },
        ],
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

  await page.goto("/readiness");

  await expect(
    page.getByRole("heading", { name: "Student Readiness", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByText("85.71%", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("+45.71 percentage points", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/2 records with missing or non-Yes\/No internship values/),
  ).toBeVisible();
  await expect(page.getByText("82.50% (n=6)", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Unknown / missing status", { exact: true }),
  ).toBeVisible();
  await expectVisibleTablesFitScrollAreas(page);

  await page.getByRole("tab", { name: "Active backlogs" }).click();
  await expect(
    page.getByRole("tabpanel", { name: "Active backlogs" }),
  ).toBeVisible();
  await expect(
    page.getByRole("tabpanel", { name: "Active backlogs" }).getByRole(
      "columnheader",
      { name: "Known status", exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByText("Records missing active backlogs: 2", { exact: true }),
  ).toBeVisible();
  await expectVisibleTablesFitScrollAreas(page);

  expect(
    requestedDimensionUrls.some((url) =>
      url.pathname.endsWith("/by-group/active_backlogs"),
    ),
  ).toBe(true);

  await page.getByRole("tab", { name: "CGPA" }).click();
  const cgpaPanel = page.getByRole("tabpanel", { name: "CGPA" });
  await expect(
    cgpaPanel.getByRole("rowheader", {
      name: "9.0 – 10.0 (Outstanding)",
    }),
  ).toBeVisible();
  await expectVisibleTablesFitScrollAreas(page);
  await expect(
    cgpaPanel.getByRole("rowheader", { name: "8.0 – 8.9 (Excellent)" }),
  ).toBeVisible();
  await expect(
    cgpaPanel.getByRole("rowheader", {
      name: "7.0 – 7.9 (Good / Distinction)",
    }),
  ).toBeVisible();
  await expect(
    cgpaPanel.getByRole("rowheader", {
      name: "6.0 – 6.9 (Average / First Class)",
    }),
  ).toBeVisible();
  await expect(
    cgpaPanel.getByRole("rowheader", {
      name: "Below 6.0 (Below Average / Pass to Re-appear)",
    }),
  ).toBeVisible();
  const outstandingRow = cgpaPanel
    .getByRole("row")
    .filter({ hasText: "9.0 – 10.0 (Outstanding)" });
  await expect(outstandingRow).toContainText("5");
  await expect(outstandingRow).toContainText("3");
  await expect(
    page.getByText(/1 record has CGPA values outside the specified bands/),
  ).toBeVisible();
});
