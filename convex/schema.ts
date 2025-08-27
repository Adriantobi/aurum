import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  transactions: defineTable({
    amount: v.number(),
    buyingPrice: v.optional(v.number()),
    sellingPrice: v.optional(v.number()),
    currencyId: v.id("cryptocurrencies"),
    convertedToCurrencyId: v.optional(v.id("cryptocurrencies")),
    userId: v.optional(v.string()),
    transactionType: v.union(
      v.literal("buy"),
      v.literal("sell"),
      v.literal("convert"),
      v.literal("withdraw"),
      v.literal("deposit"),
    ),
    stopLoss: v.optional(v.number()),
    takeProfit: v.optional(v.number()),
    isActive: v.optional(v.boolean()),
    timestamp: v.number(),
  })
    .index("by_user_currency", ["userId", "currencyId"])
    .index("by_timestamp", ["timestamp"])
    .index("by_isActive", ["isActive"]),

  cryptocurrencies: defineTable({
    icon: v.string(),
    name: v.string(),
    symbol: v.string(),
    binanceSymbol: v.string(), // Add this for WebSocket lookup
    price: v.optional(v.number()),
    tags: v.optional(
      v.array(
        v.object({
          name: v.string(),
          color: v.string(),
        }),
      ),
    ),
  })
    .index("by_symbol", ["symbol"])
    .index("by_binanceSymbol", ["binanceSymbol"])
    .index("by_name", ["name"]),

  currencies: defineTable({
    currencySymbol: v.string(),
    currencyShorthand: v.string(),
    binanceSymbol: v.string(),
  })
    .index("by_currencySymbol", ["currencySymbol"])
    .index("by_binanceSymbol", ["binanceSymbol"]),

  userSettings: defineTable({
    userId: v.string(),
    currency: v.id("currencies"),
    notificationsEnabled: v.boolean(),
    theme: v.string(),
  }),

  favourites: defineTable({
    userId: v.string(),
    cryptocurrencies: v.array(v.id("cryptocurrencies")),
  }),

  supportChat: defineTable({
    issue: v.string(),
    userId: v.string(),
    status: v.union(
      v.literal("open"),
      v.literal("pending"),
      v.literal("closed"),
    ),
  }),

  supportChatMessages: defineTable({
    supportChatId: v.id("supportChat"),
    message: v.string(),
    fromUser: v.boolean(),
  }),
});
