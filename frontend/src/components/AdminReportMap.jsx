import {
    MapContainer,
    TileLayer,
    Marker,
    Popup
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix default Leaflet marker icons

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
    iconRetinaUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",

    iconUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",

    shadowUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png"
});

function AdminReportMap({ reports = [] }) {

    // Only reports with valid coordinates

    const validReports = reports.filter((report) => {

        const latitude = Number(report.latitude);
        const longitude = Number(report.longitude);

        return (
            report.latitude !== null &&
            report.latitude !== undefined &&
            report.latitude !== "" &&
            report.longitude !== null &&
            report.longitude !== undefined &&
            report.longitude !== "" &&
            Number.isFinite(latitude) &&
            Number.isFinite(longitude) &&
            latitude >= -90 &&
            latitude <= 90 &&
            longitude >= -180 &&
            longitude <= 180
        );

    });

    return (

        <section className="admin-map-section">

            <div className="admin-map-heading">

                <div>
                    <h2>Road Issue Locations</h2>

                    <p>
                        Explore reported road problems across different locations.
                    </p>
                </div>

                <span className="map-report-count">
                    {validReports.length} Mapped Reports
                </span>

            </div>

            {validReports.length === 0 ? (

                <div className="admin-map-empty">

                    <h3>No mapped complaints yet</h3>

                    <p>
                        New complaints with selected map coordinates
                        will appear here.
                    </p>

                </div>

            ) : (

                <MapContainer
                    center={[
                        20.5937,
                        78.9629
                    ]}
                    zoom={5}
                    scrollWheelZoom={true}
                    className="admin-report-map"
                >

                    <TileLayer
                        attribution='&copy; OpenStreetMap contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    {validReports.map((report) => (

                        <Marker
                            key={report._id}
                            position={[
                                Number(report.latitude),
                                Number(report.longitude)
                            ]}
                        >

                            <Popup>

                                <div className="map-popup">

                                    <h3>{report.category}</h3>

                                    <p>
                                        <strong>Location:</strong>{" "}
                                        {report.location}
                                    </p>

                                    <p>
                                        <strong>Status:</strong>{" "}
                                        {report.status}
                                    </p>

                                    <p>
                                        <strong>Description:</strong>{" "}
                                        {report.description}
                                    </p>

                                    <p>
                                        <strong>Coordinates:</strong>{" "}
                                        {Number(report.latitude).toFixed(6)},
                                        {" "}
                                        {Number(report.longitude).toFixed(6)}
                                    </p>

                                </div>

                            </Popup>

                        </Marker>

                    ))}

                </MapContainer>

            )}

        </section>

    );

}

export default AdminReportMap;