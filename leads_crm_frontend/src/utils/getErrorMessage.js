// Reads the backend's { message } shape
export const getErrorMessage = (error, fallback = "Something went wrong") => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === "ERR_NETWORK") {
    return "Cannot reach the server. Is the backend running?";
  }
  return error?.message || fallback;
};