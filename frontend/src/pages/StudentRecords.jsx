import { useEffect, useMemo, useState } from "react";
import { Button, TextField } from "@mui/material";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faRotate } from "@fortawesome/free-solid-svg-icons";
import { Link, useNavigate } from "react-router-dom";
import { getPlacementRecords } from "../api/placementApi.js";
import { Panel, PanelState } from "../components/Panel.jsx";
import PlacementStatusBadge from "../components/PlacementStatusBadge.jsx";
import TablePagination from "../components/TablePagination.jsx";
import TableScrollRegion from "../components/TableScrollRegion.jsx";

const loadingPanel = { loading: true, data: null, error: null };
const numberFormat = new Intl.NumberFormat("en-IN");
const studentRecordsPageSize = 30;
const decimalFormat = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function displayValue(value) {
  if (value === null || value === undefined || value === "") {
    return (
      <span aria-label="Missing value" title="Missing value">
        —
      </span>
    );
  }
  return value;
}

function formatPackage(value) {
  if (value === null || value === undefined || value === "") {
    return displayValue(value);
  }
  return `${decimalFormat.format(value)} LPA`;
}

function studentDetailPath(studentId) {
  return `/students/${encodeURIComponent(studentId)}`;
}

function StudentRecords() {
  const navigate = useNavigate();
  const [recordsPanel, setRecordsPanel] = useState(loadingPanel);
  const [searchText, setSearchText] = useState("");
  const [reloadNumber, setReloadNumber] = useState(0);
  const [page, setPage] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setRecordsPanel({ ...loadingPanel });

    getPlacementRecords(controller.signal)
      .then((records) => {
        if (!controller.signal.aborted) {
          setRecordsPanel({ loading: false, data: records, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setRecordsPanel({
            loading: false,
            data: null,
            error: error.message || "Could not load student records.",
          });
        }
      });

    return () => {
      controller.abort();
    };
  }, [reloadNumber]);

  const filteredRecords = useMemo(() => {
    if (!recordsPanel.data) {
      return [];
    }

    const query = searchText.trim().toLocaleLowerCase();
    if (!query) {
      return recordsPanel.data;
    }

    return recordsPanel.data.filter((record) =>
      record.Student_ID.toLocaleLowerCase().includes(query),
    );
  }, [recordsPanel.data, searchText]);

  const pageCount = Math.ceil(filteredRecords.length / studentRecordsPageSize);
  const currentPage = Math.min(page, Math.max(pageCount - 1, 0));
  const visibleRecords = filteredRecords.slice(
    currentPage * studentRecordsPageSize,
    (currentPage + 1) * studentRecordsPageSize,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-700">
            Records
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">
            Student Records
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Browse placement records returned by the API and open a record for
            its details.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            aria-label="Refresh student records"
            onClick={() => setReloadNumber((current) => current + 1)}
            startIcon={<FontAwesomeIcon icon={faRotate} />}
            variant="outlined"
          >
            Refresh
          </Button>
        </div>
      </div>

      <Panel
        title="Placement records"
        description="Student ID search is performed in this browser over the records returned by the API."
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TextField
            fullWidth
            label="Search Student ID"
            onChange={(event) => {
              setSearchText(event.target.value);
              setPage(0);
            }}
            placeholder="Enter all or part of a Student ID"
            size="small"
            type="search"
            value={searchText}
          />
          {!recordsPanel.loading &&
            !recordsPanel.error &&
            recordsPanel.data && (
              <p
                aria-live="polite"
                className="shrink-0 text-sm text-slate-500"
              >
                Showing {numberFormat.format(filteredRecords.length)} of{" "}
                {numberFormat.format(recordsPanel.data.length)} records
              </p>
            )}
        </div>

        <PanelState
          panel={recordsPanel}
          onRetry={() => setReloadNumber((current) => current + 1)}
          empty={recordsPanel.data?.length === 0}
          emptyMessage="No placement records are available."
        />

        {!recordsPanel.loading &&
          !recordsPanel.error &&
          recordsPanel.data?.length > 0 &&
          filteredRecords.length === 0 && (
            <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
              No Student ID matches this search.
            </p>
          )}

        {!recordsPanel.loading &&
          !recordsPanel.error &&
          filteredRecords.length > 0 && (
            <TableScrollRegion ariaLabel="Placement records table">
            <table className="w-full min-w-[900px] table-fixed text-left text-sm">
                <caption className="sr-only">
                  Placement records returned by the API
                </caption>
              <colgroup>
                <col className="w-[9%]" />
                <col className="w-[23%]" />
                <col className="w-[12%]" />
                <col className="w-[15%]" />
                <col className="w-[14%]" />
                <col className="w-[15%]" />
                <col className="w-[12%]" />
              </colgroup>
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Student ID
                    </th>
                    <th scope="col" className="py-2 px-2 font-medium">
                      Branch
                    </th>
                    <th scope="col" className="py-2 px-2 font-medium">
                      Graduation year
                    </th>
                    <th scope="col" className="py-2 px-2 font-medium">
                      Placement status
                    </th>
                    <th scope="col" className="py-2 px-2 font-medium">
                      Company
                    </th>
                    <th scope="col" className="py-2 px-2 font-medium">
                      Job role
                    </th>
                    <th scope="col" className="py-2 px-2 text-right font-medium">
                      Package (LPA)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRecords.map((record) => (
                    <tr
                      className="cursor-pointer border-b border-slate-100 last:border-0 hover:bg-indigo-50"
                      key={record.Student_ID}
                      onClick={() =>
                        navigate(studentDetailPath(record.Student_ID))
                      }
                    >
                      <th
                        scope="row"
                        className="py-3 pr-3 font-medium text-slate-700"
                      >
                        <Link
                          className="text-indigo-700 hover:underline"
                          onClick={(event) => event.stopPropagation()}
                          to={studentDetailPath(record.Student_ID)}
                        >
                          {record.Student_ID}
                        </Link>
                      </th>
                      <td className="py-3 px-2 text-slate-600">
                        {displayValue(record.Branch)}
                      </td>
                      <td className="py-3 px-2 text-slate-600">
                        {displayValue(record.Graduation_Year)}
                      </td>
                      <td className="py-3 px-2">
                        <PlacementStatusBadge
                          status={record.Placement_Status}
                        />
                      </td>
                      <td className="py-3 px-2 text-slate-600">
                        {displayValue(record.Company)}
                      </td>
                      <td className="py-3 px-2 text-slate-600">
                        {displayValue(record.Job_Role)}
                      </td>
                      <td className="py-3 px-2 text-right text-slate-600">
                        {formatPackage(record.Package_LPA)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScrollRegion>
          )}
        {!recordsPanel.loading &&
          !recordsPanel.error &&
          filteredRecords.length > 0 && (
            <TablePagination
              ariaLabel="Student records table pagination"
              currentPage={currentPage}
              itemCount={filteredRecords.length}
              itemLabel="records"
              onPageChange={setPage}
              pageSize={studentRecordsPageSize}
            />
          )}
      </Panel>

      <p className="text-xs leading-5 text-slate-500">
        The API returns all database rows. Student ID search and 30-record
        pagination run in this browser, not on the server. The list is not
        analytics-deduplicated and does not indicate placement eligibility.
      </p>
    </div>
  );
}

export default StudentRecords;
