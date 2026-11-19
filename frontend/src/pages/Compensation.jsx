import { useEffect, useState } from "react";
import { Alert, Button } from "@mui/material";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBriefcase,
  faChartLine,
  faMoneyBillWave,
  faRotate,
} from "@fortawesome/free-solid-svg-icons";
import AnalyticsFilters from "../components/AnalyticsFilters.jsx";
import MetricCard from "../components/MetricCard.jsx";
import { Panel, PanelState } from "../components/Panel.jsx";
import RoleCompensationPanel from "../components/RoleCompensationPanel.jsx";
import { getCompensationData } from "../api/placementApi.js";

const loadingPanel = { loading: true, data: null, error: null };
const numberFormat = new Intl.NumberFormat("en-IN");
const decimalFormat = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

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

function formatPackage(value) {
  return value === null || value === undefined
    ? "—"
    : `${decimalFormat.format(value)} LPA`;
}

function packageCoverageNote(count) {
  const packageLabel = count === 1 ? "valid package" : "valid packages";
  return `Based on ${numberFormat.format(count)} ${packageLabel} from placed records.`;
}

function Compensation() {
  const [filters, setFilters] = useState({
    graduationYear: "",
    branch: "",
  });
  const [packagePanel, setPackagePanel] = useState(loadingPanel);
  const [rolePanel, setRolePanel] = useState(loadingPanel);
  const [yearOptions, setYearOptions] = useState([]);
  const [branchOptions, setBranchOptions] = useState([]);
  const [optionsError, setOptionsError] = useState("");
  const [reloadNumber, setReloadNumber] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCompensation() {
      setPackagePanel({ ...loadingPanel });
      setRolePanel({ ...loadingPanel });
      setOptionsError("");

      const results = await getCompensationData(filters, controller.signal);
      if (controller.signal.aborted) {
        return;
      }

      setPackagePanel(resultToPanel(results.packages));
      setRolePanel(resultToPanel(results.jobRoles));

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

    loadCompensation();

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

  const packageSummary = packagePanel.data;
  const validPackageCount = packageSummary?.valid_package_count;
  const hasValidPackages = validPackageCount > 0;
  const missingPackageNote =
    "No valid package values match these filters; the summary is unavailable.";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-700">
            Package analysis
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">
            Compensation
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Compare package values in LPA. Overall and role-level summaries
            include only placed records with positive, non-missing package
            values.
          </p>
        </div>
        <Button
          aria-label="Refresh compensation data"
          onClick={retry}
          startIcon={<FontAwesomeIcon icon={faRotate} />}
          variant="outlined"
        >
          Refresh
        </Button>
      </div>

      <AnalyticsFilters
        ariaLabel="Compensation filters"
        title="Filter results"
        description="Filters apply to package summaries and job-role comparisons."
        filters={filters}
        yearOptions={yearOptions}
        branchOptions={branchOptions}
        optionsError={optionsError}
        optionsHelp="You can still view available compensation data."
        onChange={updateFilter}
        onClear={clearFilters}
      />

      <Panel
        title="Overall package summary"
        description="Every average, median, and highest value is shown with its valid-package coverage."
      >
        <PanelState panel={packagePanel} onRetry={retry} />

        {!packagePanel.loading && !packagePanel.error && packageSummary && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                icon={faBriefcase}
                label="Valid packages"
                value={numberFormat.format(validPackageCount)}
                note="Positive, non-missing package values from placed records."
                iconColor="text-indigo-700"
              />
              <MetricCard
                icon={faMoneyBillWave}
                label="Average package"
                value={formatPackage(packageSummary.average_package_lpa)}
                note={
                  hasValidPackages
                    ? packageCoverageNote(validPackageCount)
                    : missingPackageNote
                }
                iconColor="text-teal-700"
              />
              <MetricCard
                icon={faChartLine}
                label="Median package"
                value={formatPackage(packageSummary.median_package_lpa)}
                note={
                  hasValidPackages
                    ? packageCoverageNote(validPackageCount)
                    : missingPackageNote
                }
                iconColor="text-amber-700"
              />
              <MetricCard
                icon={faChartLine}
                label="Highest package"
                value={formatPackage(packageSummary.highest_package_lpa)}
                note={
                  hasValidPackages
                    ? packageCoverageNote(validPackageCount)
                    : missingPackageNote
                }
                iconColor="text-rose-700"
              />
            </div>
            {!hasValidPackages && (
              <Alert className="mt-4" severity="info">
                No valid package values match the selected filters. Zero or
                missing package values and records without a placed status are
                not included in compensation metrics.
              </Alert>
            )}
          </>
        )}
      </Panel>

      <RoleCompensationPanel panel={rolePanel} onRetry={retry} />

      <p className="flex items-center gap-2 text-xs leading-5 text-slate-500">
        <FontAwesomeIcon icon={faMoneyBillWave} aria-hidden="true" />
        Package values are in lakhs per annum (LPA). Overall metrics and
        role-level metrics have separate valid-package counts.
      </p>
    </div>
  );
}

export default Compensation;
