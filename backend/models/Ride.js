import mongoose from 'mongoose';

const CoordinateSchema = new mongoose.Schema({
  name: { type: String, required: true },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true }
}, { _id: false });

const RideSchema = new mongoose.Schema({
  driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  origin: { type: CoordinateSchema, required: true },
  destination: { type: CoordinateSchema, required: true },
  departureTime: { type: Date, required: true },
  seatsAvailable: { type: Number, required: true },
  totalSeats: { type: Number, required: true },
  pricePerSeat: { type: Number, required: true },
  waypoints: [CoordinateSchema],
  status: { type: String, enum: ['scheduled', 'active', 'completed', 'cancelled'], default: 'scheduled' },
  description: { type: String },
  createdAt: { type: Date, default: Date.now }
});

const Ride = mongoose.model('Ride', RideSchema);
export default Ride;
