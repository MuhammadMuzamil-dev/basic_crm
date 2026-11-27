import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { useTasks, useUpdateTask, useDeleteTask } from "../hooks/useTasks";
import TaskItem from "./TaskItem";
import TaskFormDialog from "./TaskFormDialog";

export default function TaskList({ leadId }) {
  const { data, isLoading, isError, error, refetch } = useTasks({
    lead: leadId,
  });
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null); // null = creating a new task
  const [deleting, setDeleting] = useState(null);

  // Pending tasks first (the server already sorts by due date), completed ones last
  const tasks = useMemo(
    () =>
      [...(data?.tasks ?? [])].sort(
        (a, b) => (a.status === "completed") - (b.status === "completed"),
      ),
    [data],
  );

  const openCreate = () => {
    setEditingTask(null);
    setFormOpen(true);
  };
  const openEdit = (task) => {
    setEditingTask(task);
    setFormOpen(true);
  };

  const toggle = (task) =>
    updateTask.mutate({
      id: task._id,
      data: { status: task.status === "completed" ? "pending" : "completed" },
    });

  const confirmDelete = () => {
    deleteTask.mutate(deleting._id, { onSuccess: () => setDeleting(null) });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Tasks</CardTitle>
        <Button size="sm" onClick={openCreate}>
          <Plus className="mr-1 h-4 w-4" />
          Add task
        </Button>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="h-5 w-5 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="text-center text-sm">
            <p className="text-muted-foreground">{getErrorMessage(error)}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => refetch()}
            >
              Try again
            </Button>
          </div>
        ) : tasks.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">
            No tasks for this lead yet.
          </p>
        ) : (
          <div className="divide-y">
            {tasks.map((task) => (
              <TaskItem
                key={task._id}
                task={task}
                onToggle={() => toggle(task)}
                onEdit={openEdit}
                onDelete={setDeleting}
                isToggling={
                  updateTask.isPending && updateTask.variables?.id === task._id
                }
              />
            ))}
          </div>
        )}
      </CardContent>

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        task={editingTask}
        leadId={leadId}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this task?"
        description="This can't be undone."
        confirmLabel="Delete"
        destructive
        isLoading={deleteTask.isPending}
        onConfirm={confirmDelete}
      />
    </Card>
  );
}
