import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
} from "@mui/material";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBriefcase,
  faRotate,
  faUserGraduate,
  faUsers,
  faPercent,
  faMoneyBillWave,
} from "@fortawesome/free-solid-svg-icons";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip as ChartTooltip,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";
import MetricCard from "../components/MetricCard.jsx";
import { Panel, PanelState } from "../components/Panel.jsx";
import AnalyticsFilters from "../components/AnalyticsFilters.jsx";
import TablePagination, {
  TABLE_PAGE_SIZE,
} from "../components/TablePagination.jsx";
import TableScrollRegion from "../components/TableScrollRegion.jsx";
import { getDashboardData } from "../api/placementApi.js";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  ChartTooltip,
  Legend,
);

const numberFormat = new Intl.NumberFormat("en-IN");
const decimalFormat = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const emptyPanel = { loading: true, data: null, error: null };
const emptyDashboard = {
  summary: emptyPanel,
  statuses: emptyPanel,
  graduationYears: emptyPanel,
  packages: emptyPanel,
  companies: emptyPanel,
};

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

function statusName(status) {
  if (status === null) {
    return "Missing status";
  }
  if (status === "") {
    return "Blank status";
  }
  return status;
}

function statusColor(status) {
  if (status === "Placed") return "#16a34a";
  if (status === "Not Placed") return "#f97316";
  return "#94a3b8";
}

function formatRate(rate) {
  return rate === null || rate === undefined
    ? "No known outcomes"
    : `${decimalFormat.format(rate)}%`;
}

function formatPackage(value) {
  return value === null || value === undefined
    ? "—"
    : `${decimalFormat.format(value)} LPA`;
}

