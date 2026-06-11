export default function AirportPopup({ airport, onEdit, onDelete, onNearbySearch }) {
  if (!airport) return null;

  return (
    <div className="popup-content">
      <div className="popup-header">
        <span className="popup-iata">{airport.iata_faa}</span>
        {airport.icao && <span className="popup-icao">{airport.icao}</span>}
      </div>
      <h3 className="popup-name">{airport.name}</h3>
      <div className="popup-details">
        <div className="popup-row">
          <span className="popup-label">Ciudad</span>
          <span className="popup-value">{airport.city}</span>
        </div>
        <div className="popup-row">
          <span className="popup-label">Coordenadas</span>
          <span className="popup-value">
            {typeof airport.lat === 'number' ? airport.lat.toFixed(4) : airport.lat},{' '}
            {typeof airport.lng === 'number' ? airport.lng.toFixed(4) : airport.lng}
          </span>
        </div>
        <div className="popup-row">
          <span className="popup-label">Altitud</span>
          <span className="popup-value">{(airport.alt ?? 0).toLocaleString()} ft</span>
        </div>
        <div className="popup-row">
          <span className="popup-label">Zona horaria</span>
          <span className="popup-value">{airport.tz}</span>
        </div>
      </div>

      {/* Acciones CRUD y Cercanía */}
      <div className="popup-actions">
        {onNearbySearch && (
          <button
            className="popup-btn popup-btn-nearby"
            onClick={(e) => {
              e.stopPropagation();
              onNearbySearch(airport.lat, airport.lng, 300, airport.name);
            }}
            title="Buscar aeropuertos cercanos"
          >
            🔍 Cercanos
          </button>
        )}
        {onEdit && (
          <button
            className="popup-btn popup-btn-edit"
            onClick={(e) => { e.stopPropagation(); onEdit(airport); }}
            title="Editar aeropuerto"
          >
            ✏️ Editar
          </button>
        )}
        {onDelete && (
          <button
            className="popup-btn popup-btn-delete"
            onClick={(e) => { e.stopPropagation(); onDelete(airport); }}
            title="Eliminar aeropuerto"
          >
            🗑️ Eliminar
          </button>
        )}
      </div>
    </div>
  );
}
