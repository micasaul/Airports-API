require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { redisGeo, redisPop } = require('./services/redisClients');
const airportRoutes = require('./routes/airports');
const seed = require('./seed/seed');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Rutas
app.use('/airports', airportRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

async function start() {
  try {
    // Conectar a MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/airport_db');
    console.log('MongoDB conectado');

    // Verificar Redis GEO
    await redisGeo.ping();
    console.log('Redis GEO conectado');

    // Verificar Redis Popularidad
    await redisPop.ping();
    console.log('Redis Popularidad conectado');

    // Seed automático si la colección está vacía
    await seed();

    app.listen(PORT, () => {
      console.log(`Backend corriendo en http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Error al iniciar el servidor:', err);
    process.exit(1);
  }
}

start();
