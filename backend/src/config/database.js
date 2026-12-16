import mongoose from "mongoose";
import { env } from "./environment.js";

/**
 * Open the application's MongoDB connection.
 * This function throws on failure so the server entry point can decide how
 * to handle startup failure; reusable infrastructure code should not exit
 * the Node.js process directly.
 */
const connectDB = async () => {
  mongoose.set("strictQuery", true);

  const connection = await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 10,
    minPoolSize: 0,
  });

  console.log(`MongoDB connected: ${connection.connection.host}`);
  console.log(`Database: ${connection.connection.name}`);

  return connection;
};

export const disconnectDB = async () => {
  // Disconnect only when Mongoose has an active or transitional connection.
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log("MongoDB connection closed");
  }
};

export default connectDB;
