import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Loader2, RefreshCw, Store } from "lucide-react";
import { franchiseColumns } from "@/components/data-table/franchise-columns";
import { DataTable } from "@/components/data-table/data-table";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePermission } from "@/hooks/usePermission";
import { queryKeys } from "@/lib/query-keys";
import { PERMISSIONS } from "@/lib/roles";
import { FRANCHISE_STATUS_FILTER_ITEMS } from "@/lib/select-items";
import { listFranchiseEnquiries } from "@/services/franchise.service";
import {
  FRANCHISE_FIELD_LIMITS,
  type FranchiseStatus,
} from "@/types/franchise";

export function FranchiseListPage() {
  const navigate = useNavigate();
  const { hasPermission } = usePermission();
  const canView = hasPermission(PERMISSIONS.VIEW_FRANCHISES);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const params = useMemo(
    () => ({
      page: page + 1,
      limit: pageSize,
      ...(search.trim() ? { q: search.trim() } : {}),
      ...(status !== "all" ? { status: status as FranchiseStatus } : {}),
    }),
    [page, pageSize, search, status],
  );

  const { data, isLoading, isFetching, refetch, error } = useQuery({
    queryKey: queryKeys.franchises.list(params),
    queryFn: () => listFranchiseEnquiries(params),
    enabled: canView,
  });

  if (!canView) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Franchise enquiries"
          description="Website franchise applications."
        />
        <EmptyState
          icon={Store}
          title="Access restricted"
          description="You do not have permission to view franchise enquiries."
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Franchise enquiries"
        description="Review franchise applications from the website."
        action={
          <Button
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={`size-4 ${isFetching ? "animate-spin" : ""}`}
            />
          </Button>
        }
      />

      <form
        className="flex flex-wrap items-end gap-4 rounded-lg border p-4"
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(searchInput.trim().slice(0, FRANCHISE_FIELD_LIMITS.q));
          setPage(0);
        }}
      >
        <div className="min-w-[200px] flex-1 space-y-2">
          <Label htmlFor="franchise-search">Search</Label>
          <Input
            id="franchise-search"
            placeholder="Name, email, mobile, or city"
            value={searchInput}
            maxLength={FRANCHISE_FIELD_LIMITS.q}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Status</Label>
          <Select
            value={status}
            onValueChange={(value) => {
              if (!value) return;
              setStatus(value);
              setPage(0);
            }}
            items={FRANCHISE_STATUS_FILTER_ITEMS}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FRANCHISE_STATUS_FILTER_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit">Search</Button>
        {(search || status !== "all") && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSearchInput("");
              setSearch("");
              setStatus("all");
              setPage(0);
            }}
          >
            Clear
          </Button>
        )}
      </form>

      {error && (
        <p className="text-sm text-destructive">
          {error instanceof Error
            ? error.message
            : "Failed to load franchise enquiries"}
        </p>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <DataTable
          columns={franchiseColumns}
          data={data?.items ?? []}
          manualPagination
          pageCount={data?.meta.totalPages ?? 0}
          pageIndex={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(0);
          }}
          totalRows={data?.meta.total ?? 0}
          onRowClick={(row) => navigate(`/franchise/${row.id}`)}
        />
      )}
    </div>
  );
}
