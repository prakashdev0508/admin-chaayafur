import { apiRequest } from "@/lib/api";
import { buildQueryString } from "@/lib/build-query";
import {
  normalizeTask,
  normalizeTaskAssignees,
  normalizeTaskListItem,
  normalizeTaskSummary,
} from "@/lib/task";
import type { PaginatedResponse } from "@/types/api";
import type {
  CreateTaskCommentPayload,
  CreateTaskPayload,
  ListTasksParams,
  ReopenTaskPayload,
  Task,
  TaskAssignee,
  TaskListItem,
  TaskSummary,
  UpdateTaskPayload,
  UpdateTaskStatusPayload,
} from "@/types/task";

export async function listTasks(
  params: ListTasksParams = {},
): Promise<PaginatedResponse<TaskListItem>> {
  const data = await apiRequest<PaginatedResponse<unknown>>(
    `/admin/tasks${buildQueryString(params)}`,
  );
  return {
    items: (data.items ?? []).map(normalizeTaskListItem),
    meta: data.meta,
  };
}

export async function getTaskSummary(): Promise<TaskSummary> {
  const data = await apiRequest<unknown>("/admin/tasks/summary");
  return normalizeTaskSummary(data);
}

export async function listTaskAssignees(): Promise<TaskAssignee[]> {
  const data = await apiRequest<unknown>("/admin/tasks/assignees");
  return normalizeTaskAssignees(data);
}

export async function getTask(id: number): Promise<Task> {
  const data = await apiRequest<unknown>(`/admin/tasks/${id}`);
  return normalizeTask(data);
}

export async function createTask(payload: CreateTaskPayload): Promise<Task> {
  const data = await apiRequest<unknown>("/admin/tasks", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return normalizeTask(data);
}

export async function updateTask(
  id: number,
  payload: UpdateTaskPayload,
): Promise<Task> {
  const data = await apiRequest<unknown>(`/admin/tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return normalizeTask(data);
}

export async function updateTaskStatus(
  id: number,
  payload: UpdateTaskStatusPayload,
): Promise<Task> {
  const data = await apiRequest<unknown>(`/admin/tasks/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return normalizeTask(data);
}

export async function reopenTask(
  id: number,
  payload: ReopenTaskPayload = {},
): Promise<Task> {
  const data = await apiRequest<unknown>(`/admin/tasks/${id}/reopen`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return normalizeTask(data);
}

export async function addTaskComment(
  id: number,
  payload: CreateTaskCommentPayload,
): Promise<Task | unknown> {
  return apiRequest<unknown>(`/admin/tasks/${id}/comments`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteTask(id: number) {
  return apiRequest<void>(`/admin/tasks/${id}`, {
    method: "DELETE",
  });
}
