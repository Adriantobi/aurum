import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const getCurrencies = query({
  handler: async (ctx) => {
    return ctx.db.query("cryptocurrencies").collect();
  },
});

export const findCurrency = query({
  args: { identifier: v.string() },
  handler: async (ctx, { identifier }) => {
    // return all the curencies that are similar, similar symbols names, binance symbols etc
    const allCurrencies = await ctx.db.query("cryptocurrencies").collect();

    const lowerIdentifier = identifier.toLowerCase();

    const filteredCurrencies = allCurrencies.filter((currency) => {
      return (
        currency.symbol.toLowerCase().includes(lowerIdentifier) ||
        // currency.binanceSymbol.toLowerCase().includes(lowerIdentifier) ||
        currency.name.toLowerCase().includes(lowerIdentifier)
      );
    });

    return filteredCurrencies;
  },
});

export const getCurrencyById = query({
  args: { id: v.id("cryptocurrencies") },
  handler: async (ctx, { id }) => {
    return ctx.db.get(id);
  },
});

export const getCurrencyBySymbol = query({
  args: { symbol: v.string() },
  handler: async (ctx, { symbol }) => {
    const currency = await ctx.db
      .query("cryptocurrencies")
      .withIndex("by_symbol", (q) => q.eq("symbol", symbol))
      .first();
    return currency;
  },
});
