import { type ColumnDef } from "@tanstack/react-table";
import { Eye, MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/format";
import {
  formatTaskListTitle,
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
      <Link
        to={`/tasks/${row.original.id}`}
        onClick={stopRowClick}
        title={row.original.title}
        className="block max-w-[28rem] truncate font-medium hover:underline"
      >
        {formatTaskListTitle(row.original.title)}
      </Link>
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
