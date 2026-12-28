export type TaskStatus = "OPEN" | "IN_PROGRESS" | "DONE" | "CANCELLED";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type TaskHistoryType =
  | "CREATED"
  | "UPDATED"
  | "ASSIGNED"
  | "UNASSIGNED"
  | "STATUS_CHANGED"
  | "IMAGE_UPDATED"
  | "COMMENT_ADDED"
  | "COMPLETED"
  | "REOPENED";

export type TaskReopenStatus = "OPEN" | "IN_PROGRESS";

export type TaskStaff = {
  id: number;
  firstName: string | null;
  lastName: string | null;
  email: string;
};

export type TaskImage = {
  id?: number;
  url: string;
  storageKey?: string | null;
  sortOrder?: number;
};

export type TaskImageInput = {
  url: string;
  storageKey?: string;
  sortOrder?: number;
};

export type TaskComment = {
  id: number;
  comment: string;
  createdAt: string;
  createdByStaff: TaskStaff | null;
};

export type TaskHistoryEntry = {
  id?: number;
  type: TaskHistoryType | string;
  message: string;
  fromValue?: string | null;
  toValue?: string | null;
  createdAt: string;
  createdByStaff: TaskStaff | null;
};

export type TaskListItem = {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueAt: string | null;
  isOverdue: boolean;
  assignee: TaskStaff | null;
  creator: TaskStaff | null;
  imageCount: number;
  commentCount: number;
  coverImageUrl: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

export type Task = TaskListItem & {
  assignedToStaffId: number | null;
  images: TaskImage[];
  comments: TaskComment[];
  history: TaskHistoryEntry[];
  completedByStaff: TaskStaff | null;
};

export type TaskSummary = {
  open: number;
  inProgress: number;
  done: number;
  cancelled: number;
  overdue: number;
  assignedToMe: number;
};

export type TaskAssignee = TaskStaff;

export type ListTasksParams = {
  page?: number;
  limit?: number;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedToStaffId?: number;
  assignedToMe?: boolean;
  overdue?: boolean;
  q?: string;
};

export type CreateTaskPayload = {
  title: string;
  description?: string;
  assignedToStaffId?: number;
  priority?: TaskPriority;
  dueAt?: string;
  images?: TaskImageInput[];
};

export type UpdateTaskPayload = {
  title?: string;
  description?: string | null;
  assignedToStaffId?: number | null;
  priority?: TaskPriority;
  dueAt?: string | null;
  images?: TaskImageInput[];
};

export type UpdateTaskStatusPayload = {
  status: TaskStatus;
};

export type ReopenTaskPayload = {
  status?: TaskReopenStatus;
};

export type CreateTaskCommentPayload = {
  comment: string;
};
