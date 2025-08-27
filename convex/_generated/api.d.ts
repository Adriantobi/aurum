/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as cron from "../cron.js";
import type * as cryptocurrency from "../cryptocurrency.js";
import type * as currency from "../currency.js";
import type * as portfolio from "../portfolio.js";
import type * as settings from "../settings.js";
import type * as supportchat from "../supportchat.js";
import type * as transactions from "../transactions.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  cron: typeof cron;
  cryptocurrency: typeof cryptocurrency;
  currency: typeof currency;
  portfolio: typeof portfolio;
  settings: typeof settings;
  supportchat: typeof supportchat;
  transactions: typeof transactions;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
