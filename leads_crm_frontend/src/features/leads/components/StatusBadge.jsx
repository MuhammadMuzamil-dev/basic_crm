import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { getStatusMeta } from "../constants";

export default function StatusBadge({ status }) {
  const meta = getStatusMeta(status);

  return (
    <Badge
      variant="secondary"
      className={cn("border-transparent", meta.className)}
    >
      {meta.label}
    </Badge>
  );
}
