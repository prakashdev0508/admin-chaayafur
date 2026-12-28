import { PERMISSIONS, type Permission } from "@/lib/roles";
import { SUPER_ADMIN_SLUG } from "@/types/auth";

export type StaffHomeCandidate = {
  path: string;
  /** Required permission; omit for any authenticated staff */
  permission?: Permission;
  superAdminOnly?: boolean;
};

/**
 * Preferred landing routes in sidebar order.
 * First match the user can access becomes the post-login / fallback home.
 */
export const STAFF_HOME_CANDIDATES: StaffHomeCandidate[] = [
  { path: "/", permission: PERMISSIONS.VIEW_DASHBOARD },
  { path: "/reports/products", permission: PERMISSIONS.VIEW_REPORTS },
  { path: "/products", permission: PERMISSIONS.VIEW_PRODUCTS },
  { path: "/quotations", permission: PERMISSIONS.VIEW_QUOTATIONS },
  { path: "/tasks", permission: PERMISSIONS.VIEW_TASKS },
  { path: "/categories", permission: PERMISSIONS.VIEW_CATEGORIES },
  { path: "/website/home", permission: PERMISSIONS.VIEW_BANNERS },
  { path: "/content/instagram", permission: PERMISSIONS.VIEW_INSTAGRAM },
  { path: "/content/media", permission: PERMISSIONS.VIEW_MEDIA },
  {
    path: "/content/admin-reviews",
    permission: PERMISSIONS.VIEW_ADMIN_REVIEWS,
  },
  { path: "/orders", permission: PERMISSIONS.VIEW_ORDERS },
  { path: "/support-tickets", permission: PERMISSIONS.VIEW_ORDER_SUPPORT },
  {
    path: "/customization-requests",
    permission: PERMISSIONS.VIEW_CUSTOMIZATION_REQUESTS,
  },
  { path: "/payments", permission: PERMISSIONS.VIEW_PAYMENTS },
  { path: "/refunds", permission: PERMISSIONS.VIEW_PAYMENTS },
  { path: "/wallet-withdrawals", permission: PERMISSIONS.VIEW_WALLETS },
  { path: "/coupons", permission: PERMISSIONS.VIEW_COUPONS },
  { path: "/referrals", permission: PERMISSIONS.VIEW_REFERRALS },
  { path: "/customers", permission: PERMISSIONS.VIEW_CUSTOMERS },
  { path: "/carts", permission: PERMISSIONS.VIEW_CUSTOMERS },
  { path: "/reviews", permission: PERMISSIONS.VIEW_REVIEWS },
  { path: "/contact", permission: PERMISSIONS.VIEW_SETTINGS },
  { path: "/careers", permission: PERMISSIONS.VIEW_CAREERS },
  { path: "/franchise", permission: PERMISSIONS.VIEW_FRANCHISES },
  { path: "/audit-logs", permission: PERMISSIONS.VIEW_ORDERS },
  { path: "/staff", permission: PERMISSIONS.VIEW_STAFF },
  { path: "/roles", superAdminOnly: true },
  { path: "/settings", permission: PERMISSIONS.VIEW_SETTINGS },
  { path: "/account" },
];

