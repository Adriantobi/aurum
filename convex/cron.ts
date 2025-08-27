import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Schedule the order check to run every minute
crons.interval(
  "check active orders every minute",
  { minutes: 1 }, // Every minute
  internal.transactions.checkActiveOrders,
);

export default crons;
