import type { ReactNode } from "react";
import {
  franchiseInvestmentLabels,
  franchisePropertyLabels,
  franchiseStatusLabels,
  franchiseTimelineLabels,
} from "@/lib/franchise-status";
import {
  getOrderStatusLabel,
  isRefundOrderStatus,
  orderStatusLabels,
  STAFF_SELECTABLE_ORDER_STATUSES,
} from "@/lib/order-status";
import type {
  FranchiseInvestmentCapacity,
  FranchisePropertyStatus,
  FranchiseStartTimeline,
  FranchiseStatus,
} from "@/types/franchise";
import type { OrderStatus } from "@/types/order";

const UNPAID_MANUAL_STATUSES: OrderStatus[] = ["PENDING", "CANCELLED"];

export type SelectOption = {
  label: ReactNode;
  value: string;
};

export const ADDRESS_TYPE_ITEMS: SelectOption[] = [
  { value: "SHIPPING", label: "Shipping" },
  { value: "BILLING", label: "Billing" },
];

export const COUPON_TYPE_ITEMS: SelectOption[] = [
  { value: "FLAT_CART", label: "Flat amount (₹)" },
  { value: "PERCENTAGE_CART", label: "Percentage (%)" },
];

export const COUPON_VISIBILITY_ITEMS: SelectOption[] = [
  { value: "PUBLIC", label: "Public" },
  { value: "PRIVATE", label: "Private" },
];

export const ACTIVE_FILTER_ITEMS: SelectOption[] = [
  { value: "all", label: "All" },
  { value: "true", label: "Active" },
  { value: "false", label: "Inactive" },
];

export const ORDER_STATUS_FILTER_ITEMS: SelectOption[] = [
  { value: "all", label: "All statuses" },
  ...STAFF_SELECTABLE_ORDER_STATUSES.map((value) => ({
    value,
    label: orderStatusLabels[value],
  })),
  { value: "PAYMENT_FAILED", label: orderStatusLabels.PAYMENT_FAILED },
];

export const ORDER_TYPE_FILTER_ITEMS: SelectOption[] = [
  { value: "all", label: "All order types" },
  { value: "CHECKOUT", label: "Checkout" },
  { value: "MANUAL", label: "Manual" },
];

