import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import Ride from '../models/Ride.js';
import Booking from '../models/Booking.js';
import Report from '../models/Report.js';

dotenv.config();

const seed = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      console.error('Please configure MONGODB_URI in backend/.env to run this standalone seed script.');
      process.exit(1);
    }

    console.log('Connecting to database for seeding...');
    await mongoose.connect(mongoUri);
    console.log('Connected to database.');

    console.log('Clearing existing records...');
    await User.deleteMany({});
    await Ride.deleteMany({});
    await Booking.deleteMany({});
    await Report.deleteMany({});

    console.log('Inserting seed users...');
    const admin = await User.create({
      name: 'System Admin',
      email: 'admin@example.com',
      password: 'password123',
      role: 'admin',
      phone: '+1 (555) 000-0000',
    });

    const john = await User.create({
      name: 'John Doe',
      email: 'john@example.com',
      password: 'password123',
      role: 'driver',
      phone: '+1 (555) 111-2222',
      vehicle: {
        make: 'Tesla',
        model: 'Model 3',
        year: 2022,
        color: 'Midnight Blue',
        licensePlate: 'ELEC-DRV',
      },
      rating: 4.8,
      ratingCount: 5,
    });

    const sarah = await User.create({
      name: 'Sarah Connor',
      email: 'sarah@example.com',
      password: 'password123',
      role: 'driver',
      phone: '+1 (555) 333-4444',
      vehicle: {
        make: 'Honda',
        model: 'CR-V',
        year: 2020,
        color: 'Silver Metallic',
        licensePlate: 'RXT-988',
      },
      rating: 4.9,
      ratingCount: 12,
    });

    const mike = await User.create({
      name: 'Mike Wheeler',
      email: 'mike@example.com',
      password: 'password123',
      role: 'passenger',
      phone: '+1 (555) 555-6666',
      rating: 4.7,
      ratingCount: 2,
    });

    const emily = await User.create({
      name: 'Emily Cooper',
      email: 'emily@example.com',
      password: 'password123',
      role: 'passenger',
      phone: '+1 (555) 777-8888',
      rating: 5.0,
      ratingCount: 4,
    });

    console.log('Inserting seed rides...');
    const date1 = new Date();
    date1.setDate(date1.getDate() + 2);
    date1.setHours(9, 0, 0, 0);

    const rideSFtoLA = await Ride.create({
      driver: john._id,
      origin: { name: 'San Francisco', lat: 37.7749, lng: -122.4194 },
      destination: { name: 'Los Angeles', lat: 34.0522, lng: -118.2437 },
      departureTime: date1,
      seatsAvailable: 3,
      totalSeats: 4,
      pricePerSeat: 35,
      waypoints: [{ name: 'San Jose', lat: 37.3382, lng: -121.8863 }],
      description: 'Driving down for the weekend. Cruising in autopilot, plenty of trunk space. No smoking please.',
    });

    const date2 = new Date();
    date2.setDate(date2.getDate() + 1);
    date2.setHours(14, 30, 0, 0);

    const rideBostonToNYC = await Ride.create({
      driver: sarah._id,
      origin: { name: 'Boston', lat: 42.3601, lng: -71.0589 },
      destination: { name: 'New York', lat: 40.7128, lng: -74.0060 },
      departureTime: date2,
      seatsAvailable: 4,
      totalSeats: 4,
      pricePerSeat: 28,
      waypoints: [{ name: 'Providence', lat: 41.8240, lng: -71.4128 }],
      description: 'Commuting for work. Standard SUV, comfortable seats, can drop off near Manhattan.',
    });

    console.log('Inserting seed bookings...');
    const booking1 = await Booking.create({
      ride: rideSFtoLA._id,
      passenger: mike._id,
      seatsBooked: 1,
      totalPrice: 35,
      status: 'confirmed',
      paymentStatus: 'paid',
      paymentIntentId: 'pi_mock_123456789',
    });

    const booking2 = await Booking.create({
      ride: rideBostonToNYC._id,
      passenger: emily._id,
      seatsBooked: 2,
      totalPrice: 56,
      status: 'pending',
      paymentStatus: 'unpaid',
    });

    console.log('Inserting seed reports...');
    await Report.create({
      reporter: mike._id,
      reportedUser: john._id,
      ride: rideSFtoLA._id,
      reason: 'Vehicle Details mismatch',
      description: 'John was listed driving a Tesla Model 3 but showed up in a Model Y. Please review.',
      status: 'pending',
    });

    console.log('Database seeded successfully!');
    mongoose.connection.close();
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

seed();
