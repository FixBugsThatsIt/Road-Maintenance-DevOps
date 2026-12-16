import { useEffect, useState } from "react";
import { apiUrl } from "../api";
import "./CitizenDashboard.css";

const STATUS_OPTIONS = ["All", "Pending", "In Progress", "Resolved"];

function CitizenDashboard({
  user,
  onBack,
  onReport,
  onLogout,
  onSessionExpired,
}) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedReport, setSelectedReport] = useState(null);

  // FETCH CITIZEN REPORTS
  useEffect(() => {
    let cancelled = false;

    const loadReports = async () => {
      try {
        const response = await fetch(apiUrl("/api/reports"), {
          credentials: "include",
        });

        if (cancelled) return;

        if (response.status === 401) {
          onSessionExpired?.();
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to fetch reports");
        }

        const data = await response.json();

        if (!cancelled) {
          setReports(data.reports || []);
          setError("");
        }
      } catch (err) {
        console.error(err);

        if (!cancelled) {
          setError("Unable to load your road reports. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadReports();

    return () => {
      cancelled = true;
    };
  }, [refreshTick, onSessionExpired]);

  // REFRESH REPORTS
  const handleRefresh = () => {
    setLoading(true);
    setError("");
    setRefreshTick((t) => t + 1);
  };

  // COUNT REPORTS BY STATUS
  const totalReports = reports.length;

  const pendingReports = reports.filter(
    (report) => report.status === "Pending"
  ).length;

  const progressReports = reports.filter(
    (report) => report.status === "In Progress"
  ).length;

  const resolvedReports = reports.filter(
    (report) => report.status === "Resolved"
  ).length;

  const statusCounts = {
    All: totalReports,
    Pending: pendingReports,
    "In Progress": progressReports,
    Resolved: resolvedReports,
  };

  // SEARCH AND FILTER
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredReports = reports.filter((report) => {
    const matchesStatus =
      statusFilter === "All" || report.status === statusFilter;

    const matchesQuery =
      !normalizedQuery ||
      report.category?.toLowerCase().includes(normalizedQuery) ||
      report.location?.toLowerCase().includes(normalizedQuery) ||
      report.description?.toLowerCase().includes(normalizedQuery);

    return matchesStatus && matchesQuery;
  });

  // FORMAT DATE AND TIME
  const formatDateTime = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // GET ACTUAL TIMESTAMP FOR EACH STATUS
  const getStatusTimestamp = (report, status) => {
    if (status === "Pending") {
      return report.createdAt;
    }

    const history = report.statusHistory || [];

    const entry = history.find(
      (item) => item.status === status
    );

    return entry?.updatedAt || null;
  };

  // TRACKING STEPS
  const trackingSteps = [
    {
      status: "Pending",
      title: "Complaint Submitted",
      description: "Your complaint has been successfully registered.",
    },
    {
      status: "In Progress",
      title: "Work Started",
      description: "The road maintenance team is addressing the issue.",
    },
    {
      status: "Resolved",
      title: "Issue Resolved",
      description: "The reported road issue has been resolved.",
    },
  ];

  const getStepStage = (status) => {
    if (status === "Resolved") return 3;
    if (status === "In Progress") return 2;
    return 1;
  };

  return (
    <div className="citizen-dashboard">

      {/* NAVBAR */}
      <nav className="dashboard-navbar">
        <h2>SmartRoad</h2>

        <div className="dashboard-nav-buttons">

          {user && (
            <span className="dashboard-user-pill">
              Hi, {user.name}
            </span>
          )}

          <button type="button" onClick={onBack}>
            Home
          </button>

          <button
            type="button"
            className="dashboard-report-btn"
            onClick={onReport}
          >
            + Report Issue
          </button>

          {onLogout && (
            <button
              type="button"
              className="dashboard-logout-btn"
              onClick={onLogout}
            >
              Logout
            </button>
          )}

        </div>
      </nav>

      {/* DASHBOARD HEADER */}
      <section className="dashboard-header">

        <div>
          <p className="dashboard-label">
            CITIZEN PORTAL
          </p>

          <h1>
            {user
              ? `${user.name}'s Road Safety Dashboard`
              : "My Road Safety Dashboard"}
          </h1>

          <p>
            Track your submitted complaints and monitor road maintenance progress.
          </p>
        </div>

        <button
          type="button"
          className="refresh-btn"
          onClick={handleRefresh}
        >
          ↻ Refresh Reports
        </button>

      </section>

      {/* STATISTICS */}
      <section className="dashboard-stats">

        <div className="stat-card total-card">
          <h3>Total Reports</h3>
          <h1>{totalReports}</h1>
          <p>Road issues submitted</p>
        </div>

        <div className="stat-card pending-card">
          <h3>Pending</h3>
          <h1>{pendingReports}</h1>
          <p>Awaiting action</p>
        </div>

        <div className="stat-card progress-card">
          <h3>In Progress</h3>
          <h1>{progressReports}</h1>
          <p>Currently being addressed</p>
        </div>

        <div className="stat-card resolved-card">
          <h3>Resolved</h3>
          <h1>{resolvedReports}</h1>
          <p>Successfully completed</p>
        </div>

      </section>

      {/* REPORT HISTORY */}
      <section className="report-history">

        <div className="history-heading">
          <div>
            <h2>My Reported Road Issues</h2>
            <p>
              Click any complaint card to track its progress.
            </p>
          </div>
        </div>

        {/* FILTER AND SEARCH TOOLBAR */}
        {!loading && !error && reports.length > 0 && (
          <div className="dashboard-toolbar">

            <div className="status-filter-pills">

              {STATUS_OPTIONS.map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`filter-pill ${
                    statusFilter === status ? "active" : ""
                  }`}
                  onClick={() => setStatusFilter(status)}
                >
                  {status} ({statusCounts[status]})
                </button>
              ))}

            </div>

            <input
              type="text"
              className="dashboard-search-input"
              placeholder="Search by location, category, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />

          </div>
        )}

        {/* LOADING */}
        {loading && (
          <p className="dashboard-message">
            Loading your reports...
          </p>
        )}

        {/* ERROR */}
        {error && (
          <p className="dashboard-error">
            {error}
          </p>
        )}

        {/* NO REPORTS */}
        {!loading && !error && reports.length === 0 && (
          <div className="empty-reports">
            <h3>No Reports Yet</h3>

            <p>
              You haven't submitted any road issues yet.
            </p>

            <button type="button" onClick={onReport}>
              Report Your First Issue
            </button>
          </div>
        )}

        {/* NO MATCHING REPORTS */}
        {!loading &&
          !error &&
          reports.length > 0 &&
          filteredReports.length === 0 && (
            <div className="empty-reports">

              <h3>No Matching Complaints</h3>

              <p>
                Try clearing your search or switching status filters.
              </p>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter("All");
                  setSearchQuery("");
                }}
              >
                Reset Filters
              </button>

            </div>
          )}

        {/* REPORT CARDS */}
        {!loading && !error && filteredReports.length > 0 && (
          <div className="report-grid">

            {filteredReports.map((report) => (
              <div
                className="citizen-report-card"
                key={report._id}
                onClick={() => setSelectedReport(report)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedReport(report);
                  }
                }}
              >

                <img
                  src={apiUrl(report.imagePath)}
                  alt={report.category}
                  className="report-card-image"
                />

                <div className="report-card-content">

                  <div className="report-card-top">

                    <h3>{report.category}</h3>

                    <span
                      className={`status-badge ${report.status
                        ?.toLowerCase()
                        .replace(" ", "-")}`}
                    >
                      {report.status}
                    </span>

                  </div>

                  <p className="report-location">
                    📍 {report.location}
                  </p>

                  <p className="report-description">
                    {report.description}
                  </p>

                  <div className="report-card-footer">

                    <span className="report-date-text">
                      Reported:{" "}
                      {report.createdAt
                        ? new Date(report.createdAt).toLocaleDateString("en-IN")
                        : "Date unavailable"}
                    </span>

                    <span className="report-details-link">
                      View Details →
                    </span>

                  </div>

                </div>

              </div>
            ))}

          </div>
        )}

      </section>

      {/* COMPLAINT DETAIL MODAL */}
      {selectedReport && (
        <div
          className="report-modal-backdrop"
          onClick={() => setSelectedReport(null)}
        >

          <div
            className="report-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <button
              type="button"
              className="report-modal-close"
              onClick={() => setSelectedReport(null)}
              aria-label="Close complaint details"
            >
              ×
            </button>

            <img
              src={apiUrl(selectedReport.imagePath)}
              alt={selectedReport.category}
              className="report-modal-image"
            />

            <div className="report-modal-body">

              {/* COMPLAINT DETAILS */}
              <div className="report-card-top">

                <h2>{selectedReport.category}</h2>

                <span
                  className={`status-badge ${selectedReport.status
                    ?.toLowerCase()
                    .replace(" ", "-")}`}
                >
                  {selectedReport.status}
                </span>

              </div>

              <p className="report-location">
                📍 {selectedReport.location}
              </p>

              <p className="report-modal-description">
                {selectedReport.description}
              </p>

              {/* COMPLAINT TRACKING TIMELINE */}
              <div className="status-tracker">

                <h4>Complaint Tracking</h4>

                <p className="tracker-description">
                  Follow the progress of your reported road issue.
                </p>

                <div className="tracker-steps">

                  {trackingSteps.map((step, idx) => {

                    const active =
                      getStepStage(selectedReport.status) >= idx + 1;

                    const timestamp = getStatusTimestamp(
                      selectedReport,
                      step.status
                    );

                    return (
                      <div
                        key={step.status}
                        className={`tracker-step ${
                          active ? "active" : ""
                        }`}
                      >

                        <div className="tracker-dot">
                          {active ? "✓" : idx + 1}
                        </div>

                        <div className="tracker-step-content">

                          <h5>{step.title}</h5>

                          <p>{step.description}</p>

                          <span className="tracker-timestamp">
                            {active && timestamp
                              ? formatDateTime(timestamp)
                              : active
                              ? "Date unavailable"
                              : "Awaiting update"}
                          </span>

                        </div>

                      </div>
                    );
                  })}

                </div>

                <div className="tracker-current-status">
                  Current Status:{" "}
                  <strong>{selectedReport.status}</strong>
                </div>

              </div>

              {/* REPORT INFORMATION */}
              <div className="report-modal-meta">

                <span>
                  <strong>Report ID:</strong>{" "}
                  {selectedReport._id}
                </span>

                <span>
                  <strong>Submitted:</strong>{" "}
                  {formatDateTime(selectedReport.createdAt)}
                </span>

                <span>
                  <strong>Last Updated:</strong>{" "}
                  {formatDateTime(selectedReport.updatedAt)}
                </span>

              </div>

            </div>

          </div>

        </div>
      )}

      {/* FOOTER */}
      <footer className="dashboard-footer">
        <p>
          © 2026 SmartRoad | Building Safer Roads Together
        </p>
      </footer>

    </div>
  );
}

export default CitizenDashboard;