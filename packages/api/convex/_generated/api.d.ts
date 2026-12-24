/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as http from "../http.js";
import type * as identity_authIdentity from "../identity/authIdentity.js";
import type * as identity_signInCode from "../identity/signInCode.js";
import type * as identity_tables from "../identity/tables.js";
import type * as identity_testIdentity from "../identity/testIdentity.js";
import type * as identity_testIdentityModel from "../identity/testIdentityModel.js";
import type * as identity_testIdentityRoutes from "../identity/testIdentityRoutes.js";
import type * as identity_user from "../identity/user.js";
import type * as identity_userModel from "../identity/userModel.js";
import type * as lib_functions from "../lib/functions.js";
import type * as lib_rateLimit from "../lib/rateLimit.js";
import type * as lib_refuse from "../lib/refuse.js";
import type * as mail_send from "../mail/send.js";
import type * as organization_membership from "../organization/membership.js";
import type * as organization_membershipModel from "../organization/membershipModel.js";
import type * as organization_organizationModel from "../organization/organizationModel.js";
import type * as organization_tables from "../organization/tables.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  http: typeof http;
  "identity/authIdentity": typeof identity_authIdentity;
  "identity/signInCode": typeof identity_signInCode;
  "identity/tables": typeof identity_tables;
  "identity/testIdentity": typeof identity_testIdentity;
  "identity/testIdentityModel": typeof identity_testIdentityModel;
  "identity/testIdentityRoutes": typeof identity_testIdentityRoutes;
  "identity/user": typeof identity_user;
  "identity/userModel": typeof identity_userModel;
  "lib/functions": typeof lib_functions;
  "lib/rateLimit": typeof lib_rateLimit;
  "lib/refuse": typeof lib_refuse;
  "mail/send": typeof mail_send;
  "organization/membership": typeof organization_membership;
  "organization/membershipModel": typeof organization_membershipModel;
  "organization/organizationModel": typeof organization_organizationModel;
  "organization/tables": typeof organization_tables;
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

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
