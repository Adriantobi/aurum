import { HfInference } from "@huggingface/inference";

const hf = new HfInference(process.env.EXPO_PUBLIC_HF_API_KEY);

interface DCABotConfig {
  symbol: string;
  investment: number;
  interval: number;
  maxLoss?: number;
  takeProfit?: number;
  enableTrailingStop?: boolean;
  trailingDistance?: number;
}

interface GridBotConfig {
  symbol: string;
  investment: number;
  gridLevels: number;
  upperPrice: number;
  lowerPrice: number;
  profitPerGrid?: number;
  stopLoss?: number;
  leverage?: number;
}

interface RebalanceBotConfig {
  symbol: string;
  investment: number;
  targetAllocation: Record<string, number>;
  rebalanceThreshold?: number;
  maxSlippage?: number;
  rebalanceInterval?: number;
}

export class AITradingBot {
  private async analyzeSentiment(text: string) {
    try {
      const result = await hf.textClassification({
        model: "ProsusAI/finbert",
        inputs: text,
      });
      return result;
    } catch (error) {
      console.error("Sentiment analysis error:", error);
      return null;
    }
  }

  private async predictPrice(historicalData: number[]) {
    try {
      const result = await hf.textGeneration({
        model: "EleutherAI/gpt-neo-125M",
        inputs: `Given the historical prices ${historicalData.join(", ")}, predict the next price movement: `,
        parameters: {
          max_length: 50,
          temperature: 0.7,
        },
      });
      return result;
    } catch (error) {
      console.error("Price prediction error:", error);
      return null;
    }
  }

  async dcaBot(config: DCABotConfig) {
    const { symbol, investment, interval = 24 } = config;

    // Get market sentiment
    const sentiment = await this.analyzeSentiment(
      `Current market conditions for ${symbol}`,
    );

    // Adjust investment based on sentiment
    let adjustedInvestment = investment;
    if (sentiment) {
      const sentimentScore = sentiment[0]?.score || 0.5;
      adjustedInvestment *=
        sentimentScore > 0.6 ? 1.2 : sentimentScore < 0.4 ? 0.8 : 1;
    }

    return {
      action: "BUY",
      amount: adjustedInvestment,
      symbol,
      interval,
      sentiment: sentiment?.[0],
    };
  }

  async gridBot(config: GridBotConfig) {
    const {
      symbol,
      investment,
      gridLevels = 10,
      upperPrice,
      lowerPrice,
    } = config;

    if (!upperPrice || !lowerPrice) {
      throw new Error("Grid bot requires upper and lower price bounds");
    }

    const gridSize = (upperPrice - lowerPrice) / gridLevels;
    const investmentPerGrid = investment / gridLevels;

    // Get price prediction
    const prediction = await this.predictPrice([lowerPrice, upperPrice]);

    return {
      action: "GRID_SETUP",
      gridLevels,
      investmentPerGrid,
      gridSize,
      levels: Array.from({ length: gridLevels }, (_, i) => ({
        price: lowerPrice + gridSize * i,
        investment: investmentPerGrid,
      })),
      prediction,
    };
  }

  async rebalanceBot(config: RebalanceBotConfig) {
    const { symbol, targetAllocation } = config;

    if (!targetAllocation) {
      throw new Error("Rebalance bot requires target allocations");
    }

    // Analyze market conditions for each asset
    const marketAnalysis = await Promise.all(
      Object.keys(targetAllocation).map(async (asset) => ({
        asset,
        sentiment: await this.analyzeSentiment(`Market outlook for ${asset}`),
      })),
    );

    return {
      action: "REBALANCE",
      targetAllocation,
      marketAnalysis,
      recommendations: marketAnalysis.map((analysis) => ({
        asset: analysis.asset,
        action: analysis.sentiment?.[0]?.score > 0.5 ? "BUY" : "SELL",
        confidence: analysis.sentiment?.[0]?.score || 0.5,
      })),
    };
  }
}
