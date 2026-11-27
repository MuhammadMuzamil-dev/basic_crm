import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Target, Trash2 } from "lucide-react";
import { useAuth } from "@/auth/useAuth";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/utils/getErrorMessage";
import ActivityTimeline from "@/features/activities/components/ActivityTimeline";
import TaskList from "@/features/tasks/components/TaskList";
import { useLead, useDeleteLead } from "../hooks/useLeads";
import LeadInfoCard from "../components/LeadInfoCard";
import LeadFormDialog from "../components/LeadFormDialog";

export default function LeadDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const { data, isLoading, isError, error, refetch } = useLead(id);
  const deleteLead = useDeleteLead();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const lead = data?.lead;

  const backLink = (
    <Link
      to="/leads"
      className={buttonVariants({ variant: "ghost", size: "sm" }) + " mb-4"}
    >
      <ArrowLeft className="mr-1 h-4 w-4" />
      Back to leads
    </Link>
  );

  if (isLoading) {
    return (
      <>
        {backLink}
        <Skeleton className="mb-6 h-8 w-64" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 lg:col-span-1" />
          <div className="space-y-6 lg:col-span-2">
            <Skeleton className="h-48" />
            <Skeleton className="h-72" />
          </div>
        </div>
      </>
    );
  }

  if (isError) {
    // 404 = not found or not yours; 400 = malformed id in the URL
    const notFound = [400, 404].includes(error?.response?.status);

    return (
      <>
        {backLink}
        <EmptyState
          icon={Target}
          title={notFound ? "Lead not found" : "Couldn't load this lead"}
          description={
            notFound
              ? "It may have been deleted, or you don't have access to it."
              : getErrorMessage(error)
          }
        >
          {!notFound && (
            <Button variant="outline" onClick={() => refetch()}>
              Try again
            </Button>
          )}
        </EmptyState>
      </>
    );
  }

  const confirmDelete = () => {
    deleteLead.mutate(lead._id, {
      onSuccess: () => navigate("/leads", { replace: true }),
    });
  };

  return (
    <>
      {backLink}

      <PageHeader title={lead.name} description={lead.company || undefined}>
        <Button variant="outline" onClick={() => setEditOpen(true)}>
          <Pencil className="mr-1 h-4 w-4" />
          Edit
        </Button>
        {isAdmin && (
          <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="mr-1 h-4 w-4" />
            Delete
          </Button>
        )}
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <LeadInfoCard lead={lead} />
        </div>
        <div className="space-y-6 lg:col-span-2">
          <TaskList leadId={lead._id} />
          <ActivityTimeline leadId={lead._id} />
        </div>
      </div>

      <LeadFormDialog open={editOpen} onOpenChange={setEditOpen} lead={lead} />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this lead?"
        description={`"${lead.name}" and all of its activities and tasks will be permanently deleted.`}
        confirmLabel="Delete lead"
        destructive
        isLoading={deleteLead.isPending}
        onConfirm={confirmDelete}
      />
    </>
  );
}
