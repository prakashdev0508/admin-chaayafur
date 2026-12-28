import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatStaffName } from "@/lib/staff-utils";
import { TASK_PRIORITY_ITEMS, TASK_STATUS_ITEMS } from "@/lib/task";
import type { TaskFilters } from "@/lib/task-filters";
import type { TaskAssignee } from "@/types/task";

const STATUS_FILTER_ITEMS = [
  { value: "all", label: "All statuses" },
  ...TASK_STATUS_ITEMS,
];

const PRIORITY_FILTER_ITEMS = [
  { value: "all", label: "All priorities" },
  ...TASK_PRIORITY_ITEMS,
];

type TaskFilterSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: TaskFilters;
  onDraftChange: (filters: TaskFilters) => void;
  onApply: () => void;
  onClear: () => void;
  assignees: TaskAssignee[];
};

export function TaskFilterSheet({
  open,
  onOpenChange,
  draft,
  onDraftChange,
  onApply,
  onClear,
  assignees,
}: TaskFilterSheetProps) {
  const assigneeItems = [
    { value: "all", label: "All assignees" },
    ...assignees.map((staff) => ({
      value: String(staff.id),
      label: formatStaffName(staff),
    })),
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-sm">
        <SheetHeader>
          <SheetTitle>Filter tasks</SheetTitle>
          <SheetDescription>
            Narrow down by search, status, priority, or assignee.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-5 px-4">
          <div className="space-y-2">
            <Label htmlFor="task-search">Search</Label>
            <Input
              id="task-search"
              value={draft.q}
              onChange={(e) => onDraftChange({ ...draft, q: e.target.value })}
              placeholder="Title or description"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-status">Status</Label>
            <Select
              value={draft.status}
              onValueChange={(value) => {
                if (!value) return;
                onDraftChange({ ...draft, status: value });
              }}
              items={STATUS_FILTER_ITEMS}
            >
              <SelectTrigger id="task-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTER_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-priority">Priority</Label>
            <Select
              value={draft.priority}
              onValueChange={(value) => {
                if (!value) return;
                onDraftChange({ ...draft, priority: value });
              }}
              items={PRIORITY_FILTER_ITEMS}
            >
              <SelectTrigger id="task-priority" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITY_FILTER_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-assignee">Assignee</Label>
            <Select
              value={draft.assignee}
              onValueChange={(value) => {
                if (!value) return;
                onDraftChange({ ...draft, assignee: value });
              }}
              items={assigneeItems}
            >
              <SelectTrigger id="task-assignee" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {assigneeItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="task-assigned-to-me"
              checked={draft.assignedToMe}
              onCheckedChange={(value) =>
                onDraftChange({ ...draft, assignedToMe: Boolean(value) })
              }
            />
            <Label htmlFor="task-assigned-to-me">Assigned to me</Label>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="task-overdue"
              checked={draft.overdue}
              onCheckedChange={(value) =>
                onDraftChange({ ...draft, overdue: Boolean(value) })
              }
            />
            <Label htmlFor="task-overdue">Overdue only</Label>
          </div>
        </div>

        <SheetFooter className="flex-row gap-2">
          <Button variant="outline" className="flex-1" onClick={onClear}>
            Clear
          </Button>
          <Button
            className="flex-1"
            onClick={() => {
              onApply();
              onOpenChange(false);
            }}
          >
            Apply filters
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
