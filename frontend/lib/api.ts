import axios from "axios";

const createApi = (baseURL?: string) => {
  const instance = axios.create({
    baseURL,
    withCredentials: true,
    headers: {
      "Content-Type": "application/json",
    },
  });

  let refreshPromise: Promise<unknown> | null = null;

  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const request = error.config;

      if (
        error.response?.status !== 401 ||
        !request ||
        request._retry ||
        request.url?.includes("/auth/refresh") ||
        request.url?.includes("/auth/login")
      ) {
        return Promise.reject(error);
      }

      request._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = api.post("/auth/refresh").finally(() => {
            refreshPromise = null;
          });
        }

        await refreshPromise;

        return instance(request);
      } catch (refreshError) {
        if (typeof window !== "undefined") {
          window.location.replace("/login");
        }

        return Promise.reject(refreshError);
      }
    },
  );

  return instance;
};

export const api = createApi(process.env.NEXT_PUBLIC_API_URL);

export const chatApi = createApi(process.env.NEXT_PUBLIC_CHAT_API_URL);
