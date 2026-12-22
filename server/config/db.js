const mongoose = require("mongoose");

const globalCache = global.__mongooseCache || { conn: null, promise: null };
global.__mongooseCache = globalCache;

async function connectDB() {
  if (mongoose.connection.readyState === 1 && globalCache.conn) {
    return globalCache.conn;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not set.");
  }

  if (!globalCache.promise) {
    globalCache.promise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10
      })
      .then((mongooseInstance) => {
        globalCache.conn = mongooseInstance.connection;
        return globalCache.conn;
      })
      .catch((error) => {
        globalCache.promise = null;
        throw error;
      });
  }

  return globalCache.promise;
}

module.exports = connectDB;
