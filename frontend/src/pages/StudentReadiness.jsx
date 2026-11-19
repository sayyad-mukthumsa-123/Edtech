import { useEffect, useState } from "react";
import { Alert, Button, Tab, Tabs } from "@mui/material";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGraduationCap, faRotate } from "@fortawesome/free-solid-svg-icons";
import AcademicSummaryPanel from "../components/AcademicSummaryPanel.jsx";
import AnalyticsFilters from "../components/AnalyticsFilters.jsx";
import GroupComparisonPanel from "../components/GroupComparisonPanel.jsx";
import InternshipGapPanel from "../components/InternshipGapPanel.jsx";
import {
  getReadinessContextData,
  getReadinessDimensionData,
} from "../api/placementApi.js";
import { groupCgpaValues } from "../utils/cgpaBands.js";

const dimensions = [
  {
    value: "internship",
    label: "Internship",
    groupName: "internship",
  },
  {
    value: "cgpa",
    label: "CGPA",
    groupName: "CGPA",
  },
  {
    value: "active_backlogs",
    label: "Active backlogs",
    groupName: "active backlogs",
  },
  {
    value: "projects",
    label: "Projects",
    groupName: "projects",
  },
  {
    value: "certifications",
    label: "Certifications",
    groupName: "certifications",
  },
];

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

function StudentReadiness() {
  const [filters, setFilters] = useState({
    graduationYear: "",
    branch: "",
  });
  const [activeDimension, setActiveDimension] = useState("internship");
  const [groupPanel, setGroupPanel] = useState(loadingPanel);
  const [internshipPanel, setInternshipPanel] = useState(loadingPanel);
  const [academicPanel, setAcademicPanel] = useState(loadingPanel);
  const [yearOptions, setYearOptions] = useState([]);
  const [branchOptions, setBranchOptions] = useState([]);
  const [optionsError, setOptionsError] = useState("");
  const [reloadNumber, setReloadNumber] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDimension() {
      setGroupPanel({ ...loadingPanel });

      try {
        const data = await getReadinessDimensionData(
          filters,
          activeDimension,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setGroupPanel({ loading: false, data, error: null });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setGroupPanel({
            loading: false,
            data: null,
            error: error.message || "Could not load this comparison.",
          });
        }
      }
    }

    loadDimension();

    return () => {
      controller.abort();
    };
  }, [filters, activeDimension, reloadNumber]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadReadinessContext() {
      setInternshipPanel({ ...loadingPanel });
      setAcademicPanel({ ...loadingPanel });
      setOptionsError("");

      const results = await getReadinessContextData(
        filters,
        controller.signal,
      );
      if (controller.signal.aborted) {
        return;
      }

      setInternshipPanel(resultToPanel(results.internshipGap));
      setAcademicPanel(resultToPanel(results.academicSummary));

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

    loadReadinessContext();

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

  const selectedDimension = dimensions.find(
    (dimension) => dimension.value === activeDimension,
  );
  const cgpaGrouping =
    activeDimension === "cgpa" && groupPanel.data
      ? groupCgpaValues(groupPanel.data.groups)
      : null;
  const comparisonGroups =
    cgpaGrouping?.groups ?? groupPanel.data?.groups;
  const comparisonGroupName =
    activeDimension === "cgpa" ? "CGPA band" : selectedDimension?.groupName;
  const comparisonDescription =
    activeDimension === "cgpa"
      ? "Recorded placement outcomes grouped into the requested CGPA bands. Group comparisons are descriptive."
      : `Recorded placement outcomes by ${selectedDimension?.groupName} value. Group comparisons are descriptive.`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-700">
            Readiness analysis
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">
            Student Readiness
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Explore descriptive patterns across recorded student attributes.
            These group summaries do not predict individual placement outcomes
            or establish causes.
          </p>
        </div>
        <Button
          aria-label="Refresh student readiness data"
          onClick={retry}
          startIcon={<FontAwesomeIcon icon={faRotate} />}
          variant="outlined"
        >
          Refresh
        </Button>
      </div>

      <AnalyticsFilters
        ariaLabel="Student readiness filters"
        title="Filter results"
        description="Filters apply to readiness comparisons, internship rates, and academic summaries."
        filters={filters}
        yearOptions={yearOptions}
        branchOptions={branchOptions}
        optionsError={optionsError}
        optionsHelp="You can still view available comparisons."
        onChange={updateFilter}
        onClear={clearFilters}
      />

      <section
        aria-label="Readiness dimensions"
        className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"
      >
        <Tabs
          aria-label="Readiness dimensions"
          onChange={(_, value) => setActiveDimension(value)}
          scrollButtons="auto"
          value={activeDimension}
          variant="scrollable"
        >
          {dimensions.map((dimension) => (
            <Tab
              aria-controls={`${dimension.value}-readiness-panel`}
              id={`${dimension.value}-readiness-tab`}
              key={dimension.value}
              label={dimension.label}
              value={dimension.value}
            />
          ))}
        </Tabs>
      </section>

      {selectedDimension && (
        <div
          aria-labelledby={`${selectedDimension.value}-readiness-tab`}
          id={`${selectedDimension.value}-readiness-panel`}
          role="tabpanel"
          tabIndex={0}
        >
          <GroupComparisonPanel
            title={`${selectedDimension.label} comparison`}
            description={comparisonDescription}
            chartLabel={`Placed and not-placed counts by ${comparisonGroupName}`}
            groupName={comparisonGroupName}
            groups={comparisonGroups}
            missingGroupCount={groupPanel.data?.missing_group_count ?? 0}
            loading={groupPanel.loading}
            error={groupPanel.error}
            onRetry={retry}
          />
          {cgpaGrouping && cgpaGrouping.outsideBandStudentCount > 0 && (
            <Alert className="mt-4" severity="warning">
              {new Intl.NumberFormat("en-IN").format(
                cgpaGrouping.outsideBandStudentCount,
              )}{" "}
              {cgpaGrouping.outsideBandStudentCount === 1
                ? "record has"
                : "records have"}{" "}
              CGPA values outside the specified bands, such as values above
              10.0. They are not included in this chart or table.
            </Alert>
          )}
        </div>
      )}

      <InternshipGapPanel panel={internshipPanel} onRetry={retry} />
      <AcademicSummaryPanel panel={academicPanel} onRetry={retry} />

      <p className="flex items-center gap-2 text-xs leading-5 text-slate-500">
        <FontAwesomeIcon icon={faGraduationCap} aria-hidden="true" />
        Rates use exact Placed and Not Placed statuses only. Missing group
        values and unknown statuses are not reclassified or imputed.
      </p>
    </div>
  );
}

export default StudentReadiness;
