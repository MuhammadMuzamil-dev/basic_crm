import { useState } from "react";
import { Check, X } from "lucide-react";
import { useAuth } from "@/auth/useAuth";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDate } from "@/utils/formatDate";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { useUsers, useApproveUser, useRejectUser } from "../hooks/useUsers";
import UsersTable from "../components/UsersTable";

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { data, isLoading, isError, error, refetch } = useUsers();
  const approveUser = useApproveUser();
  const rejectUser = useRejectUser();
  const [rejecting, setRejecting] = useState(null); // the user being rejected

  const users = data?.users ?? [];
  const pending = users.filter((u) => u.isApproved === false);

  const confirmReject = () => {
    rejectUser.mutate(rejecting._id, { onSuccess: () => setRejecting(null) });
  };

  return (
    <>
      <PageHeader
        title="Users"
        description="Approve new signups and see everyone with access"
      />

      {isError ? (
        <EmptyState
          title="Couldn't load users"
          description={getErrorMessage(error)}
        >
          <Button variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </EmptyState>
      ) : (
        <div className="space-y-6">
          {pending.length > 0 && (
            <Card className="border-amber-300 dark:border-amber-700">
              <CardHeader>
                <CardTitle>Waiting for approval ({pending.length})</CardTitle>
                <CardDescription>
                  These people signed up and can&apos;t use the CRM until you
                  approve them.
                </CardDescription>
              </CardHeader>
              <CardContent className="divide-y">
                {pending.map((u) => (
                  <div
                    key={u._id}
                    className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-medium">{u.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {u.email} · Signed up {formatDate(u.createdAt)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => approveUser.mutate(u._id)}
                        disabled={
                          approveUser.isPending &&
                          approveUser.variables === u._id
                        }
                      >
                        <Check className="mr-1 h-4 w-4" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setRejecting(u)}
                      >
                        <X className="mr-1 h-4 w-4" />
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <UsersTable
            users={users}
            isLoading={isLoading}
            currentUserId={currentUser?.id}
          />
        </div>
      )}

      <ConfirmDialog
        open={!!rejecting}
        onOpenChange={(open) => !open && setRejecting(null)}
        title="Reject this signup?"
        description={`${rejecting?.name ?? "This person"}'s account will be deleted. They can sign up again later.`}
        confirmLabel="Reject and delete"
        destructive
        isLoading={rejectUser.isPending}
        onConfirm={confirmReject}
      />
    </>
  );
}
