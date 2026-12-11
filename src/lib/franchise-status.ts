import type { StatusVariant } from "@/lib/status-variants";
import type {
  FranchiseInvestmentCapacity,
  FranchisePropertyStatus,
  FranchiseStartTimeline,
  FranchiseStatus,
} from "@/types/franchise";

export const franchiseStatusLabels: Record<FranchiseStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  IN_DISCUSSION: "In discussion",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  ON_HOLD: "On hold",
};

export const franchiseStatusVariants: Record<FranchiseStatus, StatusVariant> =
  {
    NEW: "warning",
    CONTACTED: "brand",
    IN_DISCUSSION: "brand",
    APPROVED: "success",
    REJECTED: "danger",
    ON_HOLD: "neutral",
  };

export const franchisePropertyLabels: Record<FranchisePropertyStatus, string> =
  {
    OWNED: "Owned",
    LEASED: "Leased",
    LOOKING: "Looking for a property",
  };

export const franchiseInvestmentLabels: Record<
  FranchiseInvestmentCapacity,
  string
> = {
  BELOW_25_LAKHS: "Below ₹25 lakhs",
  LAKHS_25_TO_50: "₹25–50 lakhs",
  LAKHS_50_TO_1_CRORE: "₹50 lakhs–1 crore",
  ABOVE_1_CRORE: "Above ₹1 crore",
};

export const franchiseTimelineLabels: Record<FranchiseStartTimeline, string> =
  {
    IMMEDIATELY: "Immediately",
    WITHIN_3_MONTHS: "Within 3 months",
    WITHIN_6_MONTHS: "Within 6 months",
    JUST_EXPLORING: "Just exploring",
  };
