import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    let mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
      console.log('MONGODB_URI not found in environment. Attempting to start mongodb-memory-server...');
      try {
        const { MongoMemoryServer } = await import('mongodb-memory-server');
        const mongoServer = await MongoMemoryServer.create();
        mongoUri = mongoServer.getUri();
        console.log(`Mongodb-memory-server started at: ${mongoUri}`);
        // Keep a reference so we can access it on shutdown
        global.mongoServer = mongoServer;
      } catch (err) {
        console.error('Failed to start mongodb-memory-server. Please install MongoDB or set MONGODB_URI.');
        console.error(err);
        process.exit(1);
      }
    }

    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
