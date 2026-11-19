import { Alert, Button, FormControl, InputLabel, MenuItem, Select } from "@mui/material";

function AnalyticsFilters({
  ariaLabel,
  title,
  description,
  filters,
  yearOptions,
  branchOptions,
  optionsError,
  onChange,
  onClear,
  optionsHelp,
}) {
  return (
    <section
      aria-label={ariaLabel}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex min-w-0 flex-col gap-4 xl:flex-row xl:items-center">
        <div className="min-w-0 xl:flex-1">
          <p className="font-medium text-slate-900">{title}</p>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
        <div className="grid w-full min-w-0 gap-3 sm:grid-cols-2 xl:w-auto xl:flex-shrink-0">
          <FormControl
            size="small"
            sx={{
              width: "100%",
              minWidth: 0,
              "@media (min-width: 1280px)": { minWidth: 176 },
            }}
          >
            <InputLabel id="analytics-year-filter-label">
              Graduation year
            </InputLabel>
            <Select
              labelId="analytics-year-filter-label"
              label="Graduation year"
              value={filters.graduationYear}
              onChange={(event) =>
                onChange("graduationYear", event.target.value)
              }
            >
              <MenuItem value="">All years</MenuItem>
              {yearOptions.map((year) => (
                <MenuItem key={year} value={String(year)}>
                  {year}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl
            size="small"
            sx={{
              width: "100%",
              minWidth: 0,
              "@media (min-width: 1280px)": { minWidth: 208 },
            }}
          >
            <InputLabel id="analytics-branch-filter-label">Branch</InputLabel>
            <Select
              labelId="analytics-branch-filter-label"
              label="Branch"
              value={filters.branch}
              onChange={(event) => onChange("branch", event.target.value)}
            >
              <MenuItem value="">All branches</MenuItem>
              {branchOptions.map((branch) => (
                <MenuItem key={branch} value={branch}>
                  {branch}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </div>
        <Button
          className="min-h-11 self-start xl:self-center"
          disabled={!filters.graduationYear && !filters.branch}
          onClick={onClear}
        >
          Clear
        </Button>
      </div>

      {optionsError && (
        <Alert className="mt-4" severity="warning">
          {optionsError} {optionsHelp}
        </Alert>
      )}
    </section>
  );
}

export default AnalyticsFilters;
