import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Store } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api";
import { formatDate, formatPhone } from "@/lib/format";
import {
  franchiseInvestmentLabels,
  franchisePropertyLabels,
  franchiseStatusLabels,
  franchiseStatusVariants,
  franchiseTimelineLabels,
} from "@/lib/franchise-status";
import { queryKeys } from "@/lib/query-keys";
import { PERMISSIONS } from "@/lib/roles";
import { FRANCHISE_STATUS_ITEMS } from "@/lib/select-items";
import { usePermission } from "@/hooks/usePermission";
import { cn } from "@/lib/utils";
import {
  addFranchiseRemark,
  getFranchiseEnquiry,
  updateFranchiseEnquiryStatus,
} from "@/services/franchise.service";
import {
  FRANCHISE_FIELD_LIMITS,
  type FranchiseEnquiry,
  type FranchiseStaffSummary,
  type FranchiseStatus,
} from "@/types/franchise";

function staffLabel(staff: FranchiseStaffSummary) {
  const name = [staff.firstName, staff.lastName].filter(Boolean).join(" ");
  return name || staff.email;
}

function mergeEnquiry(
  current: FranchiseEnquiry | undefined,
  next: FranchiseEnquiry,
): FranchiseEnquiry {
  return {
    ...current,
    ...next,
    remarks: next.remarks ?? current?.remarks ?? [],
  };
}

