import api from "./client";

export const getTasksRequest = (params) =>
  api.get("/tasks", { params }).then((res) => res.data); // { tasks }

export const createTaskRequest = (data) => api.post("/tasks", data).then((res) => res.data);

export const updateTaskRequest = ({ id, data }) =>
  api.patch(`/tasks/${id}`, data).then((res) => res.data);

export const deleteTaskRequest = (id) => api.delete(`/tasks/${id}`).then((res) => res.data);