import type { StatusVariant } from "@/lib/status-variants";
import type {
  Task,
  TaskAssignee,
  TaskComment,
  TaskHistoryEntry,
  TaskImage,
  TaskListItem,
  TaskPriority,
  TaskStaff,
  TaskStatus,
  TaskSummary,
} from "@/types/task";

export const TASK_STATUSES: TaskStatus[] = [
  "OPEN",
  "IN_PROGRESS",
  "DONE",
  "CANCELLED",
];

export const TASK_PRIORITIES: TaskPriority[] = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
];

export const TASK_OPEN_STATUSES: TaskStatus[] = ["OPEN", "IN_PROGRESS"];

export const TASK_CLOSED_STATUSES: TaskStatus[] = ["DONE", "CANCELLED"];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  DONE: "Done",
  CANCELLED: "Cancelled",
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export const TASK_STATUS_ITEMS = TASK_STATUSES.map((value) => ({
  value,
  label: TASK_STATUS_LABELS[value],
}));

export const TASK_PRIORITY_ITEMS = TASK_PRIORITIES.map((value) => ({
  value,
  label: TASK_PRIORITY_LABELS[value],
}));

export const TASK_OPEN_STATUS_ITEMS = TASK_OPEN_STATUSES.map((value) => ({
  value,
  label: TASK_STATUS_LABELS[value],
}));

export const TASK_HISTORY_LABELS: Record<string, string> = {
  CREATED: "Created",
  UPDATED: "Updated",
  ASSIGNED: "Assigned",
  UNASSIGNED: "Unassigned",
  STATUS_CHANGED: "Status",
  IMAGE_UPDATED: "Photos",
  COMMENT_ADDED: "Comment",
  COMPLETED: "Completed",
  REOPENED: "Reopened",
};

export function isTaskClosed(status: TaskStatus) {
  return status === "DONE" || status === "CANCELLED";
}

const TASK_LIST_TITLE_WORD_LIMIT = 20;

/** Keep list headings short enough to scan; full title stays on hover and detail. */
export function formatTaskListTitle(title: string) {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length <= TASK_LIST_TITLE_WORD_LIMIT) {
    return title.trim();
  }
  return `${words.slice(0, TASK_LIST_TITLE_WORD_LIMIT).join(" ")}...`;
}

export function taskStatusVariant(status: TaskStatus): StatusVariant {
  switch (status) {
    case "OPEN":
      return "brand";
    case "IN_PROGRESS":
      return "warning";
    case "DONE":
      return "success";
    case "CANCELLED":
      return "neutral";
    default:
      return "default";
  }
}

export function taskPriorityVariant(priority: TaskPriority): StatusVariant {
  switch (priority) {
    case "LOW":
      return "neutral";
    case "MEDIUM":
      return "default";
    case "HIGH":
      return "warning";
    case "URGENT":
      return "danger";
    default:
      return "default";
  }
}

