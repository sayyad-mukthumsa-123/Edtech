function TableScrollRegion({ ariaLabel, children }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 text-xs text-slate-500 xl:hidden">
        On narrow screens, scroll horizontally to view all columns.
      </p>
      <div
        aria-label={`Scrollable table: ${ariaLabel}`}
        className="min-w-0 overflow-x-auto"
        role="group"
        tabIndex={0}
      >
        {children}
      </div>
    </div>
  );
}

export default TableScrollRegion;
