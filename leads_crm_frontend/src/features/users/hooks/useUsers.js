import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getUsersRequest, approveUserRequest, deleteUserRequest } from "@/api/users.api";
import { getErrorMessage } from "@/utils/getErrorMessage";

export const userKeys = {
  all: ["users"],
};

// The users endpoint is admin-only, so callers pass enabled: isAdmin
export const useUsers = ({ enabled = true, refetchInterval } = {}) =>
  useQuery({
    queryKey: userKeys.all,
    queryFn: getUsersRequest,
    enabled,
    staleTime: 60 * 1000,
    refetchInterval,
  });

export const useApproveUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: approveUserRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
      toast.success("User approved");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
};

// Rejecting a signup deletes the account (the person can sign up again)
export const useRejectUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteUserRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
      toast.success("Signup rejected and removed");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
};