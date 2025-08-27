export interface Crypto {
  id: string;
  name: string;
  symbol: string;
  price: string;
  change: number;
  marketCap: string;
  volume: string;
  circulatingSupply: string;
  chart?: string;
}

export const cryptos: Crypto[] = [
  {
    id: "bitcoin",
    name: "Bitcoin",
    symbol: "BTC",
    price: "101,810.47",
    change: 26.36,
    marketCap: "1.2T",
    volume: "48.2B",
    circulatingSupply: "19.5M",
  },
  {
    id: "ethereum",
    name: "Ethereum",
    symbol: "ETH",
    price: "3,492.64",
    change: -0.75,
    marketCap: "419.2B",
    volume: "15.8B",
    circulatingSupply: "120.1M",
  },
  {
    id: "solana",
    name: "Solana",
    symbol: "SOL",
    price: "194.29",
    change: -0.07,
    marketCap: "84.7B",
    volume: "3.6B",
    circulatingSupply: "436.4M",
  },
  {
    id: "dogecoin",
    name: "Dogecoin",
    symbol: "DOGE",
    price: "0.33702",
    change: 41.02,
    marketCap: "48.1B",
    volume: "13.2B",
    circulatingSupply: "143.1B",
  },
  {
    id: "xrp",
    name: "XRP",
    symbol: "XRP",
    price: "2.3312",
    change: 21.57,
    marketCap: "127.6B",
    volume: "11.3B",
    circulatingSupply: "54.7B",
  },
];

export const getCryptoById = (id: string): Crypto | undefined => {
  return cryptos.find((crypto) => crypto.id === id);
};

export default cryptos;
