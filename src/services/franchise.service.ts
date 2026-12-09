import { buildQueryString } from "@/lib/build-query";
import { apiRequest } from "@/lib/api";
import type { PaginatedResponse } from "@/types/api";
import type {
  CreateFranchiseEnquiryPayload,
  CreateFranchiseRemarkPayload,
  FranchiseEnquiry,
  ListFranchiseEnquiriesParams,
  UpdateFranchiseStatusPayload,
} from "@/types/franchise";

export function submitFranchiseEnquiry(payload: CreateFranchiseEnquiryPayload) {
  return apiRequest<FranchiseEnquiry>(
    "/franchise",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    false,
  );
}

export function listFranchiseEnquiries(
  params: ListFranchiseEnquiriesParams = {},
) {
  return apiRequest<PaginatedResponse<FranchiseEnquiry>>(
    `/admin/franchise${buildQueryString(params)}`,
  );
}

export function getFranchiseEnquiry(id: number) {
  return apiRequest<FranchiseEnquiry>(`/admin/franchise/${id}`);
}

export function updateFranchiseEnquiryStatus(
  id: number,
  payload: UpdateFranchiseStatusPayload,
) {
  return apiRequest<FranchiseEnquiry>(`/admin/franchise/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function addFranchiseRemark(
  id: number,
  payload: CreateFranchiseRemarkPayload,
) {
  return apiRequest<FranchiseEnquiry>(`/admin/franchise/${id}/remarks`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
