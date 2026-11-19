const API_BASE_URL = (process.env.API_BASE_URL || "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function parseJsonResponse(response) {
  const responseText = await response.text();
  let responseData = null;

  if (responseText) {
    try {
      responseData = JSON.parse(responseText);
    } catch {
      if (!response.ok) {
        const statusText = response.statusText
          ? ` ${response.statusText}`
          : "";
        throw new ApiError(
          `The API request failed with HTTP ${response.status}${statusText}. The server returned a non-JSON error response. Check that FastAPI is running and the API proxy is configured.`,
          response.status,
        );
      }

      throw new ApiError(
        "The API returned a successful response that was not valid JSON.",
        response.status,
      );
    }
  }

  if (!response.ok) {
    const detail =
      typeof responseData?.detail === "string"
        ? responseData.detail
        : `The API request failed with HTTP ${response.status}.`;
    throw new ApiError(detail, response.status);
  }

  return responseData;
}

async function requestJson(path, { signal } = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: "application/json" },
    signal,
  });
  return parseJsonResponse(response);
}

function getJson(path, signal) {
  return requestJson(path, { signal });
}

function analyticsPath(endpoint, filters) {
  const searchParams = new URLSearchParams();

  if (filters.graduationYear) {
    searchParams.set("graduation_year", filters.graduationYear);
  }
  if (filters.branch) {
    searchParams.set("branch", filters.branch);
  }

  const query = searchParams.toString();
  return `/api/v1/placement/${endpoint}${query ? `?${query}` : ""}`;
}

function settleRequests(requests) {
  const entries = Object.entries(requests);

  return Promise.allSettled(entries.map(([, request]) => request)).then(
    (results) =>
      Object.fromEntries(
        entries.map(([name], index) => [name, results[index]]),
      ),
  );
}

export function getDashboardData(filters, signal) {
  return Promise.allSettled([
    getJson(analyticsPath("summary", filters), signal),
    getJson(analyticsPath("status-counts", filters), signal),
    getJson(analyticsPath("by-graduation-year", filters), signal),
    getJson(analyticsPath("packages", filters), signal),
    getJson(analyticsPath("companies", filters), signal),
    getJson(analyticsPath("by-branch", {}), signal),
  ]);
}

export function getCohortComparisonData(filters, signal) {
  return settleRequests({
    summary: getJson(analyticsPath("summary", filters), signal),
    graduationYears: getJson(
      analyticsPath("by-graduation-year", filters),
      signal,
    ),
    branches: getJson(analyticsPath("by-branch", filters), signal),
    allGraduationYears: getJson(
      analyticsPath("by-graduation-year", {}),
      signal,
    ),
    allBranches: getJson(analyticsPath("by-branch", {}), signal),
  });
}

export function getEmployerOpportunityData(filters, signal) {
  return settleRequests({
    companies: getJson(analyticsPath("companies", filters), signal),
    jobRoles: getJson(analyticsPath("job-roles", filters), signal),
    locations: getJson(analyticsPath("locations", filters), signal),
    allGraduationYears: getJson(
      analyticsPath("by-graduation-year", {}),
      signal,
    ),
    allBranches: getJson(analyticsPath("by-branch", {}), signal),
  });
}

export function getReadinessDimensionData(filters, dimension, signal) {
  return getJson(
    analyticsPath(`by-group/${dimension}`, filters),
    signal,
  );
}

export function getReadinessContextData(filters, signal) {
  return settleRequests({
    internshipGap: getJson(analyticsPath("internship-gap", filters), signal),
    academicSummary: getJson(
      analyticsPath("academic-summary", filters),
      signal,
    ),
    allGraduationYears: getJson(
      analyticsPath("by-graduation-year", {}),
      signal,
    ),
    allBranches: getJson(analyticsPath("by-branch", {}), signal),
  });
}

export function getCompensationData(filters, signal) {
  return settleRequests({
    packages: getJson(analyticsPath("packages", filters), signal),
    jobRoles: getJson(analyticsPath("job-roles", filters), signal),
    allGraduationYears: getJson(
      analyticsPath("by-graduation-year", {}),
      signal,
    ),
    allBranches: getJson(analyticsPath("by-branch", {}), signal),
  });
}

export function getPlacementRecords(signal) {
  return getJson("/placements", signal);
}

export function getPlacementRecord(studentId, signal) {
  return getJson(`/placements/${encodeURIComponent(studentId)}`, signal);
}
