import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ACTIVITY_TYPES } from "../constants";
import { useCreateActivity } from "../hooks/useActivities";

// Same limits as the backend Activity model
const schema = z.object({
  type: z.enum(ACTIVITY_TYPES.map((t) => t.value)),
  content: z
    .string()
    .trim()
    .min(1, "Write something first")
    .max(2000, "Max 2000 characters"),
});

export default function ActivityForm({ leadId }) {
  const createActivity = useCreateActivity();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { type: "note", content: "" },
  });

  const onSubmit = async (values) => {
    try {
      await createActivity.mutateAsync({ lead: leadId, ...values });
      reset({ type: values.type, content: "" }); // keep the chosen type
    } catch {
      // the mutation hook already showed the error toast
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <Select
            items={ACTIVITY_TYPES}
            value={field.value}
            onValueChange={field.onChange}
          >
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ACTIVITY_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />

      <div className="space-y-1">
        <Textarea
          rows={3}
          placeholder="What happened? Add a note, call summary, or meeting details..."
          {...register("content")}
        />
        {errors.content && (
          <p className="text-sm text-destructive">{errors.content.message}</p>
        )}
      </div>

      <div className="flex justify-end">
        <Button type="submit" size="sm" disabled={isSubmitting}>
          {isSubmitting ? "Adding..." : "Add activity"}
        </Button>
      </div>
    </form>
  );
}
