import express from 'express';
import User from '../models/User.js';
import Ride from '../models/Ride.js';
import Booking from '../models/Booking.js';
import Report from '../models/Report.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// @desc    Submit a user or ride report
// @route   POST /api/admin/reports
// @access  Private
router.post('/reports', protect, async (req, res) => {
  const { reportedUserId, rideId, reason, description } = req.body;

  if (!reason || !description) {
    return res.status(400).json({ message: 'Reason and description are required' });
  }

  try {
    const report = await Report.create({
      reporter: req.user._id,
      reportedUser: reportedUserId || undefined,
      ride: rideId || undefined,
      reason,
      description
    });

    res.status(201).json(report);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get all reports
// @route   GET /api/admin/reports
// @access  Private/Admin
router.get('/reports', protect, authorize('admin'), async (req, res) => {
  try {
    const reports = await Report.find()
      .populate('reporter', 'name email role')
      .populate('reportedUser', 'name email role status')
      .populate({
        path: 'ride',
        populate: { path: 'driver', select: 'name email' }
      })
      .sort({ createdAt: -1 });

    res.json(reports);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Resolve a report
// @route   PUT /api/admin/reports/:id/resolve
// @access  Private/Admin
router.put('/reports/:id/resolve', protect, authorize('admin'), async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    report.status = 'resolved';
    const updatedReport = await report.save();

    res.json(updatedReport);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private/Admin
router.get('/users', protect, authorize('admin'), async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Update user status (Suspend/Unsuspend)
// @route   PUT /api/admin/users/:id/status
// @access  Private/Admin
router.put('/users/:id/status', protect, authorize('admin'), async (req, res) => {
  const { status } = req.body;

  if (!['active', 'suspended'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }

  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Admin users cannot be suspended' });
    }

    user.status = status;
    await user.save();

    res.json({ message: `User account status updated to ${status}` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get system statistics
// @route   GET /api/admin/stats
// @access  Private/Admin
router.get('/stats', protect, authorize('admin'), async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalRides = await Ride.countDocuments();
    const totalBookings = await Booking.countDocuments();
    
    // Calculate total revenue from confirmed or completed paid bookings
    const paidBookings = await Booking.find({ 
      paymentStatus: 'paid', 
      status: { $in: ['confirmed', 'completed'] } 
    });
    const totalRevenue = paidBookings.reduce((acc, b) => acc + b.totalPrice, 0);

    const pendingReports = await Report.countDocuments({ status: 'pending' });
    const resolvedReports = await Report.countDocuments({ status: 'resolved' });

    res.json({
      totalUsers,
      totalRides,
      totalBookings,
      totalRevenue,
      reports: {
        pending: pendingReports,
        resolved: resolvedReports
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
