import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type TaskCommentFormProps = {
  loading?: boolean;
  onSubmit: (comment: string) => Promise<unknown>;
};

export function TaskCommentForm({ loading, onSubmit }: TaskCommentFormProps) {
  const [comment, setComment] = useState("");

  async function handleSubmit() {
    const trimmed = comment.trim();
    if (!trimmed) {
      toast.error("Enter a comment");
      return;
    }
    if (trimmed.length > 2000) {
      toast.error("Comment must be 2000 characters or fewer");
      return;
    }

    try {
      await onSubmit(trimmed);
      setComment("");
      toast.success("Comment added");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to add comment",
      );
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add comment</CardTitle>
        <CardDescription>
          Visible to staff who can view this task.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor="task-comment">Comment</Label>
          <Textarea
            id="task-comment"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Vendor confirmed delivery for Thursday."
            maxLength={2000}
            rows={4}
            disabled={loading}
            className="resize-none"
          />
        </div>
        <Button
          className="w-full"
          disabled={loading || !comment.trim()}
          onClick={() => void handleSubmit()}
        >
          {loading ? "Posting..." : "Post comment"}
        </Button>
      </CardContent>
    </Card>
  );
}
