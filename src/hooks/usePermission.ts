import { useAuth } from "@/contexts/AuthContext";
import { PERMISSIONS, type Permission } from "@/lib/roles";
import {
  getDefaultStaffHomePath,
  resolvePostLoginPath,
} from "@/lib/staff-home";

/** Route → required permission(s). Empty means any authenticated staff. */
const routePermissions: Record<string, Permission | Permission[] | []> = {
  "/": PERMISSIONS.VIEW_DASHBOARD,
  "/products": PERMISSIONS.VIEW_PRODUCTS,
  "/quotations": PERMISSIONS.VIEW_QUOTATIONS,
  "/quotations/new": PERMISSIONS.CREATE_QUOTATIONS,
  "/tasks": PERMISSIONS.VIEW_TASKS,
  "/products/new": PERMISSIONS.CREATE_PRODUCTS,
  "/categories": PERMISSIONS.VIEW_CATEGORIES,
  "/website": PERMISSIONS.VIEW_BANNERS,
  "/website/home": PERMISSIONS.VIEW_BANNERS,
  "/content": PERMISSIONS.VIEW_INSTAGRAM,
  "/content/instagram": PERMISSIONS.VIEW_INSTAGRAM,
  "/content/media": PERMISSIONS.VIEW_MEDIA,
  "/orders": PERMISSIONS.VIEW_ORDERS,
  "/support-tickets": PERMISSIONS.VIEW_ORDER_SUPPORT,
  "/customization-requests": PERMISSIONS.VIEW_CUSTOMIZATION_REQUESTS,
  "/payments": PERMISSIONS.VIEW_PAYMENTS,
  "/coupons": PERMISSIONS.VIEW_COUPONS,
  "/coupons/new": PERMISSIONS.CREATE_COUPONS,
  "/customers": PERMISSIONS.VIEW_CUSTOMERS,
  "/customers/new": PERMISSIONS.UPDATE_CUSTOMERS,
  "/reviews": PERMISSIONS.VIEW_REVIEWS,
  "/audit-logs": PERMISSIONS.VIEW_ORDERS,
  "/staff": PERMISSIONS.VIEW_STAFF,
  "/staff/new": PERMISSIONS.CREATE_STAFF,
  "/account": [],
  "/contact": PERMISSIONS.VIEW_SETTINGS,
  "/careers": PERMISSIONS.VIEW_CAREERS,
  "/careers/new": PERMISSIONS.CREATE_CAREERS,
  "/franchise": PERMISSIONS.VIEW_FRANCHISES,
  "/settings": PERMISSIONS.VIEW_SETTINGS,
};

export function usePermission() {
  const { user, myPermissions } = useAuth();

  const hasPermission = (permission: string) => {
    if (!user || !myPermissions) return false;
    const perms = myPermissions.permissions;
    if (perms.includes(PERMISSIONS.ALL)) return true;
    return perms.includes(permission);
  };

  const hasAnyPermission = (permissions: string[]) =>
    permissions.some((p) => hasPermission(p));

  const hasAllPermissions = (permissions: string[]) =>
    permissions.every((p) => hasPermission(p));

  const canAccessRoute = (path: string) => {
    const basePath = path.split("/").slice(0, 2).join("/") || "/";
    const exact = routePermissions[path];
    const base = routePermissions[basePath];

    const required = exact ?? base;
    if (!required || (Array.isArray(required) && required.length === 0)) {
      return true;
    }
    if (typeof required === "string") return hasPermission(required);
    return hasAnyPermission(required);
  };

  const defaultHomePath = getDefaultStaffHomePath(
    myPermissions?.permissions,
    myPermissions?.roleSlug ?? myPermissions?.role,
  );

  const resolveHomePath = (from?: string | null) =>
    resolvePostLoginPath(
      from,
      myPermissions?.permissions,
      myPermissions?.roleSlug ?? myPermissions?.role,
    );

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canAccessRoute,
    myPermissions,
    defaultHomePath,
    resolveHomePath,
  };
}
