import { formatDate } from "@/lib/format";
import { formatStaffName } from "@/lib/staff-utils";
import { TASK_HISTORY_LABELS } from "@/lib/task";
import type { TaskHistoryEntry } from "@/types/task";

type TaskHistoryTimelineProps = {
  history: TaskHistoryEntry[];
};

export function TaskHistoryTimeline({ history }: TaskHistoryTimelineProps) {
  if (history.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No history recorded yet.</p>
    );
  }

  return (
    <ol className="relative space-y-0">
      {history.map((entry, index) => {
        const last = index === history.length - 1;
        return (
          <li
            key={entry.id ?? `${entry.type}-${entry.createdAt}-${index}`}
            className="relative flex gap-3 pb-5 last:pb-0"
          >
            {!last ? (
              <span
                aria-hidden
                className="absolute top-3 left-[5px] h-[calc(100%-4px)] w-px bg-border"
              />
            ) : null}
            <span className="relative mt-1.5 size-2.5 shrink-0 rounded-full bg-primary ring-4 ring-card" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium">{entry.message}</p>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                  {TASK_HISTORY_LABELS[entry.type] ?? entry.type}
                </span>
              </div>
              {entry.fromValue || entry.toValue ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {entry.fromValue || "None"} → {entry.toValue || "None"}
                </p>
              ) : null}
              <p className="mt-1 text-xs text-muted-foreground">
                {formatStaffName(entry.createdByStaff)}
                {entry.createdAt ? ` · ${formatDate(entry.createdAt)}` : ""}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
