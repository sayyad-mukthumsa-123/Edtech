import { useEffect, useState } from "react";
import {
  Alert,
  Button,
} from "@mui/material";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPercent,
  faRotate,
  faUserGraduate,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import MetricCard from "../components/MetricCard.jsx";
import GroupComparisonPanel from "../components/GroupComparisonPanel.jsx";
import AnalyticsFilters from "../components/AnalyticsFilters.jsx";
import { TABLE_PAGE_SIZE } from "../components/TablePagination.jsx";
import { getCohortComparisonData } from "../api/placementApi.js";

const numberFormat = new Intl.NumberFormat("en-IN");
const decimalFormat = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const loadingPanel = { loading: true, data: null, error: null };

function resultToPanel(result) {
  if (result.status === "fulfilled") {
    return { loading: false, data: result.value, error: null };
  }

  return {
    loading: false,
    data: null,
    error: result.reason?.message || "Could not load this section.",
  };
}

function formatRate(rate) {
  return rate === null || rate === undefined
    ? "No known outcomes"
    : `${decimalFormat.format(rate)}%`;
}

function CohortComparison() {
  const [filters, setFilters] = useState({
    graduationYear: "",
    branch: "",
  });
  const [summary, setSummary] = useState(loadingPanel);
  const [graduationYears, setGraduationYears] = useState(loadingPanel);
  const [branches, setBranches] = useState(loadingPanel);
  const [yearOptions, setYearOptions] = useState([]);
  const [branchOptions, setBranchOptions] = useState([]);
  const [optionsError, setOptionsError] = useState("");
  const [reloadNumber, setReloadNumber] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadComparisons() {
      setSummary({ ...loadingPanel });
      setGraduationYears({ ...loadingPanel });
      setBranches({ ...loadingPanel });
      setOptionsError("");

      const results = await getCohortComparisonData(filters, controller.signal);
      if (controller.signal.aborted) {
        return;
      }

      setSummary(resultToPanel(results.summary));
      setGraduationYears(resultToPanel(results.graduationYears));
      setBranches(resultToPanel(results.branches));

      const optionErrors = [];
      if (results.allGraduationYears.status === "fulfilled") {
        const years = results.allGraduationYears.value.groups
          .map((group) => group.value)
          .filter((value) => value !== null && value !== undefined)
          .sort((first, second) => Number(second) - Number(first));
        setYearOptions(years);
      } else {
        optionErrors.push("Graduation-year filter options are unavailable.");
      }

      if (results.allBranches.status === "fulfilled") {
        const branchNames = results.allBranches.value.groups
          .map((group) => group.value)
          .filter((value) => typeof value === "string" && value.trim() !== "")
          .sort((first, second) => first.localeCompare(second));
        setBranchOptions(branchNames);
      } else {
        optionErrors.push("Branch filter options are unavailable.");
      }

      setOptionsError(optionErrors.join(" "));
    }

    loadComparisons();

    return () => {
      controller.abort();
    };
  }, [filters, reloadNumber]);

  function updateFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
  }

  function clearFilters() {
    setFilters({ graduationYear: "", branch: "" });
  }

  function retry() {
    setReloadNumber((current) => current + 1);
  }

  const yearFiltered = Boolean(filters.graduationYear);
  const branchFiltered = Boolean(filters.branch);

  let yearDescription = "Compare cohort outcome counts across graduation years.";
  if (yearFiltered && branchFiltered) {
    yearDescription = `Filtered results for ${filters.graduationYear} within ${filters.branch}.`;
  } else if (yearFiltered) {
    yearDescription = `Summary for the ${filters.graduationYear} graduation cohort.`;
  } else if (branchFiltered) {
    yearDescription = `Compare graduation years within ${filters.branch}.`;
  }

  let branchDescription = "Compare recorded outcomes across branches.";
  if (yearFiltered && branchFiltered) {
    branchDescription = `Filtered results for ${filters.branch} within the ${filters.graduationYear} graduation cohort.`;
  } else if (branchFiltered) {
    branchDescription = `Summary for ${filters.branch}.`;
  } else if (yearFiltered) {
    branchDescription = `Compare branches within the ${filters.graduationYear} graduation cohort.`;
  }

  const yearSingleGroupMessage = yearFiltered
    ? `The graduation-year filter is set to ${filters.graduationYear}. This is a filtered cohort summary, not a comparison across years.`
    : "";
  const branchSingleGroupMessage = branchFiltered
    ? `The branch filter is set to ${filters.branch}. This is a filtered branch summary, not a comparison across branches.`
    : "";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-700">
            Cohort analysis
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">
            Cohort Comparison
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Compare recorded placement outcomes by graduation year and branch.
            These are descriptive group summaries, not evidence of causes.
          </p>
        </div>
        <Button
          aria-label="Refresh cohort comparisons"
          onClick={retry}
          startIcon={<FontAwesomeIcon icon={faRotate} />}
          variant="outlined"
        >
          Refresh
        </Button>
      </div>

      <AnalyticsFilters
        ariaLabel="Cohort filters"
        title="Filter comparisons"
        description="Choose a year to compare branches within that cohort, or a branch to compare cohorts within that branch."
        filters={filters}
        yearOptions={yearOptions}
        branchOptions={branchOptions}
        optionsError={optionsError}
        optionsHelp="You can still view available comparisons."
        onChange={updateFilter}
        onClear={clearFilters}
      />

      <section aria-label="Selected cohort summary">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">
          Selected records
        </h2>

        {summary.error && (
          <Alert
            action={
              <Button color="inherit" size="small" onClick={retry}>
                Retry
              </Button>
            }
            className="mb-4"
            severity="error"
          >
            {summary.error}
          </Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Total records"
            value={
              summary.loading
                ? "Loading…"
                : summary.data
                  ? numberFormat.format(summary.data.total_students)
                  : "—"
            }
            note="Includes records with unknown status"
            icon={faUsers}
          />
          <MetricCard
            label="Placed"
            value={
              summary.loading
                ? "Loading…"
                : summary.data
                  ? numberFormat.format(summary.data.placed_count)
                  : "—"
            }
            note="Exact status: Placed"
            icon={faUserGraduate}
            iconColor="text-emerald-700"
          />
          <MetricCard
            label="Not placed"
            value={
              summary.loading
                ? "Loading…"
                : summary.data
                  ? numberFormat.format(summary.data.not_placed_count)
                  : "—"
            }
            note="Exact status: Not Placed"
            icon={faUsers}
            iconColor="text-orange-700"
          />
          <MetricCard
            label="Known-status placement rate"
            value={
              summary.loading
                ? "Loading…"
                : summary.data
                  ? formatRate(summary.data.placement_rate)
                  : "—"
            }
            note={
              summary.data
                ? `${numberFormat.format(summary.data.known_status_count)} known outcomes`
                : "Placed ÷ known outcomes"
            }
            icon={faPercent}
            iconColor="text-indigo-700"
          />
        </div>
      </section>

      <div className="grid min-w-0 grid-cols-1 gap-6">
        <GroupComparisonPanel
          title="Graduation year comparison"
          description={yearDescription}
          chartLabel="Placed and not-placed counts by graduation year"
          groupName="graduation year"
          groups={graduationYears.data?.groups}
          missingGroupCount={
            graduationYears.data?.missing_group_count ?? 0
          }
          loading={graduationYears.loading}
          error={graduationYears.error}
          onRetry={retry}
          singleGroupExplanation={yearSingleGroupMessage}
          paginationPageSize={TABLE_PAGE_SIZE}
          paginationItemLabel="cohorts"
        />
        <GroupComparisonPanel
          title="Branch comparison"
          description={branchDescription}
          chartLabel="Placed and not-placed counts by branch"
          groupName="branch"
          groups={branches.data?.groups}
          missingGroupCount={branches.data?.missing_group_count ?? 0}
          loading={branches.loading}
          error={branches.error}
          onRetry={retry}
          singleGroupExplanation={branchSingleGroupMessage}
        />
      </div>

      <p className="text-xs leading-5 text-slate-500">
        Placement rates use only records with an exact Placed or Not Placed
        status. Unknown statuses remain in total records and are excluded from
        the rate denominator.
      </p>
    </div>
  );
}

export default CohortComparison;
