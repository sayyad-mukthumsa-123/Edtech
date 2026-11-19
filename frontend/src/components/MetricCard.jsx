import { Card, CardContent } from "@mui/material";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

function MetricCard({ label, value, note, icon, iconColor = "text-indigo-700" }) {
  return (
    <Card className="h-full rounded-2xl border border-slate-200 shadow-sm">
      <CardContent className="flex items-start justify-between gap-4 !p-5">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{note}</p>
        </div>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 ${iconColor}`}
        >
          <FontAwesomeIcon icon={icon} aria-hidden="true" />
        </span>
      </CardContent>
    </Card>
  );
}

export default MetricCard;
