import { type ColumnDef } from "@tanstack/react-table";
import { Eye, ImageIcon, MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";
import { TaskStaffAvatar } from "@/components/tasks/TaskStaffAvatar";
import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/format";
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  taskPriorityVariant,
  taskStatusVariant,
} from "@/lib/task";
import { cn } from "@/lib/utils";
import type { TaskListItem } from "@/types/task";

function stopRowClick(event: React.MouseEvent) {
  event.stopPropagation();
}

export const taskColumns: ColumnDef<TaskListItem>[] = [
  {
    accessorKey: "title",
    header: "Task",
    cell: ({ row }) => (
      <div className="flex min-w-0 items-center gap-3">
        {row.original.coverImageUrl ? (
          <img
            src={row.original.coverImageUrl}
            alt=""
            className="size-10 shrink-0 rounded-lg object-cover ring-1 ring-foreground/10"
          />
        ) : (
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <ImageIcon className="size-4" />
          </div>
        )}
        <div className="min-w-0">
          <Link
            to={`/tasks/${row.original.id}`}
            onClick={stopRowClick}
            className="font-medium hover:underline"
          >
            {row.original.title}
          </Link>
          {row.original.description ? (
            <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
              {row.original.description}
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-muted-foreground">No description</p>
          )}
        </div>
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <div className="flex flex-wrap items-center gap-1.5">
        <StatusBadge variant={taskStatusVariant(row.original.status)}>
          {TASK_STATUS_LABELS[row.original.status]}
        </StatusBadge>
        {row.original.isOverdue ? (
          <StatusBadge variant="danger">Overdue</StatusBadge>
        ) : null}
      </div>
    ),
  },
  {
    accessorKey: "priority",
    header: "Priority",
    cell: ({ row }) => (
      <StatusBadge variant={taskPriorityVariant(row.original.priority)}>
        {TASK_PRIORITY_LABELS[row.original.priority]}
      </StatusBadge>
    ),
  },
  {
    id: "assignee",
    header: "Assignee",
    cell: ({ row }) => <TaskStaffAvatar staff={row.original.assignee} />,
  },
  {
    accessorKey: "dueAt",
    header: "Due",
    cell: ({ row }) => {
      if (!row.original.dueAt) {
        return <span className="text-muted-foreground">No due date</span>;
      }
      return (
        <span
          className={cn(
            "text-sm",
            row.original.isOverdue && "font-medium text-destructive",
          )}
        >
          {formatDate(row.original.dueAt)}
        </span>
      );
    },
  },
  {
    id: "counts",
    header: "Activity",
    cell: ({ row }) => (
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1" title="Photos">
          <ImageIcon className="size-3.5" />
          {row.original.imageCount}
        </span>
        <span className="inline-flex items-center gap-1" title="Comments">
          <MessageSquare className="size-3.5" />
          {row.original.commentCount}
        </span>
      </div>
    ),
  },
  {
    id: "actions",
    cell: ({ row }) => (
      <Link
        to={`/tasks/${row.original.id}`}
        onClick={stopRowClick}
        aria-label="View task"
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "size-8",
        )}
      >
        <Eye className="size-4" />
      </Link>
    ),
  },
];