export function FranchiseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const enquiryId = Number(id);
  const queryClient = useQueryClient();
  const { hasPermission } = usePermission();
  const canView = hasPermission(PERMISSIONS.VIEW_FRANCHISES);
  const canUpdate = hasPermission(PERMISSIONS.UPDATE_FRANCHISES);
  const [status, setStatus] = useState<FranchiseStatus>("NEW");
  const [remark, setRemark] = useState("");
  const loadedIdRef = useRef<number | null>(null);

  const enquiryQuery = useQuery({
    queryKey: queryKeys.franchises.detail(enquiryId),
    queryFn: () => getFranchiseEnquiry(enquiryId),
    enabled: canView && Number.isFinite(enquiryId),
  });

  useEffect(() => {
    const enquiry = enquiryQuery.data;
    if (!enquiry || loadedIdRef.current === enquiry.id) return;
    loadedIdRef.current = enquiry.id;
    setStatus(enquiry.status);
  }, [enquiryQuery.data]);

  const statusMutation = useMutation({
    mutationFn: () => updateFranchiseEnquiryStatus(enquiryId, { status }),
    onSuccess: (enquiry) => {
      toast.success(`Status updated to ${franchiseStatusLabels[enquiry.status]}`);
      setStatus(enquiry.status);
      queryClient.setQueryData<FranchiseEnquiry>(
        queryKeys.franchises.detail(enquiryId),
        (current) => mergeEnquiry(current, enquiry),
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.franchises.all,
      });
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError ? error.message : "Failed to update status",
      );
    },
  });

  const remarkMutation = useMutation({
    mutationFn: () => addFranchiseRemark(enquiryId, { remark: remark.trim() }),
    onSuccess: (enquiry) => {
      toast.success("Remark added");
      setRemark("");
      queryClient.setQueryData<FranchiseEnquiry>(
        queryKeys.franchises.detail(enquiryId),
        (current) => mergeEnquiry(current, enquiry),
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.franchises.all,
      });
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError ? error.message : "Failed to add remark",
      );
    },
  });

  if (!canView) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Franchise enquiry"
          description="Website franchise application."
        />
        <EmptyState
          icon={Store}
          title="Access restricted"
          description="You do not have permission to view franchise enquiries."
        />
      </div>
    );
  }

  if (enquiryQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (enquiryQuery.isError || !enquiryQuery.data) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Franchise enquiry"
          description="Website franchise application."
        />
        <EmptyState
          icon={Store}
          title="Enquiry not found"
          description={
            enquiryQuery.error instanceof Error
              ? enquiryQuery.error.message
              : "Could not load this enquiry."
          }
        />
        <Link
          to="/franchise"
          className={cn(buttonVariants({ variant: "outline" }), "w-fit")}
        >
          Back to inbox
        </Link>
      </div>
    );
  }

  const enquiry = enquiryQuery.data;
  const remarks = enquiry.remarks ?? [];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={enquiry.fullName}
        description={`${enquiry.city} · ${enquiry.pinCode}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge variant={franchiseStatusVariants[enquiry.status]}>
              {franchiseStatusLabels[enquiry.status]}
            </StatusBadge>
            <Link
              to="/franchise"
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              Back to inbox
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Applicant</CardTitle>
            <CardDescription>
              Received {formatDate(enquiry.createdAt)}. Answers cannot be edited.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">Name</p>
              <p className="mt-1 font-medium">{enquiry.fullName}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Mobile</p>
              <a
                href={`tel:${enquiry.mobileNumber}`}
                className="mt-1 inline-block hover:underline"
              >
                {formatPhone(enquiry.mobileNumber)}
              </a>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Email</p>
              <a
                href={`mailto:${enquiry.email}`}
                className="mt-1 inline-block hover:underline"
              >
                {enquiry.email}
              </a>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">City</p>
              <p className="mt-1">{enquiry.city}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">PIN code</p>
              <p className="mt-1 tabular-nums">{enquiry.pinCode}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Property</p>
              <p className="mt-1">
                {franchisePropertyLabels[enquiry.propertyStatus]}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Carpet area</p>
              <p className="mt-1">{enquiry.carpetArea || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                Business experience
              </p>
              <p className="mt-1">
                {enquiry.hasBusinessExperience
                  ? "Has business experience"
                  : "Fresher"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Investment</p>
              <p className="mt-1">
                {franchiseInvestmentLabels[enquiry.investmentCapacity]}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Start timeline</p>
              <p className="mt-1">
                {franchiseTimelineLabels[enquiry.startTimeline]}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Consent to contact</p>
              <p className="mt-1">
                {enquiry.consentToContact ? "Yes" : "No"}
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-muted-foreground">Business details</p>
              <p className="mt-1 whitespace-pre-wrap leading-relaxed">
                {enquiry.businessDetails || "—"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Status</CardTitle>
            <CardDescription>
              {canUpdate
                ? "Update how this enquiry is progressing. Remarks stay as they are."
                : "You can view status but need update-franchises to change it."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Enquiry status</Label>
              <Select
                value={status}
                onValueChange={(value) => {
                  if (!value) return;
                  setStatus(value as FranchiseStatus);
                }}
                items={FRANCHISE_STATUS_ITEMS}
                disabled={!canUpdate || statusMutation.isPending}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FRANCHISE_STATUS_ITEMS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {canUpdate ? (
              <Button
                disabled={
                  statusMutation.isPending || status === enquiry.status
                }
                onClick={() => statusMutation.mutate()}
              >
                {statusMutation.isPending ? "Saving…" : "Save status"}
              </Button>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Remarks</CardTitle>
          <CardDescription>
            Notes are kept in the order they were added. Existing remarks cannot
            be edited or deleted.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {remarks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No remarks yet.</p>
          ) : (
            <ol className="space-y-3">
              {remarks.map((item) => (
                <li key={item.id} className="rounded-lg border p-3">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">
                    {item.remark}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {staffLabel(item.createdByStaff)} ·{" "}
                    {formatDate(item.createdAt)}
                  </p>
                </li>
              ))}
            </ol>
          )}

          {canUpdate ? (
            <form
              className="space-y-3 border-t pt-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (!remark.trim()) {
                  toast.error("Enter a remark");
                  return;
                }
                remarkMutation.mutate();
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="franchise-remark">Add remark</Label>
                <Textarea
                  id="franchise-remark"
                  value={remark}
                  maxLength={FRANCHISE_FIELD_LIMITS.remark}
                  onChange={(event) => setRemark(event.target.value)}
                  placeholder="Called the applicant; site visit next week"
                  disabled={remarkMutation.isPending}
                  rows={4}
                />
              </div>
              <Button type="submit" disabled={remarkMutation.isPending}>
                {remarkMutation.isPending ? "Adding…" : "Add remark"}
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
