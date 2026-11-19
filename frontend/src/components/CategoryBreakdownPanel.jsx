import { useEffect, useState } from "react";
import { Alert, Button, CircularProgress } from "@mui/material";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import TablePagination, {
  TABLE_PAGE_SIZE,
} from "./TablePagination.jsx";
import TableScrollRegion from "./TableScrollRegion.jsx";

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip);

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

function CategoryBreakdownPanel({
  title,
  categoryLabel,
  categoryPlural,
  chartLabel,
  data,
  loading,
  error,
  onRetry,
  includePackages = false,
  paginationPageSize,
}) {
  const [page, setPage] = useState(0);
  const groups = data?.groups || emptyGroups;
  const topGroups = groups.slice(0, 10);
  const pageSize = paginationPageSize || TABLE_PAGE_SIZE;
  const pageCount = paginationPageSize
    ? Math.ceil(groups.length / pageSize)
    : 1;
  const currentPage = Math.min(page, Math.max(pageCount - 1, 0));
  const visibleGroups = paginationPageSize
    ? groups.slice(currentPage * pageSize, (currentPage + 1) * pageSize)
    : groups;
  const rowNumberOffset = paginationPageSize ? currentPage * pageSize : 0;

  useEffect(() => {
    setPage(0);
  }, [groups]);

  const chartData = {
    labels: topGroups.map((group) => group.category),
    datasets: [
      {
        label: "Placed records",
        data: topGroups.map((group) => group.placed_student_count),
        backgroundColor: "#4f46e5",
        borderRadius: 5,
      },
    ],
  };

  return (
    <section
      aria-label={`${title} breakdown`}
      className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">
          Counts are placed records grouped by the recorded {categoryLabel}.
        </p>
      </div>

      {loading && (
        <div
          className="flex min-h-40 flex-col items-center justify-center gap-3 text-sm text-slate-500"
          role="status"
        >
          <CircularProgress size={26} aria-label={`Loading ${title}`} />
          <span>Loading {title.toLowerCase()}…</span>
        </div>
      )}

      {!loading && error && (
        <Alert
          action={
            <Button color="inherit" size="small" onClick={onRetry}>
              Retry
            </Button>
          }
          severity="error"
        >
          {error}
        </Alert>
      )}

      {!loading && !error && groups.length === 0 && (
        <div className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
          <p>
            {data.missing_category_count > 0
              ? `Placed records are present, but none have a recorded ${categoryLabel}.`
              : `No placed records match these filters.`}
          </p>
          <p className="mt-3 text-xs">
            Placed records without a {categoryLabel}:{" "}
            {numberFormat.format(data.missing_category_count)}
          </p>
        </div>
      )}

      {!loading && !error && groups.length > 0 && (
        <>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-medium text-slate-700">
              Top {Math.min(groups.length, 10)}{" "}
              {groups.length === 1 ? categoryLabel : categoryPlural} by placed
              records
            </p>
            <p className="text-xs text-slate-500">
              Ranked chart shows up to 10 categories; table includes all
              categories.
            </p>
          </div>

          <div
            aria-label={chartLabel}
            className="mb-6 h-72 min-w-0"
            role="img"
          >
            <Bar
              data={chartData}
              options={{
                indexAxis: "y",
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  x: {
                    beginAtZero: true,
                    ticks: { precision: 0 },
                  },
                },
              }}
            />
          </div>

          <TableScrollRegion ariaLabel={`${title} table`}>
            <table className="w-full min-w-[560px] table-fixed text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Rank
                  </th>
                  <th scope="col" className="py-2 px-2 font-medium">
                    {categoryLabel}
                  </th>
                  <th scope="col" className="py-2 px-2 text-right font-medium">
                    Placed records
                  </th>
                  {includePackages && (
                    <>
                      <th
                        scope="col"
                        className="py-2 px-2 text-right font-medium"
                      >
                        Valid packages
                      </th>
                      <th
                        scope="col"
                        className="py-2 px-2 text-right font-medium"
                      >
                        Average package
                      </th>
                      <th
                        scope="col"
                        className="py-2 pl-2 text-right font-medium"
                      >
                        Median package
                      </th>
                    </>
                  )}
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
                    {includePackages && (
                      <>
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
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScrollRegion>
          {paginationPageSize && (
            <TablePagination
              ariaLabel={`${categoryPlural} table pagination`}
              currentPage={currentPage}
              itemCount={groups.length}
              itemLabel={categoryPlural}
              onPageChange={setPage}
              pageSize={pageSize}
            />
          )}

          <p className="mt-4 text-xs text-slate-500">
            Placed records without a {categoryLabel}:{" "}
            {numberFormat.format(data.missing_category_count)}
          </p>
          {includePackages && (
            <p className="mt-2 text-xs text-slate-500">
              Package statistics include only positive package values from
              placed records. The valid package count is shown for each role.
            </p>
          )}
        </>
      )}
    </section>
  );
}

export default CategoryBreakdownPanel;
