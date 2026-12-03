/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as analytics from "../analytics.js";
import type * as cart from "../cart.js";
import type * as catalog from "../catalog.js";
import type * as checkout from "../checkout.js";
import type * as contact from "../contact.js";
import type * as desk from "../desk.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_staff from "../lib/staff.js";
import type * as lib_stock from "../lib/stock.js";
import type * as orders from "../orders.js";
import type * as products from "../products.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  analytics: typeof analytics;
  cart: typeof cart;
  catalog: typeof catalog;
  checkout: typeof checkout;
  contact: typeof contact;
  desk: typeof desk;
  "lib/auth": typeof lib_auth;
  "lib/staff": typeof lib_staff;
  "lib/stock": typeof lib_stock;
  orders: typeof orders;
  products: typeof products;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
