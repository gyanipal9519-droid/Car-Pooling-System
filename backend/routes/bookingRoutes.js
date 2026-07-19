import express from 'express';
import Booking from '../models/Booking.js';
import Ride from '../models/Ride.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @desc    Request a ride booking
// @route   POST /api/bookings
// @access  Private/Passenger
router.post('/', protect, async (req, res) => {
  const { rideId, seatsBooked } = req.body;

  try {
    const ride = await Ride.findById(rideId).populate('driver', 'name');

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    if (ride.status !== 'scheduled') {
      return res.status(400).json({ message: 'This ride has already started, completed, or been cancelled' });
    }

    if (ride.driver._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Drivers cannot book their own rides' });
    }

    if (ride.seatsAvailable < seatsBooked) {
      return res.status(400).json({ message: 'Not enough available seats' });
    }

    const totalPrice = ride.pricePerSeat * seatsBooked;

    const booking = await Booking.create({
      ride: rideId,
      passenger: req.user._id,
      seatsBooked,
      totalPrice,
      status: 'pending',
      paymentStatus: 'unpaid'
    });

    // Notify driver about new booking request
    if (global.io) {
      global.io.to(`user_${ride.driver._id.toString()}`).emit('notification', {
        type: 'BOOKING_REQUEST',
        title: `New Booking Request`,
        message: `${req.user.name} requested ${seatsBooked} seat(s) for your ride to ${ride.destination.name}.`,
        bookingId: booking._id,
        rideId: ride._id
      });
    }

    res.status(201).json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get passenger bookings
// @route   GET /api/bookings/passenger
// @access  Private/Passenger
router.get('/passenger', protect, async (req, res) => {
  try {
    const bookings = await Booking.find({ passenger: req.user._id })
      .populate({
        path: 'ride',
        populate: {
          path: 'driver',
          select: 'name phone rating ratingCount vehicle'
        }
      })
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get bookings for driver's rides
// @route   GET /api/bookings/driver
// @access  Private/Driver
router.get('/driver', protect, async (req, res) => {
  try {
    // Find all rides by this driver
    const rides = await Ride.find({ driver: req.user._id });
    const rideIds = rides.map(r => r._id);

    // Find all bookings for these rides
    const bookings = await Booking.find({ ride: { $in: rideIds } })
      .populate('ride')
      .populate('passenger', 'name email phone rating ratingCount')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Update booking status (Confirm/Cancel)
// @route   PUT /api/bookings/:id/status
// @access  Private
router.put('/:id/status', protect, async (req, res) => {
  const { status } = req.body;

  if (!['confirmed', 'cancelled'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status update. Only confirmed or cancelled are allowed' });
  }

  try {
    const booking = await Booking.findById(req.params.id)
      .populate({
        path: 'ride',
        populate: { path: 'driver' }
      })
      .populate('passenger', 'name');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const isDriver = booking.ride.driver._id.toString() === req.user._id.toString();
    const isPassenger = booking.passenger._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isDriver && !isPassenger && !isAdmin) {
      return res.status(401).json({ message: 'Not authorized to change this booking status' });
    }

    const previousStatus = booking.status;

    if (status === 'confirmed') {
      if (!isDriver && !isAdmin) {
        return res.status(401).json({ message: 'Only the driver or admin can confirm a booking' });
      }
      if (previousStatus !== 'pending') {
        return res.status(400).json({ message: `Cannot confirm booking in ${previousStatus} status` });
      }
      
      // Check seat availability again
      const ride = await Ride.findById(booking.ride._id);
      if (ride.seatsAvailable < booking.seatsBooked) {
        return res.status(400).json({ message: 'Not enough seats available on this ride to confirm' });
      }

      // Deduct seats
      ride.seatsAvailable -= booking.seatsBooked;
      await ride.save();

      booking.status = 'confirmed';
    }

    if (status === 'cancelled') {
      if (previousStatus === 'cancelled' || previousStatus === 'completed') {
        return res.status(400).json({ message: `Cannot cancel booking that is already ${previousStatus}` });
      }

      // If it was already confirmed, return the seats to availability
      if (previousStatus === 'confirmed') {
        const ride = await Ride.findById(booking.ride._id);
        ride.seatsAvailable += booking.seatsBooked;
        await ride.save();
      }

      booking.status = 'cancelled';
      if (booking.paymentStatus === 'paid') {
        booking.paymentStatus = 'refunded';
      }
    }

    const updatedBooking = await booking.save();

    // Notify respective users
    if (global.io) {
      const notifyUser = isDriver ? booking.passenger._id.toString() : booking.ride.driver._id.toString();
      const actionTaker = isDriver ? 'Driver' : 'Passenger';
      global.io.to(`user_${notifyUser}`).emit('notification', {
        type: 'BOOKING_UPDATE',
        title: `Booking ${status.toUpperCase()}`,
        message: `${actionTaker} has ${status} the booking for ride to ${booking.ride.destination.name}.`,
        bookingId: booking._id,
        rideId: booking.ride._id
      });
    }

    res.json(updatedBooking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Process mock payment for booking
// @route   POST /api/bookings/:id/pay
// @access  Private/Passenger
router.post('/:id/pay', protect, async (req, res) => {
  const { paymentMethodId } = req.body; // simulated payment method

  try {
    const booking = await Booking.findById(req.params.id).populate('ride');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.passenger.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to pay for this booking' });
    }

    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Booking is already paid' });
    }

    // Simulate Stripe payment processing delay
    // In a real application, you would do: stripe.paymentIntents.create(...)
    await new Promise(resolve => setTimeout(resolve, 800));

    booking.paymentStatus = 'paid';
    booking.paymentIntentId = `pi_mock_${Math.random().toString(36).substring(2, 15)}`;
    
    // Auto confirm booking if it is pending (or wait for driver confirm).
    // Let's assume booking requires driver confirmation first. If it is already confirmed, keeping it confirmed.
    // If it is pending, it stays pending but paymentStatus updates to 'paid'.
    // Typically in carpooling, passengers pay once the driver confirms. Let's enforce that logic:
    // "Passengers can only pay for confirmed bookings"
    if (booking.status !== 'confirmed') {
      // Allow payment for pending too, but confirm it now
      const ride = await Ride.findById(booking.ride._id);
      if (ride.seatsAvailable >= booking.seatsBooked) {
        ride.seatsAvailable -= booking.seatsBooked;
        await ride.save();
        booking.status = 'confirmed';
      } else {
        return res.status(400).json({ message: 'No seats available left. Booking cannot be paid and confirmed' });
      }
    }

    const updatedBooking = await booking.save();

    // Notify driver about payment confirmation
    if (global.io) {
      global.io.to(`user_${booking.ride.driver.toString()}`).emit('notification', {
        type: 'PAYMENT_RECEIVED',
        title: `Payment Received`,
        message: `${req.user.name} has paid $${booking.totalPrice} for the booking to ${booking.ride.destination.name}.`,
        bookingId: booking._id,
        rideId: booking.ride._id
      });
    }

    res.json(updatedBooking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
