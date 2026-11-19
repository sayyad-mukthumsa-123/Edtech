import { useEffect, useState } from "react";
import { Drawer, IconButton, useMediaQuery } from "@mui/material";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBars,
  faBriefcase,
  faChartColumn,
  faGraduationCap,
  faMoneyBillWave,
  faUsers,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import Dashboard from "./pages/Dashboard.jsx";
import CohortComparison from "./pages/CohortComparison.jsx";
import EmployersOpportunities from "./pages/EmployersOpportunities.jsx";
import StudentReadiness from "./pages/StudentReadiness.jsx";
import Compensation from "./pages/Compensation.jsx";
import StudentRecords from "./pages/StudentRecords.jsx";
import StudentRecordDetail from "./pages/StudentRecordDetail.jsx";

const navigationItems = [
  { to: "/", label: "Dashboard", icon: faChartColumn },
  { to: "/cohorts", label: "Cohort Comparison", icon: faChartColumn },
  {
    to: "/employers",
    label: "Employers & Opportunities",
    icon: faBriefcase,
  },
  { to: "/readiness", label: "Student Readiness", icon: faGraduationCap },
  { to: "/students", label: "Student Records", icon: faUsers },
  { to: "/compensation", label: "Compensation", icon: faMoneyBillWave },
];

function NavigationLinks({ location, onNavigate }) {
  return (
    <nav className="mt-10" aria-label="Main navigation">
      <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
        Workspace
      </p>
      <ul className="space-y-1">
        {navigationItems.map((item) => {
          const isActive =
            item.to === "/students"
              ? location.pathname.startsWith("/students")
              : location.pathname === item.to;

          return (
            <li key={item.to}>
              <Link
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                  isActive
                    ? "bg-indigo-50 text-indigo-800"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
                onClick={onNavigate}
                to={item.to}
              >
                <FontAwesomeIcon icon={item.icon} aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function SidebarContent({
  location,
  onNavigate,
  onClose,
  showCloseButton = false,
}) {
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <Link
          className="flex min-w-0 items-center gap-3"
          onClick={onNavigate}
          to="/"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-700 text-white">
            <FontAwesomeIcon icon={faGraduationCap} aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block font-semibold">Placement Analytics</span>
            <span className="text-xs text-slate-500">
              Engineering outcomes
            </span>
          </span>
        </Link>
        {showCloseButton && (
          <IconButton
            aria-label="Close main navigation"
            className="shrink-0"
            onClick={onClose}
            size="small"
          >
            <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
          </IconButton>
        )}
      </div>

      <NavigationLinks location={location} onNavigate={onNavigate} />

      <p className="mt-auto rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500">
        Results describe recorded outcomes. They do not predict individual
        placement.
      </p>
    </>
  );
}

function NotFound() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
      <h1 className="text-2xl font-semibold text-slate-900">Page not found</h1>
      <p className="mt-2 text-slate-600">
        This page is not part of the current frontend implementation.
      </p>
      <Link
        className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-700 px-4 py-2 font-medium text-white hover:bg-indigo-800"
        to="/"
      >
        Return to dashboard
      </Link>
    </div>
  );
}

function App() {
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (isDesktop) {
      setMobileNavOpen(false);
    }
  }, [isDesktop]);

  const closeMobileNavigation = () => setMobileNavOpen(false);

  return (
    <div className="min-h-screen min-w-0 bg-slate-50 text-slate-900">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-slate-200 bg-white px-5 py-6 md:flex">
        <SidebarContent location={location} />
      </aside>

      {!isDesktop && (
        <Drawer
          anchor="left"
          onClose={closeMobileNavigation}
          open={mobileNavOpen}
          PaperProps={{
            id: "mobile-navigation-drawer",
            role: "dialog",
            "aria-modal": true,
            "aria-label": "Main navigation",
          }}
          sx={{
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: 256,
            },
          }}
        >
          <div className="flex h-full flex-col bg-white px-5 py-6">
            <SidebarContent
              location={location}
              onNavigate={closeMobileNavigation}
              onClose={closeMobileNavigation}
              showCloseButton
            />
          </div>
        </Drawer>
      )}

      <div className="min-w-0 md:pl-64">
        <header className="border-b border-slate-200 bg-white px-4 py-3 sm:px-8 sm:py-4">
          <div className="mx-auto flex max-w-7xl min-w-0 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <IconButton
                aria-controls="mobile-navigation-drawer"
                aria-expanded={mobileNavOpen}
                aria-label="Open main navigation"
                className="shrink-0 md:hidden"
                onClick={() => setMobileNavOpen(true)}
                sx={{
                  height: 44,
                  width: 44,
                  "@media (min-width: 768px)": { display: "none" },
                }}
              >
                <FontAwesomeIcon icon={faBars} aria-hidden="true" />
              </IconButton>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-700 text-white md:hidden">
                <FontAwesomeIcon icon={faGraduationCap} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">
                  Placement Analytics
                </p>
                <p className="text-xs text-slate-500">
                  Recorded placement outcomes
                </p>
              </div>
            </div>
            <span className="hidden shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 sm:inline-flex">
              FastAPI data source
            </span>
          </div>
        </header>

        <main className="mx-auto min-w-0 max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/cohorts" element={<CohortComparison />} />
            <Route
              path="/employers"
              element={<EmployersOpportunities />}
            />
            <Route path="/readiness" element={<StudentReadiness />} />
            <Route path="/compensation" element={<Compensation />} />
            <Route path="/students" element={<StudentRecords />} />
            <Route path="/students/new" element={<NotFound />} />
            <Route
              path="/students/:studentId"
              element={<StudentRecordDetail />}
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default App;
