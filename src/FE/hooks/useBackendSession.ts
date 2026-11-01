import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, type BackendUser } from "@/FE/lib/backend-api";

const SESSION_KEY = ["backend-session"];

// Phiên đăng nhập của backend (cookie sessionToken, đăng nhập bằng Google).
// Không có phiên hợp lệ thì user = null, không coi là lỗi.
export function useBackendSession() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: SESSION_KEY,
    queryFn: async (): Promise<BackendUser | null> => {
      try {
        const data = await api.get<{ user: BackendUser }>("/auth/check-login");
        return data.user;
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403))
          return null;
        throw error;
      }
    },
    retry: false,
    staleTime: 5 * 60_000,
  });

  const signInWithGoogle = async (token: string) => {
    const data = await api.post<{ user: BackendUser }>("/auth/google", { token });
    queryClient.setQueryData(SESSION_KEY, data.user);
    return data.user;
  };

  const signOut = async () => {
    await api.post("/auth/logout");
    queryClient.clear();
    queryClient.setQueryData(SESSION_KEY, null);
  };

  return {
    user: query.data ?? null,
    isLoading: query.isLoading,
    signInWithGoogle,
    signOut,
  };
}
