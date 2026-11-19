import { Pagination } from "@mui/material";

const TABLE_PAGE_SIZE = 10;

function TablePagination({
  ariaLabel,
  currentPage,
  itemCount,
  itemLabel,
  onPageChange,
  pageSize = TABLE_PAGE_SIZE,
}) {
  const pageCount = Math.ceil(itemCount / pageSize);
  if (pageCount <= 1) {
    return null;
  }

  const firstItem = currentPage * pageSize + 1;
  const lastItem = Math.min((currentPage + 1) * pageSize, itemCount);

  return (
    <div className="mt-4 flex min-w-0 flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-center text-sm text-slate-500 sm:text-left">
        Showing {firstItem}–{lastItem} of {itemCount} {itemLabel}
      </p>
      <Pagination
        aria-label={ariaLabel}
        count={pageCount}
        className="w-full max-w-full sm:w-auto"
        page={currentPage + 1}
        onChange={(_, page) => onPageChange(page - 1)}
        size="small"
        sx={{
          "& .MuiPagination-ul": {
            flexWrap: "wrap",
            justifyContent: "center",
          },
        }}
      />
    </div>
  );
}

export { TABLE_PAGE_SIZE };
export default TablePagination;
