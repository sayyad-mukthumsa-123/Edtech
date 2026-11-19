import { expect, test } from "@playwright/test";
import { expectVisibleTablesFitScrollAreas } from "./helpers/tableLayout.js";

const record = {
  Student_ID: "STU-RESP-001",
  Gender: "Female",
  Branch: "Computer Science",
  Graduation_Year: 2025,
  Class_10_Percentage: 91,
  Class_12_Percentage: 88,
  CGPA: 8.7,
  Active_Backlogs: 0,
  Internship: "Yes",
  Projects: 2,
  Certifications: 1,
  Placement_Status: "Placed",
  Company: "Northwind Systems",
  Job_Role: "Software Engineer",
  Package_LPA: 8.5,
  Placement_Type: "Full-time",
  Placement_Season: "2025",
  Location: "Bengaluru",
};
const studentRecords = Array.from({ length: 2000 }, (_, index) => ({
  ...record,
  Student_ID: `STU-RESP-${String(index + 1).padStart(4, "0")}`,
}));
const studentDetailRecord = {
  ...record,
  Student_ID: "STU-RESP-001",
  Branch: "ComputerEngineeringAndElectricalEngineering".repeat(3),
  Company: "NorthwindSystems".repeat(4),
  Job_Role: "SeniorGraduateSoftwareEngineer".repeat(3),
};

function group(value, groupName) {
  return {
    group: groupName,
    value,
    total_students: 12,
    placed_count: 8,
    not_placed_count: 3,
    known_status_count: 11,
    unknown_status_count: 1,
    placement_rate: 72.73,
  };
}

const analyticsResponses = {
  summary: {
    total_students: 12,
    placed_count: 8,
    not_placed_count: 3,
    known_status_count: 11,
    unknown_status_count: 1,
    placement_rate: 72.73,
  },
  "status-counts": {
    counts: [
      { status: "Placed", student_count: 8 },
      { status: "Not Placed", student_count: 3 },
      { status: null, student_count: 1 },
    ],
  },
  "by-graduation-year": {
    groups: [group(2025, "graduation_year")],
    missing_group_count: 0,
  },
  "by-branch": {
    groups: [group("Computer Science", "branch")],
    missing_group_count: 0,
  },
  packages: {
    valid_package_count: 7,
    average_package_lpa: 8.5,
    median_package_lpa: 8,
    highest_package_lpa: 12,
  },
  companies: {
    groups: [
      {
        category: "Northwind Systems",
        placed_student_count: 8,
        valid_package_count: 7,
        average_package_lpa: 8.5,
        median_package_lpa: 8,
      },
    ],
    missing_category_count: 0,
  },
  "job-roles": {
    groups: [
      {
        category: "Software Engineer",
        placed_student_count: 8,
        valid_package_count: 7,
        average_package_lpa: 8.5,
        median_package_lpa: 8,
      },
    ],
    missing_category_count: 0,
  },
  locations: {
    groups: [
      {
        category: "Bengaluru",
        placed_student_count: 8,
        valid_package_count: null,
        average_package_lpa: null,
        median_package_lpa: null,
      },
    ],
    missing_category_count: 0,
  },
  internship: {
    groups: [
      {
        ...group("Yes", "internship"),
        total_students: 8,
        placed_count: 6,
        not_placed_count: 1,
        known_status_count: 7,
        unknown_status_count: 1,
        placement_rate: 85.71,
      },
    ],
    missing_group_count: 0,
  },
  "internship-gap": {
    internship_groups: [
      {
        ...group("Yes", "internship"),
        total_students: 8,
        placed_count: 6,
        not_placed_count: 1,
        known_status_count: 7,
        unknown_status_count: 1,
        placement_rate: 85.71,
      },
      {
        ...group("No", "internship"),
        total_students: 4,
        placed_count: 2,
        not_placed_count: 2,
        known_status_count: 4,
        unknown_status_count: 0,
        placement_rate: 50,
      },
    ],
    placement_rate_gap_percentage_points: 35.71,
    excluded_internship_count: 0,
  },
  "academic-summary": {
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
    ],
  },
};

const routes = [
  { path: "/", heading: "Dashboard", hasTable: true },
  { path: "/cohorts", heading: "Cohort Comparison", hasTable: true },
  {
    path: "/employers",
    heading: "Employers & Opportunities",
    hasTable: true,
  },
  { path: "/readiness", heading: "Student Readiness", hasTable: true },
  { path: "/compensation", heading: "Compensation", hasTable: true },
  { path: "/students", heading: "Student Records", hasTable: true },
  {
    path: "/students/STU-RESP-001",
    heading: "STU-RESP-001",
    hasTable: false,
  },
  { path: "/responsive-not-found", heading: "Page not found", hasTable: false },
];

