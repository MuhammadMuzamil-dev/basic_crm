import api from "./client";

export const getLeadActivitiesRequest = (leadId) =>
  api.get(`/activities/lead/${leadId}`).then((res) => res.data); // { activities }

export const createActivityRequest = (data) =>
  api.post("/activities", data).then((res) => res.data);

export const deleteActivityRequest = (id) =>
  api.delete(`/activities/${id}`).then((res) => res.data);