import express from 'express';
import Message from '../models/Message.js';
import Booking from '../models/Booking.js';
import Ride from '../models/Ride.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @desc    Get chat history for a ride
// @route   GET /api/chat/:rideId
// @access  Private
router.get('/:rideId', protect, async (req, res) => {
  const { rideId } = req.params;

  try {
    const ride = await Ride.findById(rideId);

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    const isDriver = ride.driver.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    // If passenger, they must have a booking
    let isPassenger = false;
    if (!isDriver && !isAdmin) {
      const booking = await Booking.findOne({
        ride: rideId,
        passenger: req.user._id,
        status: { $in: ['confirmed', 'pending', 'completed'] }
      });
      if (booking) {
        isPassenger = true;
      }
    }

    if (!isDriver && !isPassenger && !isAdmin) {
      return res.status(403).json({ message: 'You are not authorized to view the chat for this ride' });
    }

    const messages = await Message.find({ ride: rideId })
      .populate('sender', 'name role')
      .sort({ createdAt: 1 });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
