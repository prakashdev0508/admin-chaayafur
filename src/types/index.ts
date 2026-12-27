export type {
  ProductImage,
  Product,
  ProductListItem,
  ProductFormValues,
  CreateProductPayload,
  UpdateProductPayload,
  ListProductsParams,
} from "@/types/product";

export type {
  Category,
  CategoryImageInput,
  SubCategory,
  CategoryTreeItem,
  SubCategoryTreeItem,
  CreateCategoryPayload,
  UpdateCategoryPayload,
  CreateSubCategoryPayload,
  UpdateSubCategoryPayload,
  ListCategoriesParams,
  ListSubCategoriesParams,
} from "@/types/category";

export type { PaginatedResponse, PaginationMeta } from "@/types/api";

export type {
  OrderStatus,
  OrderItem,
  OrderPayment,
  OrderCoupon,
  OrderListItem,
  Order,
  TrackingStep,
  OrderTracking,
  ListOrdersParams,
  UpdateOrderPayload,
} from "@/types/order";

export type {
  PaymentStatus,
  Payment,
  ListPaymentsParams,
} from "@/types/payment";

export type {
  CouponType,
  CouponVisibility,
  Coupon,
  CouponFormValues,
  CreateCouponPayload,
  UpdateCouponPayload,
  ListCouponsParams,
  CouponRedemption,
  CouponDetail,
  GetCouponParams,
} from "@/types/coupon";

export type {
  CustomerOrderSummary,
  Customer,
  CustomerListItem,
  ListCustomersParams,
  CreateCustomerPayload,
  UpdateCustomerPayload,
  ListCustomerOrdersParams,
} from "@/types/customer";

export type {
  CustomerAddress,
  CreateAddressPayload,
  UpdateAddressPayload,
  AddressType,
} from "@/types/address";

export type {
  AuditEntityType,
  AuditLogStaff,
  AuditLog,
  ListAuditLogsParams,
} from "@/types/audit-log";

export type {
  InvoiceType,
  InvoiceGenerateType,
  InvoiceLineItem,
  Invoice,
  OrderInvoices,
  GenerateInvoicePayload,
  InvoiceEmailResult,
} from "@/types/invoice";

export type {
  SocialLinks,
  AdminSiteSettings,
  PublicSiteSettings,
  UpdateSiteSettingsPayload,
} from "@/types/site-settings";

export type {
  CareerApplicationStatus,
  CareerApplication,
  JobPosting,
  JobPostingSummary,
  ListCareerApplicationsParams,
  ListJobPostingsParams,
  CreateJobPostingPayload,
  UpdateJobPostingPayload,
  UpdateCareerApplicationPayload,
} from "@/types/career";

export type {
  ShippingPincode,
  ListPincodesParams,
  UpsertPincodesPayload,
  ShippingQuoteParams,
  ShippingQuote,
} from "@/types/shipping";

export type {
  RefundStatus,
  RefundSource,
  RefundEventType,
  RefundEventActorType,
  RefundEvent,
  OrderRefund,
  OrderRefundsResponse,
  RefundOrderSummary,
  RefundListItem,
  ListRefundsParams,
  RefundDetail,
  InitiateRefundPayload,
} from "@/types/refund";

export type {
  ReviewKind,
  ProductReview,
  OrderReview,
  PublicProductReview,
  PublicProductReviewsResponse,
  MyReviewsResponse,
  CreateProductReviewPayload,
  CreateOrderReviewPayload,
  ListReviewsParams,
} from "@/types/review";

export type {
  MediaVendor,
  MediaItem,
  MediaItemVendor,
  CreateMediaVendorPayload,
  UpdateMediaVendorPayload,
  CreateMediaItemPayload,
  UpdateMediaItemPayload,
  ListMediaVendorsParams,
  ListMediaItemsParams,
} from "@/types/media";

export type {
  AdminReview,
  AdminReviewImage,
  AdminReviewImageInput,
  CreateAdminReviewPayload,
  UpdateAdminReviewPayload,
  ListAdminReviewsParams,
} from "@/types/admin-review";

export type {
  TaskStatus,
  TaskPriority,
  TaskHistoryType,
  TaskReopenStatus,
  TaskStaff,
  TaskImage,
  TaskImageInput,
  TaskComment,
  TaskHistoryEntry,
  TaskListItem,
  Task,
  TaskSummary,
  TaskAssignee,
  ListTasksParams,
  CreateTaskPayload,
  UpdateTaskPayload,
  UpdateTaskStatusPayload,
  ReopenTaskPayload,
  CreateTaskCommentPayload,
} from "@/types/task";

export type RecentOrderRow = {
  id: string;
  orderNumber: string;
  customer: string;
  item: string;
  amount: number;
  status: import("@/types/order").OrderStatus;
};
