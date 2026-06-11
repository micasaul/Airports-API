import { useEffect, useState, useCallback, useMemo } from 'react';
import AirportMap from './components/AirportMap';
import PopularPanel from './components/PopularPanel';
import AirportModal from './components/AirportModal';
import { getAllAirports, createAirport, updateAirport, deleteAirport, getNearby } from './api/airports';

export default function App() {
  const [airports, setAirports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [popularRefresh, setPopularRefresh] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');

  // Nearby search states
  const [nearbyCenter, setNearbyCenter] = useState(null); // null | { lat, lng, radius, label }
  const [nearbyAirports, setNearbyAirports] = useState([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);

  // Modal state
  const [modal, setModal] = useState(null); // null | { mode: 'create' | 'edit', airport?: {} }
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState(null);

  // Confirm delete state
  const [confirmDelete, setConfirmDelete] = useState(null); // airport object

  const loadAirports = useCallback(() => {
    return getAllAirports()
      .then((data) => {
        setAirports(data);
      })
      .catch(() => setError('No se pudo conectar con el backend'));
  }, []);

  useEffect(() => {
    loadAirports().finally(() => setLoading(false));
  }, [loadAirports]);

  const handleVisit = useCallback(() => {
    setPopularRefresh((n) => n + 1);
  }, []);

  // ── CREATE ───────────────────────────────────────────────────
  const handleCreate = () => {
    setModalError(null);
    setModal({ mode: 'create' });
  };

  // ── EDIT ─────────────────────────────────────────────────────
  const handleEdit = useCallback((airport) => {
    setModalError(null);
    setModal({ mode: 'edit', airport });
  }, []);

  // ── SAVE (create or update) ──────────────────────────────────
  const handleSave = async (formData) => {
    setModalLoading(true);
    setModalError(null);
    try {
      if (modal.mode === 'create') {
        const created = await createAirport(formData);
        setAirports((prev) => [...prev, created]);
      } else {
        const updated = await updateAirport(modal.airport.iata_faa, formData);
        setAirports((prev) =>
          prev.map((a) => (a.iata_faa === updated.iata_faa ? updated : a))
        );
      }
      setModal(null);
    } catch (err) {
      setModalError(err.message);
    } finally {
      setModalLoading(false);
    }
  };

  // ── DELETE ───────────────────────────────────────────────────
  const handleDeleteRequest = useCallback((airport) => {
    setConfirmDelete(airport);
  }, []);

  const handleDeleteConfirm = async () => {
    if (!confirmDelete) return;
    try {
      await deleteAirport(confirmDelete.iata_faa);
      setAirports((prev) => prev.filter((a) => a.iata_faa !== confirmDelete.iata_faa));
      setConfirmDelete(null);
    } catch (err) {
      alert('Error al eliminar: ' + err.message);
    }
  };

  const handleClearNearby = useCallback(() => {
    setNearbyCenter(null);
    setNearbyAirports([]);
  }, []);

  const handlePopularClick = useCallback((iata) => {
    handleClearNearby();
    setSearchTerm(iata);
  }, [handleClearNearby]);

  const handleNearbySearch = useCallback(async (lat, lng, radius, label) => {
    setSearchTerm(''); // Limpiar filtro de búsqueda IATA para que se muestren los demás aeropuertos en el mapa
    setNearbyLoading(true);
    setNearbyCenter({ lat, lng, radius, label });
    try {
      const data = await getNearby(lat, lng, radius);
      setNearbyAirports(data);
    } catch (err) {
      console.error('Error al obtener aeropuertos cercanos:', err);
      alert('Error en búsqueda geoespacial: ' + err.message);
    } finally {
      setNearbyLoading(false);
    }
  }, []);

  const filteredAirports = useMemo(
    () => airports.filter(a => a.iata_faa.toLowerCase().includes(searchTerm.toLowerCase())),
    [airports, searchTerm]
  );

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="header-brand" onClick={() => setSearchTerm('')} style={{ cursor: 'pointer' }} title="Reiniciar búsqueda">
          <span className="header-logo">✈</span>
          <div>
            <h1 className="header-title">AirportHub</h1>
            <p className="header-sub">Sistema de Aeropuertos Mundiales</p>
          </div>
        </div>
        <div className="header-actions">
          <div className="search-bar">
            <input
              type="text"
              placeholder="Buscar por IATA..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              maxLength={4}
            />
          </div>
          <button className="btn-new-airport" onClick={handleCreate} id="btn-create-airport">
            <span>＋</span> Nuevo aeropuerto
          </button>
        </div>
      </header>

      {/* Main layout */}
      <main className="app-main">
        {loading && (
          <div className="fullscreen-loading">
            <div className="spinner" />
            <p>Cargando aeropuertos...</p>
          </div>
        )}

        {error && (
          <div className="fullscreen-error">
            <p>{error}</p>
            <small>Verificá que el backend esté corriendo en el puerto 3000</small>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="map-container">
              <AirportMap
                airports={filteredAirports}
                nearbyCenter={nearbyCenter}
                nearbyAirports={nearbyAirports}
                nearbyLoading={nearbyLoading}
                onNearbySearch={handleNearbySearch}
                onClearNearby={handleClearNearby}
                onVisit={handleVisit}
                onEdit={handleEdit}
                onDelete={handleDeleteRequest}
              />
            </div>
            <PopularPanel refreshTrigger={popularRefresh} onAirportClick={handlePopularClick} />
          </>
        )}
      </main>

      {/* Modal crear/editar */}
      {modal && (
        <AirportModal
          mode={modal.mode}
          airport={modal.airport}
          onSave={handleSave}
          onClose={() => setModal(null)}
          loading={modalLoading}
          error={modalError}
        />
      )}

      {/* Confirm delete dialog */}
      {confirmDelete && (
        <div className="modal-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="confirm-card" onClick={(e) => e.stopPropagation()}>
            <div className="confirm-icon">🗑️</div>
            <h3 className="confirm-title">¿Eliminar aeropuerto?</h3>
            <p className="confirm-body">
              Vas a eliminar <strong>{confirmDelete.name}</strong>{' '}
              (<span style={{ color: 'var(--accent)' }}>{confirmDelete.iata_faa}</span>).
              Esta acción no se puede deshacer.
            </p>
            <div className="confirm-actions">
              <button className="btn-cancel" onClick={() => setConfirmDelete(null)}>
                Cancelar
              </button>
              <button className="btn-delete-confirm" onClick={handleDeleteConfirm} id="btn-confirm-delete">
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
