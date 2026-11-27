import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getLeadActivitiesRequest,
  createActivityRequest,
  deleteActivityRequest,
} from "@/api/activities.api";
import { getErrorMessage } from "@/utils/getErrorMessage";

export const activityKeys = {
  all: ["activities"],
  lead: (leadId) => ["activities", "lead", leadId],
};

export const useLeadActivities = (leadId) =>
  useQuery({
    queryKey: activityKeys.lead(leadId),
    queryFn: () => getLeadActivitiesRequest(leadId),
    enabled: !!leadId,
  });

export const useCreateActivity = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createActivityRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: activityKeys.all });
      toast.success("Activity added");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
};

export const useDeleteActivity = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteActivityRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: activityKeys.all });
      toast.success("Activity deleted");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
};