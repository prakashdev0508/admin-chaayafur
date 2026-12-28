import { useState } from "react";
import { toast } from "sonner";
import { TaskImageUploader } from "@/components/tasks/TaskImageUploader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatStaffName } from "@/lib/staff-utils";
import {
  fromDatetimeLocal,
  TASK_PRIORITY_ITEMS,
  toDatetimeLocal,
} from "@/lib/task";
import type {
  CreateTaskPayload,
  Task,
  TaskAssignee,
  TaskImageInput,
  TaskPriority,
  UpdateTaskPayload,
} from "@/types/task";

const UNASSIGNED = "unassigned";

type TaskFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: Task | null;
  assignees: TaskAssignee[];
  canUpload: boolean;
  onSubmit: (
    payload: CreateTaskPayload | UpdateTaskPayload,
  ) => Promise<unknown>;
  loading?: boolean;
};

function toImageInputs(task: Task | null | undefined): TaskImageInput[] {
  return (task?.images ?? []).map((image, index) => ({
    url: image.url,
    ...(image.storageKey ? { storageKey: image.storageKey } : {}),
    sortOrder: image.sortOrder ?? index,
  }));
}

function serializeImages(images: TaskImageInput[]) {
  return JSON.stringify(
    images.map((image, index) => ({
      url: image.url,
      storageKey: image.storageKey ?? null,
      sortOrder: image.sortOrder ?? index,
    })),
  );
}

function mapImages(images: TaskImageInput[]) {
  return images.map((image, index) => ({
    url: image.url,
    ...(image.storageKey ? { storageKey: image.storageKey } : {}),
    sortOrder: image.sortOrder ?? index,
  }));
}

function TaskFormFields({
  initial,
  assignees,
  canUpload,
  onSubmit,
  onOpenChange,
  loading,
}: Omit<TaskFormDialogProps, "open">) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [assignedTo, setAssignedTo] = useState(
    initial?.assignedToStaffId ? String(initial.assignedToStaffId) : UNASSIGNED,
  );
  const [priority, setPriority] = useState<TaskPriority>(
    initial?.priority ?? "MEDIUM",
  );
  const [dueAt, setDueAt] = useState(
    initial?.dueAt ? toDatetimeLocal(initial.dueAt) : "",
  );
  const [images, setImages] = useState<TaskImageInput[]>(() =>
    toImageInputs(initial),
  );
  const [originalImagesJson] = useState(() =>
    serializeImages(toImageInputs(initial)),
  );
  const [uploading, setUploading] = useState(false);

  const assigneeItems = [
    { value: UNASSIGNED, label: "Unassigned" },
    ...assignees.map((staff) => ({
      value: String(staff.id),
      label: formatStaffName(staff),
    })),
  ];

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();

    if (!trimmedTitle) {
      toast.error("Title is required");
      return;
    }
    if (trimmedTitle.length > 200) {
      toast.error("Title must be 200 characters or fewer");
      return;
    }
    if (trimmedDescription.length > 2000) {
      toast.error("Description must be 2000 characters or fewer");
      return;
    }

    const assignedToStaffId =
      assignedTo === UNASSIGNED ? null : Number.parseInt(assignedTo, 10);
    const dueValue = dueAt.trim() ? fromDatetimeLocal(dueAt) : null;
    const imagesChanged = serializeImages(images) !== originalImagesJson;

    if (initial) {
      const payload: UpdateTaskPayload = {
        title: trimmedTitle,
        description: trimmedDescription || null,
        assignedToStaffId,
        priority,
        dueAt: dueValue,
      };
      if (canUpload && imagesChanged) {
        payload.images = mapImages(images);
      }
      await onSubmit(payload);
      onOpenChange(false);
      return;
    }

    const payload: CreateTaskPayload = {
      title: trimmedTitle,
      priority,
      ...(trimmedDescription ? { description: trimmedDescription } : {}),
      ...(assignedToStaffId != null ? { assignedToStaffId } : {}),
      ...(dueValue ? { dueAt: dueValue } : {}),
      ...(canUpload && images.length > 0 ? { images: mapImages(images) } : {}),
    };
    await onSubmit(payload);
    onOpenChange(false);
  };

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <div className="space-y-2">
          <Label htmlFor="task-title">Title *</Label>
          <Input
            id="task-title"
            required
            maxLength={200}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Confirm fabric delivery"
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="task-description">Description</Label>
          <Textarea
            id="task-description"
            maxLength={2000}
            rows={4}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Call the vendor and confirm ETA."
            disabled={loading}
            className="resize-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Assignee</Label>
            <Select
              value={assignedTo}
              onValueChange={(value) => {
                if (value) setAssignedTo(value);
              }}
              items={assigneeItems}
              disabled={loading}
            >
              <SelectTrigger className="w-full">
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
          <div className="space-y-2">
            <Label>Priority</Label>
            <Select
              value={priority}
              onValueChange={(value) => {
                if (
                  value === "LOW" ||
                  value === "MEDIUM" ||
                  value === "HIGH" ||
                  value === "URGENT"
                ) {
                  setPriority(value);
                }
              }}
              items={TASK_PRIORITY_ITEMS}
              disabled={loading}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TASK_PRIORITY_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="task-due-at">Due date</Label>
          <Input
            id="task-due-at"
            type="datetime-local"
            value={dueAt}
            onChange={(event) => setDueAt(event.target.value)}
            disabled={loading}
          />
        </div>

        {canUpload ? (
          <section className="space-y-3">
            <div>
              <h3 className="text-sm font-medium">Photos</h3>
              <p className="text-xs text-muted-foreground">
                Optional. Up to 10 images. Upload happens before save.
              </p>
            </div>
            <TaskImageUploader
              images={images}
              onChange={setImages}
              disabled={loading}
              onUploadingChange={setUploading}
              compact
            />
          </section>
        ) : null}
      </div>

      <DialogFooter className="border-t px-6 py-4">
        <DialogClose
          render={<Button type="button" variant="outline" />}
          disabled={loading}
        >
          Cancel
        </DialogClose>
        <Button
          type="submit"
          disabled={loading || uploading || !title.trim()}
        >
          {loading ? "Saving..." : initial ? "Save changes" : "Create task"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function TaskFormDialog({
  open,
  onOpenChange,
  initial,
  assignees,
  canUpload,
  onSubmit,
  loading,
}: TaskFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
          <DialogHeader className="border-b px-6 py-5">
            <DialogTitle>{initial ? "Edit task" : "New task"}</DialogTitle>
            <DialogDescription>
              Assign work, set a due date, and attach optional photos.
            </DialogDescription>
          </DialogHeader>
          <TaskFormFields
            key={initial?.id ?? "new"}
            initial={initial}
            assignees={assignees}
            canUpload={canUpload}
            onSubmit={onSubmit}
            onOpenChange={onOpenChange}
            loading={loading}
          />
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
