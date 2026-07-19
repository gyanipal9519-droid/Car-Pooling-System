import express from 'express';
import Ride from '../models/Ride.js';
import Booking from '../models/Booking.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// @desc    Post a new ride
// @route   POST /api/rides
// @access  Private/Driver
router.post('/', protect, authorize('driver', 'admin'), async (req, res) => {
  const { origin, destination, departureTime, totalSeats, pricePerSeat, waypoints, description } = req.body;

  try {
    if (!req.user.vehicle || !req.user.vehicle.licensePlate) {
      return res.status(400).json({ message: 'Driver must register vehicle details in profile before posting a ride' });
    }

    const ride = await Ride.create({
      driver: req.user._id,
      origin,
      destination,
      departureTime,
      seatsAvailable: totalSeats,
      totalSeats,
      pricePerSeat,
      waypoints: waypoints || [],
      description
    });

    res.status(201).json(ride);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Search rides
// @route   GET /api/rides
// @access  Public
router.get('/', async (req, res) => {
  const { origin, destination, date, seats } = req.query;
  const filter = { status: 'scheduled' };

  try {
    if (origin) {
      filter['origin.name'] = { $regex: origin, $options: 'i' };
    }
    if (destination) {
      filter['destination.name'] = { $regex: destination, $options: 'i' };
    }

    if (date) {
      const searchDate = new Date(date);
      const startOfDay = new Date(searchDate.setHours(0, 0, 0, 0));
      const endOfDay = new Date(searchDate.setHours(23, 59, 59, 999));
      filter.departureTime = { $gte: startOfDay, $lte: endOfDay };
    } else {
      // By default, search for future rides only
      filter.departureTime = { $gte: new Date() };
    }

    if (seats) {
      filter.seatsAvailable = { $gte: parseInt(seats, 10) };
    }

    const rides = await Ride.find(filter)
      .populate('driver', 'name phone rating ratingCount vehicle')
      .sort({ departureTime: 1 });

    res.json(rides);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get ride details by ID
// @route   GET /api/rides/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const ride = await Ride.findById(req.id || req.params.id)
      .populate('driver', 'name email phone rating ratingCount vehicle')
      .exec();

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Get bookings associated with this ride
    const bookings = await Booking.find({ ride: ride._id }).populate('passenger', 'name phone email rating');

    res.json({ ride, bookings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Update ride status
// @route   PUT /api/rides/:id/status
// @access  Private/Driver
router.put('/:id/status', protect, async (req, res) => {
  const { status } = req.body;

  if (!['scheduled', 'active', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }

  try {
    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Check if the user is the driver or admin
    if (ride.driver.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(401).json({ message: 'Not authorized to update this ride status' });
    }

    ride.status = status;
    const updatedRide = await ride.save();

    // If ride is cancelled, cancel all active bookings and trigger refunds if applicable
    if (status === 'cancelled') {
      await Booking.updateMany(
        { ride: ride._id, status: { $in: ['pending', 'confirmed'] } },
        { status: 'cancelled', paymentStatus: 'refunded' }
      );
    }

    // If completed, complete all confirmed bookings
    if (status === 'completed') {
      await Booking.updateMany(
        { ride: ride._id, status: 'confirmed' },
        { status: 'completed' }
      );
    }

    // Broadcast update via Socket.io global (handled in server.js)
    if (global.io) {
      global.io.to(`ride_${ride._id}`).emit('rideStatusUpdated', { rideId: ride._id, status });
      // Send notification to passengers
      const passengerBookings = await Booking.find({ ride: ride._id, status: { $in: ['confirmed', 'pending'] } });
      passengerBookings.forEach(booking => {
        global.io.to(`user_${booking.passenger.toString()}`).emit('notification', {
          type: 'RIDE_STATUS_CHANGE',
          title: `Ride Status Update`,
          message: `Your ride from ${ride.origin.name} to ${ride.destination.name} is now ${status}.`,
          rideId: ride._id
        });
      });
    }

    res.json(updatedRide);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
