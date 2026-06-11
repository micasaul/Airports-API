const { redisPop } = require('./redisClients');

const POP_KEY = 'airport_popularity';
const TTL_SECONDS = 86400; // 1 día

/**
 * Suma +1 a la popularidad de un aeropuerto y renueva el TTL
 * ZINCRBY airport_popularity 1 IATA
 * EXPIRE airport_popularity 86400
 */
async function incrementVisit(iata) {
  await redisPop.zincrby(POP_KEY, 1, iata);
  await redisPop.expire(POP_KEY, TTL_SECONDS);
  // Limpiar el placeholder __init__ ahora que ya hay un dato real y la clave no desaparecerá
  await redisPop.zrem(POP_KEY, '__init__');
}

/**
 * Devuelve los aeropuertos más populares con sus scores
 * ZRANGE airport_popularity 0 N REV WITHSCORES
 */
async function getPopular(count = 10) {
  // Pedimos count + 1 elementos por si el placeholder __init__ sigue en el ZSET
  const results = await redisPop.zrange(POP_KEY, 0, count, 'REV', 'WITHSCORES');
  // results = ['IATA1', 'score1', 'IATA2', 'score2', ...]
  const popular = [];
  for (let i = 0; i < results.length; i += 2) {
    const iata = results[i];
    if (iata === '__init__') continue;

    popular.push({
      iata,
      visits: parseInt(results[i + 1]),
    });

    if (popular.length >= count) break;
  }
  return popular;
}

/**
 * Elimina un aeropuerto del ranking de popularidad
 * ZREM airport_popularity IATA
 */
async function removeAirport(iata) {
  return redisPop.zrem(POP_KEY, iata);
}

/**
 * Inicializa el set vacío con TTL (se llama en el seed)
 */
async function initPopularity() {
  const exists = await redisPop.exists(POP_KEY);
  if (!exists) {
    // Mantener un placeholder inicial para que exista el set y tenga su TTL
    await redisPop.zadd(POP_KEY, 0, '__init__');
    await redisPop.expire(POP_KEY, TTL_SECONDS);
    console.log('✅ Redis Popularidad inicializado con TTL de 1 día');
  }
}

module.exports = { incrementVisit, getPopular, removeAirport, initPopularity };
