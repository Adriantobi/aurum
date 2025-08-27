import { query } from "./_generated/server";

export const getCurrencies = query({
  handler: async (ctx) => {
    return ctx.db.query("currencies").collect();
  },
});
