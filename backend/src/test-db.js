import dotenv from "dotenv";
import connectDB from "./config/database.js";

dotenv.config();

await connectDB();

process.exit(0);