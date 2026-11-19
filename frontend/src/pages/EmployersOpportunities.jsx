import { useEffect, useState } from "react";
import { Button, Tab, Tabs } from "@mui/material";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBriefcase, faRotate } from "@fortawesome/free-solid-svg-icons";
import AnalyticsFilters from "../components/AnalyticsFilters.jsx";
import CategoryBreakdownPanel from "../components/CategoryBreakdownPanel.jsx";
import { TABLE_PAGE_SIZE } from "../components/TablePagination.jsx";
import { getEmployerOpportunityData } from "../api/placementApi.js";

const loadingPanel = { loading: true, data: null, error: null };

const categoryTabs = [
  {
    value: "companies",
    label: "Companies",
    categoryLabel: "company",
    categoryPlural: "companies",
    chartLabel: "Companies ranked by placed-record count",
    includePackages: false,
  },
  {
    value: "jobRoles",
    label: "Job Roles",
    categoryLabel: "job role",
    categoryPlural: "job roles",
    chartLabel: "Job roles ranked by placed-record count",
    includePackages: true,
  },
  {
    value: "locations",
    label: "Locations",
    categoryLabel: "location",
    categoryPlural: "locations",
    chartLabel: "Locations ranked by placed-record count",
    includePackages: false,
  },
];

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

function EmployersOpportunities() {
  const [filters, setFilters] = useState({
    graduationYear: "",
    branch: "",
  });
  const [categories, setCategories] = useState({
    companies: loadingPanel,
    jobRoles: loadingPanel,
    locations: loadingPanel,
  });
  const [yearOptions, setYearOptions] = useState([]);
  const [branchOptions, setBranchOptions] = useState([]);
  const [optionsError, setOptionsError] = useState("");
  const [activeCategory, setActiveCategory] = useState("companies");
  const [reloadNumber, setReloadNumber] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      setCategories({
        companies: { ...loadingPanel },
        jobRoles: { ...loadingPanel },
        locations: { ...loadingPanel },
      });
      setOptionsError("");

      const results = await getEmployerOpportunityData(
        filters,
        controller.signal,
      );
      if (controller.signal.aborted) {
        return;
      }

      setCategories({
        companies: resultToPanel(results.companies),
        jobRoles: resultToPanel(results.jobRoles),
        locations: resultToPanel(results.locations),
      });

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

    loadCategories();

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

  const activeTab = categoryTabs.find(
    (category) => category.value === activeCategory,
  );
  const activePanel = categories[activeCategory];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-700">
            Hiring overview
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">
            Employers &amp; Opportunities
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Explore where placed records are distributed by company, job role,
            and location. Counts represent placement records, not necessarily
            distinct employers.
          </p>
        </div>
        <Button
          aria-label="Refresh employer and opportunity data"
          onClick={retry}
          startIcon={<FontAwesomeIcon icon={faRotate} />}
          variant="outlined"
        >
          Refresh
        </Button>
      </div>

      <AnalyticsFilters
        ariaLabel="Employer and opportunity filters"
        title="Filter results"
        description="Filters apply to company, job-role, and location breakdowns."
        filters={filters}
        yearOptions={yearOptions}
        branchOptions={branchOptions}
        optionsError={optionsError}
        optionsHelp="You can still view available breakdowns."
        onChange={updateFilter}
        onClear={clearFilters}
      />

      <section
        aria-label="Placement categories"
        className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"
      >
        <Tabs
          aria-label="Placement category breakdowns"
          onChange={(_, value) => setActiveCategory(value)}
          scrollButtons="auto"
          value={activeCategory}
          variant="scrollable"
        >
          {categoryTabs.map((category) => (
            <Tab
              aria-controls={`${category.value}-panel`}
              id={`${category.value}-tab`}
              key={category.value}
              label={category.label}
              value={category.value}
            />
          ))}
        </Tabs>
      </section>

      {activeTab && (
        <div
          aria-labelledby={`${activeTab.value}-tab`}
          id={`${activeTab.value}-panel`}
          role="tabpanel"
          tabIndex={0}
        >
          <CategoryBreakdownPanel
            title={activeTab.label}
            categoryLabel={activeTab.categoryLabel}
            categoryPlural={activeTab.categoryPlural}
            chartLabel={activeTab.chartLabel}
            data={activePanel.data}
            loading={activePanel.loading}
            error={activePanel.error}
            onRetry={retry}
            includePackages={activeTab.includePackages}
            paginationPageSize={TABLE_PAGE_SIZE}
          />
        </div>
      )}

      <p className="flex items-center gap-2 text-xs leading-5 text-slate-500">
        <FontAwesomeIcon icon={faBriefcase} aria-hidden="true" />
        These breakdowns count placed records. Missing company, job-role, and
        location values are reported separately.
      </p>
    </div>
  );
}

export default EmployersOpportunities;
