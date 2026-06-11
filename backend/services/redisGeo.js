const { redisGeo } = require('./redisClients');

const GEO_KEY = 'airports-geo';

/**
 * Agrega un aeropuerto al set GEO de Redis
 * GEOADD airports-geo lng lat IATA
 */
async function addAirport(iata, lng, lat) {
  return redisGeo.geoadd(GEO_KEY, lng, lat, iata);
}

/**
 * Elimina un aeropuerto del set GEO
 * ZREM airports-geo IATA
 */
async function removeAirport(iata) {
  return redisGeo.zrem(GEO_KEY, iata);
}

/**
 * Busca aeropuertos dentro de un radio dado
 * GEORADIUS airports-geo lng lat radius km ASC COUNT 50
 */
async function findNearby(lat, lng, radius) {
  const results = await redisGeo.georadius(
    GEO_KEY,
    lng,
    lat,
    radius,
    'km',
    'ASC',
    'COUNT',
    50
  );
  return results; // array de IATA codes
}

module.exports = { addAirport, removeAirport, findNearby };
