import { useAuth } from "@/auth/useAuth";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LEAD_STATUSES } from "../constants";
import { useCreateLead, useUpdateLead } from "../hooks/useLeads";
import AssigneeSelect, { UNASSIGNED } from "./AssigneeSelect";

// Same limits as the backend Lead model
const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Max 100 characters"),
  email: z
    .string()
    .trim()
    .max(150, "Max 150 characters")
    .refine((v) => v === "" || /^\S+@\S+\.\S+$/.test(v), "Enter a valid email"),
  phone: z.string().trim().max(30, "Max 30 characters"),
  company: z.string().trim().max(150, "Max 150 characters"),
  source: z.string().trim().max(100, "Max 100 characters"),
  status: z.enum(LEAD_STATUSES.map((s) => s.value)),
  assignedTo: z.string(),
});

const STATUS_ITEMS = LEAD_STATUSES.map(({ value, label }) => ({
  value,
  label,
}));

function LeadForm({ lead, onDone }) {
  const { isAdmin } = useAuth();
  const createLead = useCreateLead();
  const updateLead = useUpdateLead();
  const isEdit = !!lead;

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: lead?.name ?? "",
      email: lead?.email ?? "",
      phone: lead?.phone ?? "",
      company: lead?.company ?? "",
      source: lead?.source ?? "",
      status: lead?.status ?? "new",
      assignedTo: lead?.assignedTo?._id ?? UNASSIGNED,
    },
  });

  const onSubmit = async (values) => {
    const { assignedTo, ...fields } = values;

    const assigned = assignedTo === UNASSIGNED ? null : assignedTo;
    const initial = lead?.assignedTo?._id ?? null;

    // Only admins may send an assignee change. Server enforces this too.
    const payload =
      isAdmin && assigned !== initial ? { ...fields, assignedTo: assigned } : fields;

    try {
      if (isEdit) {
        await updateLead.mutateAsync({ id: lead._id, data: payload });
      } else {
        await createLead.mutateAsync(payload);
      }
      onDone();
    } catch {
      // the mutation hook already showed the error toast; keep the dialog open
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="name">Name *</Label>
        <Input id="name" {...register("name")} />
        {errors.name && (
          <p className="text-sm text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" {...register("email")} />
          {errors.email && (
            <p className="text-sm text-destructive">{errors.email.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" {...register("phone")} />
          {errors.phone && (
            <p className="text-sm text-destructive">{errors.phone.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="company">Company</Label>
          <Input id="company" {...register("company")} />
          {errors.company && (
            <p className="text-sm text-destructive">{errors.company.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="source">Source</Label>
          <Input
            id="source"
            placeholder="e.g. Website, Referral"
            {...register("source")}
          />
          {errors.source && (
            <p className="text-sm text-destructive">{errors.source.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Status</Label>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <Select
                items={STATUS_ITEMS}
                value={field.value}
                onValueChange={field.onChange}
              >
                <SelectTrigger className="w-full">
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
            )}
          />
        </div>

        {isAdmin && <div className="space-y-2">
          <Label>Assigned to (Admin only)</Label>
          <Controller
            control={control}
            name="assignedTo"
            render={({ field }) => (
              <AssigneeSelect
                value={field.value}
                onChange={field.onChange}
                currentAssignee={lead?.assignedTo}
              />
            )}
          />
        </div>}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onDone}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : isEdit ? "Save changes" : "Create lead"}
        </Button>
      </div>
    </form>
  );
}

// The form is only mounted while the dialog is open, so it starts fresh every time
export default function LeadFormDialog({ open, onOpenChange, lead }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{lead ? "Edit lead" : "New lead"}</DialogTitle>
          <DialogDescription>
            {lead
              ? "Update this lead's details."
              : "Add a new lead to your pipeline."}
          </DialogDescription>
        </DialogHeader>
        <LeadForm lead={lead} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
