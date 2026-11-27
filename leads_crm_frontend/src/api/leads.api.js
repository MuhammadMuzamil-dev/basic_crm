import api from "./client";

export const getLeadsRequest = (params) =>
  api.get("/leads", { params }).then((res) => res.data); // { leads, total, page, pages }

export const getLeadRequest = (id) => api.get(`/leads/${id}`).then((res) => res.data); // { lead }

export const createLeadRequest = (data) => api.post("/leads", data).then((res) => res.data);

export const updateLeadRequest = ({ id, data }) =>
  api.patch(`/leads/${id}`, data).then((res) => res.data);

export const deleteLeadRequest = (id) => api.delete(`/leads/${id}`).then((res) => res.data);

// The browser sets the multipart Content-Type itself: don't set it by hand
export const importLeadsRequest = (file, assignedTo) => {
  const formData = new FormData();
  formData.append("file", file);
  if (assignedTo) formData.append("assignedTo", assignedTo);
  return api.post("/leads/import", formData).then((res) => res.data);
};

// Returns a Blob (the export needs the auth header, so it can't be a plain link)
export const exportLeadsRequest = (params) =>
  api.get("/leads/export", { params, responseType: "blob" }).then((res) => res.data);
export const downloadImportTemplateRequest = () =>
  api.get("/leads/import-template", { responseType: "blob" }).then((res) => res.data);
