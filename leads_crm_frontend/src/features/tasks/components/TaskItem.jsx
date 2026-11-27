import { Link } from "react-router-dom";
import { Check, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/utils/formatDate";

export default function TaskItem({
  task,
  onToggle,
  onEdit,
  onDelete,
  isToggling,
  showLead = false, // the Tasks page shows which lead a task belongs to
}) {
  const done = task.status === "completed";
  const overdue = !done && new Date(task.dueDate) < new Date();

  return (
    <div className="flex items-start gap-3 py-3">
      <button
        type="button"
        onClick={onToggle}
        disabled={isToggling}
        aria-label={done ? "Mark as pending" : "Mark as completed"}
        className={cn(
          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors disabled:opacity-50",
          done
            ? "border-primary bg-primary text-primary-foreground"
            : "border-muted-foreground/40 hover:border-primary",
        )}
      >
        {done && <Check className="h-3 w-3" />}
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-sm font-medium",
            done && "text-muted-foreground line-through",
          )}
        >
          {task.title}
        </p>
        {task.description && (
          <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-muted-foreground">
            {task.description}
          </p>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className={cn(overdue && "font-medium text-destructive")}>
            Due {formatDateTime(task.dueDate)}
            {overdue && " (overdue)"}
          </span>
          {showLead && task.lead && (
            <span>
              Lead:{" "}
              <Link
                to={`/leads/${task.lead._id}`}
                className="font-medium text-foreground hover:underline"
              >
                {task.lead.name}
              </Link>
            </span>
          )}
          {task.assignedTo?.name && (
            <span>Assigned to {task.assignedTo.name}</span>
          )}
        </div>
      </div>

      <div className="flex shrink-0">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          aria-label={`Edit ${task.title}`}
          onClick={() => onEdit(task)}
        >
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          aria-label={`Delete ${task.title}`}
          onClick={() => onDelete(task)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
