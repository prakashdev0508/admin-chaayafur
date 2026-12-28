export const queryKeys = {
  adminSearch: (params: Record<string, unknown>) =>
    ["admin", "search", params] as const,
  orders: {
    all: ["orders"] as const,
    list: (params: Record<string, unknown>) => ["orders", "list", params] as const,
    detail: (id: number) => ["orders", "detail", id] as const,
    tracking: (id: number) => ["orders", "tracking", id] as const,
    auditLogs: (id: number, params?: Record<string, unknown>) =>
      ["orders", "audit-logs", id, params] as const,
    invoice: (id: number) => ["orders", "invoice", id] as const,
    refund: (id: number) => ["orders", "refund", id] as const,
  },
  refunds: {
    all: ["refunds"] as const,
    list: (params: Record<string, unknown>) =>
      ["refunds", "list", params] as const,
    detail: (id: number) => ["refunds", "detail", id] as const,
  },
  payments: {
    all: ["payments"] as const,
    list: (params: Record<string, unknown>) =>
      ["payments", "list", params] as const,
    detail: (id: number) => ["payments", "detail", id] as const,
  },
  coupons: {
    all: ["coupons"] as const,
    list: (params: Record<string, unknown>) =>
      ["coupons", "list", params] as const,
    detail: (id: number, params?: Record<string, unknown>) =>
      ["coupons", "detail", id, params] as const,
  },
  quotations: {
    all: ["quotations"] as const,
    list: (params: Record<string, unknown>) =>
      ["quotations", "list", params] as const,
    detail: (id: number) => ["quotations", "detail", id] as const,
  },
  tasks: {
    all: ["tasks"] as const,
    list: (params: Record<string, unknown>) =>
      ["tasks", "list", params] as const,
    summary: ["tasks", "summary"] as const,
    assignees: ["tasks", "assignees"] as const,
    detail: (id: number) => ["tasks", "detail", id] as const,
  },
  carts: {
    all: ["carts"] as const,
    list: (params: Record<string, unknown>) =>
      ["carts", "list", params] as const,
    detail: (id: number) => ["carts", "detail", id] as const,
  },
  customers: {
    all: ["customers"] as const,
    list: (params: Record<string, unknown>) =>
      ["customers", "list", params] as const,
    detail: (id: number) => ["customers", "detail", id] as const,
    orders: (id: number, params?: Record<string, unknown>) =>
      ["customers", "orders", id, params] as const,
    auditLogs: (id: number, params?: Record<string, unknown>) =>
      ["customers", "audit-logs", id, params] as const,
    followUps: (id: number) => ["customers", "follow-ups", id] as const,
    dayFollowUps: (date?: string) =>
      ["customers", "day-follow-ups", date ?? "today"] as const,
  },
  auditLogs: {
    list: (params: Record<string, unknown>) =>
      ["audit-logs", "list", params] as const,
  },
  products: {
    list: (params: Record<string, unknown>) =>
      ["products", "list", params] as const,
  },
  uploadJobs: {
    all: ["upload-jobs"] as const,
    list: (params: Record<string, unknown>) =>
      ["upload-jobs", "list", params] as const,
    detail: (id: number) => ["upload-jobs", "detail", id] as const,
  },
  stagedProductImages: {
    all: ["staged-product-images"] as const,
    list: (params: Record<string, unknown>) =>
      ["staged-product-images", "list", params] as const,
  },
  categories: {
    all: ["categories"] as const,
    tree: ["categories", "tree"] as const,
    adminTree: ["categories", "admin-tree"] as const,
    list: ["categories", "list"] as const,
    detail: (id: number) => ["categories", "detail", id] as const,
    subCategories: (params: Record<string, unknown>) =>
      ["sub-categories", "list", params] as const,
    subCategoryDetail: (id: number) => ["sub-categories", "detail", id] as const,
  },
  dashboard: (params: Record<string, unknown>) =>
    ["dashboard", params] as const,
  reports: {
    products: (params: Record<string, unknown>) =>
      ["reports", "products", params] as const,
    sales: (params: Record<string, unknown>) =>
      ["reports", "sales", params] as const,
    orders: (params: Record<string, unknown>) =>
      ["reports", "orders", params] as const,
    inventory: (params: Record<string, unknown>) =>
      ["reports", "inventory", params] as const,
    customers: (params: Record<string, unknown>) =>
      ["reports", "customers", params] as const,
    payments: (params: Record<string, unknown>) =>
      ["reports", "payments", params] as const,
  },
  staff: {
    all: ["staff"] as const,
    list: (params: Record<string, unknown>) => ["staff", "list", params] as const,
    detail: (id: number) => ["staff", "detail", id] as const,
    me: ["staff", "me"] as const,
  },
  roles: {
    all: ["roles"] as const,
    list: ["roles", "list"] as const,
    detail: (id: number) => ["roles", "detail", id] as const,
    permissions: ["roles", "permissions-catalog"] as const,
  },
  supportTickets: {
    all: ["support-tickets"] as const,
    list: (params: Record<string, unknown>) =>
      ["support-tickets", "list", params] as const,
    detail: (id: number) => ["support-tickets", "detail", id] as const,
  },
  admin: {
    banners: {
      all: ["admin", "banners"] as const,
      list: (params: Record<string, unknown>) =>
        ["admin", "banners", "list", params] as const,
      detail: (id: number) => ["admin", "banners", "detail", id] as const,
    },
    media: {
      all: ["admin", "media"] as const,
      vendors: {
        all: ["admin", "media", "vendors"] as const,
        list: (params: Record<string, unknown>) =>
          ["admin", "media", "vendors", "list", params] as const,
        detail: (id: number) =>
          ["admin", "media", "vendors", "detail", id] as const,
      },
      items: {
        all: ["admin", "media", "items"] as const,
        list: (params: Record<string, unknown>) =>
          ["admin", "media", "items", "list", params] as const,
        detail: (id: number) => ["admin", "media", "items", "detail", id] as const,
      },
    },
    reviews: {
      all: ["admin", "reviews"] as const,
      list: (params: Record<string, unknown>) =>
        ["admin", "reviews", "list", params] as const,
      detail: (id: number) => ["admin", "reviews", "detail", id] as const,
    },
    instagram: {
      all: ["admin", "instagram"] as const,
      media: ["admin", "instagram", "media"] as const,
      selections: ["admin", "instagram", "selections"] as const,
      insights: (mediaId: string) =>
        ["admin", "instagram", "insights", mediaId] as const,
    },
    siteSettings: ["admin", "site-settings"] as const,
    shippingPincodes: {
      all: ["admin", "shipping-pincodes"] as const,
      list: (params: Record<string, unknown>) =>
        ["admin", "shipping-pincodes", "list", params] as const,
    },
  },
  shop: {
    siteSettings: ["shop", "site-settings"] as const,
    shippingQuote: (params: {
      pincode: string;
      subtotal: number;
      deliveryFloor?: number;
      liftAccessAvailable?: boolean;
    }) => ["shop", "shipping-quote", params] as const,
    home: ["shop", "home"] as const,
    instagram: ["shop", "instagram"] as const,
    search: (params: Record<string, unknown>) =>
      ["shop", "search", params] as const,
    products: {
      list: (params: Record<string, unknown>) =>
        ["shop", "products", "list", params] as const,
      detail: (id: number) => ["shop", "products", "detail", id] as const,
    },
    categories: {
      tree: ["shop", "categories", "tree"] as const,
    },
    orders: {
      list: (params: Record<string, unknown>) =>
        ["shop", "orders", "list", params] as const,
      detail: (id: number) => ["shop", "orders", "detail", id] as const,
      tracking: (id: number) => ["shop", "orders", "tracking", id] as const,
      invoice: (id: number) => ["shop", "orders", "invoice", id] as const,
    },
    cart: ["shop", "cart"] as const,
    addresses: {
      all: ["shop", "addresses"] as const,
    },
    coupons: {
      public: ["shop", "coupons", "public"] as const,
    },
    supportTickets: {
      byOrder: (orderId: number) =>
        ["shop", "support-tickets", "order", orderId] as const,
      detail: (id: number) => ["shop", "support-tickets", "detail", id] as const,
    },
    customizationRequests: {
      list: (params: Record<string, unknown>) =>
        ["shop", "customization-requests", "list", params] as const,
      detail: (id: number) =>
        ["shop", "customization-requests", "detail", id] as const,
    },
    reviews: {
      mine: ["shop", "reviews", "mine"] as const,
      product: (productId: number, params?: Record<string, unknown>) =>
        ["shop", "reviews", "product", productId, params] as const,
    },
    referral: ["shop", "referral"] as const,
    referrals: {
      all: ["shop", "referrals"] as const,
      list: (params: Record<string, unknown>) =>
        ["shop", "referrals", "list", params] as const,
    },
    wallet: ["shop", "wallet"] as const,
    walletTransactions: {
      all: ["shop", "wallet-transactions"] as const,
      list: (params: Record<string, unknown>) =>
        ["shop", "wallet-transactions", "list", params] as const,
    },
    walletWithdrawals: {
      all: ["shop", "wallet-withdrawals"] as const,
      list: (params: Record<string, unknown>) =>
        ["shop", "wallet-withdrawals", "list", params] as const,
      detail: (id: number) =>
        ["shop", "wallet-withdrawals", "detail", id] as const,
    },
    payoutMethods: ["shop", "payout-methods"] as const,
  },
  reviews: {
    all: ["reviews"] as const,
    list: (params: Record<string, unknown>) =>
      ["reviews", "list", params] as const,
  },
  contactInquiries: {
    all: ["contact-inquiries"] as const,
    list: (params: Record<string, unknown>) =>
      ["contact-inquiries", "list", params] as const,
    detail: (id: number) => ["contact-inquiries", "detail", id] as const,
  },
  franchises: {
    all: ["franchises"] as const,
    list: (params: Record<string, unknown>) =>
      ["franchises", "list", params] as const,
    detail: (id: number) => ["franchises", "detail", id] as const,
  },
  careers: {
    all: ["careers"] as const,
    list: (params: Record<string, unknown>) =>
      ["careers", "list", params] as const,
    detail: (id: number) => ["careers", "detail", id] as const,
    jobs: {
      all: ["careers", "jobs"] as const,
      list: (params: Record<string, unknown>) =>
        ["careers", "jobs", "list", params] as const,
      detail: (id: number) => ["careers", "jobs", "detail", id] as const,
      publicList: (params: Record<string, unknown>) =>
        ["careers", "jobs", "public", params] as const,
    },
  },
  customizationRequests: {
    all: ["customization-requests"] as const,
    list: (params: Record<string, unknown>) =>
      ["customization-requests", "list", params] as const,
    detail: (id: number) => ["customization-requests", "detail", id] as const,
  },
  referrals: {
    all: ["referrals"] as const,
    list: (params: Record<string, unknown>) =>
      ["referrals", "list", params] as const,
  },
  wallets: {
    detail: (customerId: number) => ["wallets", "detail", customerId] as const,
    transactions: (customerId: number, params: Record<string, unknown>) =>
      ["wallets", "transactions", customerId, params] as const,
  },
  walletWithdrawals: {
    all: ["wallet-withdrawals"] as const,
    list: (params: Record<string, unknown>) =>
      ["wallet-withdrawals", "list", params] as const,
    detail: (id: number) => ["wallet-withdrawals", "detail", id] as const,
  },
};
