import { Alert } from "@mui/material";
import { Panel, PanelState } from "./Panel.jsx";
import TableScrollRegion from "./TableScrollRegion.jsx";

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

function formatGap(gap) {
  if (gap === null || gap === undefined) {
    return "Not available";
  }

  const sign = gap >= 0 ? "+" : "−";
  return `${sign}${decimalFormat.format(Math.abs(gap))} percentage points`;
}

function InternshipGapPanel({ panel, onRetry }) {
  const groups = panel.data?.internship_groups || [];

  return (
    <Panel
      title="Internship comparison"
      description="Compares known-status placement rates for the exact Yes and No internship groups."
    >
      <PanelState
        panel={panel}
        onRetry={onRetry}
        empty={panel.data?.internship_groups.length === 0}
        emptyMessage="No Yes/No internship group data is available for these filters."
      />

      {!panel.loading && !panel.error && panel.data && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {groups.map((group) => (
              <div
                className="rounded-xl bg-slate-50 p-4"
                key={String(group.value)}
              >
                <p className="text-sm font-medium text-slate-500">
                  Internship: {group.value}
                </p>
                <p className="mt-2 text-xl font-semibold text-slate-900">
                  {formatRate(group.placement_rate)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {numberFormat.format(group.known_status_count)} known
                  outcomes
                </p>
              </div>
            ))}
            <div className="rounded-xl bg-indigo-50 p-4">
              <p className="text-sm font-medium text-indigo-800">
                Yes minus No
              </p>
              <p className="mt-2 text-lg font-semibold text-indigo-950">
                {formatGap(panel.data.placement_rate_gap_percentage_points)}
              </p>
              <p className="mt-1 text-xs text-indigo-800">
                Descriptive percentage-point difference
              </p>
            </div>
          </div>

          <TableScrollRegion ariaLabel="Internship comparison table">
            <table className="w-full min-w-[640px] table-fixed text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Internship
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
                    Unknown status
                  </th>
                  <th scope="col" className="py-2 pl-2 text-right font-medium">
                    Known-status rate
                  </th>
                </tr>
              </thead>
              <tbody>
                {groups.map((group) => (
                  <tr
                    className="border-b border-slate-100 last:border-0"
                    key={String(group.value)}
                  >
                    <th
                      scope="row"
                      className="py-3 pr-3 font-medium text-slate-700"
                    >
                      {group.value}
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

          <Alert severity="info">
            {numberFormat.format(panel.data.excluded_internship_count)} records
            with missing or non-Yes/No internship values are excluded from
            this comparison. The gap describes these records only; it does not
            show that an internship caused an outcome.
          </Alert>
        </div>
      )}
    </Panel>
  );
}

export default InternshipGapPanel;