const ROUTE_PERMISSIONS: Record<string, Permission | null> = {
  "/": PERMISSIONS.VIEW_DASHBOARD,
  "/reports": PERMISSIONS.VIEW_REPORTS,
  "/products": PERMISSIONS.VIEW_PRODUCTS,
  "/quotations": PERMISSIONS.VIEW_QUOTATIONS,
  "/tasks": PERMISSIONS.VIEW_TASKS,
  "/categories": PERMISSIONS.VIEW_CATEGORIES,
  "/website": PERMISSIONS.VIEW_BANNERS,
  "/website/home": PERMISSIONS.VIEW_BANNERS,
  "/content": PERMISSIONS.VIEW_INSTAGRAM,
  "/content/instagram": PERMISSIONS.VIEW_INSTAGRAM,
  "/content/media": PERMISSIONS.VIEW_MEDIA,
  "/content/admin-reviews": PERMISSIONS.VIEW_ADMIN_REVIEWS,
  "/orders": PERMISSIONS.VIEW_ORDERS,
  "/support-tickets": PERMISSIONS.VIEW_ORDER_SUPPORT,
  "/customization-requests": PERMISSIONS.VIEW_CUSTOMIZATION_REQUESTS,
  "/payments": PERMISSIONS.VIEW_PAYMENTS,
  "/refunds": PERMISSIONS.VIEW_PAYMENTS,
  "/wallet-withdrawals": PERMISSIONS.VIEW_WALLETS,
  "/coupons": PERMISSIONS.VIEW_COUPONS,
  "/referrals": PERMISSIONS.VIEW_REFERRALS,
  "/customers": PERMISSIONS.VIEW_CUSTOMERS,
  "/carts": PERMISSIONS.VIEW_CUSTOMERS,
  "/reviews": PERMISSIONS.VIEW_REVIEWS,
  "/contact": PERMISSIONS.VIEW_SETTINGS,
  "/careers": PERMISSIONS.VIEW_CAREERS,
  "/careers/new": PERMISSIONS.CREATE_CAREERS,
  "/franchise": PERMISSIONS.VIEW_FRANCHISES,
  "/audit-logs": PERMISSIONS.VIEW_ORDERS,
  "/staff": PERMISSIONS.VIEW_STAFF,
  "/roles": null,
  "/settings": PERMISSIONS.VIEW_SETTINGS,
  "/account": null,
};

function hasPerm(
  permissions: string[] | null | undefined,
  permission: string,
) {
  if (!permissions) return false;
  return (
    permissions.includes(PERMISSIONS.ALL) || permissions.includes(permission)
  );
}

export function getDefaultStaffHomePath(
  permissions: string[] | null | undefined,
  roleSlug?: string | null,
): string {
  const isSuperAdmin = roleSlug === SUPER_ADMIN_SLUG;

  for (const candidate of STAFF_HOME_CANDIDATES) {
    if (candidate.superAdminOnly) {
      if (isSuperAdmin || hasPerm(permissions, PERMISSIONS.ALL)) {
        return candidate.path;
      }
      continue;
    }
    if (!candidate.permission) return candidate.path;
    if (hasPerm(permissions, candidate.permission)) return candidate.path;
  }

  return "/account";
}

function canAccessPath(
  path: string,
  permissions: string[] | null | undefined,
  roleSlug?: string | null,
) {
  const normalized = path.split("?")[0] || "/";
  const base = normalized.split("/").slice(0, 2).join("/") || "/";

  if (normalized === "/roles" || base === "/roles") {
    return (
      roleSlug === SUPER_ADMIN_SLUG || hasPerm(permissions, PERMISSIONS.ALL)
    );
  }

  // Refunds inbox: view-payments OR view-orders
  if (normalized === "/refunds" || base === "/refunds") {
    return (
      hasPerm(permissions, PERMISSIONS.VIEW_PAYMENTS) ||
      hasPerm(permissions, PERMISSIONS.VIEW_ORDERS)
    );
  }

  const required =
    ROUTE_PERMISSIONS[normalized] !== undefined
      ? ROUTE_PERMISSIONS[normalized]
      : ROUTE_PERMISSIONS[base];

  if (required === null || required === undefined) {
    return true;
  }

  return hasPerm(permissions, required);
}

/** If `from` is missing, `/`, or inaccessible, use the first allowed home. */
export function resolvePostLoginPath(
  from: string | null | undefined,
  permissions: string[] | null | undefined,
  roleSlug?: string | null,
): string {
  const fallback = getDefaultStaffHomePath(permissions, roleSlug);
  if (!from || from === "/login") return fallback;
  if (!canAccessPath(from, permissions, roleSlug)) return fallback;
  return from;
}
