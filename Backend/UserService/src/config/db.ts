import mongoose from "mongoose";

export const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error("Mongo URI is not defined in the environment variables");
  }

  try {
    await mongoose.connect(uri, {
      dbName: "chatAppMicroServicesApp",
    });
    console.log("Successfully connected to MongoDB ✅");
  } catch (error) {
    console.error("Error connecting to MongoDB:", error);
    process.exit(1);
  }
};
