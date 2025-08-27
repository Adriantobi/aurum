import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const updateUserSettings = mutation({
  args: {
    currencyId: v.id("currencies"),
    notificationsEnabled: v.boolean(),
    theme: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    const userId = identity.subject;

    // Find existing settings
    const existingSettings = await ctx.db
      .query("userSettings")
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();

    if (existingSettings) {
      // Update existing settings
      await ctx.db.patch(existingSettings._id, {
        currency: args.currencyId,
        notificationsEnabled: args.notificationsEnabled,
        theme: args.theme,
      });
    } else {
      // Create new settings
      await ctx.db.insert("userSettings", {
        userId,
        currency: args.currencyId,
        notificationsEnabled: args.notificationsEnabled,
        theme: args.theme,
      });
    }
  },
});

export const getUserSettings = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    const userId = identity.subject;

    // Get user settings
    const settings = await ctx.db
      .query("userSettings")
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();

    return settings;
  },
});
