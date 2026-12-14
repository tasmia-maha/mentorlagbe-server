
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { getDB } from "./db.js";

const authSecret = process.env.BETTER_AUTH_SECRET;
const authURL = process.env.BETTER_AUTH_URL;
const clientURL = process.env.CLIENT_URL;

if (!authSecret || authSecret.length < 32) {
  throw new Error(
    "BETTER_AUTH_SECRET must be configured with at least 32 characters."
  );
}

if (!authURL) {
  throw new Error("BETTER_AUTH_URL is missing.");
}

if (!clientURL) {
  throw new Error("CLIENT_URL is missing.");
}

export const auth = betterAuth({
  database: mongodbAdapter(getDB()),

  baseURL: authURL,
  secret: authSecret,

  trustedOrigins: [clientURL],
    advanced: {
    useSecureCookies: true,

    defaultCookieAttributes: {
      sameSite: "none",
      secure: true,
      httpOnly: true,
    },
  },

  emailAndPassword: {
    enabled: true,
  },

  user: {
    modelName: "users",

    additionalFields: {
      role: {
        type: "string",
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
        input: true,
      },

      bio: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const safeRole =
            user.role === "tutor" ? "tutor" : "student";

          return {
            data: {
              ...user,
              role: safeRole,
            },
          };
        },
      },
    },
  },
});
