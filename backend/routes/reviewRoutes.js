import express from 'express';
import Review from '../models/Review.js';
import User from '../models/User.js';
import Ride from '../models/Ride.js';
import Booking from '../models/Booking.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @desc    Submit a review
// @route   POST /api/reviews
// @access  Private
router.post('/', protect, async (req, res) => {
  const { rideId, revieweeId, rating, comment } = req.body;

  if (!rideId || !revieweeId || !rating) {
    return res.status(400).json({ message: 'Ride ID, reviewee ID, and rating (1-5) are required' });
  }

  try {
    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Verify ride is completed or cancelled
    if (ride.status !== 'completed' && ride.status !== 'cancelled') {
      return res.status(400).json({ message: 'Can only submit reviews for completed or cancelled rides' });
    }

    // Check if review already exists
    const reviewExists = await Review.findOne({
      ride: rideId,
      reviewer: req.user._id,
      reviewee: revieweeId
    });

    if (reviewExists) {
      return res.status(400).json({ message: 'You have already reviewed this user for this ride' });
    }

    // Verify reviewer and reviewee are related to this ride
    const isDriverReviewee = ride.driver.toString() === revieweeId;
    const isDriverReviewer = ride.driver.toString() === req.user._id.toString();

    let authorized = false;

    if (isDriverReviewee) {
      // Passenger reviewing driver. Verify passenger has a booking on this ride
      const booking = await Booking.findOne({ ride: rideId, passenger: req.user._id });
      if (booking) authorized = true;
    } else if (isDriverReviewer) {
      // Driver reviewing passenger. Verify passenger had a booking on this ride
      const booking = await Booking.findOne({ ride: rideId, passenger: revieweeId });
      if (booking) authorized = true;
    }

    if (!authorized && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You are not authorized to review this user for this ride' });
    }

    // Create review
    const review = await Review.create({
      ride: rideId,
      reviewer: req.user._id,
      reviewee: revieweeId,
      rating,
      comment
    });

    // Update reviewee rating average and count
    const reviews = await Review.find({ reviewee: revieweeId });
    const count = reviews.length;
    const avgRating = reviews.reduce((acc, item) => item.rating + acc, 0) / count;

    await User.findByIdAndUpdate(revieweeId, {
      rating: parseFloat(avgRating.toFixed(1)),
      ratingCount: count
    });

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get reviews for a user
// @route   GET /api/reviews/user/:userId
// @access  Public
router.get('/user/:userId', async (req, res) => {
  try {
    const reviews = await Review.find({ reviewee: req.params.userId })
      .populate('reviewer', 'name role rating')
      .populate({
        path: 'ride',
        select: 'origin destination departureTime'
      })
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
