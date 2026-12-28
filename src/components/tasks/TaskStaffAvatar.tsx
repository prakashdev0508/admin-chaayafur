import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatStaffName, staffInitials } from "@/lib/staff-utils";
import { cn } from "@/lib/utils";
import type { TaskStaff } from "@/types/task";

type TaskStaffAvatarProps = {
  staff: TaskStaff | null | undefined;
  size?: "sm" | "default" | "lg";
  showName?: boolean;
  unassignedLabel?: string;
  className?: string;
};

export function TaskStaffAvatar({
  staff,
  size = "sm",
  showName = true,
  unassignedLabel = "Unassigned",
  className,
}: TaskStaffAvatarProps) {
  const name = staff ? formatStaffName(staff) : unassignedLabel;

  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)}>
      <Avatar size={size}>
        <AvatarFallback
          className={cn(
            staff
              ? "bg-primary/10 font-medium text-primary"
              : "bg-muted text-muted-foreground",
          )}
        >
          {staff ? staffInitials(staff) : "?"}
        </AvatarFallback>
      </Avatar>
      {showName ? (
        <span
          className={cn(
            "truncate text-sm",
            staff ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {name}
        </span>
      ) : null}
    </div>
  );
}
