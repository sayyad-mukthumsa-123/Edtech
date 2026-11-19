import { useEffect, useState } from "react";
import { Alert, Button } from "@mui/material";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { Link, useParams } from "react-router-dom";
import { getPlacementRecord } from "../api/placementApi.js";
import PlacementStatusBadge from "../components/PlacementStatusBadge.jsx";
import { Panel, PanelState } from "../components/Panel.jsx";

const loadingPanel = { loading: true, data: null, error: null, notFound: false };
const decimalFormat = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatValue(value, suffix = "") {
  if (
    value === null ||
    value === undefined ||
    (typeof value === "string" && value.trim() === "")
  ) {
    return <span className="text-slate-400">Missing</span>;
  }

  return `${value}${suffix}`;
}

function formatDecimal(value, suffix = "") {
  if (
    value === null ||
    value === undefined ||
    (typeof value === "string" && value.trim() === "")
  ) {
    return <span className="text-slate-400">Missing</span>;
  }

  return `${decimalFormat.format(value)}${suffix}`;
}

function DetailFields({ fields }) {
  return (
    <dl className="grid min-w-0 grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
      {fields.map((field) => (
        <div className="min-w-0" key={field.label}>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {field.label}
          </dt>
          <dd className="mt-1 break-words text-sm font-medium text-slate-800 [overflow-wrap:anywhere]">
            {field.render
              ? field.render()
              : formatValue(field.value, field.suffix)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function StudentRecordDetail() {
  const { studentId } = useParams();
  const [panel, setPanel] = useState(loadingPanel);
  const [reloadNumber, setReloadNumber] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setPanel({ ...loadingPanel });

    getPlacementRecord(studentId, controller.signal)
      .then((record) => {
        if (!controller.signal.aborted) {
          setPanel({
            loading: false,
            data: record,
            error: null,
            notFound: false,
          });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setPanel({
            loading: false,
            data: null,
            error: error.message || "Could not load this student record.",
            notFound:
              error.status === 404 &&
              error.message === "Placement record not found",
          });
        }
      });

    return () => {
      controller.abort();
    };
  }, [studentId, reloadNumber]);

  const record = panel.data;

  return (
    <div className="space-y-6">
      <div>
        <Button
          component={Link}
          startIcon={<FontAwesomeIcon icon={faArrowLeft} />}
          to="/students"
        >
          Back to Student Records
        </Button>
        <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-indigo-700">
          Student record
        </p>
        <h1 className="mt-1 break-all text-3xl font-semibold tracking-tight text-slate-950">
          {record?.Student_ID || studentId}
        </h1>
      </div>

      {panel.loading && (
        <Panel title="Loading student record">
          <PanelState panel={panel} />
        </Panel>
      )}

      {panel.notFound && (
        <Alert
          action={
            <Button component={Link} color="inherit" to="/students">
              Back to Student Records
            </Button>
          }
          severity="warning"
        >
          No student record was found for ID {studentId}.
        </Alert>
      )}

      {!panel.loading && panel.error && !panel.notFound && (
        <Panel title="Unable to load student record">
          <PanelState
            panel={panel}
            onRetry={() => setReloadNumber((current) => current + 1)}
          />
        </Panel>
      )}

      {!panel.loading && !panel.error && record && (
        <>
          <Panel title="Record summary">
            <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Placement status
                </p>
                <div className="mt-2">
                  <PlacementStatusBadge status={record.Placement_Status} />
                </div>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Branch
                </p>
                <p className="mt-2 break-words text-sm font-medium text-slate-800 [overflow-wrap:anywhere]">
                  {formatValue(record.Branch)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Graduation year
                </p>
                <p className="mt-2 text-sm font-medium text-slate-800">
                  {formatValue(record.Graduation_Year)}
                </p>
              </div>
            </div>
          </Panel>

          <Panel title="Student and cohort">
            <DetailFields
              fields={[
                { label: "Student ID", value: record.Student_ID },
                { label: "Gender", value: record.Gender },
                { label: "Branch", value: record.Branch },
                { label: "Graduation year", value: record.Graduation_Year },
              ]}
            />
          </Panel>

          <Panel title="Academic and readiness">
            <DetailFields
              fields={[
                {
                  label: "Class 10 percentage",
                  render: () =>
                    formatDecimal(record.Class_10_Percentage, "%"),
                },
                {
                  label: "Class 12 percentage",
                  render: () =>
                    formatDecimal(record.Class_12_Percentage, "%"),
                },
                {
                  label: "CGPA",
                  render: () => formatDecimal(record.CGPA),
                },
                { label: "Active backlogs", value: record.Active_Backlogs },
                { label: "Internship", value: record.Internship },
                { label: "Projects", value: record.Projects },
                { label: "Certifications", value: record.Certifications },
              ]}
            />
          </Panel>

          <Panel title="Placement details">
            <DetailFields
              fields={[
                {
                  label: "Placement status",
                  render: () => (
                    <PlacementStatusBadge status={record.Placement_Status} />
                  ),
                },
                { label: "Company", value: record.Company },
                { label: "Job role", value: record.Job_Role },
                {
                  label: "Package",
                  render: () => formatDecimal(record.Package_LPA, " LPA"),
                },
                { label: "Placement type", value: record.Placement_Type },
                { label: "Placement season", value: record.Placement_Season },
                { label: "Location", value: record.Location },
              ]}
            />
          </Panel>
        </>
      )}
    </div>
  );
}

export default StudentRecordDetail;
