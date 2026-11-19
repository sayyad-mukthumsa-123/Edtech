import { useEffect, useState } from "react";
import { Alert } from "@mui/material";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import { Panel, PanelState } from "./Panel.jsx";
import TablePagination, {
  TABLE_PAGE_SIZE,
} from "./TablePagination.jsx";
import TableScrollRegion from "./TableScrollRegion.jsx";

ChartJS.register(BarElement, CategoryScale, Legend, LinearScale, Tooltip);

const numberFormat = new Intl.NumberFormat("en-IN");
const decimalFormat = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const emptyGroups = [];

function formatPackage(value) {
  return value === null || value === undefined
    ? "—"
    : `${decimalFormat.format(value)} LPA`;
}

function RoleCompensationPanel({ panel, onRetry }) {
  const [page, setPage] = useState(0);
  const groups = panel.data?.groups || emptyGroups;
  const pageCount = Math.ceil(groups.length / TABLE_PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(pageCount - 1, 0));
  const visibleGroups = groups.slice(
    currentPage * TABLE_PAGE_SIZE,
    (currentPage + 1) * TABLE_PAGE_SIZE,
  );
  const rowNumberOffset = currentPage * TABLE_PAGE_SIZE;
  const chartGroups = groups
    .filter(
      (group) =>
        group.valid_package_count > 0 &&
        group.average_package_lpa !== null &&
        group.average_package_lpa !== undefined &&
        group.median_package_lpa !== null &&
        group.median_package_lpa !== undefined,
    )
    .slice(0, 10);

  useEffect(() => {
    setPage(0);
  }, [groups]);

  const chartData = {
    labels: chartGroups.map((group) => group.category),
    datasets: [
      {
        label: "Average package",
        data: chartGroups.map((group) => group.average_package_lpa),
        backgroundColor: "#4f46e5",
        borderRadius: 5,
      },
      {
        label: "Median package",
        data: chartGroups.map((group) => group.median_package_lpa),
        backgroundColor: "#0f766e",
        borderRadius: 5,
      },
    ],
  };

  return (
    <Panel
      title="Compensation by job role"
      description="Role-level package summaries use positive, non-missing package values from placed records only."
    >
      <PanelState
        panel={panel}
        onRetry={onRetry}
        empty={Boolean(panel.data && groups.length === 0)}
        emptyMessage={
          panel.data?.missing_category_count > 0
            ? "Placed records match these filters, but none have a recorded job role."
            : "No placed job-role records match these filters."
        }
      />

      {!panel.loading && !panel.error && panel.data && groups.length > 0 && (
        <>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-medium text-slate-700">
              Job roles with valid package data
            </p>
            <p className="text-xs text-slate-500">
              Chart shows up to 10 roles; the table includes all roles.
            </p>
          </div>

          {chartGroups.length > 0 ? (
            <div
              aria-label="Average and median package by job role, in LPA"
              className="mb-6 h-[380px] min-w-0"
              role="img"
            >
              <Bar
                data={chartData}
                options={{
                  indexAxis: "y",
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { position: "bottom" },
                    tooltip: {
                      callbacks: {
                        label(context) {
                          return `${context.dataset.label}: ${decimalFormat.format(context.raw)} LPA`;
                        },
                        afterLabel(context) {
                          const group = chartGroups[context.dataIndex];
                          return `Valid packages: ${numberFormat.format(group.valid_package_count)}`;
                        },
                      },
                    },
                  },
                  scales: {
                    x: {
                      beginAtZero: true,
                      title: { display: true, text: "Package (LPA)" },
                    },
                  },
                }}
              />
            </div>
          ) : (
            <Alert className="mb-6" severity="info">
              No valid package values are available by job role for these
              filters. Placed-record counts are still listed below.
            </Alert>
          )}

          <TableScrollRegion ariaLabel="Compensation by job role table">
            <table className="w-full min-w-[760px] table-fixed text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Rank
                  </th>
                  <th scope="col" className="py-2 px-2 font-medium">
                    Job role
                  </th>
                  <th scope="col" className="py-2 px-2 text-right font-medium">
                    Placed records
                  </th>
                  <th scope="col" className="py-2 px-2 text-right font-medium">
                    Valid packages
                  </th>
                  <th scope="col" className="py-2 px-2 text-right font-medium">
                    Average package
                  </th>
                  <th scope="col" className="py-2 pl-2 text-right font-medium">
                    Median package
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleGroups.map((group, index) => (
                  <tr
                    className="border-b border-slate-100 last:border-0"
                    key={group.category}
                  >
                    <td className="py-3 pr-3 text-slate-500">
                      {rowNumberOffset + index + 1}
                    </td>
                    <th
                      scope="row"
                      className="py-3 px-2 font-medium text-slate-700"
                    >
                      {group.category}
                    </th>
                    <td className="py-3 px-2 text-right text-slate-600">
                      {numberFormat.format(group.placed_student_count)}
                    </td>
                    <td className="py-3 px-2 text-right text-slate-600">
                      {group.valid_package_count === null ||
                      group.valid_package_count === undefined
                        ? "—"
                        : numberFormat.format(group.valid_package_count)}
                    </td>
                    <td className="py-3 px-2 text-right text-slate-600">
                      {formatPackage(group.average_package_lpa)}
                    </td>
                    <td className="py-3 pl-2 text-right text-slate-600">
                      {formatPackage(group.median_package_lpa)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScrollRegion>
          <TablePagination
            ariaLabel="Job role compensation table pagination"
            currentPage={currentPage}
            itemCount={groups.length}
            itemLabel="job roles"
            onPageChange={setPage}
          />
          <p className="mt-4 text-xs text-slate-500">
            Placed records without a recorded job role:{" "}
            {numberFormat.format(panel.data.missing_category_count)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Valid package counts are displayed beside each role&apos;s average
            and median. Roles without valid package values remain in the table.
          </p>
        </>
      )}

      {!panel.loading && !panel.error && panel.data && groups.length === 0 && (
        <p className="mt-4 text-xs text-slate-500">
          Placed records without a recorded job role:{" "}
          {numberFormat.format(panel.data.missing_category_count)}
        </p>
      )}
    </Panel>
  );
}

export default RoleCompensationPanel;
