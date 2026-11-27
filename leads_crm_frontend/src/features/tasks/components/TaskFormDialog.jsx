import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/auth/useAuth";
import { useUsers } from "@/features/users/hooks/useUsers";
import { toDateTimeLocal } from "@/utils/formatDate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateTask, useUpdateTask } from "../hooks/useTasks";

// Same limits as the backend Task model
const schema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(200, "Max 200 characters"),
  description: z.string().trim().max(2000, "Max 2000 characters"),
  dueDate: z
    .string()
    .min(1, "Due date is required")
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Enter a valid date"),
  assignedTo: z.string(),
});

// Admins only: normal users can only keep tasks for themselves
function TaskAssigneeSelect({ value, onChange, currentAssignee }) {
  const { user } = useAuth();
  const { data } = useUsers({ enabled: true });

  const items = (data?.users ?? [])
    .filter((u) => u.isApproved !== false)
    .map((u) => ({
      value: u._id,
      label: u._id === user.id ? `Me (${u.email})` : `${u.name} (${u.email})`,
    }));

  // Keep a label for the current value while the list loads
  const fallback = currentAssignee?._id ?? user.id;
  if (!items.some((i) => i.value === fallback)) {
    items.push({ value: fallback, label: currentAssignee?.name ?? "Me" });
  }

  return (
    <Select items={items} value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function TaskForm({ task, leadId, onDone }) {
  const { user, isAdmin } = useAuth();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const isEdit = !!task;

  const initialAssignee = task?.assignedTo?._id ?? user.id;

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      dueDate: toDateTimeLocal(task?.dueDate),
      assignedTo: initialAssignee,
    },
  });

  const onSubmit = async (values) => {
    const { assignedTo, dueDate, ...rest } = values;
    const payload = { ...rest, dueDate: new Date(dueDate).toISOString() };

    // Only admins can assign to others, and only send it when it actually changed
    if (isAdmin && assignedTo !== initialAssignee)
      payload.assignedTo = assignedTo;

    try {
      if (isEdit) {
        await updateTask.mutateAsync({ id: task._id, data: payload });
      } else {
        await createTask.mutateAsync({ lead: leadId, ...payload });
      }
      onDone();
    } catch {
      // the mutation hook already showed the error toast; keep the dialog open
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="task-title">Title *</Label>
        <Input
          id="task-title"
          placeholder="e.g. Follow up on proposal"
          {...register("title")}
        />
        {errors.title && (
          <p className="text-sm text-destructive">{errors.title.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="task-description">Description</Label>
        <Textarea id="task-description" rows={3} {...register("description")} />
        {errors.description && (
          <p className="text-sm text-destructive">
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="task-due">Due date *</Label>
          <Input id="task-due" type="datetime-local" {...register("dueDate")} />
          {errors.dueDate && (
            <p className="text-sm text-destructive">{errors.dueDate.message}</p>
          )}
        </div>

        {isAdmin && (
          <div className="space-y-2">
            <Label>Assigned to</Label>
            <Controller
              control={control}
              name="assignedTo"
              render={({ field }) => (
                <TaskAssigneeSelect
                  value={field.value}
                  onChange={field.onChange}
                  currentAssignee={task?.assignedTo}
                />
              )}
            />
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        An email reminder is sent to the assignee once the due date passes
        (checked every 5 minutes), unless the task is completed first.
      </p>

      <div className="flex justify-end gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onDone}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : isEdit ? "Save changes" : "Create task"}
        </Button>
      </div>
    </form>
  );
}

// The form is only mounted while the dialog is open, so it starts fresh every time
export default function TaskFormDialog({ open, onOpenChange, task, leadId }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{task ? "Edit task" : "New task"}</DialogTitle>
          <DialogDescription>
            {task
              ? "Update this follow-up."
              : "Schedule a follow-up for this lead."}
          </DialogDescription>
        </DialogHeader>
        <TaskForm
          task={task}
          leadId={leadId ?? task?.lead?._id}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
