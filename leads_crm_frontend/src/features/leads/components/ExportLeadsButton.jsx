import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { exportLeadsRequest } from "@/api/leads.api";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { saveBlob } from "@/utils/downloadBlob";

export default function ExportLeadsButton({ filters }) {
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try {
      saveBlob(await exportLeadsRequest(filters), "leads.csv");
      toast.success("Leads CSV downloaded");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button variant="outline" onClick={download} disabled={busy}>
      <Download className="mr-1 h-4 w-4" /> {busy ? "Exporting..." : "Export CSV"}
    </Button>
  );
}
