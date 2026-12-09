export type FranchiseStatus =
  | "NEW"
  | "CONTACTED"
  | "IN_DISCUSSION"
  | "APPROVED"
  | "REJECTED"
  | "ON_HOLD";

export type FranchisePropertyStatus = "OWNED" | "LEASED" | "LOOKING";

export type FranchiseInvestmentCapacity =
  | "BELOW_25_LAKHS"
  | "LAKHS_25_TO_50"
  | "LAKHS_50_TO_1_CRORE"
  | "ABOVE_1_CRORE";

export type FranchiseStartTimeline =
  | "IMMEDIATELY"
  | "WITHIN_3_MONTHS"
  | "WITHIN_6_MONTHS"
  | "JUST_EXPLORING";

export type FranchiseStaffSummary = {
  id: number;
  firstName: string | null;
  lastName: string | null;
  email: string;
};

export type FranchiseRemark = {
  id: number;
  remark: string;
  createdAt: string;
  createdByStaff: FranchiseStaffSummary;
};

export type FranchiseEnquiry = {
  id: number;
  fullName: string;
  mobileNumber: string;
  email: string;
  city: string;
  pinCode: string;
  propertyStatus: FranchisePropertyStatus;
  carpetArea: string | null;
  hasBusinessExperience: boolean;
  businessDetails: string | null;
  investmentCapacity: FranchiseInvestmentCapacity;
  startTimeline: FranchiseStartTimeline;
  consentToContact: boolean;
  status: FranchiseStatus;
  createdAt: string;
  updatedAt?: string;
  remarks?: FranchiseRemark[];
};

export type CreateFranchiseEnquiryPayload = {
  fullName: string;
  mobileNumber: string;
  email: string;
  city: string;
  pinCode: string;
  propertyStatus: FranchisePropertyStatus;
  carpetArea?: string;
  hasBusinessExperience: boolean;
  businessDetails?: string;
  investmentCapacity: FranchiseInvestmentCapacity;
  startTimeline: FranchiseStartTimeline;
  consentToContact: true;
};

export type UpdateFranchiseStatusPayload = {
  status: FranchiseStatus;
};

export type CreateFranchiseRemarkPayload = {
  remark: string;
};

export type ListFranchiseEnquiriesParams = {
  page?: number;
  limit?: number;
  status?: FranchiseStatus;
  q?: string;
};

export const FRANCHISE_FIELD_LIMITS = {
  fullName: 120,
  mobileNumber: 20,
  email: 255,
  city: 100,
  pinCode: 6,
  carpetArea: 100,
  businessDetails: 2000,
  remark: 2000,
  q: 100,
} as const;

/** 6-digit Indian PIN that cannot start with 0. */
export const INDIAN_PIN_PATTERN = /^[1-9]\d{5}$/;
