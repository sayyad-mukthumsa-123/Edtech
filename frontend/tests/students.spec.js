import { expect, test } from "@playwright/test";

const emptyRecord = {
  Gender: null,
  Branch: null,
  Graduation_Year: null,
  Class_10_Percentage: null,
  Class_12_Percentage: null,
  CGPA: null,
  Active_Backlogs: null,
  Internship: null,
  Projects: null,
  Certifications: null,
  Placement_Status: null,
  Company: null,
  Job_Role: null,
  Package_LPA: null,
  Placement_Type: null,
  Placement_Season: null,
  Location: null,
};

const records = [
  {
    ...emptyRecord,
    Student_ID: "STU-001",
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
  },
  {
    ...emptyRecord,
    Student_ID: "STU-002",
    Placement_Status: "Not Placed",
  },
  {
    ...emptyRecord,
    Student_ID: "STU-003",
    Placement_Status: null,
  },
  {
    ...emptyRecord,
    Student_ID: "STU-004",
    Placement_Status: "Pending Review",
  },
];

test("student records supports local ID search and distinguishes status values", async ({
  page,
}) => {
  await page.route("**/placements", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(records),
    });
  });

  await page.goto("/students");

  await expect(
    page.getByRole("heading", { name: "Student Records", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("Showing 4 of 4 records")).toBeVisible();
  const tableWrapper = page.locator("table").locator("xpath=..");
  const packageHeader = page.getByRole("columnheader", {
    name: "Package (LPA)",
  });
  const [wrapperBounds, packageHeaderBounds] = await Promise.all([
    tableWrapper.boundingBox(),
    packageHeader.boundingBox(),
  ]);
  expect(packageHeaderBounds.x + packageHeaderBounds.width).toBeLessThanOrEqual(
    wrapperBounds.x + wrapperBounds.width + 1,
  );
  await expect(
    page.getByRole("navigation", { name: "Student records table pagination" }),
  ).toHaveCount(0);
  await expect(page.getByText("Placed", { exact: true })).toBeVisible();
  await expect(page.getByText("Not Placed", { exact: true })).toBeVisible();
  await expect(page.getByText("Missing status", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Unrecognized: Pending Review", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Add placement record" }),
  ).toHaveCount(0);

  const firstRecord = page.getByRole("row").filter({ hasText: "STU-001" });
  await expect(
    firstRecord.getByRole("link", { name: "STU-001" }),
  ).toHaveAttribute("href", "/students/STU-001");
  await expect(firstRecord).toContainText("8.50 LPA");

  await page.getByRole("searchbox", { name: "Search Student ID" }).fill("stu-002");
  await expect(page.getByText("Showing 1 of 4 records")).toBeVisible();
  await expect(
    page.getByRole("row").filter({ hasText: "STU-002" }),
  ).toBeVisible();
  await expect(
    page.getByRole("row").filter({ hasText: "STU-001" }),
  ).toHaveCount(0);
  await expect(
    page.getByLabel("Missing value").first(),
  ).toBeVisible();
});

test("clicking a student row opens its detail page", async ({ page }) => {
  await page.route("**/placements", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([records[0]]),
    });
  });
  await page.route("**/placements/STU-001", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(records[0]),
    });
  });

  await page.goto("/students");

  const studentRow = page.getByRole("row").filter({ hasText: "STU-001" });
  await studentRow.getByRole("cell", { name: "Northwind Systems" }).click();

  await expect(page).toHaveURL(/\/students\/STU-001$/);
  await expect(
    page.getByRole("heading", { name: "STU-001", level: 1 }),
  ).toBeVisible();
});

test("student records shows an empty state when the API returns no records", async ({
  page,
}) => {
  await page.route("**/placements", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([]),
    });
  });

  await page.goto("/students");

  await expect(
    page.getByText("No placement records are available.", { exact: true }),
  ).toBeVisible();
});

test("the removed add-record route displays the not-found page", async ({
  page,
}) => {
  await page.goto("/students/new");

  await expect(
    page.getByRole("heading", { name: "Page not found", level: 1 }),
  ).toBeVisible();
});

test("student records paginates 30 rows and resets to page one after search", async ({
  page,
}) => {
  const manyRecords = Array.from({ length: 35 }, (_, index) => ({
    ...emptyRecord,
    Student_ID: `STU-${String(index + 1).padStart(3, "0")}`,
    Placement_Status: "Placed",
  }));

  await page.route("**/placements", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(manyRecords),
    });
  });

  await page.goto("/students");

  const recordsPanel = page.getByRole("region", { name: "Placement records" });
  const recordRows = recordsPanel.getByRole("rowheader");
  await expect(recordRows).toHaveCount(30);
  await expect(recordRows.first()).toHaveText("STU-001");
  await expect(recordRows.last()).toHaveText("STU-030");
  await expect(
    recordsPanel.getByText("Showing 1–30 of 35 records"),
  ).toBeVisible();

  await page.getByRole("button", { name: "Go to page 2" }).click();

  await expect(recordRows).toHaveCount(5);
  await expect(recordRows.first()).toHaveText("STU-031");
  await expect(recordRows.last()).toHaveText("STU-035");

  await page.getByRole("searchbox", { name: "Search Student ID" }).fill("STU-035");
  await expect(recordRows).toHaveCount(1);
  await expect(recordRows.first()).toHaveText("STU-035");
  await expect(
    recordsPanel.getByText("Showing 1 of 35 records"),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Student records table pagination" }),
  ).toHaveCount(0);
});
