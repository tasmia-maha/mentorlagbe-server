
import "dotenv/config";
import express from "express";
import { connectDB } from "./config/db.js";
import { createIndexes } from "./config/indexes.js";

// Initialize database before loading the app
await connectDB();
await createIndexes();

const { default: app } = await import("./app.js");

export default app;
