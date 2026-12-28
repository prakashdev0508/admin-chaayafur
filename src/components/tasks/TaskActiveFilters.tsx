import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatStaffName } from "@/lib/staff-utils";
import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS } from "@/lib/task";
import { type TaskFilters } from "@/lib/task-filters";
import type { TaskAssignee, TaskPriority, TaskStatus } from "@/types/task";

type ActiveFilterChip = {
  key: keyof TaskFilters;
  label: string;
};

function getActiveFilterChips(
  filters: TaskFilters,
  assignees: TaskAssignee[],
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  if (filters.q.trim()) {
    chips.push({ key: "q", label: `Search: ${filters.q.trim()}` });
  }

  if (filters.status !== "all") {
    chips.push({
      key: "status",
      label: `Status: ${TASK_STATUS_LABELS[filters.status as TaskStatus] ?? filters.status}`,
    });
  }

  if (filters.priority !== "all") {
    chips.push({
      key: "priority",
      label: `Priority: ${TASK_PRIORITY_LABELS[filters.priority as TaskPriority] ?? filters.priority}`,
    });
  }

  if (filters.assignee !== "all") {
    const staff = assignees.find((item) => String(item.id) === filters.assignee);
    chips.push({
      key: "assignee",
      label: `Assignee: ${staff ? formatStaffName(staff) : filters.assignee}`,
    });
  }

  if (filters.assignedToMe) {
    chips.push({ key: "assignedToMe", label: "Assigned to me" });
  }

  if (filters.overdue) {
    chips.push({ key: "overdue", label: "Overdue" });
  }

  return chips;
}

type TaskActiveFiltersProps = {
  filters: TaskFilters;
  assignees: TaskAssignee[];
  onRemove: (key: keyof TaskFilters) => void;
  onClearAll: () => void;
};

export function TaskActiveFilters({
  filters,
  assignees,
  onRemove,
  onClearAll,
}: TaskActiveFiltersProps) {
  const chips = getActiveFilterChips(filters, assignees);

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted-foreground">Filters:</span>
      {chips.map((chip) => (
        <Badge key={chip.key} variant="secondary" className="gap-1 pr-1">
          {chip.label}
          <button
            type="button"
            onClick={() => onRemove(chip.key)}
            className="rounded-sm p-0.5 hover:bg-muted-foreground/20"
          >
            <X className="size-3" />
          </button>
        </Badge>
      ))}
      <Button
        variant="ghost"
        size="sm"
        className="h-7 px-2 text-xs"
        onClick={onClearAll}
      >
        Clear all
      </Button>
    </div>
  );
}
