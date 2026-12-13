
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { getDB } from "./db.js";

export const auth = betterAuth({
  database: mongodbAdapter(getDB()),

  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,

  trustedOrigins: [
    process.env.CLIENT_URL || "http://localhost:3000",
  ],

  emailAndPassword: {
    enabled: true,
  },

  user: {
    modelName: "users",

    additionalFields: {
      role: {
        type: ["student", "tutor"],
        required: true,
        defaultValue: "student",
        input: true,
      },

      plan: {
        type: "string",
        required: true,
        defaultValue: "free",
        input: false,
      },

      phone: {
        type: "string",
        required: false,
      },

      bio: {
        type: "string",
        required: false,
      },
    },
  },
});
