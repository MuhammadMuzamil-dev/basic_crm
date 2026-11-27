import { useState } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/auth/useAuth";
import { useUsers } from "@/features/users/hooks/useUsers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { importLeadsRequest, downloadImportTemplateRequest } from "@/api/leads.api";
import { useQueryClient } from "@tanstack/react-query";
import { leadKeys } from "../hooks/useLeads";
import { saveBlob } from "@/utils/downloadBlob";

const ALLOWED = ["csv", "xls", "xlsx"];

export default function ImportLeadsDialog({ open, onOpenChange }) {
  const { isAdmin } = useAuth();
  const { data: usersData } = useUsers({ enabled: isAdmin && open });
  const queryClient = useQueryClient();
  const [file, setFile] = useState(null);
  const [assignee, setAssignee] = useState("unassigned");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const close = (next) => {
    if (busy && !next) return;
    if (!next) {
      setFile(null);
      setAssignee("unassigned");
      setResult(null);
    }
    onOpenChange(next);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!file || !ALLOWED.includes(file.name.split(".").pop().toLowerCase())) {
      toast.error("Choose a CSV, XLSX or XLS file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Maximum file size is 5 MB");
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const data = await importLeadsRequest(file, isAdmin && assignee !== "unassigned" ? assignee : undefined);
      setResult(data);
      setFile(null);
      await queryClient.invalidateQueries({ queryKey: leadKeys.all });
      toast.success(`Imported ${data.imported} leads`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const downloadTemplate = async () => {
    try {
      saveBlob(await downloadImportTemplateRequest(), "leads-import-template.csv");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const users = (usersData?.users || []).filter((user) => user.isApproved !== false);
  const items = [
    { value: "unassigned", label: "Leave unassigned" },
    ...users.map((user) => ({ value: user._id, label: `${user.name} (${user.email})` })),
  ];

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import leads</DialogTitle>
          <DialogDescription>
            Upload a CSV, XLSX or XLS file from your computer. The first worksheet is imported.
            Up to 5 MB / 5,000 rows; name is required.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="lead-import-file">Lead file</Label>
            <Input
              key={result ? "completed" : "select"}
              id="lead-import-file"
              type="file"
              accept=".csv,.xlsx,.xls"
              disabled={busy}
              onChange={(e) => { setFile(e.target.files?.[0] || null); setResult(null); }}
            />
            <p className="text-xs text-muted-foreground">
              Supported headers: name, email, phone, company, source, status. Duplicate emails/phones are skipped.
            </p>
          </div>
          {isAdmin && (
            <div className="space-y-2">
              <Label>Assign imported leads to (Admin only)</Label>
              <Select items={items} value={assignee} onValueChange={(v) => setAssignee(v ?? "unassigned")} disabled={busy}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {items.map((user) => (
                    <SelectItem key={user.value} value={user.value}>{user.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {result && (
            <div role="status" className="space-y-2 rounded-lg border p-3 text-sm">
              <div className="flex items-center gap-2 font-medium"><FileSpreadsheet className="size-4" /> Import complete</div>
              <p>{result.imported} imported · {result.skippedCount} skipped · {result.totalRows} processed.</p>
              {!!result.skipped?.length && (
                <div className="max-h-28 overflow-y-auto text-xs text-muted-foreground">
                  {result.skipped.map((item, index) => (
                    <p key={`${item.row}-${index}`}>Row {item.row}: {item.reason}</p>
                  ))}
                  {result.skippedCount > result.skipped.length && <p>Showing the first {result.skipped.length} skipped rows.</p>}
                </div>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button type="button" variant="outline" onClick={downloadTemplate} disabled={busy}>
              <Download className="mr-1 size-4" /> Sample CSV
            </Button>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" disabled={busy} onClick={() => close(false)}>Close</Button>
              <Button type="submit" disabled={busy || !file}>
                <Upload className="mr-1 size-4" /> {busy ? "Importing..." : "Import file"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
