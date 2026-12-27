import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  ImageIcon,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { HtmlContent } from "@/components/shared/HtmlContent";
import { TaskCommentForm } from "@/components/tasks/TaskCommentForm";
import { TaskFormDialog } from "@/components/tasks/TaskFormDialog";
import { TaskHistoryTimeline } from "@/components/tasks/TaskHistoryTimeline";
import { TaskStaffAvatar } from "@/components/tasks/TaskStaffAvatar";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { usePermission } from "@/hooks/usePermission";
import { formatDate } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { PERMISSIONS } from "@/lib/roles";
import { formatStaffName } from "@/lib/staff-utils";
import {
  isTaskClosed,
  TASK_OPEN_STATUS_ITEMS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_ITEMS,
  TASK_STATUS_LABELS,
  taskPriorityVariant,
  taskStatusVariant,
} from "@/lib/task";
import { cn } from "@/lib/utils";
import {
  addTaskComment,
  deleteTask,
  getTask,
  listTaskAssignees,
  reopenTask,
  updateTask,
  updateTaskStatus,
} from "@/services/tasks.service";
import type {
  TaskReopenStatus,
  TaskStatus,
  UpdateTaskPayload,
} from "@/types/task";

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-8 w-72 max-w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const taskId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { hasPermission, hasAnyPermission } = usePermission();
  const canView = hasPermission(PERMISSIONS.VIEW_TASKS);
  const canUpdate = hasPermission(PERMISSIONS.UPDATE_TASKS);
  const canDelete = hasPermission(PERMISSIONS.DELETE_TASKS);
  const canUpload = hasAnyPermission([
    PERMISSIONS.CREATE_TASKS,
    PERMISSIONS.UPDATE_TASKS,
  ]);

  const [editOpen, setEditOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(false);
  const [reopenStatus, setReopenStatus] = useState<TaskReopenStatus>("OPEN");

  const taskQuery = useQuery({
    queryKey: queryKeys.tasks.detail(taskId),
    queryFn: () => getTask(taskId),
    enabled: canView && Number.isFinite(taskId),
  });

  const assigneesQuery = useQuery({
    queryKey: queryKeys.tasks.assignees,
    queryFn: listTaskAssignees,
    enabled: canView && canUpdate,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
  };

  const refreshDetail = async () => {
    await queryClient.invalidateQueries({
      queryKey: queryKeys.tasks.detail(taskId),
    });
    invalidate();
  };

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateTaskPayload) => updateTask(taskId, payload),
    onSuccess: async () => {
      toast.success("Task updated");
      await refreshDetail();
      setEditOpen(false);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to update task");
    },
  });

  const statusMutation = useMutation({
    mutationFn: (status: TaskStatus) => updateTaskStatus(taskId, { status }),
    onSuccess: async () => {
      toast.success("Status updated");
      await refreshDetail();
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Failed to update status",
      );
    },
  });

  const reopenMutation = useMutation({
    mutationFn: (status: TaskReopenStatus) => reopenTask(taskId, { status }),
    onSuccess: async () => {
      toast.success("Task reopened");
      await refreshDetail();
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to reopen task");
    },
  });

  const commentMutation = useMutation({
    mutationFn: (comment: string) => addTaskComment(taskId, { comment }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.tasks.detail(taskId),
      });
      invalidate();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteTask(taskId),
    onSuccess: () => {
      toast.success("Task deleted");
      invalidate();
      navigate("/tasks");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to delete task");
    },
  });

  if (!canView) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Task" description="Staff work item." />
        <EmptyState
          icon={ClipboardList}
          title="Access restricted"
          description="You do not have permission to view tasks."
        />
      </div>
    );
  }

  if (taskQuery.isLoading) {
    return <DetailSkeleton />;
  }

  const task = taskQuery.data;

  if (taskQuery.isError || !task) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Task" description="Staff work item." />
        <EmptyState
          icon={ClipboardList}
          title="Task not found"
          description={
            taskQuery.error instanceof Error
              ? taskQuery.error.message
              : "Could not load this task."
          }
        />
        <Link
          to="/tasks"
          className={cn(buttonVariants({ variant: "outline" }), "w-fit")}
        >
          Back to tasks
        </Link>
      </div>
    );
  }

  const closed = isTaskClosed(task.status);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          to="/tasks"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to tasks
        </Link>
        <div className="flex flex-wrap gap-2">
          {canUpdate ? (
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil className="size-4" />
              Edit
            </Button>
          ) : null}
          {canDelete ? (
            <Button
              variant="destructive"
              onClick={() => setPendingDelete(true)}
            >
              <Trash2 className="size-4" />
              Delete
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge variant={taskStatusVariant(task.status)}>
                {TASK_STATUS_LABELS[task.status]}
              </StatusBadge>
              <StatusBadge variant={taskPriorityVariant(task.priority)}>
                {TASK_PRIORITY_LABELS[task.priority]}
              </StatusBadge>
              {task.isOverdue ? (
                <StatusBadge variant="danger">Overdue</StatusBadge>
              ) : null}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {task.title}
            </h1>
            {task.description?.trim() ? (
              <HtmlContent
                html={task.description}
                className="text-muted-foreground"
              />
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                No description added for this task.
              </p>
            )}
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardTitle>Photos</CardTitle>
                <span className="text-xs text-muted-foreground">
                  {task.images.length} attached
                </span>
              </div>
            </CardHeader>
            <CardContent>
              {task.images.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {task.images.map((image, index) => (
                    <a
                      key={image.id ?? `${image.url}-${index}`}
                      href={image.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group overflow-hidden rounded-xl ring-1 ring-foreground/10"
                    >
                      <img
                        src={image.url}
                        alt={`Task photo ${index + 1}`}
                        className="aspect-[4/3] w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </a>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-10 text-center">
                  <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                    <ImageIcon className="size-5" />
                  </div>
                  <p className="text-sm font-medium">No photos yet</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Add photos from Edit when this task needs visual proof.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardTitle>Comments</CardTitle>
                <span className="text-xs text-muted-foreground">
                  {task.comments.length}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {task.comments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No comments yet. Use the form below to leave the first update.
                </p>
              ) : (
                <ul className="space-y-3">
                  {task.comments.map((comment) => (
                    <li
                      key={comment.id}
                      className="flex gap-3 rounded-xl bg-muted/40 px-3 py-3"
                    >
                      <TaskStaffAvatar
                        staff={comment.createdByStaff}
                        showName={false}
                        size="default"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-sm font-medium">
                            {formatStaffName(comment.createdByStaff)}
                          </p>
                          {comment.createdAt ? (
                            <p className="text-xs text-muted-foreground">
                              {formatDate(comment.createdAt)}
                            </p>
                          ) : null}
                        </div>
                        <p className="mt-1 text-sm whitespace-pre-wrap leading-relaxed">
                          {comment.comment}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {canUpdate ? (
            <TaskCommentForm
              loading={commentMutation.isPending}
              onSubmit={(comment) => commentMutation.mutateAsync(comment)}
            />
          ) : (
            <Card>
              <CardContent className="pt-6 text-sm text-muted-foreground">
                You do not have permission to update this task.
              </CardContent>
            </Card>
          )}
        </div>

        <aside className="space-y-4 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle>Properties</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">Assignee</p>
                <TaskStaffAvatar staff={task.assignee} size="default" />
              </div>
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">Created by</p>
                <TaskStaffAvatar staff={task.creator} size="default" />
              </div>
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">Due</p>
                <p
                  className={cn(
                    "flex items-center gap-2 font-medium",
                    task.isOverdue && "text-destructive",
                  )}
                >
                  <CalendarDays className="size-4 text-muted-foreground" />
                  {task.dueAt ? formatDate(task.dueAt) : "No due date"}
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">Created</p>
                <p className="font-medium">{formatDate(task.createdAt)}</p>
              </div>
              {task.completedAt ? (
                <div className="space-y-1.5">
                  <p className="text-xs text-muted-foreground">Completed</p>
                  <p className="font-medium">{formatDate(task.completedAt)}</p>
                  {task.completedByStaff ? (
                    <TaskStaffAvatar
                      staff={task.completedByStaff}
                      size="default"
                    />
                  ) : null}
                </div>
              ) : null}
            </CardContent>
          </Card>

          {canUpdate && !closed ? (
            <Card>
              <CardHeader>
                <CardTitle>Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Select
                  value={task.status}
                  onValueChange={(value) => {
                    if (
                      value === "OPEN" ||
                      value === "IN_PROGRESS" ||
                      value === "DONE" ||
                      value === "CANCELLED"
                    ) {
                      if (value !== task.status) {
                        statusMutation.mutate(value);
                      }
                    }
                  }}
                  items={TASK_STATUS_ITEMS}
                  disabled={statusMutation.isPending}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TASK_STATUS_ITEMS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Closed tasks must be reopened before they can move back to
                  open or in progress.
                </p>
              </CardContent>
            </Card>
          ) : null}

          {canUpdate && closed ? (
            <Card>
              <CardHeader>
                <CardTitle>Reopen</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Select
                  value={reopenStatus}
                  onValueChange={(value) => {
                    if (value === "OPEN" || value === "IN_PROGRESS") {
                      setReopenStatus(value);
                    }
                  }}
                  items={TASK_OPEN_STATUS_ITEMS}
                  disabled={reopenMutation.isPending}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TASK_OPEN_STATUS_ITEMS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  className="w-full"
                  disabled={reopenMutation.isPending}
                  onClick={() => reopenMutation.mutate(reopenStatus)}
                >
                  <RotateCcw className="size-4" />
                  {reopenMutation.isPending ? "Reopening..." : "Reopen task"}
                </Button>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>History</CardTitle>
            </CardHeader>
            <CardContent>
              <TaskHistoryTimeline history={task.history} />
            </CardContent>
          </Card>
        </aside>
      </div>

      <TaskFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initial={task}
        assignees={assigneesQuery.data ?? []}
        canUpload={canUpload}
        loading={updateMutation.isPending}
        onSubmit={(payload) =>
          updateMutation.mutateAsync(payload as UpdateTaskPayload)
        }
      />

      <ConfirmDialog
        open={pendingDelete}
        onOpenChange={setPendingDelete}
        title="Delete task"
        description="This permanently deletes the task, comments, history, and stored images."
        confirmLabel="Delete"
        variant="destructive"
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutateAsync()}
      />
    </div>
  );
}