async function mockResponsiveApi(page) {
  await page.route("**/api/v1/placement/**", async (route) => {
    const url = new URL(route.request().url());
    const endpoint = url.pathname.split("/").pop();
    const response =
      analyticsResponses[endpoint] ||
      (url.pathname.includes("/by-group/")
        ? {
            groups: [
              {
                ...group(1, endpoint),
                total_students: 8,
                placed_count: 6,
                not_placed_count: 1,
                known_status_count: 7,
                unknown_status_count: 1,
                placement_rate: 85.71,
              },
            ],
            missing_group_count: 0,
          }
        : {});

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(response),
    });
  });

  await page.route("**/placements", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(studentRecords),
    });
  });

  await page.route("**/placements/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(studentDetailRecord),
    });
  });
}

test("all routes reflow without page overflow across device widths", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await mockResponsiveApi(page);

  for (const width of [320, 390, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 });

    for (const route of routes) {
      await page.goto(route.path);
      await page.waitForLoadState("networkidle");
      await expect(
        page.getByRole("heading", { name: route.heading, level: 1 }),
      ).toBeVisible();

      const documentWidths = await page.evaluate(() => ({
        client: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
      }));
      const overflowingElements = await page.evaluate(() =>
        Array.from(document.querySelectorAll("body *"))
          .map((element) => {
            const bounds = element.getBoundingClientRect();
            return {
              tag: element.tagName,
              className:
                typeof element.className === "string" ? element.className : "",
              right: Math.round(bounds.right),
              width: Math.round(bounds.width),
            };
          })
          .filter((element) => element.right > document.documentElement.clientWidth + 1)
          .slice(0, 40),
      );
      expect(
        documentWidths.scroll,
        JSON.stringify(overflowingElements),
      ).toBeLessThanOrEqual(documentWidths.client + 1);

      if (width < 768) {
        await expect(
          page.getByRole("button", { name: "Open main navigation" }),
        ).toBeVisible();
      } else {
        await expect(
          page.getByRole("button", { name: "Open main navigation" }),
        ).toBeHidden();
        await expect(
          page.getByRole("navigation", { name: "Main navigation" }),
        ).toBeVisible();
      }

      if (route.hasTable) {
        await expectVisibleTablesFitScrollAreas(page);
        if (width < 1280) {
          await expect(
            page
              .getByText(
                "On narrow screens, scroll horizontally to view all columns.",
                { exact: true },
              )
              .first(),
          ).toBeVisible();
        }
      }

      const filterControls = await page.getByRole("combobox").evaluateAll(
        (elements) =>
          elements.map((element) => {
            const bounds = element.getBoundingClientRect();
            return { left: bounds.left, right: bounds.right };
          }),
      );
      for (const bounds of filterControls) {
        expect(bounds.left).toBeGreaterThanOrEqual(-1);
        expect(bounds.right).toBeLessThanOrEqual(documentWidths.client + 1);
      }

      if (route.path === "/students") {
        const pagination = page.getByRole("navigation", {
          name: "Student records table pagination",
        });
        await expect(pagination).toBeVisible();
        const paginationBounds = await pagination.boundingBox();
        expect(paginationBounds.x + paginationBounds.width).toBeLessThanOrEqual(
          documentWidths.client + 1,
        );
      }

      if (route.path === "/" && [320, 1280].includes(width)) {
        await page.screenshot({
          path: `test-results/dashboard-${width}.png`,
          fullPage: true,
        });
      }

      if (route.path === "/students/STU-RESP-001" && width === 320) {
        await page.screenshot({
          path: "test-results/student-detail-mobile.png",
          fullPage: true,
        });
      }
    }
  }
});

test("mobile navigation opens, closes, and follows route changes", async ({
  page,
}) => {
  await mockResponsiveApi(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const menuButton = page.locator('button[aria-label="Open main navigation"]');
  await menuButton.click();
  const drawer = page.getByRole("dialog", { name: "Main navigation" });
  await expect(drawer).toBeVisible();
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");

  await drawer.getByRole("link", { name: "Student Records" }).click();
  await expect(page).toHaveURL(/\/students$/);
  await expect(drawer).toBeHidden();
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");

  await menuButton.click();
  await expect(drawer).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();

  await menuButton.click();
  await page.setViewportSize({ width: 768, height: 900 });
  await expect(drawer).toHaveCount(0);
  await expect(menuButton).toBeHidden();
  await expect(
    page.getByRole("navigation", { name: "Main navigation" }),
  ).toBeVisible();
});
