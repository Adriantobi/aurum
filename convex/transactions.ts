import { internalMutation, mutation } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

export const addTransaction = mutation({
  args: {
    amount: v.number(),
    buyingPrice: v.optional(v.number()),
    sellingPrice: v.optional(v.number()),
    currencyId: v.id("cryptocurrencies"),
    transactionType: v.union(
      v.literal("buy"),
      v.literal("sell"),
      v.literal("withdraw"),
      v.literal("deposit"),
    ),
    stopLoss: v.optional(v.number()),
    takeProfit: v.optional(v.number()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    // Get the authenticated user from Clerk
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      return;
      // throw new Error("Unauthorized - Please log in to add transactions");
    }

    // Insert transaction with the Clerk user ID
    await ctx.db.insert("transactions", {
      ...args,
      userId: identity.subject, // Use Clerk's user ID
      timestamp: Date.now(),
    });
  },
});

export const getTransactionHistory = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, { userId }) => {
    // Fetch transactions for the authenticated user
    return await ctx.db
      .query("transactions")
      .filter((q) => q.eq(q.field("userId"), userId))
      .collect();
  },
});

export const convertCurrency = mutation({
  args: {
    fromCurrencyId: v.id("cryptocurrencies"),
    toCurrencyId: v.id("cryptocurrencies"),
    fromCurrencyPrice: v.number(),
    toCurrencyPrice: v.number(),
    amount: v.number(),
  },
  handler: async (ctx, args) => {
    // Get user ID from Clerk authentication
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      return;
      // throw new Error("Unauthorized - please login to view your portfolio");
    }

    const userId = identity.subject; // Clerk user ID

    // Fetch both currencies to get their current prices
    const fromCurrency = await ctx.db.get(args.fromCurrencyId);
    const toCurrency = await ctx.db.get(args.toCurrencyId);

    if (!fromCurrency || !toCurrency) {
      throw new Error("Currency not found");
    }

    if (!args.fromCurrencyPrice || !args.toCurrencyPrice) {
      throw new Error("Currency price not available");
    }

    // Calculate conversion
    const valueInCurrency = args.amount * args.fromCurrencyPrice;
    const convertedAmount = valueInCurrency / args.toCurrencyPrice;

    // Create two transactions: one for selling and one for buying
    const timestamp = Date.now();

    // Record the conversion transaction
    const transactionId = await ctx.db.insert("transactions", {
      amount: args.amount,
      currencyId: args.fromCurrencyId,
      convertedToCurrencyId: args.toCurrencyId,
      userId,
      transactionType: "convert",
      timestamp,
      buyingPrice: toCurrency.price,
      sellingPrice: fromCurrency.price,
    });

    return {
      transactionId,
      convertedAmount,
      timestamp,
    };
  },
});

// The main order checking function (now marked as internalMutation)
export const checkActiveOrders = internalMutation({
  handler: async (ctx) => {
    const activeOrders = await ctx.db
      .query("transactions")
      .withIndex("by_isActive", (q) => q.eq("isActive", true))
      .collect();

    async function getCurrentPrice(symbol: string) {
      try {
        const response = await fetch(
          `https://api.binance.com/api/v3/ticker/price?symbol=${symbol.toUpperCase()}USDT`,
        );
        const data = await response.json();
        return parseFloat(data.price);
      } catch (error) {
        console.error("Error fetching price:", error);
        return 0;
      }
    }

    for (const order of activeOrders) {
      const currency = await ctx.db.get(order.currencyId);
      if (!currency?.binanceSymbol) continue;

      const currentPrice = await getCurrentPrice(currency.binanceSymbol);

      if (order.transactionType === "buy") {
        if (order.stopLoss && currentPrice <= order.stopLoss) {
          await ctx.db.patch(order._id, {
            isActive: false,
            sellingPrice: currentPrice,
          });
          // Create a corresponding sell transaction
          await ctx.db.insert("transactions", {
            transactionType: "sell",
            amount: order.amount,
            currencyId: order.currencyId,
            sellingPrice: currentPrice,
            isActive: false,
            timestamp: Date.now(),
          });
        } else if (order.takeProfit && currentPrice >= order.takeProfit) {
          await ctx.db.patch(order._id, {
            isActive: false,
            sellingPrice: currentPrice,
          });
          await ctx.db.insert("transactions", {
            transactionType: "sell",
            amount: order.amount,
            currencyId: order.currencyId,
            sellingPrice: currentPrice,
            isActive: false,
            timestamp: Date.now(),
          });
        }
      } else if (order.transactionType === "sell") {
        if (order.stopLoss && currentPrice >= order.stopLoss) {
          await ctx.db.patch(order._id, {
            isActive: false,
            buyingPrice: currentPrice,
          });
          await ctx.db.insert("transactions", {
            transactionType: "buy",
            amount: order.amount,
            currencyId: order.currencyId,
            buyingPrice: currentPrice,
            isActive: false,
            timestamp: Date.now(),
          });
        } else if (order.takeProfit && currentPrice <= order.takeProfit) {
          await ctx.db.patch(order._id, {
            isActive: false,
            buyingPrice: currentPrice,
          });
          await ctx.db.insert("transactions", {
            transactionType: "buy",
            amount: order.amount,
            currencyId: order.currencyId,
            buyingPrice: currentPrice,
            isActive: false,
            timestamp: Date.now(),
          });
        }
      }
    }
  },
});

// Schedule setup function
export const setupOrderCheckSchedule = mutation({
  handler: async (ctx) => {
    await ctx.scheduler.runAfter(0, internal.transactions.checkActiveOrders);
  },
});
