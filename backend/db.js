import mongoose from "mongoose";

let connectionPromise;
async function connectDB() {
    if (mongoose.connection.readyState === 1) return;

    if (!connectionPromise) {
        connectionPromise = mongoose.connect(process.env.MONGO_URI);
    }

    try {
        await connectionPromise;
        console.log("MongoDB connected Successfully!");
    } catch (error) {
        connectionPromise = null;
        console.error("MongoDB connection failed:", error.message);
        throw error;
    }
}

export default connectDB;