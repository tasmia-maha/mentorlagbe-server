
import "dotenv/config";
import { connectDB } from "./config/db.js";
import { createIndexes } from "./config/indexes.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    await createIndexes();

    // Load app after MongoDB connection
    const { default: app } = await import("./app.js");

    const server = app.listen(PORT, () => {
      console.log(`MentorLagbe server running on port ${PORT}`);
    });

    const shutdown = () => {
      console.log("Shutting down server...");

      server.close(() => {
        console.log("HTTP server closed.");
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);

  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
