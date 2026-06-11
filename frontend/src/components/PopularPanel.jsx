import { useEffect, useState } from 'react';
import { getPopular } from '../api/airports';

export default function PopularPanel({ refreshTrigger, onAirportClick }) {
  const [popular, setPopular] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPopular = async () => {
      try {
        setLoading(true);
        const data = await getPopular();
        setPopular(data);
        setError(null);
      } catch (err) {
        setError('No hay datos de popularidad aún');
      } finally {
        setLoading(false);
      }
    };
    fetchPopular();
  }, [refreshTrigger]);

  return (
    <aside className="popular-panel">
      <div className="panel-header">
        <h2 className="panel-title">
          Más Visitados
        </h2>
        <p className="panel-subtitle">Top 10 · Últimas 24h</p>
      </div>

      {loading && (
        <div className="panel-loading">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton-row" />
          ))}
        </div>
      )}

      {error && !loading && (
        <div className="panel-empty">
          <p>{error}</p>
          <small>Hacé clic en un aeropuerto para empezar</small>
        </div>
      )}

      {!loading && !error && popular.length === 0 && (
        <div className="panel-empty">
          <p>Sin visitas aún</p>
          <small>Hacé clic en un aeropuerto para empezar</small>
        </div>
      )}

      {!loading && popular.length > 0 && (
        <ol className="popular-list">
          {popular.map((airport, index) => (
            <li
              key={airport.iata_faa}
              className="popular-item"
              onClick={() => onAirportClick && onAirportClick(airport.iata_faa)}
              style={{ cursor: 'pointer' }}
              title="Ver en el mapa"
            >
              <span className={`rank rank-${index < 3 ? index + 1 : 'rest'}`}>
                {index + 1}
              </span>
              <div className="popular-info">
                <span className="popular-iata">{airport.iata_faa}</span>
                <span className="popular-name">
                  {airport.name || airport.iata_faa}
                </span>
              </div>
              <span className="popular-visits">
                {airport.visits} {airport.visits === 1 ? 'visita' : 'visitas'}
              </span>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
