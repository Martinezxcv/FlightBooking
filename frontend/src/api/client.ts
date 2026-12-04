import { ApiClientError, type ApiErrorPayload } from "../types/api";

const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080/api";

export async function apiRequest<T>(
    path: string,
    options: RequestInit = {}
): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers ?? {}),
        },
    });

    if (response.status === 204) {
        return undefined as T;
    }

    const text = await response.text();
    const data = text ? (JSON.parse(text) as unknown) : null;

    if (!response.ok) {
        const payload: ApiErrorPayload =
            typeof data === "object" && data !== null && "message" in data
                ? (data as ApiErrorPayload)
                : {
                    status: response.status,
                    error: response.statusText,
                    message: `HTTP ${response.status}`,
                };
        throw new ApiClientError(payload);
    }

    return data as T;
}