export const REFUND_STATUS_FILTER_ITEMS: SelectOption[] = [
  { value: "all", label: "All refund statuses" },
  { value: "INITIATED", label: "Initiated" },
  { value: "PROCESSING", label: "Processing" },
  { value: "PROCESSED", label: "Processed" },
  { value: "FAILED", label: "Failed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export const REFERRAL_STATUS_FILTER_ITEMS: SelectOption[] = [
  { value: "all", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "CREDITED", label: "Credited" },
  { value: "CANCELLED", label: "Cancelled" },
];

export const WALLET_WITHDRAWAL_STATUS_FILTER_ITEMS: SelectOption[] = [
  { value: "all", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "PROCESSING", label: "Processing" },
  { value: "SUCCESS", label: "Success" },
  { value: "FAILED", label: "Failed" },
  { value: "REJECTED", label: "Rejected" },
];

export const CAREER_STATUS_FILTER_ITEMS: SelectOption[] = [
  { value: "all", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "SHORTLISTED", label: "Shortlisted" },
  { value: "REJECTED", label: "Rejected" },
  { value: "HIRED", label: "Hired" },
];

export const CAREER_STATUS_ITEMS: SelectOption[] = [
  { value: "PENDING", label: "Pending" },
  { value: "SHORTLISTED", label: "Shortlisted" },
  { value: "REJECTED", label: "Rejected" },
  { value: "HIRED", label: "Hired" },
];

function toSelectItems<T extends string>(
  labels: Record<T, string>,
): SelectOption[] {
  return (Object.entries(labels) as [T, string][]).map(([value, label]) => ({
    value,
    label,
  }));
}

export const FRANCHISE_STATUS_ITEMS: SelectOption[] = toSelectItems<FranchiseStatus>(
  franchiseStatusLabels,
);

export const FRANCHISE_STATUS_FILTER_ITEMS: SelectOption[] = [
  { value: "all", label: "All statuses" },
  ...FRANCHISE_STATUS_ITEMS,
];

export const FRANCHISE_PROPERTY_ITEMS: SelectOption[] =
  toSelectItems<FranchisePropertyStatus>(franchisePropertyLabels);

export const FRANCHISE_INVESTMENT_ITEMS: SelectOption[] =
  toSelectItems<FranchiseInvestmentCapacity>(franchiseInvestmentLabels);

export const FRANCHISE_TIMELINE_ITEMS: SelectOption[] =
  toSelectItems<FranchiseStartTimeline>(franchiseTimelineLabels);

export const PAYMENT_STATUS_FILTER_ITEMS: SelectOption[] = [
  { value: "all", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "PARTIALLY_PAID", label: "Partially paid" },
  { value: "COMPLETED", label: "Completed" },
  { value: "FAILED", label: "Failed" },
  { value: "REFUNDED", label: "Refunded" },
];

export const AUDIT_ENTITY_TYPE_ITEMS: SelectOption[] = [
  { value: "all", label: "All types" },
  { value: "CUSTOMER", label: "Customer" },
  { value: "ADDRESS", label: "Address" },
  { value: "ORDER", label: "Order" },
  { value: "ORDER_ITEM", label: "Order item" },
  { value: "PAYMENT", label: "Payment" },
  { value: "CART_ITEM", label: "Cart item" },
];

export const PRODUCT_VISIBILITY_FILTER_ITEMS: SelectOption[] = [
  { value: "all", label: "All products" },
  { value: "active", label: "Active only" },
  { value: "inactive", label: "Inactive only" },
];

export const PRODUCT_STOCK_FILTER_ITEMS: SelectOption[] = [
  { value: "all", label: "All stock levels" },
  { value: "in_stock", label: "In stock" },
  { value: "low_stock", label: "Low stock" },
  { value: "out_of_stock", label: "Out of stock" },
];

export const PRODUCT_SORT_BY_ITEMS: SelectOption[] = [
  { value: "createdAt", label: "Date created" },
  { value: "name", label: "Name" },
  { value: "price", label: "Price" },
];

export const PRODUCT_TAG_FILTER_ITEMS: SelectOption[] = [
  { value: "all", label: "All tags" },
  { value: "isFeaturedProduct", label: "Featured" },
  { value: "isBestSeller", label: "Best seller" },
  { value: "isMostPopular", label: "Most popular" },
  { value: "isNewArrival", label: "New arrival" },
  { value: "isRecommended", label: "Recommended" },
];

export const SORT_ORDER_ITEMS: SelectOption[] = [
  { value: "desc", label: "Descending" },
  { value: "asc", label: "Ascending" },
];

/**
 * Staff-selectable fulfillment statuses for Update order.
 * Legacy refund-driven order statuses are not choosable, but if an order
 * still has one, it is included as the current value so the control stays enabled.
 * Unpaid MANUAL orders can only stay PENDING or be CANCELLED.
 */
export function toOrderStatusSelectItems(
  currentStatus: OrderStatus,
  options?: { unpaidManual?: boolean },
): SelectOption[] {
  const selectable = options?.unpaidManual
    ? UNPAID_MANUAL_STATUSES
    : STAFF_SELECTABLE_ORDER_STATUSES;

  const items = selectable.map((status) => ({
    value: status,
    label:
      status === currentStatus
        ? `${getOrderStatusLabel(status)} (current)`
        : getOrderStatusLabel(status),
  }));

  if (
    isRefundOrderStatus(currentStatus) ||
    currentStatus === "PAYMENT_FAILED" ||
    !selectable.includes(currentStatus)
  ) {
    items.unshift({
      value: currentStatus,
      label: `${getOrderStatusLabel(currentStatus)} (current)`,
    });
  }

  return items;
}
