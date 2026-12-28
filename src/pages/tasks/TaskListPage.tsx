import { useCallback, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Filter,
  Plus,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { taskColumns } from "@/components/data-table/task-columns";
import { DataTable } from "@/components/data-table/data-table";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { TaskActiveFilters } from "@/components/tasks/TaskActiveFilters";
import { TaskFilterSheet } from "@/components/tasks/TaskFilterSheet";
import { TaskFormDialog } from "@/components/tasks/TaskFormDialog";
import { TaskListMobileCards } from "@/components/tasks/TaskListMobileCards";
import {
  TaskSummaryCards,
  type TaskSummaryKey,
} from "@/components/tasks/TaskSummaryCards";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePermission } from "@/hooks/usePermission";
import { queryKeys } from "@/lib/query-keys";
import { PERMISSIONS } from "@/lib/roles";
import {
  countActiveTaskFilters,
  defaultTaskFilters,
  isTaskPriorityFilter,
  isTaskStatusFilter,
  removeTaskFilter,
  taskFiltersToParams,
  type TaskFilters,
} from "@/lib/task-filters";
import {
  createTask,
  getTaskSummary,
  listTaskAssignees,
  listTasks,
} from "@/services/tasks.service";
import type { CreateTaskPayload } from "@/types/task";

function filtersFromSearchParams(searchParams: URLSearchParams): TaskFilters {
  const status = searchParams.get("status");
  const priority = searchParams.get("priority");
  const assignee = searchParams.get("assignedToStaffId");

  return {
    q: searchParams.get("q") ?? defaultTaskFilters.q,
    status:
      status && isTaskStatusFilter(status) ? status : defaultTaskFilters.status,
    priority:
      priority && isTaskPriorityFilter(priority)
        ? priority
        : defaultTaskFilters.priority,
    assignee:
      assignee && /^\d+$/.test(assignee) ? assignee : defaultTaskFilters.assignee,
    assignedToMe: searchParams.get("assignedToMe") === "true",
    overdue: searchParams.get("overdue") === "true",
  };
}

function paginationFromSearchParams(searchParams: URLSearchParams) {
  const pageRaw = Number(searchParams.get("page") ?? "1");
  const limitRaw = Number(searchParams.get("limit") ?? "10");
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? pageRaw : 1;
  const limit =
    Number.isFinite(limitRaw) && limitRaw >= 1 && limitRaw <= 100 ? limitRaw : 10;
  return { pageIndex: page - 1, pageSize: limit };
}

function searchParamsFromState(
  filters: TaskFilters,
  pageIndex: number,
  pageSize: number,
): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.status !== defaultTaskFilters.status) {
    params.set("status", filters.status);
  }
  if (filters.priority !== defaultTaskFilters.priority) {
    params.set("priority", filters.priority);
  }
  if (filters.assignee !== defaultTaskFilters.assignee) {
    params.set("assignedToStaffId", filters.assignee);
  }
  if (filters.assignedToMe) params.set("assignedToMe", "true");
  if (filters.overdue) params.set("overdue", "true");
  if (pageIndex > 0) params.set("page", String(pageIndex + 1));
  if (pageSize !== 10) params.set("limit", String(pageSize));

  return params;
}

