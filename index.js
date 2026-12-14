
import "dotenv/config";
import express from "express";
import { connectDB } from "./src/config/db.js";
import { createIndexes } from "./src/config/indexes.js";

await connectDB();
await createIndexes();

const { default: app } = await import("./src/app.js");

export default app;
