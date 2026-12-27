import { TASK_PRIORITIES, TASK_STATUSES } from "@/lib/task";
import type { TaskPriority, TaskStatus } from "@/types/task";

export type TaskFilters = {
  q: string;
  status: string;
  priority: string;
  assignee: string;
  assignedToMe: boolean;
  overdue: boolean;
};

export const defaultTaskFilters: TaskFilters = {
  q: "",
  status: "all",
  priority: "all",
  assignee: "all",
  assignedToMe: false,
  overdue: false,
};

const STATUS_VALUES = new Set<string>(["all", ...TASK_STATUSES]);
const PRIORITY_VALUES = new Set<string>(["all", ...TASK_PRIORITIES]);

export function countActiveTaskFilters(filters: TaskFilters) {
  let count = 0;
  if (filters.q.trim()) count += 1;
  if (filters.status !== "all") count += 1;
  if (filters.priority !== "all") count += 1;
  if (filters.assignee !== "all") count += 1;
  if (filters.assignedToMe) count += 1;
  if (filters.overdue) count += 1;
  return count;
}

export function taskFiltersToParams(filters: TaskFilters) {
  const assignedToStaffId = Number.parseInt(filters.assignee, 10);
  return {
    ...(filters.q.trim() ? { q: filters.q.trim() } : {}),
    ...(filters.status !== "all" ? { status: filters.status as TaskStatus } : {}),
    ...(filters.priority !== "all"
      ? { priority: filters.priority as TaskPriority }
      : {}),
    ...(filters.assignee !== "all" && Number.isFinite(assignedToStaffId)
      ? { assignedToStaffId }
      : {}),
    ...(filters.assignedToMe ? { assignedToMe: true } : {}),
    ...(filters.overdue ? { overdue: true } : {}),
  };
}

export function isTaskStatusFilter(value: string): boolean {
  return STATUS_VALUES.has(value);
}

export function isTaskPriorityFilter(value: string): boolean {
  return PRIORITY_VALUES.has(value);
}

export function removeTaskFilter(
  filters: TaskFilters,
  key: keyof TaskFilters,
): TaskFilters {
  return { ...filters, [key]: defaultTaskFilters[key] };
}
