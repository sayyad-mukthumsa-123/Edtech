import { expect, test } from "@playwright/test";

const record = {
  Student_ID: "STU-DETAIL-01",
  Gender: "Female",
  Branch: "Computer Science",
  Graduation_Year: 2025,
  Class_10_Percentage: 91.25,
  Class_12_Percentage: 88,
  CGPA: 8.75,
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

test("student detail displays grouped fields and explicit missing values", async ({
  page,
}) => {
  await page.route("**/placements/STU-DETAIL-01", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ...record,
        Gender: null,
        Class_12_Percentage: null,
        CGPA: null,
        Internship: null,
        Company: null,
        Location: null,
      }),
    });
  });

  await page.goto("/students/STU-DETAIL-01");

  await expect(
    page.getByRole("heading", { name: "STU-DETAIL-01", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Back to Student Records" }).first(),
  ).toHaveAttribute("href", "/students");
  await expect(
    page.getByRole("heading", { name: "Record summary" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Student and cohort" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Academic and readiness" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Placement details" }),
  ).toBeVisible();

  const academicPanel = page.getByRole("region", {
    name: "Academic and readiness",
  });
  await expect(academicPanel.getByText("91.25%", { exact: true })).toBeVisible();
  await expect(academicPanel.getByText("0", { exact: true })).toBeVisible();
  await expect(academicPanel.getByText("Missing", { exact: true })).toHaveCount(
    3,
  );
  const placementPanel = page.getByRole("region", {
    name: "Placement details",
  });
  await expect(placementPanel.getByText("Missing", { exact: true })).toHaveCount(
    2,
  );
});

test("student detail shows a not-found state for a missing ID", async ({
  page,
}) => {
  await page.route("**/placements/STU-MISSING", async (route) => {
    await route.fulfill({
      status: 404,
      contentType: "application/json",
      body: JSON.stringify({ detail: "Placement record not found" }),
    });
  });

  await page.goto("/students/STU-MISSING");

  await expect(
    page.getByText(
      "No student record was found for ID STU-MISSING.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Back to Student Records" }).last(),
  ).toHaveAttribute("href", "/students");
});

test("student detail exposes server errors and offers retry", async ({
  page,
}) => {
  await page.route("**/placements/STU-ERROR", async (route) => {
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ detail: "Database unavailable" }),
    });
  });

  await page.goto("/students/STU-ERROR");

  await expect(page.getByText("Database unavailable")).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
});
