const express = require('express');
const router = express.Router();
const Airport = require('../services/mongo');
const geoService = require('../services/redisGeo');
const popService = require('../services/redisPop');

// ─── GET /airports/popular ───────────────────────────────────────────────────
// Debe ir ANTES de /:iata para evitar conflicto de routing
router.get('/popular', async (req, res) => {
  try {
    const popular = await popService.getPopular(10);
    // Enriquecer con datos de MongoDB
    const enriched = await Promise.all(
      popular.map(async ({ iata, visits }) => {
        const airport = await Airport.findOne({ iata_faa: iata });
        return airport ? { ...airport.toObject(), visits } : { iata_faa: iata, visits };
      })
    );
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /airports/nearby ────────────────────────────────────────────────────
// Debe ir ANTES de /:iata para evitar conflicto de routing
router.get('/nearby', async (req, res) => {
  const { lat, lng, radius = 100 } = req.query;
  if (!lat || !lng) {
    return res.status(400).json({ error: 'Se requieren los parámetros lat y lng' });
  }
  try {
    const iataList = await geoService.findNearby(
      parseFloat(lat),
      parseFloat(lng),
      parseFloat(radius)
    );
    if (iataList.length === 0) return res.json([]);

    const airports = await Airport.find({ iata_faa: { $in: iataList } });
    // Ordenar según el orden devuelto por Redis (distancia ASC)
    const ordered = iataList
      .map((iata) => airports.find((a) => a.iata_faa === iata))
      .filter(Boolean);

    res.json(ordered);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /airports ────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const airports = await Airport.find();
    res.json(airports);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /airports ───────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const airport = new Airport(req.body);
    await airport.save();
    await geoService.addAirport(airport.iata_faa, airport.lng, airport.lat);
    res.status(201).json(airport);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: `El código IATA ${req.body.iata_faa} ya existe` });
    }
    res.status(400).json({ error: err.message });
  }
});

// ─── GET /airports/:iata ──────────────────────────────────────────────────────
router.get('/:iata', async (req, res) => {
  try {
    const airport = await Airport.findOne({ iata_faa: req.params.iata.toUpperCase() });
    if (!airport) return res.status(404).json({ error: 'Aeropuerto no encontrado' });

    // Incrementar popularidad
    await popService.incrementVisit(airport.iata_faa);

    res.json(airport);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PUT /airports/:iata ──────────────────────────────────────────────────────
router.put('/:iata', async (req, res) => {
  try {
    const airport = await Airport.findOneAndUpdate(
      { iata_faa: req.params.iata.toUpperCase() },
      req.body,
      { new: true, runValidators: true }
    );
    if (!airport) return res.status(404).json({ error: 'Aeropuerto no encontrado' });

    // Si cambiaron las coordenadas, actualizar Redis GEO
    if (req.body.lat !== undefined || req.body.lng !== undefined) {
      await geoService.addAirport(airport.iata_faa, airport.lng, airport.lat);
    }

    res.json(airport);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ─── DELETE /airports/:iata ───────────────────────────────────────────────────
router.delete('/:iata', async (req, res) => {
  try {
    const airport = await Airport.findOneAndDelete({ iata_faa: req.params.iata.toUpperCase() });
    if (!airport) return res.status(404).json({ error: 'Aeropuerto no encontrado' });

    await geoService.removeAirport(airport.iata_faa);
    await popService.removeAirport(airport.iata_faa);

    res.json({ message: `Aeropuerto ${airport.iata_faa} eliminado correctamente` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
