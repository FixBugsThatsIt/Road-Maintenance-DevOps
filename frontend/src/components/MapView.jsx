import { useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix default marker icon
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

function LocationSelector({ position, onLocationSelect }) {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng);
    },
  });

  return position ? <Marker position={position} /> : null;
}

function MapView({ onLocationSelect }) {
  const [position, setPosition] = useState(null);

  const handleMapClick = (latlng) => {
    setPosition([latlng.lat, latlng.lng]);

    onLocationSelect?.({
      latitude: latlng.lat,
      longitude: latlng.lng,
    });
  };

  return (
    <div>
      <MapContainer
        center={[20.5937, 78.9629]}
        zoom={5}
        style={{
          height: "350px",
          width: "100%",
          borderRadius: "10px",
          marginTop: "10px",
        }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <LocationSelector
          position={position}
          onLocationSelect={handleMapClick}
        />
      </MapContainer>

      <p style={{ fontSize: "13px", color: "#087f5b", marginTop: "10px" }}>
        {position
          ? `Selected coordinates: ${position[0].toFixed(6)}, ${position[1].toFixed(6)}`
          : "Click anywhere on the map to select the road location."}
      </p>
    </div>
  );
}

export default MapView;