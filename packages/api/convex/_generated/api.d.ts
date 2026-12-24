/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as analytics_overview from "../analytics/overview.js";
import type * as analytics_overviewModel from "../analytics/overviewModel.js";
import type * as analytics_sessionDigest from "../analytics/sessionDigest.js";
import type * as analytics_sessionDigestModel from "../analytics/sessionDigestModel.js";
import type * as analytics_sessionInsights from "../analytics/sessionInsights.js";
import type * as analytics_sessionInsightsModel from "../analytics/sessionInsightsModel.js";
import type * as analytics_tables from "../analytics/tables.js";
import type * as auth from "../auth.js";
import type * as catalog_legacyImport from "../catalog/legacyImport.js";
import type * as catalog_legacyImportModel from "../catalog/legacyImportModel.js";
import type * as catalog_setlist from "../catalog/setlist.js";
import type * as catalog_setlistModel from "../catalog/setlistModel.js";
import type * as catalog_song from "../catalog/song.js";
import type * as catalog_songModel from "../catalog/songModel.js";
import type * as catalog_syllableCheck from "../catalog/syllableCheck.js";
import type * as catalog_syllableCheckModel from "../catalog/syllableCheckModel.js";
import type * as catalog_tables from "../catalog/tables.js";
import type * as event_event from "../event/event.js";
import type * as event_eventModel from "../event/eventModel.js";
import type * as event_lineupSlot from "../event/lineupSlot.js";
import type * as event_lineupSlotModel from "../event/lineupSlotModel.js";
import type * as event_scheduleItem from "../event/scheduleItem.js";
import type * as event_scheduleItemModel from "../event/scheduleItemModel.js";
import type * as event_tables from "../event/tables.js";
import type * as http from "../http.js";
import type * as identity_authIdentity from "../identity/authIdentity.js";
import type * as identity_signInCode from "../identity/signInCode.js";
import type * as identity_tables from "../identity/tables.js";
import type * as identity_testIdentity from "../identity/testIdentity.js";
import type * as identity_testIdentityModel from "../identity/testIdentityModel.js";
import type * as identity_testIdentityRoutes from "../identity/testIdentityRoutes.js";
import type * as identity_user from "../identity/user.js";
import type * as identity_userModel from "../identity/userModel.js";
import type * as karaoke_board from "../karaoke/board.js";
import type * as karaoke_guest from "../karaoke/guest.js";
import type * as karaoke_guestModel from "../karaoke/guestModel.js";
import type * as karaoke_legacyImport from "../karaoke/legacyImport.js";
import type * as karaoke_legacyImportModel from "../karaoke/legacyImportModel.js";
import type * as karaoke_lipModel from "../karaoke/lipModel.js";
import type * as karaoke_session from "../karaoke/session.js";
import type * as karaoke_sessionModel from "../karaoke/sessionModel.js";
import type * as karaoke_tables from "../karaoke/tables.js";
import type * as lib_env from "../lib/env.js";
import type * as lib_functions from "../lib/functions.js";
import type * as lib_rateLimit from "../lib/rateLimit.js";
import type * as lib_refuse from "../lib/refuse.js";
import type * as lib_secret from "../lib/secret.js";
import type * as mail_html from "../mail/html.js";
import type * as mail_send from "../mail/send.js";
import type * as organization_membership from "../organization/membership.js";
import type * as organization_membershipInvitation from "../organization/membershipInvitation.js";
import type * as organization_membershipInvitationModel from "../organization/membershipInvitationModel.js";
import type * as organization_membershipModel from "../organization/membershipModel.js";
import type * as organization_organization from "../organization/organization.js";
import type * as organization_organizationModel from "../organization/organizationModel.js";
import type * as organization_slotDefinition from "../organization/slotDefinition.js";
import type * as organization_slotDefinitionModel from "../organization/slotDefinitionModel.js";
import type * as organization_tables from "../organization/tables.js";
import type * as site_contactMessage from "../site/contactMessage.js";
import type * as site_contactMessageModel from "../site/contactMessageModel.js";
import type * as site_logo from "../site/logo.js";
import type * as site_reference from "../site/reference.js";
import type * as site_referenceModel from "../site/referenceModel.js";
import type * as site_tables from "../site/tables.js";
import type * as stage_diagnostic from "../stage/diagnostic.js";
import type * as stage_diagnosticModel from "../stage/diagnosticModel.js";
import type * as stage_screen from "../stage/screen.js";
import type * as stage_stageKey from "../stage/stageKey.js";
import type * as stage_stageKeyModel from "../stage/stageKeyModel.js";
import type * as stage_tables from "../stage/tables.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "analytics/overview": typeof analytics_overview;
  "analytics/overviewModel": typeof analytics_overviewModel;
  "analytics/sessionDigest": typeof analytics_sessionDigest;
  "analytics/sessionDigestModel": typeof analytics_sessionDigestModel;
  "analytics/sessionInsights": typeof analytics_sessionInsights;
  "analytics/sessionInsightsModel": typeof analytics_sessionInsightsModel;
  "analytics/tables": typeof analytics_tables;
  auth: typeof auth;
  "catalog/legacyImport": typeof catalog_legacyImport;
  "catalog/legacyImportModel": typeof catalog_legacyImportModel;
  "catalog/setlist": typeof catalog_setlist;
  "catalog/setlistModel": typeof catalog_setlistModel;
  "catalog/song": typeof catalog_song;
  "catalog/songModel": typeof catalog_songModel;
  "catalog/syllableCheck": typeof catalog_syllableCheck;
  "catalog/syllableCheckModel": typeof catalog_syllableCheckModel;
  "catalog/tables": typeof catalog_tables;
  "event/event": typeof event_event;
  "event/eventModel": typeof event_eventModel;
  "event/lineupSlot": typeof event_lineupSlot;
  "event/lineupSlotModel": typeof event_lineupSlotModel;
  "event/scheduleItem": typeof event_scheduleItem;
  "event/scheduleItemModel": typeof event_scheduleItemModel;
  "event/tables": typeof event_tables;
  http: typeof http;
  "identity/authIdentity": typeof identity_authIdentity;
  "identity/signInCode": typeof identity_signInCode;
  "identity/tables": typeof identity_tables;
  "identity/testIdentity": typeof identity_testIdentity;
  "identity/testIdentityModel": typeof identity_testIdentityModel;
  "identity/testIdentityRoutes": typeof identity_testIdentityRoutes;
  "identity/user": typeof identity_user;
  "identity/userModel": typeof identity_userModel;
  "karaoke/board": typeof karaoke_board;
  "karaoke/guest": typeof karaoke_guest;
  "karaoke/guestModel": typeof karaoke_guestModel;
  "karaoke/legacyImport": typeof karaoke_legacyImport;
  "karaoke/legacyImportModel": typeof karaoke_legacyImportModel;
  "karaoke/lipModel": typeof karaoke_lipModel;
  "karaoke/session": typeof karaoke_session;
  "karaoke/sessionModel": typeof karaoke_sessionModel;
  "karaoke/tables": typeof karaoke_tables;
  "lib/env": typeof lib_env;
  "lib/functions": typeof lib_functions;
  "lib/rateLimit": typeof lib_rateLimit;
  "lib/refuse": typeof lib_refuse;
  "lib/secret": typeof lib_secret;
  "mail/html": typeof mail_html;
  "mail/send": typeof mail_send;
  "organization/membership": typeof organization_membership;
  "organization/membershipInvitation": typeof organization_membershipInvitation;
  "organization/membershipInvitationModel": typeof organization_membershipInvitationModel;
  "organization/membershipModel": typeof organization_membershipModel;
  "organization/organization": typeof organization_organization;
  "organization/organizationModel": typeof organization_organizationModel;
  "organization/slotDefinition": typeof organization_slotDefinition;
  "organization/slotDefinitionModel": typeof organization_slotDefinitionModel;
  "organization/tables": typeof organization_tables;
  "site/contactMessage": typeof site_contactMessage;
  "site/contactMessageModel": typeof site_contactMessageModel;
  "site/logo": typeof site_logo;
  "site/reference": typeof site_reference;
  "site/referenceModel": typeof site_referenceModel;
  "site/tables": typeof site_tables;
  "stage/diagnostic": typeof stage_diagnostic;
  "stage/diagnosticModel": typeof stage_diagnosticModel;
  "stage/screen": typeof stage_screen;
  "stage/stageKey": typeof stage_stageKey;
  "stage/stageKeyModel": typeof stage_stageKeyModel;
  "stage/tables": typeof stage_tables;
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