export function toDatetimeLocal(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDatetimeLocal(value: string) {
  return new Date(value).toISOString();
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asBoolean(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

export function normalizeTaskStaff(value: unknown): TaskStaff | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = asNumber(record.id);
  const email = asString(record.email);
  if (id == null || !email) return null;
  return {
    id,
    email,
    firstName: asString(record.firstName),
    lastName: asString(record.lastName),
  };
}

function firstStaff(...candidates: unknown[]) {
  for (const candidate of candidates) {
    const staff = normalizeTaskStaff(candidate);
    if (staff) return staff;
  }
  return null;
}

function countFrom(
  record: Record<string, unknown>,
  keys: string[],
  arrayKeys: string[],
) {
  for (const key of keys) {
    const value = asNumber(record[key]);
    if (value != null) return value;
  }
  const nested = asRecord(record._count);
  if (nested) {
    for (const key of arrayKeys) {
      const value = asNumber(nested[key]);
      if (value != null) return value;
    }
  }
  for (const key of arrayKeys) {
    const value = record[key];
    if (Array.isArray(value)) return value.length;
  }
  return 0;
}

function isOverdueValue(record: Record<string, unknown>, status: TaskStatus) {
  const flagged = asBoolean(record.isOverdue);
  if (flagged != null) return flagged;
  const dueAt = asString(record.dueAt);
  if (!dueAt) return false;
  if (status === "DONE" || status === "CANCELLED") return false;
  return new Date(dueAt).getTime() < Date.now();
}

export function normalizeTaskListItem(value: unknown): TaskListItem {
  const record = asRecord(value) ?? {};
  const status = (asString(record.status) ?? "OPEN") as TaskStatus;
  const priority = (asString(record.priority) ?? "MEDIUM") as TaskPriority;
  const assignee = firstStaff(
    record.assignedToStaff,
    record.assignee,
    record.assignedTo,
  );
  const creator = firstStaff(
    record.createdByStaff,
    record.creator,
    record.createdBy,
  );

  return {
    id: asNumber(record.id) ?? 0,
    title: asString(record.title) ?? "",
    description: asString(record.description),
    status,
    priority,
    dueAt: asString(record.dueAt),
    isOverdue: isOverdueValue(record, status),
    assignee,
    creator,
    imageCount: countFrom(record, ["imageCount", "imagesCount"], ["images"]),
    commentCount: countFrom(
      record,
      ["commentCount", "commentsCount"],
      ["comments"],
    ),
    coverImageUrl: firstImageUrl(record.images),
    createdAt: asString(record.createdAt) ?? new Date().toISOString(),
    updatedAt: asString(record.updatedAt) ?? asString(record.createdAt) ?? "",
    completedAt: asString(record.completedAt),
  };
}

function firstImageUrl(value: unknown): string | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const first = asRecord(value[0]);
  return asString(first?.url);
}

function normalizeTaskImage(value: unknown, index: number): TaskImage | null {
  const record = asRecord(value);
  if (!record) return null;
  const url = asString(record.url);
  if (!url) return null;
  return {
    id: asNumber(record.id) ?? undefined,
    url,
    storageKey: asString(record.storageKey) ?? asString(record.key),
    sortOrder: asNumber(record.sortOrder) ?? index,
  };
}

function normalizeTaskComment(value: unknown): TaskComment | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = asNumber(record.id);
  const comment = asString(record.comment) ?? asString(record.message);
  if (id == null || !comment) return null;
  return {
    id,
    comment,
    createdAt: asString(record.createdAt) ?? "",
    createdByStaff: firstStaff(
      record.createdByStaff,
      record.createdBy,
      record.author,
      record.staff,
    ),
  };
}

function normalizeHistoryEntry(value: unknown): TaskHistoryEntry | null {
  const record = asRecord(value);
  if (!record) return null;
  const type = asString(record.type);
  const message = asString(record.message) ?? type;
  if (!type || !message) return null;
  return {
    id: asNumber(record.id) ?? undefined,
    type,
    message,
    fromValue: asString(record.fromValue),
    toValue: asString(record.toValue),
    createdAt: asString(record.createdAt) ?? "",
    createdByStaff: firstStaff(
      record.createdByStaff,
      record.createdBy,
      record.staff,
    ),
  };
}

export function normalizeTask(value: unknown): Task {
  const record = asRecord(value) ?? {};
  const listItem = normalizeTaskListItem(value);
  const images = Array.isArray(record.images)
    ? record.images
        .map((image, index) => normalizeTaskImage(image, index))
        .filter((image): image is TaskImage => image != null)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    : [];
  const comments = Array.isArray(record.comments)
    ? record.comments
        .map(normalizeTaskComment)
        .filter((comment): comment is TaskComment => comment != null)
    : [];
  const history = Array.isArray(record.history)
    ? record.history
        .map(normalizeHistoryEntry)
        .filter((entry): entry is TaskHistoryEntry => entry != null)
    : [];

  return {
    ...listItem,
    assignedToStaffId:
      asNumber(record.assignedToStaffId) ?? listItem.assignee?.id ?? null,
    imageCount: images.length || listItem.imageCount,
    commentCount: comments.length || listItem.commentCount,
    images,
    comments,
    history,
    completedByStaff: firstStaff(
      record.completedByStaff,
      record.completedBy,
    ),
  };
}

export function normalizeTaskSummary(value: unknown): TaskSummary {
  const record = asRecord(value) ?? {};
  return {
    open: asNumber(record.open) ?? 0,
    inProgress: asNumber(record.inProgress) ?? asNumber(record.in_progress) ?? 0,
    done: asNumber(record.done) ?? 0,
    cancelled: asNumber(record.cancelled) ?? 0,
    overdue: asNumber(record.overdue) ?? 0,
    assignedToMe: asNumber(record.assignedToMe) ?? 0,
  };
}

export function normalizeTaskAssignees(value: unknown): TaskAssignee[] {
  const items = Array.isArray(value)
    ? value
    : Array.isArray(asRecord(value)?.items)
      ? (asRecord(value)?.items as unknown[])
      : [];
  return items
    .map(normalizeTaskStaff)
    .filter((staff): staff is TaskAssignee => staff != null);
}
