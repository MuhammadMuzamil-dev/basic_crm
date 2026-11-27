import { useState } from "react";
import { useAuth } from "@/auth/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { useLeadActivities, useDeleteActivity } from "../hooks/useActivities";
import ActivityForm from "./ActivityForm";
import ActivityItem from "./ActivityItem";

export default function ActivityTimeline({ leadId }) {
  const { user, isAdmin } = useAuth();
  const { data, isLoading, isError, error, refetch } =
    useLeadActivities(leadId);
  const deleteActivity = useDeleteActivity();
  const [deleting, setDeleting] = useState(null);

  const activities = data?.activities ?? [];

  // Admins can delete any manual activity, others only their own.
  // Status-change history can never be deleted.
  const canDelete = (activity) =>
    activity.type !== "status_change" &&
    (isAdmin || activity.createdBy?._id === user.id);

  const confirmDelete = () => {
    deleteActivity.mutate(deleting._id, { onSuccess: () => setDeleting(null) });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <ActivityForm leadId={leadId} />

        <div className="space-y-5 border-t pt-5">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
            ))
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
          ) : activities.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground">
              No activity yet. Add the first note above.
            </p>
          ) : (
            activities.map((activity) => (
              <ActivityItem
                key={activity._id}
                activity={activity}
                canDelete={canDelete(activity)}
                onDelete={setDeleting}
              />
            ))
          )}
        </div>
      </CardContent>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this activity?"
        description="This can't be undone."
        confirmLabel="Delete"
        destructive
        isLoading={deleteActivity.isPending}
        onConfirm={confirmDelete}
      />
    </Card>
  );
}
