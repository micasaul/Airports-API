import { useEffect, useRef, useState, useCallback } from 'react';
import { MapContainer, TileLayer, useMap, Circle, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import 'leaflet.markercluster';
import { getAirport } from '../api/airports';
import AirportPopup from './AirportPopup';
import { createRoot } from 'react-dom/client';

// Fix del ícono de Leaflet con Vite/Webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Mueve el mapa al aeropuerto seleccionado
function FlyTo({ airport }) {
  const map = useMap();
  useEffect(() => {
    if (airport) {
      map.flyTo([airport.lat, airport.lng], 8, { duration: 1.5 });
    }
  }, [airport, map]);
  return null;
}

// Captura clicks en el mapa para búsqueda geoespacial
function MapClickEvents({ onMapClick, active }) {
  useMapEvents({
    click(e) {
      if (active) {
        onMapClick(e.latlng.lat, e.latlng.lng);
      }
    }
  });
  return null;
}

// Componente imperativo que gestiona el cluster con leaflet.markercluster
function ClusteredMarkers({
  airports,
  nearbyCenter,
  nearbyAirports,
  onMarkerClick,
  onNearbySearch,
  onEdit,
  onDelete,
}) {
  const map = useMap();
  const clusterRef = useRef(null);
  const popupRootsRef = useRef({});

  useEffect(() => {
    // Crear el cluster group una sola vez
    if (!clusterRef.current) {
      clusterRef.current = L.markerClusterGroup({
        chunkedLoading: true,
        showCoverageOnHover: false,
        maxClusterRadius: 60,
      });
      map.addLayer(clusterRef.current);
    }

    const cluster = clusterRef.current;

    // Limpiar marcadores y popups anteriores
    cluster.clearLayers();
    Object.values(popupRootsRef.current).forEach(root => {
      try { root.unmount(); } catch (_) {}
    });
    popupRootsRef.current = {};

    // Agregar nuevos marcadores
    airports.forEach((airport) => {
      if (airport.lat == null || airport.lng == null) return;

      const isInsideRadius = !nearbyCenter || (
        nearbyAirports && nearbyAirports.some(na =>
          na.iata_faa && airport.iata_faa &&
          na.iata_faa.toUpperCase() === airport.iata_faa.toUpperCase()
        )
      );

      const marker = L.marker([airport.lat, airport.lng], {
        opacity: isInsideRadius ? 1.0 : 0.3,
      });

      // Crear contenedor del popup y renderizar con React
      const popupDiv = document.createElement('div');
      popupDiv.className = 'airport-popup';
      // Evitar que Leaflet capture los clicks dentro del popup (botones, etc.)
      L.DomEvent.disableClickPropagation(popupDiv);
      L.DomEvent.disableScrollPropagation(popupDiv);
      const root = createRoot(popupDiv);
      root.render(
        <AirportPopup
          airport={airport}
          onNearbySearch={onNearbySearch}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      );
      popupRootsRef.current[airport.iata_faa] = root;

      marker.bindPopup(popupDiv, { maxWidth: 320, className: 'airport-popup-wrapper' });
      marker.on('click', () => onMarkerClick(airport));

      cluster.addLayer(marker);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [airports, nearbyCenter, nearbyAirports]);

  // Limpiar al desmontar
  useEffect(() => {
    return () => {
      if (clusterRef.current && map) {
        map.removeLayer(clusterRef.current);
        clusterRef.current = null;
      }
      Object.values(popupRootsRef.current).forEach(root => {
        try { root.unmount(); } catch (_) {}
      });
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

export default function AirportMap({
  airports,
  nearbyCenter,
  nearbyAirports,
  nearbyLoading,
  onNearbySearch,
  onClearNearby,
  onVisit,
  onEdit,
  onDelete,
}) {
  const [selectedAirport, setSelectedAirport] = useState(null);

  const handleMarkerClick = useCallback((airport) => {
    setSelectedAirport(airport);
    // Fetch completo en background para incrementar visitas
    getAirport(airport.iata_faa)
      .then((data) => {
        if (onVisit) onVisit(data);
      })
      .catch((err) => console.error('Error al obtener aeropuerto:', err));
  }, [onVisit]);

  return (
    <div className="map-wrapper">
      {/* Panel flotante de controles para búsqueda geoespacial */}
      {nearbyCenter && (
        <div className="nearby-control-panel">
          <div className="nearby-control-header">
            <span className="nearby-icon">🔍</span>
            <strong>Cercanía: {nearbyCenter.radius} km</strong>
            <button onClick={onClearNearby} className="btn-clear-nearby" title="Mostrar todos los aeropuertos">✕</button>
          </div>
          <div className="nearby-control-body">
            <div className="range-container">
              <input
                type="range"
                min="50"
                max="2000"
                step="50"
                value={nearbyCenter.radius}
                onChange={(e) => onNearbySearch(nearbyCenter.lat, nearbyCenter.lng, parseInt(e.target.value), nearbyCenter.label)}
              />
            </div>
            <div className="nearby-origin">
              <span className="origin-label">Centro:</span>
              <span className="origin-value" title={nearbyCenter.label}>
                {nearbyCenter.label || `${nearbyCenter.lat.toFixed(3)}, ${nearbyCenter.lng.toFixed(3)}`}
              </span>
            </div>
            {nearbyLoading && (
              <div className="nearby-spinner-container">
                <div className="spinner-small" />
                <span>Buscando...</span>
              </div>
            )}
            <span className="nearby-tip">Hacá clic en el mapa para mover la búsqueda</span>
          </div>
        </div>
      )}

      <MapContainer
        center={[20, 0]}
        zoom={2}
        minZoom={2}
        style={{ height: '100%', width: '100%' }}
        worldCopyJump={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {selectedAirport && <FlyTo airport={selectedAirport} />}

        {nearbyCenter && (
          <Circle
            center={[nearbyCenter.lat, nearbyCenter.lng]}
            radius={nearbyCenter.radius * 1000}
            pathOptions={{
              fillColor: '#3b82f6',
              fillOpacity: 0.12,
              color: '#3b82f6',
              weight: 1.5,
              dashArray: '5, 5',
            }}
          />
        )}

        {nearbyCenter && (
          <MapClickEvents
            active={!!nearbyCenter}
            onMapClick={(lat, lng) =>
              onNearbySearch(lat, lng, nearbyCenter.radius, `Punto en mapa (${lat.toFixed(2)}, ${lng.toFixed(2)})`)
            }
          />
        )}

        <ClusteredMarkers
          airports={airports}
          nearbyCenter={nearbyCenter}
          nearbyAirports={nearbyAirports}
          onMarkerClick={handleMarkerClick}
          onNearbySearch={onNearbySearch}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </MapContainer>
    </div>
  );
}
