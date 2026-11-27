import { useMemo, useState } from "react";
import { Plus, Target, Upload } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import DataPagination from "@/components/shared/DataPagination";
import { Button } from "@/components/ui/button";
import { useDebounce } from "@/hooks/useDebounce";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { useLeads } from "../hooks/useLeads";
import LeadFilters from "../components/LeadFilters";
import LeadsTable from "../components/LeadsTable";
import LeadFormDialog from "../components/LeadFormDialog";
import ImportLeadsDialog from "../components/ImportLeadsDialog";
import ExportLeadsButton from "../components/ExportLeadsButton";

const PAGE_SIZE = 10;

export default function LeadsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const [importOpen, setImportOpen] = useState(false);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null); // null = creating a new lead

  const debouncedSearch = useDebounce(search, 400);
  const cleanSearch = debouncedSearch.trim();

  const params = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      status: status === "all" ? undefined : status,
      assignedTo: assignee === "all" ? undefined : assignee,
      search: cleanSearch || undefined,
    }),
    [page, status, assignee, cleanSearch],
  );

  const { data, isLoading, isError, error, refetch, isFetching } =
    useLeads(params);

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };
  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(1);
  };

  const openCreate = () => {
    setEditingLead(null);
    setFormOpen(true);
  };
  const openEdit = (lead) => {
    setEditingLead(lead);
    setFormOpen(true);
  };

  const leads = data?.leads ?? [];
  const hasFilters = status !== "all" || assignee !== "all" || cleanSearch !== "";

  return (
    <>
      <PageHeader title="Leads" description="Manage and track your leads">
        <ExportLeadsButton filters={{ status: params.status, assignedTo: params.assignedTo, search: params.search }} />
        <Button variant="outline" onClick={() => setImportOpen(true)}>
          <Upload className="mr-1 h-4 w-4" /> Import leads
        </Button>
        <Button onClick={openCreate}>
          <Plus className="mr-1 h-4 w-4" />
          New lead
        </Button>
      </PageHeader>

      <LeadFilters
        search={search}
        onSearchChange={handleSearchChange}
        status={status}
        onStatusChange={handleStatusChange}
        assignee={assignee}
        onAssigneeChange={(value) => { setAssignee(value); setPage(1); }}
      />

      {isError ? (
        <EmptyState
          title="Couldn't load leads"
          description={getErrorMessage(error)}
        >
          <Button variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </EmptyState>
      ) : !isLoading && leads.length === 0 ? (
        <EmptyState
          icon={Target}
          title={hasFilters ? "No leads match your filters" : "No leads yet"}
          description={
            hasFilters
              ? "Try a different search or status."
              : "Create your first lead to get started."
          }
        >
          {!hasFilters && <Button onClick={openCreate}>Create lead</Button>}
        </EmptyState>
      ) : (
        <div
          className={
            isFetching && !isLoading ? "opacity-60 transition-opacity" : ""
          }
        >
          <LeadsTable leads={leads} isLoading={isLoading} onEdit={openEdit} />
          <DataPagination
            page={data?.page ?? page}
            pages={data?.pages ?? 1}
            total={data?.total ?? 0}
            label="leads"
            onPageChange={setPage}
          />
        </div>
      )}

      <ImportLeadsDialog open={importOpen} onOpenChange={setImportOpen} />
      <LeadFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        lead={editingLead}
      />
    </>
  );
}
