
import "dotenv/config";

import { connectDB } from "../src/config/db.js";
import { getCollections } from "../src/config/collections.js";

// Replace this with your exact registered email
const ADMIN_EMAIL = "mahatasmia@gmail.com";

const makeAdmin = async () => {
  try {
    await connectDB();

    const { users } = getCollections();

    const result = await users.updateOne(
      { email: ADMIN_EMAIL },
      {
        $set: {
          role: "admin",
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      console.log("User not found. Check the email address.");
      process.exit(1);
    }

    console.log("Admin role assigned successfully!");
    console.log(`Admin email: ${ADMIN_EMAIL}`);

    process.exit(0);
  } catch (error) {
    console.error("Admin creation failed:", error.message);
    process.exit(1);
  }
};

makeAdmin();
