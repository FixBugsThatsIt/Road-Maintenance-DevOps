import { useEffect, useState } from "react";
import { apiUrl } from "../api";
import MapView from "./MapView";
import "./ReportIssue.css";

function ReportIssue({ user, onBack, onViewDashboard, onSessionExpired }) {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const [coordinates, setCoordinates] = useState(null);

  const [formData, setFormData] = useState({
    category: "",
    location: "",
    description: "",
  });

  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  // IMAGE UPLOAD AND PREVIEW
  const handleImageChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select a valid image.");
      setSuccess(false);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image size must be below 5 MB.");
      setSuccess(false);
      return;
    }

    if (preview) {
      URL.revokeObjectURL(preview);
    }

    setImage(file);
    setPreview(URL.createObjectURL(file));
    setMessage("");
  };

  // HANDLE FORM INPUTS
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // HANDLE MAP LOCATION
  const handleLocationSelect = (location) => {
    setCoordinates(location);
    setMessage("");
  };

  // SUBMIT ROAD REPORT
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!image) {
      setMessage("Please upload a road image.");
      setSuccess(false);
      return;
    }

    if (
      !formData.category.trim() ||
      !formData.location.trim() ||
      !formData.description.trim()
    ) {
      setMessage("Please complete all required fields.");
      setSuccess(false);
      return;
    }

    if (!coordinates) {
      setMessage("Please select the exact road location on the map.");
      setSuccess(false);
      return;
    }

    setLoading(true);
    setMessage("");
    setSuccess(false);

    try {
      const data = new FormData();

      data.append("category", formData.category.trim());
      data.append("location", formData.location.trim());
      data.append("description", formData.description.trim());
      data.append("latitude", coordinates.latitude);
      data.append("longitude", coordinates.longitude);
      data.append("image", image);
console.log("Sending Latitude:", coordinates.latitude);
console.log("Sending Longitude:", coordinates.longitude);
      const response = await fetch(apiUrl("/api/reports"), {
        method: "POST",
        body: data,
        credentials: "include",
      });

      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Report submission failed.");
      }

      setMessage("Road report submitted successfully!");
      setSuccess(true);

      setFormData({
        category: "",
        location: "",
        description: "",
      });

      setCoordinates(null);
      setImage(null);

      if (preview) {
        URL.revokeObjectURL(preview);
      }

      setPreview(null);
      e.target.reset();

    } catch (error) {
      console.error("Submission Error:", error);
      setMessage(error.message || "Unable to submit road report.");
      setSuccess(false);

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="report-page">

      <button
        type="button"
        className="report-back-button"
        onClick={onBack}
      >
        ← Back to Dashboard
      </button>

      <div className="report-header">
        <h1>Report a Road Issue</h1>

        <p>
          Help us make roads safer by reporting infrastructure problems.
        </p>

        {user && (
          <div className="report-user-badge">
            Submitting as <strong>{user.name}</strong> ({user.email})
          </div>
        )}
      </div>

      <form className="report-form" onSubmit={handleSubmit}>

        {/* IMAGE UPLOAD */}
        <div className="form-group">
          <label htmlFor="report-image">Upload Road Image</label>

          <input
            id="report-image"
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            required
          />

          {preview && (
            <img
              src={preview}
              alt="Road preview"
              className="image-preview"
            />
          )}
        </div>

        {/* ISSUE CATEGORY */}
        <div className="form-group">
          <label htmlFor="report-category">Issue Category</label>

          <select
            id="report-category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            required
          >
            <option value="">Select an issue</option>
            <option value="Pothole">Pothole</option>
            <option value="Road Cracks">Road Cracks</option>
            <option value="Waterlogging">Waterlogging</option>
            <option value="Damaged Streetlights">
              Damaged Streetlights
            </option>
            <option value="Missing Traffic Signs">
              Missing Traffic Signs
            </option>
          </select>
        </div>

        {/* ROAD LOCATION */}
        <div className="form-group">
          <label htmlFor="report-location">Road Location</label>

          <input
            id="report-location"
            type="text"
            name="location"
            placeholder="Enter road name, landmark, or area"
            value={formData.location}
            onChange={handleChange}
            required
          />
        </div>

        {/* INTERACTIVE MAP */}
        <div className="form-group">
          <label>Select Exact Location on Map</label>

          <p className="map-instruction">
            Click on the map to place a marker at the road issue location.
          </p>

          <MapView onLocationSelect={handleLocationSelect} />

          {coordinates && (
            <p className="selected-coordinates">
              Selected: {coordinates.latitude.toFixed(6)},{" "}
              {coordinates.longitude.toFixed(6)}
            </p>
          )}
        </div>

        {/* ISSUE DESCRIPTION */}
        <div className="form-group">
          <label htmlFor="report-description">Issue Description</label>

          <textarea
            id="report-description"
            name="description"
            placeholder="Describe the road problem, severity, or traffic impact..."
            value={formData.description}
            onChange={handleChange}
            required
          />
        </div>

        {/* SUBMIT BUTTON */}
        <button
          type="submit"
          className="submit-report"
          disabled={loading}
        >
          {loading ? "Submitting..." : "Submit Road Report →"}
        </button>

        {/* SUCCESS OR ERROR MESSAGE */}
        {message && (
          <div
            className={`submission-banner ${success ? "success" : "error"}`}
          >
            <p>{message}</p>

            {success && onViewDashboard && (
              <button
                type="button"
                className="view-dashboard-btn"
                onClick={onViewDashboard}
              >
                View My Dashboard →
              </button>
            )}
          </div>
        )}

      </form>
    </div>
  );
}

export default ReportIssue;