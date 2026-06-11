const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export async function getAllAirports() {
  const res = await fetch(`${API_URL}/airports`);
  if (!res.ok) throw new Error('Error al obtener aeropuertos');
  return res.json();
}

export async function getAirport(iata) {
  const res = await fetch(`${API_URL}/airports/${iata}`);
  if (!res.ok) throw new Error('Aeropuerto no encontrado');
  return res.json();
}

export async function getPopular() {
  const res = await fetch(`${API_URL}/airports/popular`);
  if (!res.ok) throw new Error('Error al obtener popularidad');
  return res.json();
}

export async function getNearby(lat, lng, radius = 100) {
  const res = await fetch(`${API_URL}/airports/nearby?lat=${lat}&lng=${lng}&radius=${radius}`);
  if (!res.ok) throw new Error('Error en búsqueda geoespacial');
  return res.json();
}

export async function createAirport(data) {
  const res = await fetch(`${API_URL}/airports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Error al crear aeropuerto');
  }
  return res.json();
}

export async function updateAirport(iata, data) {
  const res = await fetch(`${API_URL}/airports/${iata}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Error al actualizar aeropuerto');
  }
  return res.json();
}

export async function deleteAirport(iata) {
  const res = await fetch(`${API_URL}/airports/${iata}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Error al eliminar aeropuerto');
  return res.json();
}
