import { useEffect, useState } from "react";
import { apiUrl } from "../api";
import "./AdminDashboard.css";
import AdminReportMap from "./AdminReportMap";

const STATUS_PRIORITY = {
    Pending: 0,
    "In Progress": 1,
    Resolved: 2,
};

function AdminDashboard({ user, onLogout, onBack, onSessionExpired }) {

    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshTick, setRefreshTick] = useState(0);
    const [feedback, setFeedback] = useState(null);
    const [updatingId, setUpdatingId] = useState(null);

    // Search, filter, and sort states

    const [searchTerm, setSearchTerm] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("All");
    const [statusFilter, setStatusFilter] = useState("All");
    const [sortBy, setSortBy] = useState("newest");

    // Modal states

    const [selectedReport, setSelectedReport] = useState(null);
    const [modalStatus, setModalStatus] = useState("Pending");
    const [modalNote, setModalNote] = useState("");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    // ==========================================
    // STAFF MANAGEMENT STATES
    // ==========================================

    const [staff, setStaff] = useState([]);
    const [staffLoading, setStaffLoading] = useState(false);

    const [staffName, setStaffName] = useState("");
    const [staffEmail, setStaffEmail] = useState("");
    const [staffPassword, setStaffPassword] = useState("");

    const [creatingStaff, setCreatingStaff] = useState(false);

    const [assigningId, setAssigningId] = useState(null);

    const [selectedStaff, setSelectedStaff] = useState({});

    const [assignmentNotes, setAssignmentNotes] = useState({});


    // ==========================================
    // FEEDBACK
    // ==========================================

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
    };


    // ==========================================
    // FETCH STAFF MEMBERS
    // ==========================================

    const loadStaff = async () => {

        try {

            setStaffLoading(true);

            const response = await fetch(
                apiUrl("/api/admin/staff"),
                {
                    credentials: "include",
                }
            );

            if (response.status === 401) {
                onSessionExpired?.();
                return;
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to fetch staff"
                );
            }

            setStaff(data.staff || []);

        } catch (err) {

            showFeedback(
                "error",
                err.message || "Failed to load staff."
            );

        } finally {

            setStaffLoading(false);

        }

    };


    // ==========================================
    // LOAD STAFF MEMBERS
    // ==========================================

    useEffect(() => {

        loadStaff();

    }, []);


    // ==========================================
    // FETCH COMPLAINTS
    // ==========================================

    useEffect(() => {

        let cancelled = false;

        const loadReports = async () => {

            try {

                const response = await fetch(
                    apiUrl("/api/admin/reports"),
                    {
                        credentials: "include",
                    }
                );

                if (cancelled) return;

                if (response.status === 401) {
                    onSessionExpired?.();
                    return;
                }

                const data = await response.json();

                if (!response.ok) {

                    throw new Error(
                        data.message || "Unable to fetch complaints"
                    );

                }

                if (!cancelled) {

                    const loaded = Array.isArray(data)
                        ? data
                        : data.reports || [];

                    setReports(loaded);
                    setError("");

                }

            } catch (err) {

                if (!cancelled) {

                    setError(
                        err.message || "Unable to fetch complaints"
                    );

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


    // ==========================================
    // REFRESH
    // ==========================================

    const handleRefresh = () => {

        setLoading(true);
        setError("");

        setRefreshTick((prev) => prev + 1);

        loadStaff();

    };


    // ==========================================
    // CREATE STAFF ACCOUNT
    // ==========================================

    const handleCreateStaff = async (e) => {

        e.preventDefault();

        try {

            setCreatingStaff(true);

            const response = await fetch(
                apiUrl("/api/admin/staff"),
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    credentials: "include",

                    body: JSON.stringify({
                        name: staffName,
                        email: staffEmail,
                        password: staffPassword,
                    }),

                }
            );

            if (response.status === 401) {
                onSessionExpired?.();
                return;
            }

            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.message || "Staff creation failed"
                );

            }

            setStaffName("");
            setStaffEmail("");
            setStaffPassword("");

            await loadStaff();

            showFeedback(
                "success",
                "Staff account created successfully!"
            );

        } catch (err) {

            showFeedback(
                "error",
                err.message || "Failed to create staff."
            );

        } finally {

            setCreatingStaff(false);

        }

    };


    // ==========================================
    // ASSIGN COMPLAINT TO STAFF
    // ==========================================

    const handleAssignStaff = async (reportId) => {

        const staffId = selectedStaff[reportId];

        if (!staffId) {

            showFeedback(
                "error",
                "Please select a staff member."
            );

            return;

        }

        try {

            setAssigningId(reportId);

            const response = await fetch(
                apiUrl(`/api/admin/reports/${reportId}/assign`),
                {
                    method: "PUT",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    credentials: "include",

                    body: JSON.stringify({

                        staffId,

                        assignmentNote:
                            assignmentNotes[reportId] || "",

                    }),

                }
            );

            if (response.status === 401) {
                onSessionExpired?.();
                return;
            }

            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.message || "Staff assignment failed"
                );

            }

            const updated = data.report;

            setReports((prev) =>
                prev.map((item) =>
                    item._id === reportId ? updated : item
                )
            );

            if (selectedReport?._id === reportId) {

                setSelectedReport(updated);

            }

            showFeedback(
                "success",
                "Staff assigned successfully!"
            );

        } catch (err) {

            showFeedback(
                "error",
                err.message || "Assignment failed."
            );

        } finally {

            setAssigningId(null);

        }

    };


    // ==========================================
    // OPEN MANAGEMENT MODAL
    // ==========================================

    const openManageModal = (report) => {

        setSelectedReport(report);

        setModalStatus(report.status || "Pending");

        setModalNote(report.adminNote || "");

        setConfirmDelete(false);

    };


    // ==========================================
    // UPDATE COMPLAINT
    // ==========================================

    const updateComplaint = async (id, status, note) => {

        try {

            setUpdatingId(id);

            const payload = { status };

            if (note !== undefined) {
                payload.adminNote = note;
            }

            const response = await fetch(
                apiUrl(`/api/admin/reports/${id}/status`),
                {
                    method: "PUT",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    credentials: "include",

                    body: JSON.stringify(payload),

                }
            );

            if (response.status === 401) {
                onSessionExpired?.();
                return;
            }

            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.message || "Status update failed"
                );

            }

            const updated = data.report;

            setReports((prev) =>
                prev.map((item) =>
                    item._id === id ? updated : item
                )
            );

            if (selectedReport && selectedReport._id === id) {

                setSelectedReport(updated);

                setModalStatus(updated.status);

                setModalNote(updated.adminNote || "");

            }

            showFeedback(
                "success",
                "Complaint updated successfully."
            );

        } catch (err) {

            showFeedback(
                "error",
                err.message || "Failed to update complaint."
            );

        } finally {

            setUpdatingId(null);

        }

    };


    // ==========================================
    // DELETE COMPLAINT
    // ==========================================

    const handleDeleteComplaint = async (id) => {

        try {

            setDeleting(true);

            const response = await fetch(
                apiUrl(`/api/admin/reports/${id}`),
                {
                    method: "DELETE",

                    credentials: "include",
                }
            );

            if (response.status === 401) {
                onSessionExpired?.();
                return;
            }

            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.message || "Failed to delete complaint"
                );

            }

            setReports((prev) =>
                prev.filter((item) => item._id !== id)
            );

            setSelectedReport(null);

            setConfirmDelete(false);

            showFeedback(
                "success",
                "Complaint removed successfully."
            );

        } catch (err) {

            showFeedback(
                "error",
                err.message || "Failed to delete complaint."
            );

        } finally {

            setDeleting(false);

        }

    };


    // ==========================================
    // STATISTICS
    // ==========================================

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

    const resolutionRate =
        totalReports === 0
            ? 0
            : Math.round(
                (resolvedReports / totalReports) * 100
            );


    // ==========================================
    // CATEGORY ANALYTICS
    // ==========================================

    const categoryCounts = reports.reduce((acc, report) => {

        const category = report.category || "Other";

        acc[category] = (acc[category] || 0) + 1;

        return acc;

    }, {});


    const categories = [
        ...new Set(
            reports
                .map((report) => report.category)
                .filter(Boolean)
        ),
    ];


    // ==========================================
    // SEARCH, FILTER AND SORT
    // ==========================================

    const filteredReports = reports

        .filter((report) => {

            const search = searchTerm.trim().toLowerCase();

            const matchesSearch =
                !search ||

                (report.location || "")
                    .toLowerCase()
                    .includes(search) ||

                (report.description || "")
                    .toLowerCase()
                    .includes(search) ||

                (report.category || "")
                    .toLowerCase()
                    .includes(search) ||

                (report.reportedBy?.name || "")
                    .toLowerCase()
                    .includes(search) ||

                (report.reportedBy?.email || "")
                    .toLowerCase()
                    .includes(search) ||

                (report.assignedTo?.name || "")
                    .toLowerCase()
                    .includes(search);

            const matchesCategory =
                categoryFilter === "All" ||
                report.category === categoryFilter;

            const matchesStatus =
                statusFilter === "All" ||
                report.status === statusFilter;

            return (
                matchesSearch &&
                matchesCategory &&
                matchesStatus
            );

        })

        .sort((a, b) => {

            if (sortBy === "oldest") {

                return (
                    new Date(a.createdAt || 0) -
                    new Date(b.createdAt || 0)
                );

            }

            if (sortBy === "pending-first") {

                const diff =
                    (STATUS_PRIORITY[a.status] ?? 9) -
                    (STATUS_PRIORITY[b.status] ?? 9);

                if (diff !== 0) return diff;

            }

            return (
                new Date(b.createdAt || 0) -
                new Date(a.createdAt || 0)
            );

        });


    // ==========================================
    // CLEAR FILTERS
    // ==========================================

    const clearFilters = () => {

        setSearchTerm("");
        setCategoryFilter("All");
        setStatusFilter("All");
        setSortBy("newest");

    };


    // ==========================================
    // JSX
    // ==========================================

    return (

        <div className="admin-dashboard">

            {/* NAVBAR */}

            <nav className="admin-navbar">

                <h2>
                    SmartRoad <span>ADMIN</span>
                </h2>

                <div className="admin-nav-right">

                    <span>
                        Welcome, {user?.name || "Admin"}
                    </span>

                    <button type="button" onClick={onBack}>
                        Back to Home
                    </button>

                    {onLogout && (

                        <button type="button" onClick={onLogout}>
                            Logout
                        </button>

                    )}

                </div>

            </nav>


            {/* HEADER */}

            <div className="admin-header">

                <div>

                    <h1>Road Management Dashboard</h1>

                    <p>
                        Inspect citizen road reports, review uploaded
                        evidence, update complaint progress, and track
                        resolution metrics.
                    </p>

                </div>

                <button
                    type="button"
                    className="refresh-btn"
                    onClick={handleRefresh}
                >
                    ↻ Refresh
                </button>

            </div>


            {/* FEEDBACK */}

            {feedback && (

                <div className={`admin-feedback ${feedback.type}`}>

                    <span>{feedback.text}</span>

                    <button
                        type="button"
                        className="admin-feedback-close"
                        onClick={() => setFeedback(null)}
                        aria-label="Dismiss notification"
                    >
                        ×
                    </button>

                </div>

            )}


            {/* ERROR */}

            {error && (

                <div className="admin-error">

                    {error}

                    <button type="button" onClick={handleRefresh}>
                        Retry
                    </button>

                </div>

            )}


            {/* ==========================================
                STAFF MANAGEMENT
            ========================================== */}

            <section className="staff-management-section">

                <h2>Staff Management</h2>

                <p>
                    Create maintenance staff accounts and manage
                    road repair assignments.
                </p>

                <div className="staff-management-grid">

                    {/* CREATE STAFF */}

                    <div className="staff-create-card">

                        <h3>Create Staff Account</h3>

                        <form onSubmit={handleCreateStaff}>

                            <input
                                type="text"
                                placeholder="Staff Name"
                                value={staffName}
                                onChange={(e) =>
                                    setStaffName(e.target.value)
                                }
                                required
                            />

                            <input
                                type="email"
                                placeholder="Staff Email"
                                value={staffEmail}
                                onChange={(e) =>
                                    setStaffEmail(e.target.value)
                                }
                                required
                            />

                            <input
                                type="password"
                                placeholder="Temporary Password"
                                value={staffPassword}
                                onChange={(e) =>
                                    setStaffPassword(e.target.value)
                                }
                                minLength={6}
                                required
                            />

                            <button
                                type="submit"
                                disabled={creatingStaff}
                            >
                                {creatingStaff
                                    ? "Creating..."
                                    : "+ Create Staff"}
                            </button>

                        </form>

                    </div>


                    {/* STAFF DIRECTORY */}

                    <div className="staff-directory-card">

                        <div className="staff-directory-header">

                            <h3>Staff Directory</h3>

                            <button
                                type="button"
                                onClick={loadStaff}
                                disabled={staffLoading}
                            >
                                ↻
                            </button>

                        </div>

                        {staffLoading ? (

                            <p>Loading staff...</p>

                        ) : staff.length === 0 ? (

                            <p>No staff accounts created yet.</p>

                        ) : (

                            <div className="staff-list">

                                {staff.map((member) => (

                                    <div
                                        className="staff-member"
                                        key={member._id}
                                    >

                                        <div className="staff-avatar">

                                            {member.name
                                                ?.charAt(0)
                                                .toUpperCase()}

                                        </div>

                                        <div>

                                            <strong>
                                                {member.name}
                                            </strong>

                                            <p>
                                                {member.email}
                                            </p>

                                        </div>

                                        <span>STAFF</span>

                                    </div>

                                ))}

                            </div>

                        )}

                    </div>

                </div>

            </section>


            {/* STATISTICS */}

            <div className="admin-stats">

                <div className="stat-card">

                    <h3>Total Complaints</h3>

                    <p>{totalReports}</p>

                </div>

                <div className="stat-card pending-card">

                    <h3>Pending</h3>

                    <p>{pendingReports}</p>

                </div>

                <div className="stat-card progress-card">

                    <h3>In Progress</h3>

                    <p>{inProgressReports}</p>

                </div>

                <div className="stat-card resolved-card">

                    <h3>Resolved</h3>

                    <p>{resolvedReports}</p>

                </div>

            </div>


            {/* ANALYTICS */}

            <section className="analytics-section">

                <h2>Complaint Analytics</h2>

                <div className="analytics-grid">

                    {/* RESOLUTION RATE */}

                    <div className="analytics-card">

                        <h3>Resolution Rate</h3>

                        <div
                            className="resolution-circle"
                            style={{
                                "--resolution": `${resolutionRate}%`,
                            }}
                        >

                            <span>{resolutionRate}%</span>

                        </div>

                        <p>
                            {resolvedReports} of {totalReports} complaints
                            successfully resolved
                        </p>

                    </div>


                    {/* CATEGORY ANALYTICS */}

                    <div className="analytics-card">

                        <h3>Category-wise Complaints</h3>

                        {Object.keys(categoryCounts).length === 0 ? (

                            <p>No category data available.</p>

                        ) : (

                            Object.entries(categoryCounts).map(
                                ([category, count]) => (

                                    <div
                                        className="category-item"
                                        key={category}
                                    >

                                        <div className="category-info">

                                            <span>{category}</span>

                                            <span>{count}</span>

                                        </div>

                                        <div className="category-bar">

                                            <div
                                                style={{
                                                    width: `${(count / totalReports) * 100}%`,
                                                }}
                                            ></div>

                                        </div>

                                    </div>

                                )
                            )

                        )}

                    </div>

                </div>

            </section>


            {/* INTERACTIVE ROAD MAP */}

            <AdminReportMap reports={reports} />


            {/* COMPLAINT MANAGEMENT */}

            <section className="complaints-section">

                <h2>Manage Road Complaints</h2>


                {/* SEARCH AND FILTERS */}

                <div className="admin-filters">

                    <input
                        type="text"
                        className="admin-search"
                        placeholder="Search location, description, category, or reporter..."
                        value={searchTerm}
                        onChange={(e) =>
                            setSearchTerm(e.target.value)
                        }
                    />

                    <select
                        className="admin-filter-select"
                        value={categoryFilter}
                        onChange={(e) =>
                            setCategoryFilter(e.target.value)
                        }
                    >

                        <option value="All">All Categories</option>

                        {categories.map((category) => (

                            <option key={category} value={category}>
                                {category}
                            </option>

                        ))}

                    </select>

                    <select
                        className="admin-filter-select"
                        value={statusFilter}
                        onChange={(e) =>
                            setStatusFilter(e.target.value)
                        }
                    >

                        <option value="All">All Statuses</option>

                        <option value="Pending">Pending</option>

                        <option value="In Progress">In Progress</option>

                        <option value="Resolved">Resolved</option>

                    </select>

                    <select
                        className="admin-filter-select"
                        value={sortBy}
                        onChange={(e) =>
                            setSortBy(e.target.value)
                        }
                    >

                        <option value="newest">Newest First</option>

                        <option value="oldest">Oldest First</option>

                        <option value="pending-first">Pending First</option>

                    </select>

                    <button
                        type="button"
                        className="admin-clear-filters"
                        onClick={clearFilters}
                    >
                        Clear Filters
                    </button>

                </div>


                {/* FILTER COUNT */}

                <p className="admin-filter-count">

                    Showing {filteredReports.length} of {totalReports} complaints

                </p>


                {/* COMPLAINT CARDS */}

                {loading ? (

                    <p className="admin-empty">
                        Loading complaints...
                    </p>

                ) : filteredReports.length === 0 ? (

                    <p className="admin-empty">

                        {reports.length === 0
                            ? "No complaints have been submitted yet."
                            : "No complaints match your search or filters."}

                    </p>

                ) : (

                    <div className="admin-reports-grid">

                        {filteredReports.map((report) => (

                            <div
                                className="admin-report-card"
                                key={report._id}
                            >

                                {report.imagePath && (

                                    <img
                                        src={apiUrl(report.imagePath)}
                                        alt={`${report.category} at ${report.location}`}
                                        className="report-image clickable"
                                        onClick={() =>
                                            openManageModal(report)
                                        }
                                    />

                                )}


                                <div className="report-card-content">

                                    <div className="report-card-header">

                                        <h3>{report.category}</h3>

                                        <span
                                            className={`status-badge ${report.status
                                                ?.toLowerCase()
                                                .replace(" ", "-")}`}
                                        >
                                            {report.status}
                                        </span>

                                    </div>


                                    <p>
                                        <strong>Location:</strong>{" "}
                                        {report.location}
                                    </p>

                                    <p>
                                        <strong>Reported by:</strong>{" "}
                                        {report.reportedBy?.name
                                            ? `${report.reportedBy.name} (${report.reportedBy.email})`
                                            : "Citizen"}
                                    </p>

                                    <p>
                                        <strong>Description:</strong>{" "}
                                        {report.description}
                                    </p>


                                    {report.adminNote && (

                                        <p className="admin-note-preview">

                                            <strong>Admin Note:</strong>{" "}
                                            {report.adminNote}

                                        </p>

                                    )}


                                    <p>
                                        <strong>Reported on:</strong>{" "}

                                        {report.createdAt
                                            ? new Date(
                                                report.createdAt
                                            ).toLocaleDateString()
                                            : "Date unavailable"}

                                    </p>


                                    {/* STAFF ASSIGNMENT */}

                                    <div className="report-assignment-box">

                                        <h4>
                                            Maintenance Staff Assignment
                                        </h4>

                                        {report.assignedTo ? (

                                            <p>
                                                <strong>Assigned to:</strong>{" "}
                                                {report.assignedTo.name}
                                                {" ("}
                                                {report.assignedTo.email}
                                                {")"}
                                            </p>

                                        ) : (

                                            <p>Not assigned yet.</p>

                                        )}


                                        <select
                                            value={
                                                selectedStaff[report._id] ||
                                                report.assignedTo?._id ||
                                                ""
                                            }
                                            onChange={(e) =>
                                                setSelectedStaff((prev) => ({
                                                    ...prev,
                                                    [report._id]: e.target.value,
                                                }))
                                            }
                                        >

                                            <option value="">
                                                Select Staff Member
                                            </option>

                                            {staff.map((member) => (

                                                <option
                                                    key={member._id}
                                                    value={member._id}
                                                >
                                                    {member.name} ({member.email})
                                                </option>

                                            ))}

                                        </select>


                                        <input
                                            type="text"
                                            placeholder="Assignment instructions (optional)"
                                            value={
                                                assignmentNotes[report._id] || ""
                                            }
                                            onChange={(e) =>
                                                setAssignmentNotes((prev) => ({
                                                    ...prev,
                                                    [report._id]: e.target.value,
                                                }))
                                            }
                                        />


                                        <button
                                            type="button"
                                            disabled={
                                                assigningId === report._id ||
                                                staff.length === 0
                                            }
                                            onClick={() =>
                                                handleAssignStaff(report._id)
                                            }
                                        >

                                            {assigningId === report._id
                                                ? "Assigning..."
                                                : report.assignedTo
                                                    ? "Reassign Staff"
                                                    : "Assign Staff"}

                                        </button>

                                    </div>


                                    {/* QUICK STATUS UPDATE */}

                                    <label htmlFor={`status-${report._id}`}>
                                        Quick Status Update
                                    </label>

                                    <select
                                        id={`status-${report._id}`}
                                        value={report.status}
                                        disabled={updatingId === report._id}
                                        onChange={(e) =>
                                            updateComplaint(
                                                report._id,
                                                e.target.value
                                            )
                                        }
                                    >

                                        <option value="Pending">Pending</option>

                                        <option value="In Progress">
                                            In Progress
                                        </option>

                                        <option value="Resolved">Resolved</option>

                                    </select>


                                    <button
                                        type="button"
                                        className="inspect-btn"
                                        onClick={() =>
                                            openManageModal(report)
                                        }
                                    >
                                        Inspect &amp; Manage →
                                    </button>

                                </div>

                            </div>

                        ))}

                    </div>

                )}

            </section>


            {/* ==========================================
                MANAGEMENT MODAL
            ========================================== */}

            {selectedReport && (

                <div
                    className="admin-modal-backdrop"
                    onClick={() => setSelectedReport(null)}
                >

                    <div
                        className="admin-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <button
                            type="button"
                            className="admin-modal-close"
                            onClick={() => setSelectedReport(null)}
                            aria-label="Close complaint inspection modal"
                        >
                            ×
                        </button>


                        {selectedReport.imagePath && (

                            <img
                                src={apiUrl(selectedReport.imagePath)}
                                alt={selectedReport.category}
                                className="admin-modal-image"
                            />

                        )}


                        <div className="admin-modal-body">

                            <div className="report-card-header">

                                <h2>{selectedReport.category}</h2>

                                <span
                                    className={`status-badge ${selectedReport.status
                                        ?.toLowerCase()
                                        .replace(" ", "-")}`}
                                >
                                    {selectedReport.status}
                                </span>

                            </div>


                            {/* REPORT DETAILS */}

                            <div className="admin-modal-details">

                                <p>
                                    <strong>Location:</strong>{" "}
                                    {selectedReport.location}
                                </p>

                                <p>
                                    <strong>Submitted by:</strong>{" "}
                                    {selectedReport.reportedBy?.name
                                        ? `${selectedReport.reportedBy.name} (${selectedReport.reportedBy.email})`
                                        : "Citizen"}
                                </p>

                                <p>
                                    <strong>Description:</strong>{" "}
                                    {selectedReport.description}
                                </p>

                                <p>
                                    <strong>Submitted on:</strong>{" "}
                                    {selectedReport.createdAt
                                        ? new Date(
                                            selectedReport.createdAt
                                        ).toLocaleString()
                                        : "Unavailable"}
                                </p>

                                <p>
                                    <strong>Report ID:</strong>{" "}
                                    {selectedReport._id}
                                </p>


                                {/* ASSIGNED STAFF DETAILS */}

                                <p>
                                    <strong>Assigned Staff:</strong>{" "}

                                    {selectedReport.assignedTo?.name
                                        ? `${selectedReport.assignedTo.name} (${selectedReport.assignedTo.email})`
                                        : "Not assigned"}
                                </p>

                                {selectedReport.assignmentNote && (

                                    <p>
                                        <strong>Assignment Instructions:</strong>{" "}
                                        {selectedReport.assignmentNote}
                                    </p>

                                )}

                            </div>


                            {/* STATUS AND MAINTENANCE NOTES */}

                            <div className="admin-modal-form">

                                <h3>
                                    Update Complaint &amp; Remarks
                                </h3>

                                <label htmlFor="modal-status-select">
                                    Status
                                </label>

                                <select
                                    id="modal-status-select"
                                    value={modalStatus}
                                    onChange={(e) =>
                                        setModalStatus(e.target.value)
                                    }
                                >

                                    <option value="Pending">Pending</option>

                                    <option value="In Progress">
                                        In Progress
                                    </option>

                                    <option value="Resolved">Resolved</option>

                                </select>


                                <label htmlFor="modal-admin-note">
                                    Maintenance Note
                                </label>

                                <textarea
                                    id="modal-admin-note"
                                    rows={3}
                                    placeholder="Add an inspection note, repair update, or resolution remark..."
                                    value={modalNote}
                                    onChange={(e) =>
                                        setModalNote(e.target.value)
                                    }
                                />


                                <div className="admin-modal-actions">

                                    <button
                                        type="button"
                                        className="admin-save-btn"
                                        disabled={
                                            updatingId === selectedReport._id
                                        }
                                        onClick={() =>
                                            updateComplaint(
                                                selectedReport._id,
                                                modalStatus,
                                                modalNote
                                            )
                                        }
                                    >

                                        {updatingId === selectedReport._id
                                            ? "Saving..."
                                            : "Save Changes"}

                                    </button>


                                    {!confirmDelete ? (

                                        <button
                                            type="button"
                                            className="admin-delete-btn"
                                            onClick={() =>
                                                setConfirmDelete(true)
                                            }
                                        >
                                            Delete Complaint
                                        </button>

                                    ) : (

                                        <div className="admin-delete-confirm">

                                            <span>
                                                Remove permanently?
                                            </span>

                                            <button
                                                type="button"
                                                className="admin-delete-confirm-yes"
                                                disabled={deleting}
                                                onClick={() =>
                                                    handleDeleteComplaint(
                                                        selectedReport._id
                                                    )
                                                }
                                            >

                                                {deleting
                                                    ? "Deleting..."
                                                    : "Confirm Delete"}

                                            </button>

                                            <button
                                                type="button"
                                                className="admin-delete-confirm-no"
                                                onClick={() =>
                                                    setConfirmDelete(false)
                                                }
                                            >
                                                Cancel
                                            </button>

                                        </div>

                                    )}

                                </div>

                            </div>


                            {/* STATUS HISTORY */}

                            {Array.isArray(
                                selectedReport.statusHistory
                            ) && selectedReport.statusHistory.length > 0 && (

                                <div className="admin-history-box">

                                    <h3>Status History</h3>

                                    <ul>

                                        {[...selectedReport.statusHistory]
                                            .reverse()
                                            .map((entry, idx) => (

                                                <li key={idx}>

                                                    <div className="history-row">

                                                        <span
                                                            className={`status-badge ${entry.status
                                                                ?.toLowerCase()
                                                                .replace(" ", "-")}`}
                                                        >
                                                            {entry.status}
                                                        </span>

                                                        <span className="history-date">

                                                            {entry.updatedAt
                                                                ? new Date(
                                                                    entry.updatedAt
                                                                ).toLocaleString()
                                                                : ""}

                                                        </span>

                                                    </div>

                                                    {entry.note && (

                                                        <p className="history-note">
                                                            {entry.note}
                                                        </p>

                                                    )}

                                                </li>

                                            ))}

                                    </ul>

                                </div>

                            )}

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

}

export default AdminDashboard;