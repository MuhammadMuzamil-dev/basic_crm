import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getTasksRequest,
  createTaskRequest,
  updateTaskRequest,
  deleteTaskRequest,
} from "@/api/tasks.api";
import { getErrorMessage } from "@/utils/getErrorMessage";

export const taskKeys = {
  all: ["tasks"],
  list: (params) => ["tasks", "list", params],
};

export const useTasks = (params, { enabled = true } = {}) =>
  useQuery({
    queryKey: taskKeys.list(params),
    queryFn: () => getTasksRequest(params),
    enabled,
  });

export const useCreateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTaskRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
      toast.success("Task created");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
};

export const useUpdateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateTaskRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
      toast.success("Task updated");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
};

export const useDeleteTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteTaskRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
      toast.success("Task deleted");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
};