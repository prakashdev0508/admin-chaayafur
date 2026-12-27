import { ImageIcon, MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";
import { TaskStaffAvatar } from "@/components/tasks/TaskStaffAvatar";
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

type TaskListMobileCardsProps = {
  tasks: TaskListItem[];
};

export function TaskListMobileCards({ tasks }: TaskListMobileCardsProps) {
  return (
    <div className="space-y-3 md:hidden">
      {tasks.map((task) => (
        <Link
          key={task.id}
          to={`/tasks/${task.id}`}
          className="block rounded-xl bg-card p-4 ring-1 ring-foreground/10 transition-colors hover:bg-muted/30 active:scale-[0.99]"
        >
          <div className="flex items-start gap-3">
            {task.coverImageUrl ? (
              <img
                src={task.coverImageUrl}
                alt=""
                className="size-12 shrink-0 rounded-lg object-cover ring-1 ring-foreground/10"
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium tracking-tight">{task.title}</p>
                <StatusBadge variant={taskStatusVariant(task.status)}>
                  {TASK_STATUS_LABELS[task.status]}
                </StatusBadge>
              </div>
              {task.description ? (
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {task.description}
                </p>
              ) : null}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge variant={taskPriorityVariant(task.priority)}>
                  {TASK_PRIORITY_LABELS[task.priority]}
                </StatusBadge>
                {task.isOverdue ? (
                  <StatusBadge variant="danger">Overdue</StatusBadge>
                ) : null}
              </div>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <TaskStaffAvatar staff={task.assignee} />
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <ImageIcon className="size-3.5" />
                {task.imageCount}
              </span>
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="size-3.5" />
                {task.commentCount}
              </span>
            </div>
          </div>
          <p
            className={cn(
              "mt-2 text-xs text-muted-foreground",
              task.isOverdue && "font-medium text-destructive",
            )}
          >
            {task.dueAt ? `Due ${formatDate(task.dueAt)}` : "No due date"}
          </p>
        </Link>
      ))}
    </div>
  );
}
