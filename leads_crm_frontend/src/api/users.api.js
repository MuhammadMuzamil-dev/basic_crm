import api from "./client";

export const getUsersRequest = () => api.get("/users").then((res) => res.data); // { users }

export const createUserRequest = (data) => api.post("/users", data).then((res) => res.data);

export const updateUserRoleRequest = ({ id, role }) =>
  api.patch(`/users/${id}/role`, { role }).then((res) => res.data);

export const deleteUserRequest = (id) => api.delete(`/users/${id}`).then((res) => res.data);

export const approveUserRequest = (id) =>
  api.patch(`/users/${id}/approve`).then((res) => res.data);