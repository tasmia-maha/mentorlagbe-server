
import { getCollections } from "./collections.js";

export const createIndexes = async () => {
  const {
    users,
    tuitions,
    applications,
    payments,
  } = getCollections();

  // Users
  await users.createIndex({ role: 1 });
  await users.createIndex({ plan: 1 });

  // Tuitions
  await tuitions.createIndex({
    approvalStatus: 1,
    isActive: 1,
    createdAt: -1,
  });

  await tuitions.createIndex({
    tutorEmail: 1,
    createdAt: -1,
  });

  await tuitions.createIndex({
    subject: 1,
    classLevel: 1,
  });

  // Applications
  await applications.createIndex(
    { tuitionId: 1, studentEmail: 1 },
    { unique: true }
  );

  await applications.createIndex({
    tutorEmail: 1,
    status: 1,
  });

  await applications.createIndex({
    studentEmail: 1,
    appliedAt: -1,
  });

  // Payments
  await payments.createIndex(
    { stripeSessionId: 1 },
    { unique: true, sparse: true }
  );

  await payments.createIndex(
    { transactionId: 1 },
    { unique: true, sparse: true }
  );

  await payments.createIndex({
    userEmail: 1,
    paidAt: -1,
  });

  console.log("Database indexes created successfully!");
};