export function TaskListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { hasPermission, hasAnyPermission } = usePermission();
  const canView = hasPermission(PERMISSIONS.VIEW_TASKS);
  const canCreate = hasPermission(PERMISSIONS.CREATE_TASKS);
  const canUpload = hasAnyPermission([
    PERMISSIONS.CREATE_TASKS,
    PERMISSIONS.UPDATE_TASKS,
  ]);
  const [searchParams, setSearchParams] = useSearchParams();

  const [filterOpen, setFilterOpen] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<TaskFilters>(() =>
    filtersFromSearchParams(searchParams),
  );
  const [draftFilters, setDraftFilters] = useState<TaskFilters>(() =>
    filtersFromSearchParams(searchParams),
  );

  const initialPagination = paginationFromSearchParams(searchParams);
  const [pageIndex, setPageIndex] = useState(initialPagination.pageIndex);
  const [pageSize, setPageSize] = useState(initialPagination.pageSize);
  const [dialogOpen, setDialogOpen] = useState(false);

  const syncUrl = useCallback(
    (filters: TaskFilters, nextPageIndex: number, nextPageSize: number) => {
      setSearchParams(
        searchParamsFromState(filters, nextPageIndex, nextPageSize),
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const params = useMemo(
    () => ({
      page: pageIndex + 1,
      limit: pageSize,
      ...taskFiltersToParams(appliedFilters),
    }),
    [pageIndex, pageSize, appliedFilters],
  );

  const listQuery = useQuery({
    queryKey: queryKeys.tasks.list(params),
    queryFn: () => listTasks(params),
    enabled: canView,
  });

  const summaryQuery = useQuery({
    queryKey: queryKeys.tasks.summary,
    queryFn: getTaskSummary,
    enabled: canView,
  });

  const assigneesQuery = useQuery({
    queryKey: queryKeys.tasks.assignees,
    queryFn: listTaskAssignees,
    enabled: canView,
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateTaskPayload) => createTask(payload),
    onSuccess: (task) => {
      toast.success("Task created");
      setDialogOpen(false);
      void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
      navigate(`/tasks/${task.id}`);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to create task");
    },
  });

  const activeFilterCount = countActiveTaskFilters(appliedFilters);

  const applyFilters = (next: TaskFilters) => {
    setAppliedFilters(next);
    setDraftFilters(next);
    setPageIndex(0);
    syncUrl(next, 0, pageSize);
  };

  const openFilters = () => {
    setDraftFilters(appliedFilters);
    setFilterOpen(true);
  };

  const handleApply = () => {
    applyFilters(draftFilters);
    setFilterOpen(false);
  };

  const handleClear = () => {
    applyFilters(defaultTaskFilters);
    setFilterOpen(false);
  };

  const handleRemoveFilter = (key: keyof TaskFilters) => {
    applyFilters(removeTaskFilter(appliedFilters, key));
  };

  const handlePageChange = (nextPage: number) => {
    setPageIndex(nextPage);
    syncUrl(appliedFilters, nextPage, pageSize);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setPageIndex(0);
    syncUrl(appliedFilters, 0, size);
  };

  const applySummaryFilter = (key: TaskSummaryKey) => {
    const next: TaskFilters = { ...defaultTaskFilters };
    if (key === "open") next.status = "OPEN";
    if (key === "inProgress") next.status = "IN_PROGRESS";
    if (key === "done") next.status = "DONE";
    if (key === "cancelled") next.status = "CANCELLED";
    if (key === "overdue") next.overdue = true;
    if (key === "assignedToMe") next.assignedToMe = true;
    applyFilters(next);
  };

  const summaryIsActive = (key: TaskSummaryKey) => {
    if (key === "open") {
      return appliedFilters.status === "OPEN" && !appliedFilters.overdue && !appliedFilters.assignedToMe;
    }
    if (key === "inProgress") {
      return (
        appliedFilters.status === "IN_PROGRESS" &&
        !appliedFilters.overdue &&
        !appliedFilters.assignedToMe
      );
    }
    if (key === "done") {
      return appliedFilters.status === "DONE" && !appliedFilters.overdue && !appliedFilters.assignedToMe;
    }
    if (key === "cancelled") {
      return (
        appliedFilters.status === "CANCELLED" &&
        !appliedFilters.overdue &&
        !appliedFilters.assignedToMe
      );
    }
    if (key === "overdue") return appliedFilters.overdue;
    return appliedFilters.assignedToMe;
  };

  if (!canView) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Tasks"
          description="Internal staff work tracker."
        />
        <EmptyState
          icon={ClipboardList}
          title="Access restricted"
          description="You do not have permission to view tasks."
        />
      </div>
    );
  }

  const filtered = activeFilterCount > 0;
  const isEmpty = !listQuery.isLoading && (listQuery.data?.items.length ?? 0) === 0;
  const isFetching = listQuery.isFetching || summaryQuery.isFetching;
  const assignees = assigneesQuery.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Tasks"
        description="Create, assign, and follow up on staff work."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label="Refresh tasks"
              onClick={() => {
                void listQuery.refetch();
                void summaryQuery.refetch();
              }}
              disabled={isFetching}
            >
              <RefreshCw
                className={`size-4 ${isFetching ? "animate-spin" : ""}`}
              />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="relative"
              aria-label="Filter tasks"
              onClick={openFilters}
            >
              <Filter className="size-4" />
              {activeFilterCount > 0 && (
                <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground">
                  {activeFilterCount}
                </span>
              )}
            </Button>
            {canCreate ? (
              <Button onClick={() => setDialogOpen(true)}>
                <Plus className="size-4" />
                New task
              </Button>
            ) : null}
          </div>
        }
      />

      <TaskSummaryCards
        summary={summaryQuery.data}
        loading={summaryQuery.isLoading}
        isActive={summaryIsActive}
        onSelect={applySummaryFilter}
      />

      <TaskActiveFilters
        filters={appliedFilters}
        assignees={assignees}
        onRemove={handleRemoveFilter}
        onClearAll={handleClear}
      />

      {listQuery.error ? (
        <div className="flex flex-col gap-3 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-destructive">
            {listQuery.error instanceof Error
              ? listQuery.error.message
              : "Failed to load tasks"}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="self-start sm:self-auto"
            onClick={() => void listQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : null}

      {listQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-xl md:hidden" />
          <Skeleton className="h-24 w-full rounded-xl md:hidden" />
          <Skeleton className="hidden h-64 w-full rounded-xl md:block" />
        </div>
      ) : isEmpty ? (
        <EmptyState
          icon={ClipboardList}
          title={filtered ? "No tasks match" : "No tasks yet"}
          description={
            filtered
              ? "Try another search or filter."
              : "Create a task, assign it, and attach photos if needed."
          }
          action={
            canCreate && !filtered ? (
              <Button onClick={() => setDialogOpen(true)}>Create task</Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <TaskListMobileCards tasks={listQuery.data?.items ?? []} />
          <div className="hidden md:block">
            <DataTable
              columns={taskColumns}
              data={listQuery.data?.items ?? []}
              manualPagination
              pageIndex={pageIndex}
              pageSize={pageSize}
              pageCount={listQuery.data?.meta.totalPages ?? 1}
              totalRows={listQuery.data?.meta.total}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              onRowClick={(row) => navigate(`/tasks/${row.id}`)}
            />
          </div>
          <div className="flex items-center justify-between gap-3 md:hidden">
            <p className="text-sm text-muted-foreground">
              {listQuery.data?.meta.total ?? 0} task
              {(listQuery.data?.meta.total ?? 0) === 1 ? "" : "s"}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                className="size-11"
                disabled={pageIndex <= 0}
                onClick={() => handlePageChange(Math.max(0, pageIndex - 1))}
                aria-label="Previous page"
              >
                <ChevronLeft className="size-4" />
              </Button>
              <span className="min-w-16 text-center text-sm tabular-nums">
                {pageIndex + 1} / {Math.max(1, listQuery.data?.meta.totalPages ?? 1)}
              </span>
              <Button
                variant="outline"
                size="icon"
                className="size-11"
                disabled={
                  pageIndex + 1 >= (listQuery.data?.meta.totalPages ?? 1)
                }
                onClick={() => handlePageChange(pageIndex + 1)}
                aria-label="Next page"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      <TaskFilterSheet
        open={filterOpen}
        onOpenChange={setFilterOpen}
        draft={draftFilters}
        onDraftChange={setDraftFilters}
        onApply={handleApply}
        onClear={handleClear}
        assignees={assignees}
      />

      <TaskFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        assignees={assignees}
        canUpload={canUpload}
        loading={createMutation.isPending}
        onSubmit={(payload) =>
          createMutation.mutateAsync(payload as CreateTaskPayload)
        }
      />
    </div>
  );
}
