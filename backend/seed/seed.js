const fs = require('fs');
const path = require('path');
const Airport = require('../services/mongo');
const { addAirport } = require('../services/redisGeo');
const { initPopularity } = require('../services/redisPop');
const { redisGeo } = require('../services/redisClients');

const GEO_KEY = 'airports-geo';

async function seed() {
  try {
    // Inicializar popularidad siempre
    await initPopularity();

    const mongoCount = await Airport.countDocuments();
    const geoCount = await redisGeo.zcard(GEO_KEY);

    if (mongoCount > 0 && geoCount >= mongoCount) {
      console.log(`ℹSeed omitido: ya existen ${mongoCount} aeropuertos en MongoDB y ${geoCount} en Redis GEO`);
      return;
    }

    console.log('Iniciando carga / verificación de datos...');

    let airportsToLoad = [];

    // 1. Cargar en MongoDB si está vacío
    if (mongoCount === 0) {
      const filePath = path.resolve('/app/airports.json');
      const raw = fs.readFileSync(filePath, 'utf-8');
      const allAirports = JSON.parse(raw);

      // Filtrar registros que tengan los campos requeridos
      const airports = allAirports.filter(a =>
        a.iata_faa && a.iata_faa.trim() !== '' &&
        a.name && a.city && a.tz &&
        typeof a.lat === 'number' && typeof a.lng === 'number'
      );
      console.log(`Total en JSON: ${allAirports.length} | Válidos para insertar en MongoDB: ${airports.length}`);

      // Insertar en MongoDB
      await Airport.insertMany(airports, { ordered: false });
      console.log(`${airports.length} aeropuertos insertados en MongoDB`);
      airportsToLoad = airports;
    } else {
      console.log(`MongoDB ya tiene ${mongoCount} aeropuertos.`);
      // Si Redis GEO está incompleto, recuperamos los de Mongo para cargarlos
      if (geoCount < mongoCount) {
        airportsToLoad = await Airport.find();
      }
    }

    // 2. Cargar en Redis GEO si está incompleto
    if (geoCount < mongoCount && airportsToLoad.length > 0) {
      console.log(`Poblando Redis GEO con ${airportsToLoad.length} aeropuertos...`);
      const pipeline = redisGeo.pipeline();
      for (const airport of airportsToLoad) {
        pipeline.geoadd(GEO_KEY, airport.lng, airport.lat, airport.iata_faa);
      }
      await pipeline.exec();
      console.log(`${airportsToLoad.length} aeropuertos cargados en Redis GEO`);
    }

    console.log('Seed completado exitosamente');
  } catch (err) {
    console.error('Error en seed:', err);
    throw err;
  }
}

module.exports = seed;
