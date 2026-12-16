import { useEffect, useState } from "react";
import { apiUrl } from "../api";
import "./StaffDashboard.css";

function StaffDashboard({
    user,
    onBack,
    onLogout,
    onSessionExpired,
}) {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [feedback, setFeedback] = useState("");
    const [updatingId, setUpdatingId] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");

    // FETCH ASSIGNED REPORTS

    const fetchReports = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                apiUrl("/api/staff/reports"),
                {
                    credentials: "include",
                }
            );

            if (response.status === 401) {
                onSessionExpired();
                return;
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to fetch assigned reports."
                );
            }

            setReports(data.reports || []);

        } catch (err) {
            console.error("Staff reports error:", err);
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReports();
    }, []);

    // UPDATE REPORT STATUS

    const updateStatus = async (reportId, newStatus) => {
        try {
            setUpdatingId(reportId);
            setFeedback("");
            setError("");

            const response = await fetch(
                apiUrl(`/api/staff/reports/${reportId}/status`),
                {
                    method: "PUT",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        status: newStatus,
                    }),
                }
            );

            if (response.status === 401) {
                onSessionExpired();
                return;
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to update report status."
                );
            }

            setFeedback(
                `Report successfully updated to ${newStatus}.`
            );

            await fetchReports();

        } catch (err) {
            console.error("Status update error:", err);
            setError(err.message || "Status update failed.");
        } finally {
            setUpdatingId(null);
        }
    };

    // IMAGE URL

    const getImageUrl = (imagePath) => {
        if (!imagePath) return "";

        if (
            imagePath.startsWith("http://") ||
            imagePath.startsWith("https://")
        ) {
            return imagePath;
        }

        return apiUrl(
            imagePath.startsWith("/")
                ? imagePath
                : `/${imagePath}`
        );
    };

    // STATISTICS

    const totalReports = reports.length;

    const pendingReports = reports.filter(
        (report) => report.status === "Pending"
    ).length;

    const inProgressReports = reports.filter(
        (report) => report.status === "In Progress"
    ).length;

    const resolvedReports = reports.filter(
        (report) => report.status === "Resolved"
    ).length;

    // SEARCH AND FILTER

    const filteredReports = reports.filter((report) => {
        const search = searchTerm.toLowerCase();

        const matchesSearch =
            (report.category || "").toLowerCase().includes(search) ||
            (report.location || "").toLowerCase().includes(search) ||
            (report.description || "").toLowerCase().includes(search);

        const matchesStatus =
            statusFilter === "All" ||
            report.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    // DATE FORMAT

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    return (
        <div className="staff-dashboard">

            {/* NAVBAR */}

            <nav className="staff-navbar">

                <div className="staff-logo">
                    Smart<span>Road.</span>
                    <small>STAFF PORTAL</small>
                </div>

                <div className="staff-nav-actions">

                    <span className="staff-user-name">
                        {user?.name}
                    </span>

                    <button
                        type="button"
                        className="staff-back-btn"
                        onClick={onBack}
                    >
                        Home
                    </button>

                    <button
                        type="button"
                        className="staff-logout-btn"
                        onClick={onLogout}
                    >
                        Logout
                    </button>

                </div>

            </nav>

            {/* MAIN CONTENT */}

            <main className="staff-main">

                {/* WELCOME */}

                <section className="staff-welcome">

                    <div>
                        <span className="staff-welcome-tag">
                            MAINTENANCE MANAGEMENT
                        </span>

                        <h1>
                            Welcome back, {user?.name}!
                        </h1>

                        <p>
                            Manage your assigned road complaints,
                            monitor maintenance progress and update
                            issue resolution status.
                        </p>
                    </div>

                    <div className="staff-welcome-icon">
                        🛠️
                    </div>

                </section>

                {/* FEEDBACK */}

                {feedback && (
                    <div className="staff-success-message">
                        ✓ {feedback}
                    </div>
                )}

                {error && (
                    <div className="staff-error-message">
                        {error}
                    </div>
                )}

                {/* STATISTICS */}

                <section className="staff-stats-grid">

                    <div className="staff-stat-card total">
                        <div className="staff-stat-icon">
                            📋
                        </div>

                        <div>
                            <h2>{totalReports}</h2>
                            <p>Assigned Reports</p>
                        </div>
                    </div>

                    <div className="staff-stat-card pending">
                        <div className="staff-stat-icon">
                            ⏳
                        </div>

                        <div>
                            <h2>{pendingReports}</h2>
                            <p>Pending</p>
                        </div>
                    </div>

                    <div className="staff-stat-card progress">
                        <div className="staff-stat-icon">
                            🔧
                        </div>

                        <div>
                            <h2>{inProgressReports}</h2>
                            <p>In Progress</p>
                        </div>
                    </div>

                    <div className="staff-stat-card resolved">
                        <div className="staff-stat-icon">
                            ✅
                        </div>

                        <div>
                            <h2>{resolvedReports}</h2>
                            <p>Resolved</p>
                        </div>
                    </div>

                </section>

                {/* REPORT SECTION */}

                <section className="staff-reports-section">

                    <div className="staff-section-heading">

                        <div>
                            <h2>My Assigned Reports</h2>

                            <p>
                                Road issues assigned to you by the administrator.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="staff-refresh-btn"
                            onClick={fetchReports}
                            disabled={loading}
                        >
                            ↻ Refresh
                        </button>

                    </div>

                    {/* SEARCH AND FILTER */}

                    <div className="staff-filter-bar">

                        <input
                            type="text"
                            placeholder="Search by category, location or description..."
                            value={searchTerm}
                            onChange={(e) =>
                                setSearchTerm(e.target.value)
                            }
                        />

                        <select
                            value={statusFilter}
                            onChange={(e) =>
                                setStatusFilter(e.target.value)
                            }
                        >
                            <option value="All">All Status</option>
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                        </select>

                    </div>

                    {/* LOADING */}

                    {loading ? (
                        <div className="staff-empty-state">
                            <div className="staff-loader"></div>
                            <h3>Loading assigned reports...</h3>
                        </div>
                    ) : filteredReports.length === 0 ? (

                        <div className="staff-empty-state">
                            <div className="staff-empty-icon">
                                📂
                            </div>

                            <h3>No Reports Found</h3>

                            <p>
                                {reports.length === 0
                                    ? "You currently have no road complaints assigned to you."
                                    : "No reports match your search or selected status."}
                            </p>
                        </div>

                    ) : (

                        <div className="staff-report-grid">

                            {filteredReports.map((report) => (

                                <article
                                    className="staff-report-card"
                                    key={report._id}
                                >

                                    {/* REPORT IMAGE */}

                                    <div className="staff-report-image">

                                        {report.imagePath ? (
                                            <img
                                                src={getImageUrl(report.imagePath)}
                                                alt={report.category}
                                            />
                                        ) : (
                                            <div className="staff-no-image">
                                                No Image Available
                                            </div>
                                        )}

                                        <span
                                            className={`staff-status-badge ${report.status
                                                ?.toLowerCase()
                                                .replace(" ", "-")}`}
                                        >
                                            {report.status}
                                        </span>

                                    </div>

                                    {/* REPORT INFORMATION */}

                                    <div className="staff-report-content">

                                        <div className="staff-report-title">

                                            <span className="staff-category-label">
                                                {report.category || "Road Issue"}
                                            </span>

                                            <h3>
                                                {report.category} Report
                                            </h3>

                                        </div>

                                        <p className="staff-report-description">
                                            {report.description}
                                        </p>

                                        <div className="staff-report-details">

                                            <div>
                                                <span>📍</span>

                                                <p>
                                                    <strong>Location</strong>
                                                    {report.location || "Not provided"}
                                                </p>
                                            </div>

                                            <div>
                                                <span>👤</span>

                                                <p>
                                                    <strong>Reported By</strong>
                                                    {report.reportedBy?.name || "Citizen"}
                                                </p>
                                            </div>

                                            <div>
                                                <span>📅</span>

                                                <p>
                                                    <strong>Reported On</strong>
                                                    {formatDate(report.createdAt)}
                                                </p>
                                            </div>

                                            <div>
                                                <span>🛠️</span>

                                                <p>
                                                    <strong>Assigned On</strong>
                                                    {formatDate(report.assignedAt)}
                                                </p>
                                            </div>

                                        </div>

                                        {/* ADMIN ASSIGNMENT NOTE */}

                                        {report.assignmentNote && (
                                            <div className="staff-assignment-note">

                                                <strong>
                                                    📌 Admin Instructions
                                                </strong>

                                                <p>
                                                    {report.assignmentNote}
                                                </p>

                                            </div>
                                        )}

                                        {/* STATUS ACTIONS */}

                                        <div className="staff-action-section">

                                            <h4>
                                                Update Work Status
                                            </h4>

                                            {report.status === "Pending" && (

                                                <button
                                                    type="button"
                                                    className="staff-start-btn"
                                                    disabled={updatingId === report._id}
                                                    onClick={() =>
                                                        updateStatus(
                                                            report._id,
                                                            "In Progress"
                                                        )
                                                    }
                                                >
                                                    {updatingId === report._id
                                                        ? "Updating..."
                                                        : "🔧 Start Work"}
                                                </button>

                                            )}

                                            {report.status === "In Progress" && (

                                                <button
                                                    type="button"
                                                    className="staff-resolve-btn"
                                                    disabled={updatingId === report._id}
                                                    onClick={() =>
                                                        updateStatus(
                                                            report._id,
                                                            "Resolved"
                                                        )
                                                    }
                                                >
                                                    {updatingId === report._id
                                                        ? "Updating..."
                                                        : "✓ Mark as Resolved"}
                                                </button>

                                            )}

                                            {report.status === "Resolved" && (

                                                <div className="staff-resolved-message">
                                                    ✓ This road issue has been resolved.
                                                </div>

                                            )}

                                        </div>

                                        {/* STATUS HISTORY */}

                                        {report.statusHistory?.length > 0 && (

                                            <div className="staff-history">

                                                <h4>
                                                    Status History
                                                </h4>

                                                {report.statusHistory
                                                    .slice()
                                                    .reverse()
                                                    .map((history, index) => (

                                                        <div
                                                            className="staff-history-item"
                                                            key={history._id || index}
                                                        >

                                                            <span className="staff-history-dot"></span>

                                                            <div>
                                                                <strong>
                                                                    {history.status}
                                                                </strong>

                                                                <small>
                                                                    {formatDate(history.updatedAt || history.date)}
                                                                </small>

                                                                {history.note && (
                                                                    <p>{history.note}</p>
                                                                )}
                                                            </div>

                                                        </div>

                                                    ))}

                                            </div>

                                        )}

                                    </div>

                                </article>

                            ))}

                        </div>

                    )}

                </section>

            </main>

            {/* FOOTER */}

            <footer className="staff-footer">
                © 2026 SmartRoad. Maintenance Staff Portal.
                <br />
                Building Safer Roads Through Technology.
            </footer>

        </div>
    );
}

export default StaffDashboard;