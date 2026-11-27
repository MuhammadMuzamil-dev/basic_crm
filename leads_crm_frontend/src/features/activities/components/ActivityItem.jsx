import {
  ArrowRightLeft,
  Mail,
  Phone,
  StickyNote,
  Trash2,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/utils/formatDate";

const ICONS = {
  note: StickyNote,
  call: Phone,
  email: Mail,
  meeting: Users,
  status_change: ArrowRightLeft,
};

const LABELS = {
  note: "Note",
  call: "Call",
  email: "Email",
  meeting: "Meeting",
  status_change: "Status change",
};

export default function ActivityItem({ activity, canDelete, onDelete }) {
  const Icon = ICONS[activity.type] || StickyNote;
  const isSystem = activity.type === "status_change";

  return (
    <div className="flex gap-3">
      <div
        className={cn(
          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
          isSystem
            ? "bg-muted text-muted-foreground"
            : "bg-primary/10 text-primary",
        )}
      >
        <Icon className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm">
            <span className="font-medium">
              {LABELS[activity.type] || activity.type}
            </span>
            <span className="text-muted-foreground">
              {" · "}
              {activity.createdBy?.name || "Deleted user"}
              {" · "}
              {formatDateTime(activity.createdAt)}
            </span>
          </p>

          {canDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0"
              aria-label="Delete activity"
              onClick={() => onDelete(activity)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>

        <p
          className={cn(
            "mt-1 whitespace-pre-wrap break-words text-sm",
            isSystem && "text-muted-foreground",
          )}
        >
          {activity.content}
        </p>
      </div>
    </div>
  );
}
