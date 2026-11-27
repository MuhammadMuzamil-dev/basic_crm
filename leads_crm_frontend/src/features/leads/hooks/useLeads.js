import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getLeadsRequest,
  getLeadRequest,
  createLeadRequest,
  updateLeadRequest,
  deleteLeadRequest,
} from "@/api/leads.api";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { activityKeys } from "@/features/activities/hooks/useActivities";

export const leadKeys = {
  all: ["leads"],
  list: (params) => ["leads", "list", params],
  detail: (id) => ["leads", "detail", id],
};

export const useLeads = (params) =>
  useQuery({
    queryKey: leadKeys.list(params),
    queryFn: () => getLeadsRequest(params),
    placeholderData: keepPreviousData,
  });

export const useLead = (id) =>
  useQuery({
    queryKey: leadKeys.detail(id),
    queryFn: () => getLeadRequest(id),
    enabled: !!id,
  });

// Invalidating ["leads"] refreshes both the list and any open detail view
export const useCreateLead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createLeadRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leadKeys.all });
      toast.success("Lead created");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
};

export const useUpdateLead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateLeadRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leadKeys.all });
      queryClient.invalidateQueries({ queryKey: activityKeys.all });
      toast.success("Lead updated");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
};

export const useDeleteLead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteLeadRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leadKeys.all });
      toast.success("Lead deleted");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
};