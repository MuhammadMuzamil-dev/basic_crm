// The access token lives in memory only: never in localStorage.
// A page reload clears it, and AuthProvider restores it via /auth/refresh.
let accessToken = null;

export const getAccessToken = () => accessToken;
export const setAccessToken = (token) => {
  accessToken = token;
};
export const clearAccessToken = () => {
  accessToken = null;
};