import { useState, useEffect } from 'react';

const EMPTY = { name: '', city: '', iata_faa: '', icao: '', lat: '', lng: '', alt: '', tz: '' };

export default function AirportModal({ mode, airport, onSave, onClose, loading, error }) {
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (mode === 'edit' && airport) {
      setForm({
        name:     airport.name     || '',
        city:     airport.city     || '',
        iata_faa: airport.iata_faa || '',
        icao:     airport.icao     || '',
        lat:      airport.lat      ?? '',
        lng:      airport.lng      ?? '',
        alt:      airport.alt      ?? '',
        tz:       airport.tz       || '',
      });
    } else {
      setForm(EMPTY);
    }
  }, [mode, airport]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      lat: parseFloat(form.lat),
      lng: parseFloat(form.lng),
      alt: form.alt !== '' ? parseFloat(form.alt) : 0,
    };
    onSave(payload);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            {mode === 'edit' ? '✏️ Editar aeropuerto' : '➕ Nuevo aeropuerto'}
          </h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {error && <div className="modal-error">{error}</div>}

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Nombre *</label>
              <input name="name" value={form.name} onChange={handleChange} required placeholder="Aeropuerto Internacional..." />
            </div>
            <div className="form-group">
              <label>Ciudad *</label>
              <input name="city" value={form.city} onChange={handleChange} required placeholder="Ciudad, País" />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Código IATA *</label>
              <input
                name="iata_faa"
                value={form.iata_faa}
                onChange={handleChange}
                required
                maxLength={4}
                placeholder="EZE"
                style={{ textTransform: 'uppercase' }}
                disabled={mode === 'edit'}
              />
            </div>
            <div className="form-group">
              <label>Código ICAO</label>
              <input name="icao" value={form.icao} onChange={handleChange} maxLength={4} placeholder="SAEZ" style={{ textTransform: 'uppercase' }} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Latitud *</label>
              <input name="lat" type="number" step="any" value={form.lat} onChange={handleChange} required placeholder="-34.8222" />
            </div>
            <div className="form-group">
              <label>Longitud *</label>
              <input name="lng" type="number" step="any" value={form.lng} onChange={handleChange} required placeholder="-58.5358" />
            </div>
            <div className="form-group">
              <label>Altitud (ft)</label>
              <input name="alt" type="number" value={form.alt} onChange={handleChange} placeholder="67" />
            </div>
          </div>

          <div className="form-group">
            <label>Zona horaria *</label>
            <input name="tz" value={form.tz} onChange={handleChange} required placeholder="America/Argentina/Buenos_Aires" />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-cancel" onClick={onClose} disabled={loading}>
              Cancelar
            </button>
            <button type="submit" className="btn-save" disabled={loading}>
              {loading ? 'Guardando...' : mode === 'edit' ? 'Actualizar' : 'Crear aeropuerto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
