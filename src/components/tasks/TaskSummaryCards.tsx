import {
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  Timer,
  UserRound,
  XCircle,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { TaskSummary } from "@/types/task";

export type TaskSummaryKey = keyof TaskSummary;

const SUMMARY_CARDS: {
  key: TaskSummaryKey;
  label: string;
  description: string;
  icon: typeof CircleDot;
  iconClass: string;
}[] = [
  {
    key: "open",
    label: "Open",
    description: "Not started",
    icon: CircleDot,
    iconClass: "bg-primary/10 text-primary",
  },
  {
    key: "inProgress",
    label: "In progress",
    description: "Being worked on",
    icon: Timer,
    iconClass: "bg-[#fbf3db] text-[#956400]",
  },
  {
    key: "done",
    label: "Done",
    description: "Completed",
    icon: CheckCircle2,
    iconClass: "bg-[#edf3ec] text-[#3d6b4a]",
  },
  {
    key: "cancelled",
    label: "Cancelled",
    description: "Closed early",
    icon: XCircle,
    iconClass: "bg-muted text-muted-foreground",
  },
  {
    key: "overdue",
    label: "Overdue",
    description: "Past due",
    icon: AlertTriangle,
    iconClass: "bg-[#fdebec] text-[#9f2f2d]",
  },
  {
    key: "assignedToMe",
    label: "Assigned to me",
    description: "Your work",
    icon: UserRound,
    iconClass: "bg-secondary text-primary",
  },
];

type TaskSummaryCardsProps = {
  summary?: TaskSummary;
  loading?: boolean;
  isActive: (key: TaskSummaryKey) => boolean;
  onSelect: (key: TaskSummaryKey) => void;
};

export function TaskSummaryCards({
  summary,
  loading,
  isActive,
  onSelect,
}: TaskSummaryCardsProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
      {SUMMARY_CARDS.map((card) => {
        const Icon = card.icon;
        const active = isActive(card.key);
        const value = summary?.[card.key];

        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onSelect(card.key)}
            className="text-left"
          >
            <div
              className={cn(
                "flex h-full min-w-0 flex-col gap-3 rounded-xl bg-card p-3.5 ring-1 ring-foreground/10 transition-[background-color,box-shadow] duration-150 hover:bg-muted/40 active:scale-[0.99]",
                active && "bg-primary/5 ring-2 ring-primary/35",
                card.key === "overdue" &&
                  (value ?? 0) > 0 &&
                  !active &&
                  "ring-[#f0c9c8]",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm text-muted-foreground">
                  {card.label}
                </span>
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-lg",
                    card.iconClass,
                  )}
                >
                  <Icon className="size-3.5" />
                </span>
              </div>
              {loading && value == null ? (
                <Skeleton className="h-7 w-10" />
              ) : (
                <p className="text-2xl font-semibold tracking-tight tabular-nums">
                  {value ?? 0}
                </p>
              )}
              <p className="text-xs text-muted-foreground">{card.description}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
