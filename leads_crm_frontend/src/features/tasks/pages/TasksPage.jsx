import { useEffect, useMemo, useState } from "react";
import { ListChecks } from "lucide-react";
import { useAuth } from "@/auth/useAuth";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import SegmentedControl from "@/components/shared/SegmentedControl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { useTasks, useUpdateTask, useDeleteTask } from "../hooks/useTasks";
import TaskItem from "../components/TaskItem";
import TaskFormDialog from "../components/TaskFormDialog";

const SCOPE_OPTIONS = [
  { value: "mine", label: "My tasks" },
  { value: "all", label: "All tasks" },
];

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "completed", label: "Completed" },
  { value: "all", label: "All" },
];

function TaskGroup({
  title,
  titleClassName,
  tasks,
  togglingId,
  onToggle,
  onEdit,
  onDelete,
}) {
  if (tasks.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className={titleClassName}>
          {title} ({tasks.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="divide-y">
        {tasks.map((task) => (
          <TaskItem
            key={task._id}
            task={task}
            showLead
            onToggle={() => onToggle(task)}
            onEdit={onEdit}
            onDelete={onDelete}
            isToggling={togglingId === task._id}
          />
        ))}
      </CardContent>
    </Card>
  );
}

export default function TasksPage() {
  const { isAdmin } = useAuth();

  const [scope, setScope] = useState("mine");
  const [status, setStatus] = useState("pending");

  // Re-evaluate overdue / today every minute so groups stay correct on a page left open
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const params = useMemo(
    () => ({
      mine: scope === "mine" ? true : undefined,
      status: status === "all" ? undefined : status,
    }),
    [scope, status],
  );

  const { data, isLoading, isError, error, refetch } = useTasks(params);
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deleting, setDeleting] = useState(null);

  // Split by status and due date (browser's local time; "today" ends at local midnight)
  const { overdue, today, upcoming, completed, total } = useMemo(() => {
    const tasks = data?.tasks ?? [];
    const nowDate = new Date(now);
    const endOfToday = new Date(nowDate);
    endOfToday.setHours(23, 59, 59, 999);

    const groups = { overdue: [], today: [], upcoming: [], completed: [] };

    for (const task of tasks) {
      if (task.status === "completed") {
        groups.completed.push(task);
        continue;
      }
      const due = new Date(task.dueDate);
      if (due < nowDate) groups.overdue.push(task);
      else if (due <= endOfToday) groups.today.push(task);
      else groups.upcoming.push(task);
    }

    // The server sorts by due date ascending, which suits pending groups.
    // Completed tasks read better with the most recent first.
    groups.completed.sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate));

    return { ...groups, total: tasks.length };
  }, [data, now]);

  const toggle = (task) =>
    updateTask.mutate({
      id: task._id,
      data: { status: task.status === "completed" ? "pending" : "completed" },
    });

  const openEdit = (task) => {
    setEditingTask(task);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    deleteTask.mutate(deleting._id, { onSuccess: () => setDeleting(null) });
  };

  const togglingId = updateTask.isPending ? updateTask.variables?.id : null;

  const description =
    scope === "mine"
      ? "Tasks assigned to you"
      : isAdmin
        ? "Every task across the CRM"
        : "Tasks assigned to or created by you";

  const emptyTitle =
    status === "pending"
      ? "No pending tasks"
      : status === "completed"
        ? "No completed tasks"
        : "No tasks yet";

  const groupProps = {
    togglingId,
    onToggle: toggle,
    onEdit: openEdit,
    onDelete: setDeleting,
  };

  return (
    <>
      <PageHeader title="Tasks" description={description} />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl
          aria-label="Task scope"
          options={SCOPE_OPTIONS}
          value={scope}
          onChange={setScope}
        />
        <SegmentedControl
          aria-label="Task status"
          options={STATUS_OPTIONS}
          value={status}
          onChange={setStatus}
        />
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="space-y-4 pt-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="h-5 w-5 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-56" />
                  <Skeleton className="h-3 w-40" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : isError ? (
        <EmptyState
          title="Couldn't load tasks"
          description={getErrorMessage(error)}
        >
          <Button variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </EmptyState>
      ) : total === 0 ? (
        <EmptyState
          icon={ListChecks}
          title={emptyTitle}
          description="Tasks are created from a lead's page: open a lead and click Add task."
        />
      ) : (
        <div className="space-y-6">
          <TaskGroup
            title="Overdue"
            titleClassName="text-destructive"
            tasks={overdue}
            {...groupProps}
          />
          <TaskGroup title="Due today" tasks={today} {...groupProps} />
          <TaskGroup title="Upcoming" tasks={upcoming} {...groupProps} />
          <TaskGroup title="Completed" tasks={completed} {...groupProps} />
        </div>
      )}

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        task={editingTask}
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
    </>
  );
}
