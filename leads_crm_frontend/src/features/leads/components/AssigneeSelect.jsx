import { useAuth } from "@/auth/useAuth";
import { useUsers } from "@/features/users/hooks/useUsers";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const UNASSIGNED = "unassigned";

// value: a user id, or UNASSIGNED
// currentAssignee: the lead's populated assignee ({ _id, name, email }) when editing
export default function AssigneeSelect({ value, onChange, currentAssignee }) {
  const { isAdmin } = useAuth();
  const { data } = useUsers({ enabled: isAdmin });

  let items = [{ value: UNASSIGNED, label: "Unassigned" }];
  let disabled = false;

  if (isAdmin) {
    items.push(
      ...(data?.users ?? [])
        .filter((u) => u.isApproved !== false)
        .map((u) => ({ value: u._id, label: `${u.name} (${u.email})` })),
    );
  } else {
    // Defense in depth: this component must never let a normal user assign leads.
    disabled = true;
  }

  // Make sure the current value always has a label (e.g. while the users list is still loading)
  if (currentAssignee && !items.some((i) => i.value === currentAssignee._id)) {
    items.push({ value: currentAssignee._id, label: currentAssignee.name });
  }

  return (
    <Select
      items={items}
      value={value}
      onValueChange={(v) => onChange(v ?? UNASSIGNED)}
      disabled={disabled}
    >
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
