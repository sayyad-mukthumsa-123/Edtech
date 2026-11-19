import { Panel, PanelState } from "./Panel.jsx";
import TableScrollRegion from "./TableScrollRegion.jsx";

const numberFormat = new Intl.NumberFormat("en-IN");
const decimalFormat = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatMeasure(value, count, suffix = "") {
  if (value === null || value === undefined || count === 0) {
    return "—";
  }

  return `${decimalFormat.format(value)}${suffix} (n=${numberFormat.format(count)})`;
}

function placementStatusLabel(status) {
  if (status === null || status === undefined) {
    return "Unknown / missing status";
  }
  if (status === "") {
    return "Blank status";
  }
  return status;
}

function AcademicSummaryPanel({ panel, onRetry }) {
  return (
    <Panel
      title="Academic summary by placement status"
      description="Averages use available values only. Each average is shown with its available-value count."
    >
      <PanelState
        panel={panel}
        onRetry={onRetry}
        empty={panel.data?.groups.length === 0}
        emptyMessage="No academic records are available for these filters."
      />

      {!panel.loading && !panel.error && panel.data?.groups.length > 0 && (
        <TableScrollRegion ariaLabel="Academic summary table">
          <table className="w-full min-w-[760px] table-fixed text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th scope="col" className="py-2 pr-3 font-medium">
                  Placement status
                </th>
                <th scope="col" className="py-2 px-2 text-right font-medium">
                  Students
                </th>
                <th scope="col" className="py-2 px-2 text-right font-medium">
                  Class 10 average (n)
                </th>
                <th scope="col" className="py-2 px-2 text-right font-medium">
                  Class 12 average (n)
                </th>
                <th scope="col" className="py-2 pl-2 text-right font-medium">
                  CGPA average (n)
                </th>
              </tr>
            </thead>
            <tbody>
              {panel.data.groups.map((group, index) => (
                <tr
                  className="border-b border-slate-100 last:border-0"
                  key={`${group.placement_status ?? "missing"}-${index}`}
                >
                  <th
                    scope="row"
                    className="py-3 pr-3 font-medium text-slate-700"
                  >
                    {placementStatusLabel(group.placement_status)}
                  </th>
                  <td className="py-3 px-2 text-right text-slate-600">
                    {numberFormat.format(group.student_count)}
                  </td>
                  <td className="py-3 px-2 text-right text-slate-600">
                    {formatMeasure(
                      group.average_class_10_percentage,
                      group.class_10_count,
                      "%",
                    )}
                  </td>
                  <td className="py-3 px-2 text-right text-slate-600">
                    {formatMeasure(
                      group.average_class_12_percentage,
                      group.class_12_count,
                      "%",
                    )}
                  </td>
                  <td className="py-3 pl-2 text-right text-slate-600">
                    {formatMeasure(group.average_cgpa, group.cgpa_count)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScrollRegion>
      )}
    </Panel>
  );
}

export default AcademicSummaryPanel;
