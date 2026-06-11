const mongoose = require('mongoose');

const airportSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  city:     { type: String, required: true },
  iata_faa: { type: String, required: true, unique: true, uppercase: true, trim: true },
  icao:     { type: String, required: false, uppercase: true, trim: true },
  lat:      { type: Number, required: true },
  lng:      { type: Number, required: true },
  alt:      { type: Number, default: 0 },
  tz:       { type: String, required: true },
}, {
  timestamps: true,
  versionKey: false,
});

module.exports = mongoose.model('Airport', airportSchema);
