import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getCohortComparisonData,
  getCompensationData,
  getDashboardData,
  getEmployerOpportunityData,
  getPlacementRecord,
  getPlacementRecords,
  getReadinessContextData,
  getReadinessDimensionData,
} from "../src/api/placementApi.js";

test("reports a useful error when the API proxy returns an HTML gateway error", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response("<html>Gateway Timeout</html>", {
      status: 504,
      statusText: "Gateway Timeout",
      headers: { "Content-Type": "text/html" },
    });

  try {
    const [summaryResult] = await getDashboardData({
      graduationYear: "",
      branch: "",
    });

    assert.equal(summaryResult.status, "rejected");
    assert.equal(summaryResult.reason.status, 504);
    assert.match(summaryResult.reason.message, /HTTP 504 Gateway Timeout/);
    assert.match(
      summaryResult.reason.message,
      /Check that FastAPI is running and the API proxy is configured/,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("cohort comparison requests send selected filters and unfiltered options", async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls = [];
  globalThis.fetch = async (url) => {
    requestedUrls.push(new URL(url, "http://localhost"));
    return new Response(JSON.stringify({ groups: [], missing_group_count: 0 }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    const results = await getCohortComparisonData({
      graduationYear: "2025",
      branch: "Computer Science",
    });

    assert.deepEqual(
      Object.fromEntries(
        Object.entries(results).map(([name, result]) => [name, result.status]),
      ),
      {
        summary: "fulfilled",
        graduationYears: "fulfilled",
        branches: "fulfilled",
        allGraduationYears: "fulfilled",
        allBranches: "fulfilled",
      },
    );

    const filteredUrls = requestedUrls.slice(0, 3);
    for (const url of filteredUrls) {
      assert.equal(url.searchParams.get("graduation_year"), "2025");
      assert.equal(url.searchParams.get("branch"), "Computer Science");
    }

    assert.equal(requestedUrls[3].search, "");
    assert.equal(requestedUrls[4].search, "");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("employer breakdown requests filter categories and load filter options", async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls = [];
  globalThis.fetch = async (url) => {
    requestedUrls.push(new URL(url, "http://localhost"));
    return new Response(
      JSON.stringify({
        groups: [],
        missing_category_count: 0,
        missing_group_count: 0,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  };

  try {
    const results = await getEmployerOpportunityData({
      graduationYear: "2025",
      branch: "Computer Science",
    });

    assert.deepEqual(
      Object.fromEntries(
        Object.entries(results).map(([name, result]) => [name, result.status]),
      ),
      {
        companies: "fulfilled",
        jobRoles: "fulfilled",
        locations: "fulfilled",
        allGraduationYears: "fulfilled",
        allBranches: "fulfilled",
      },
    );

    for (const url of requestedUrls.slice(0, 3)) {
      assert.equal(url.searchParams.get("graduation_year"), "2025");
      assert.equal(url.searchParams.get("branch"), "Computer Science");
    }

    assert.equal(requestedUrls[0].pathname.endsWith("/companies"), true);
    assert.equal(requestedUrls[1].pathname.endsWith("/job-roles"), true);
    assert.equal(requestedUrls[2].pathname.endsWith("/locations"), true);
    assert.equal(requestedUrls[3].search, "");
    assert.equal(requestedUrls[4].search, "");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("readiness requests filter the selected dimension and supporting summaries", async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls = [];
  globalThis.fetch = async (url) => {
    requestedUrls.push(new URL(url, "http://localhost"));
    return new Response(JSON.stringify({ groups: [], missing_group_count: 0 }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    const filters = {
      graduationYear: "2025",
      branch: "Computer Science",
    };
    const dimension = await getReadinessDimensionData(
      filters,
      "active_backlogs",
    );
    const context = await getReadinessContextData(filters);

    assert.deepEqual(dimension, {
      groups: [],
      missing_group_count: 0,
    });
    assert.deepEqual(
      Object.fromEntries(
        Object.entries(context).map(([name, result]) => [name, result.status]),
      ),
      {
        internshipGap: "fulfilled",
        academicSummary: "fulfilled",
        allGraduationYears: "fulfilled",
        allBranches: "fulfilled",
      },
    );

    assert.equal(
      requestedUrls[0].pathname.endsWith("/by-group/active_backlogs"),
      true,
    );
    for (const url of requestedUrls.slice(0, 3)) {
      assert.equal(url.searchParams.get("graduation_year"), "2025");
      assert.equal(url.searchParams.get("branch"), "Computer Science");
    }
    assert.equal(requestedUrls[1].pathname.endsWith("/internship-gap"), true);
    assert.equal(
      requestedUrls[2].pathname.endsWith("/academic-summary"),
      true,
    );
    assert.equal(requestedUrls[3].search, "");
    assert.equal(requestedUrls[4].search, "");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("compensation requests filter package data and load unfiltered options", async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls = [];
  globalThis.fetch = async (url) => {
    requestedUrls.push(new URL(url, "http://localhost"));
    return new Response(JSON.stringify({ groups: [], valid_package_count: 0 }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    const results = await getCompensationData({
      graduationYear: "2025",
      branch: "Computer Science",
    });

    assert.deepEqual(
      Object.fromEntries(
        Object.entries(results).map(([name, result]) => [name, result.status]),
      ),
      {
        packages: "fulfilled",
        jobRoles: "fulfilled",
        allGraduationYears: "fulfilled",
        allBranches: "fulfilled",
      },
    );

    for (const url of requestedUrls.slice(0, 2)) {
      assert.equal(url.searchParams.get("graduation_year"), "2025");
      assert.equal(url.searchParams.get("branch"), "Computer Science");
    }
    assert.equal(requestedUrls[0].pathname.endsWith("/packages"), true);
    assert.equal(requestedUrls[1].pathname.endsWith("/job-roles"), true);
    assert.equal(requestedUrls[2].search, "");
    assert.equal(requestedUrls[3].search, "");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("student records list is loaded from the placements endpoint", async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls = [];
  const records = [{ Student_ID: "STU-001" }];
  globalThis.fetch = async (url) => {
    requestedUrls.push(new URL(url, "http://localhost"));
    return new Response(JSON.stringify(records), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    assert.deepEqual(await getPlacementRecords(), records);
    assert.equal(requestedUrls[0].pathname, "/placements");
    assert.equal(requestedUrls[0].search, "");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("student detail requests encode the selected Student ID", async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls = [];
  const record = { Student_ID: "ID / 01" };
  globalThis.fetch = async (url) => {
    requestedUrls.push(new URL(url, "http://localhost"));
    return new Response(JSON.stringify(record), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    assert.deepEqual(await getPlacementRecord(record.Student_ID), record);
    assert.equal(
      requestedUrls[0].pathname,
      "/placements/ID%20%2F%2001",
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

