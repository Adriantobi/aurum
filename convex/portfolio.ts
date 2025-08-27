import { Id } from "./_generated/dataModel";
import { query } from "./_generated/server";

export type PortfolioItem = {
  _id: Id<"cryptocurrencies">;
  icon: string;
  name: string;
  symbol: string;
  amount: number;
  averageBuyPrice: number;
  binanceSymbol: string;
};

export const getPortfolio = query({
  // No need for args since we'll get userId from auth
  handler: async (ctx): Promise<PortfolioItem[] | undefined> => {
    // Get user ID from Clerk authentication
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      return;
      // throw new Error("Unauthorized - please login to view your portfolio");
    }

    const userId = identity.subject; // Clerk user ID

    // Get all transactions for this user
    const transactions = await ctx.db
      .query("transactions")
      .withIndex("by_user_currency", (q) => q.eq("userId", userId))
      .collect();

    // Rest of your existing logic...
    const currencyGroups = new Map<string, typeof transactions>();
    transactions.forEach((tx) => {
      if (!currencyGroups.has(tx.currencyId)) {
        currencyGroups.set(tx.currencyId, []);
      }
      currencyGroups.get(tx.currencyId)?.push(tx);
    });

    const cryptoIds = Array.from(currencyGroups.keys());
    const cryptocurrencies = await Promise.all(
      cryptoIds.map((id) => ctx.db.get(id as Id<"cryptocurrencies">)),
    );

    const portfolioItems: PortfolioItem[] = [];

    for (const [currencyId, txs] of currencyGroups) {
      const crypto = cryptocurrencies.find((c) => c?._id === currencyId);
      if (!crypto) continue;

      let totalAmount = 0;
      let totalCost = 0;

      txs.forEach((tx) => {
        switch (tx.transactionType) {
          case "buy":
          case "deposit":
            totalAmount += tx.amount;
            totalCost += tx.amount * (tx.buyingPrice || 0);
            break;

          case "sell":
          case "withdraw":
            totalAmount -= tx.amount;
            totalCost -= tx.amount * (tx.sellingPrice || tx.buyingPrice || 0);
            break;

          case "convert":
            if (!tx.convertedToCurrencyId) break;

            if (tx.currencyId === currencyId) {
              // Converting FROM this currency
              totalAmount -= tx.amount;
              totalCost -= tx.amount * (tx.sellingPrice || tx.buyingPrice || 0);
            } else if (tx.convertedToCurrencyId === currencyId) {
              // Converting TO this currency
              totalAmount += tx.amount;
              totalCost += tx.amount * (tx.buyingPrice || 0);
            }
            break;
        }
      });

      if (totalAmount <= 0) continue;

      const averageBuyPrice = totalCost / totalAmount;
      // const change = ((currentPrice - averageBuyPrice) / averageBuyPrice) * 100;

      portfolioItems.push({
        _id: crypto._id,
        icon: crypto.icon,
        name: crypto.name,
        symbol: crypto.symbol,
        amount: totalAmount,
        binanceSymbol: crypto.binanceSymbol,
        averageBuyPrice,
      });
    }

    return portfolioItems;
  },
});
