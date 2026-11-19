import { Alert, Button, CircularProgress } from "@mui/material";

function Panel({ title, description, children, className = "" }) {
  return (
    <section
      aria-label={title}
      className={`min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 ${className}`}
    >
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

function PanelState({ panel, onRetry, empty = false, emptyMessage }) {
  if (panel.loading) {
    return (
      <div
        className="flex min-h-40 flex-col items-center justify-center gap-3 text-sm text-slate-500"
        role="status"
      >
        <CircularProgress size={26} aria-label="Loading data" />
        <span>Loading data…</span>
      </div>
    );
  }

  if (panel.error) {
    return (
      <Alert
        action={
          <Button color="inherit" size="small" onClick={onRetry}>
            Retry
          </Button>
        }
        severity="error"
      >
        {panel.error}
      </Alert>
    );
  }

  if (empty) {
    return (
      <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
        {emptyMessage}
      </p>
    );
  }

  return null;
}

export { Panel, PanelState };
