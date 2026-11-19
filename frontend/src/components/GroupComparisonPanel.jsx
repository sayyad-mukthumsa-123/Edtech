import { useEffect, useState } from "react";
import { Alert, Button, CircularProgress } from "@mui/material";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar } from "react-chartjs-2";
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

function formatRate(rate) {
  return rate === null || rate === undefined
    ? "No known outcomes"
    : `${decimalFormat.format(rate)}%`;
}

function GroupComparisonPanel({
  title,
  description,
  chartLabel,
  groupName,
  groups,
  missingGroupCount,
  loading,
  error,
  onRetry,
  singleGroupExplanation,
  paginationPageSize,
  paginationItemLabel,
}) {
  const [page, setPage] = useState(0);
  useEffect(() => {
    setPage(0);
  }, [groups]);

  const hasGroups = Boolean(groups?.length);
  const groupCount = groups?.length || 0;
  const pageSize = paginationPageSize || TABLE_PAGE_SIZE;
  const pageCount = paginationPageSize
    ? Math.ceil(groupCount / pageSize)
    : 1;
  const currentPage = Math.min(page, Math.max(pageCount - 1, 0));
  const visibleGroups = paginationPageSize
    ? (groups || []).slice(
        currentPage * pageSize,
        (currentPage + 1) * pageSize,
      )
    : groups || [];
  const chartData = {
    labels: (groups || []).map((group) =>
      group.value === null ? `Unknown ${groupName}` : String(group.value),
    ),
    datasets: [
      {
        label: "Placed",
        data: (groups || []).map((group) => group.placed_count),
        backgroundColor: "#4f46e5",
        borderRadius: 5,
      },
      {
        label: "Not placed",
        data: (groups || []).map((group) => group.not_placed_count),
        backgroundColor: "#cbd5e1",
        borderRadius: 5,
      },
    ],
  };

  return (
    <section
      aria-label={title}
      className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>

      {loading && (
        <div className="flex min-h-40 flex-col items-center justify-center gap-3 text-sm text-slate-500" role="status">
          <CircularProgress size={26} aria-label="Loading comparison" />
          <span>Loading comparison…</span>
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

      {!loading && !error && !hasGroups && (
        <div className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
          <p>No {groupName} records match these filters.</p>
          <p className="mt-3 text-xs">
            Records missing {groupName.toLowerCase()}:{" "}
            {numberFormat.format(missingGroupCount)}
          </p>
        </div>
      )}

      {!loading && !error && hasGroups && (
        <>
          {singleGroupExplanation ? (
            <Alert className="mb-4" severity="info">
              {singleGroupExplanation}
            </Alert>
          ) : (
            <div
              aria-label={chartLabel}
              className="mb-5 h-64 min-w-0"
              role="img"
            >
              <Bar
                data={chartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: "bottom" } },
                  scales: {
                    y: {
                      beginAtZero: true,
                      ticks: { precision: 0 },
                    },
                  },
                }}
              />
            </div>
          )}

          <TableScrollRegion ariaLabel={`${groupName} comparison table`}>
            <table className="w-full min-w-[760px] table-fixed text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th scope="col" className="py-2 pr-3 font-medium">
                    {groupName}
                  </th>
                  <th scope="col" className="py-2 px-2 text-right font-medium">
                    Total records
                  </th>
                  <th scope="col" className="py-2 px-2 text-right font-medium">
                    Placed
                  </th>
                  <th scope="col" className="py-2 px-2 text-right font-medium">
                    Not placed
                  </th>
                  <th scope="col" className="py-2 px-2 text-right font-medium">
                    Known status
                  </th>
                  <th scope="col" className="py-2 px-2 text-right font-medium">
                    Unknown status
                  </th>
                  <th scope="col" className="py-2 pl-2 text-right font-medium">
                    Known-status rate
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleGroups.map((group, index) => (
                  <tr
                    className="border-b border-slate-100 last:border-0"
                    key={`${group.value ?? "missing"}-${index}`}
                  >
                    <th scope="row" className="py-3 pr-3 font-medium text-slate-700">
                      {group.value === null ? `Unknown ${groupName}` : group.value}
                    </th>
                    <td className="py-3 px-2 text-right text-slate-600">
                      {numberFormat.format(group.total_students)}
                    </td>
                    <td className="py-3 px-2 text-right text-slate-600">
                      {numberFormat.format(group.placed_count)}
                    </td>
                    <td className="py-3 px-2 text-right text-slate-600">
                      {numberFormat.format(group.not_placed_count)}
                    </td>
                    <td className="py-3 px-2 text-right text-slate-600">
                      {numberFormat.format(group.known_status_count)}
                    </td>
                    <td className="py-3 px-2 text-right text-slate-600">
                      {numberFormat.format(group.unknown_status_count)}
                    </td>
                    <td className="py-3 pl-2 text-right text-slate-600">
                      {formatRate(group.placement_rate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScrollRegion>
          {paginationPageSize && (
            <TablePagination
              ariaLabel={`${groupName} table pagination`}
              currentPage={currentPage}
              itemCount={groupCount}
              itemLabel={paginationItemLabel || `${groupName} groups`}
              onPageChange={setPage}
              pageSize={pageSize}
            />
          )}

          <p className="mt-4 text-xs text-slate-500">
            Records missing {groupName.toLowerCase()}:{" "}
            {numberFormat.format(missingGroupCount)}
          </p>
        </>
      )}
    </section>
  );
}

export default GroupComparisonPanel;
