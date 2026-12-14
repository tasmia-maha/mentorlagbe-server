
import "dotenv/config";
import { connectDB } from "./config/db.js";
import { createIndexes } from "./config/indexes.js";

const PORT = process.env.PORT || 5000;

let server;
let isShuttingDown = false;

const shutdown = () => {
  if (isShuttingDown) return;

  isShuttingDown = true;
  console.log("Shutting down server...");

  if (!server) {
    process.exit(0);
    return;
  }

  server.close((error) => {
    if (error) {
      console.error("Error closing HTTP server:", error);
      process.exit(1);
    }

    console.log("HTTP server closed.");
    process.exit(0);
  });
};

const startServer = async () => {
  try {
    await connectDB();
    await createIndexes();

    const { default: app } = await import("./app.js");

    server = app.listen(PORT, () => {
      console.log(`MentorLagbe server running on port ${PORT}`);
    });

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);

  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
