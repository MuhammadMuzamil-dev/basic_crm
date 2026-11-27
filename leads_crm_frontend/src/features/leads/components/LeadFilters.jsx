import { Search } from "lucide-react";
import { useAuth } from "@/auth/useAuth";
import { useUsers } from "@/features/users/hooks/useUsers";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LEAD_STATUSES } from "../constants";

// "all" is a placeholder value meaning "no status filter"
const STATUS_ITEMS = [
  { value: "all", label: "All statuses" },
  ...LEAD_STATUSES.map(({ value, label }) => ({ value, label })),
];

export default function LeadFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  assignee,
  onAssigneeChange,
}) {
  const { isAdmin } = useAuth();
  const { data } = useUsers({ enabled: isAdmin });
  const users = (data?.users ?? []).filter((u) => u.isApproved !== false);
  const assigneeItems = [
    { value: "all", label: "All assignees" },
    ...users.map((u) => ({ value: u._id, label: u.name })),
  ];
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row">
      <div className="relative flex-1 sm:max-w-sm">
        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search name, email, company or phone"
          className="pl-8"
        />
      </div>

      <Select
        items={STATUS_ITEMS}
        value={status}
        onValueChange={(v) => onStatusChange(v ?? "all")}
      >
        <SelectTrigger className="w-full sm:w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATUS_ITEMS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isAdmin && (
        <Select items={assigneeItems} value={assignee} onValueChange={(v) => onAssigneeChange(v ?? "all")}>
          <SelectTrigger className="w-full sm:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            {assigneeItems.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