function Dashboard() {
  const [filters, setFilters] = useState({
    graduationYear: "",
    branch: "",
  });
  const [panels, setPanels] = useState(emptyDashboard);
  const [yearOptions, setYearOptions] = useState([]);
  const [branchOptions, setBranchOptions] = useState([]);
  const [optionsError, setOptionsError] = useState("");
  const [reloadNumber, setReloadNumber] = useState(0);
  const [graduationYearPage, setGraduationYearPage] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      setPanels({
        summary: { ...emptyPanel },
        statuses: { ...emptyPanel },
        graduationYears: { ...emptyPanel },
        packages: { ...emptyPanel },
        companies: { ...emptyPanel },
      });
      setOptionsError("");

      const results = await getDashboardData(filters, controller.signal);
      if (controller.signal.aborted) {
        return;
      }

      setPanels({
        summary: resultToPanel(results[0]),
        statuses: resultToPanel(results[1]),
        graduationYears: resultToPanel(results[2]),
        packages: resultToPanel(results[3]),
        companies: resultToPanel(results[4]),
      });

      if (!filters.graduationYear && !filters.branch) {
        const yearsResult = results[2];
        const branchesResult = results[5];
        const optionErrors = [];

        if (yearsResult.status === "fulfilled") {
          const years = yearsResult.value.groups
            .map((group) => group.value)
            .filter((value) => value !== null && value !== undefined)
            .sort((first, second) => Number(second) - Number(first));
          setYearOptions(years);
        } else {
          optionErrors.push("Graduation year options are unavailable.");
        }

        if (branchesResult.status === "fulfilled") {
          const branches = branchesResult.value.groups
            .map((group) => group.value)
            .filter((value) => typeof value === "string" && value.trim() !== "")
            .sort((first, second) => first.localeCompare(second));
          setBranchOptions(branches);
        } else {
          optionErrors.push("Branch options are unavailable.");
        }

        setOptionsError(optionErrors.join(" "));
      }
    }

    loadDashboard();

    return () => {
      controller.abort();
    };
  }, [filters, reloadNumber]);

  const statusChart = useMemo(() => {
    const counts = panels.statuses.data?.counts || [];
    return {
      labels: counts.map((item) => statusName(item.status)),
      datasets: [
        {
          data: counts.map((item) => item.student_count),
          backgroundColor: counts.map((item) => statusColor(item.status)),
          borderWidth: 0,
        },
      ],
    };
  }, [panels.statuses.data]);

  const yearChart = useMemo(() => {
    const groups = panels.graduationYears.data?.groups || [];
    return {
      labels: groups.map((group) =>
        group.value === null ? "Unknown year" : String(group.value),
      ),
      datasets: [
        {
          label: "Placed",
          data: groups.map((group) => group.placed_count),
          backgroundColor: "#4f46e5",
          borderRadius: 6,
        },
        {
          label: "Not placed",
          data: groups.map((group) => group.not_placed_count),
          backgroundColor: "#cbd5e1",
          borderRadius: 6,
        },
      ],
    };
  }, [panels.graduationYears.data]);

  const topCompanies = useMemo(
    () => (panels.companies.data?.groups || []).slice(0, 5),
    [panels.companies.data],
  );

  const companyChart = useMemo(
    () => ({
      labels: topCompanies.map((company) => company.category),
      datasets: [
        {
          label: "Placed records",
          data: topCompanies.map((company) => company.placed_student_count),
          backgroundColor: "#0f766e",
          borderRadius: 6,
        },
      ],
    }),
    [topCompanies],
  );

  function updateFilter(name, value) {
    setGraduationYearPage(0);
    setFilters((current) => ({ ...current, [name]: value }));
  }

  function resetFilters() {
    setGraduationYearPage(0);
    setFilters({ graduationYear: "", branch: "" });
  }

  function retryDashboard() {
    setReloadNumber((current) => current + 1);
  }

  const summary = panels.summary.data;
  const packageSummary = panels.packages.data;
  const graduationYearGroups = panels.graduationYears.data?.groups || [];
  const graduationYearPageCount = Math.ceil(
    graduationYearGroups.length / TABLE_PAGE_SIZE,
  );
  const currentGraduationYearPage = Math.min(
    graduationYearPage,
    Math.max(graduationYearPageCount - 1, 0),
  );
  const visibleGraduationYearGroups = graduationYearGroups.slice(
    currentGraduationYearPage * TABLE_PAGE_SIZE,
    (currentGraduationYearPage + 1) * TABLE_PAGE_SIZE,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-700">
            Overview
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">
            Dashboard
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Review recorded engineering placement outcomes. Placement rates
            include only records with a known status.
          </p>
        </div>
        <Button
          aria-label="Refresh dashboard data"
          onClick={retryDashboard}
          startIcon={<FontAwesomeIcon icon={faRotate} />}
          variant="outlined"
        >
          Refresh
        </Button>
      </div>

      <AnalyticsFilters
        ariaLabel="Dashboard filters"
        title="Filter results"
        description="Filters apply to the dashboard summaries and charts."
        filters={filters}
        yearOptions={yearOptions}
        branchOptions={branchOptions}
        optionsError={optionsError}
        optionsHelp="You can still view dashboard data."
        onChange={updateFilter}
        onClear={resetFilters}
      />

      <section aria-label="Placement summary">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Placement summary
          </h2>
          {filters.graduationYear || filters.branch ? (
            <p className="text-xs text-slate-500">
              Filtered results ·{" "}
              {[filters.graduationYear, filters.branch]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
        </div>

        {panels.summary.error && (
          <Alert
            action={
              <Button color="inherit" size="small" onClick={retryDashboard}>
                Retry
              </Button>
            }
            className="mb-4"
            severity="error"
          >
            {panels.summary.error}
          </Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <MetricCard
            label="Total records"
            value={
              panels.summary.loading
                ? "Loading…"
                : summary
                  ? numberFormat.format(summary.total_students)
                  : "—"
            }
            note="Records in the selected view"
            icon={faUsers}
          />
          <MetricCard
            label="Placed"
            value={
              panels.summary.loading
                ? "Loading…"
                : summary
                  ? numberFormat.format(summary.placed_count)
                  : "—"
            }
            note="Status recorded as Placed"
            icon={faUserGraduate}
            iconColor="text-emerald-700"
          />
          <MetricCard
            label="Not placed"
            value={
              panels.summary.loading
                ? "Loading…"
                : summary
                  ? numberFormat.format(summary.not_placed_count)
                  : "—"
            }
            note="Status recorded as Not Placed"
            icon={faUsers}
            iconColor="text-orange-700"
          />
          <MetricCard
            label="Known-status placement rate"
            value={
              panels.summary.loading
                ? "Loading…"
                : summary
                  ? formatRate(summary.placement_rate)
                  : "—"
            }
            note={
              summary
                ? `${numberFormat.format(summary.known_status_count)} known outcomes`
                : "Placed ÷ known outcomes"
            }
            icon={faPercent}
            iconColor="text-indigo-700"
          />
          <MetricCard
            label="Unknown status"
            value={
              panels.summary.loading
                ? "Loading…"
                : summary
                  ? numberFormat.format(summary.unknown_status_count)
                  : "—"
            }
            note="Not included in the rate denominator"
            icon={faUsers}
            iconColor="text-slate-600"
          />
          <MetricCard
            label="Average package"
            value={
              panels.packages.loading
                ? "Loading…"
                : packageSummary
                  ? formatPackage(packageSummary.average_package_lpa)
                  : "—"
            }
            note={
              packageSummary
                ? `${numberFormat.format(packageSummary.valid_package_count)} valid packages`
                : "Positive packages for placed records"
            }
            icon={faMoneyBillWave}
            iconColor="text-teal-700"
          />
        </div>
        {panels.packages.error && (
          <Alert
            action={
              <Button color="inherit" size="small" onClick={retryDashboard}>
                Retry
              </Button>
            }
            className="mt-4"
            severity="error"
          >
            Package summary: {panels.packages.error}
          </Alert>
        )}
      </section>

      <div className="grid min-w-0 grid-cols-1 gap-6">
        <Panel
          title="Placement status"
          description="All recorded status values, including unknown values."
        >
          <PanelState
            panel={panels.statuses}
            onRetry={retryDashboard}
            empty={panels.statuses.data?.counts.length === 0}
            emptyMessage="No placement status records match these filters."
          />
          {!panels.statuses.loading &&
            !panels.statuses.error &&
            panels.statuses.data?.counts.length > 0 && (
              <div className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2 md:items-center">
                <div className="relative mx-auto h-64 w-full min-w-0 max-w-52">
                  <Doughnut
                    aria-label="Placement status distribution chart"
                    data={statusChart}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: { display: false },
                      },
                    }}
                  />
                </div>
                <TableScrollRegion ariaLabel="Placement status chart legend and record counts">
                  <table
                    aria-label="Placement status chart legend and record counts"
                    className="w-full table-fixed text-left text-sm"
                  >
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="py-2 pr-3 font-medium">Status</th>
                        <th className="py-2 text-right font-medium">Records</th>
                      </tr>
                    </thead>
                    <tbody>
                      {panels.statuses.data.counts.map((item, index) => (
                        <tr
                          className="border-b border-slate-100 last:border-0"
                          key={`${item.status ?? "missing"}-${index}`}
                        >
                          <th className="py-2.5 pr-3 font-medium text-slate-700">
                            <span className="flex items-center gap-2">
                              <span
                                aria-hidden="true"
                                className="h-3 w-3 shrink-0 rounded-sm"
                                style={{
                                  backgroundColor: statusColor(item.status),
                                }}
                              />
                              {statusName(item.status)}
                            </span>
                          </th>
                          <td className="py-2.5 text-right text-slate-600">
                            {numberFormat.format(item.student_count)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableScrollRegion>
              </div>
            )}
        </Panel>

        <Panel
          title="Graduation year"
          description="Placed and not-placed record counts by cohort."
        >
          <PanelState
            panel={panels.graduationYears}
            onRetry={retryDashboard}
            empty={panels.graduationYears.data?.groups.length === 0}
            emptyMessage="No graduation-year records match these filters."
          />
          {!panels.graduationYears.loading &&
            !panels.graduationYears.error &&
            panels.graduationYears.data?.groups.length > 0 && (
              <div>
                <div className="relative h-64 w-full min-w-0">
                  <Bar
                    aria-label="Placement counts by graduation year chart"
                    data={yearChart}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: { position: "bottom" },
                      },
                      scales: {
                        y: {
                          beginAtZero: true,
                          ticks: { precision: 0 },
                        },
                      },
                    }}
                  />
                </div>
                <div className="mt-5 min-w-0">
                  <TableScrollRegion ariaLabel="Graduation year results table">
                    <table className="w-full table-fixed text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                          <th className="py-2 pr-3 font-medium">Year</th>
                          <th className="py-2 text-right font-medium">
                            Placed
                          </th>
                          <th className="py-2 text-right font-medium">
                            Not placed
                          </th>
                          <th className="py-2 text-right font-medium">Rate</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleGraduationYearGroups.map((group) => (
                          <tr
                            className="border-b border-slate-100 last:border-0"
                            key={String(group.value ?? "missing")}
                          >
                            <th className="py-2.5 pr-3 font-medium text-slate-700">
                              {group.value ?? "Unknown"}
                            </th>
                            <td className="py-2.5 text-right text-slate-600">
                              {numberFormat.format(group.placed_count)}
                            </td>
                            <td className="py-2.5 text-right text-slate-600">
                              {numberFormat.format(group.not_placed_count)}
                            </td>
                            <td className="py-2.5 text-right text-slate-600">
                              {formatRate(group.placement_rate)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableScrollRegion>
                  <TablePagination
                    ariaLabel="Graduation year table pagination"
                    currentPage={currentGraduationYearPage}
                    itemCount={graduationYearGroups.length}
                    itemLabel="cohorts"
                    onPageChange={setGraduationYearPage}
                  />
                  {panels.graduationYears.data.missing_group_count > 0 && (
                    <p className="mt-3 text-xs text-slate-500">
                      Records without a graduation year:{" "}
                      {numberFormat.format(
                        panels.graduationYears.data.missing_group_count,
                      )}
                    </p>
                  )}
                </div>
              </div>
            )}
        </Panel>
      </div>

      <Panel
        title="Top companies"
        description="Placed-record counts for companies in the selected view."
      >
        <PanelState
          panel={panels.companies}
          onRetry={retryDashboard}
          empty={panels.companies.data?.groups.length === 0}
          emptyMessage="No company records match these filters."
        />
        {!panels.companies.loading &&
          !panels.companies.error &&
          panels.companies.data?.groups.length > 0 && (
            <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
              <div className="h-64 min-w-0">
                <Bar
                  aria-label="Top companies by placed-record count chart"
                  data={companyChart}
                  options={{
                    indexAxis: "y",
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { display: false },
                    },
                    scales: {
                      x: {
                        beginAtZero: true,
                        ticks: { precision: 0 },
                      },
                    },
                  }}
                />
              </div>
              <TableScrollRegion ariaLabel="Top companies by placement table">
                <table className="w-full table-fixed text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2 pr-3 font-medium">Company</th>
                      <th className="py-2 text-right font-medium">
                        Placed records
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {topCompanies.map((company) => (
                      <tr
                        className="border-b border-slate-100 last:border-0"
                        key={company.category}
                      >
                        <th className="py-2.5 pr-3 font-medium text-slate-700">
                          {company.category}
                        </th>
                        <td className="py-2.5 text-right text-slate-600">
                          {numberFormat.format(company.placed_student_count)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScrollRegion>
              <div className="min-w-0">
                {panels.companies.data.missing_category_count > 0 && (
                  <p className="mt-3 text-xs text-slate-500">
                    Placed records without a company:{" "}
                    {numberFormat.format(
                      panels.companies.data.missing_category_count,
                    )}
                  </p>
                )}
              </div>
            </div>
          )}
      </Panel>

      <p className="flex items-center gap-2 text-xs text-slate-500">
        <FontAwesomeIcon icon={faBriefcase} aria-hidden="true" />
        Package statistics use only placed records with positive, recorded
        package values.
      </p>
    </div>
  );
}

export default Dashboard;
