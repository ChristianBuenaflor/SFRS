// src/utils/api.ts
const BASE_URL = "https://www.rheycrystalconstructionservices.com/snl-sfrs/backend/public/api";

interface ApiOptions extends RequestInit {
    body?: any;
}

async function api<T = any>(endpoint: string, options: ApiOptions = {}): Promise<T> {
    const token = localStorage.getItem("token");

    const headers: HeadersInit = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...(options.headers || {}),
    };

    const config: RequestInit = {
        method: options.method || "GET",
        headers,
        body:
            options.body instanceof FormData
                ? options.body
                : typeof options.body === "string" || !options.body
                    ? options.body
                    : JSON.stringify(options.body),
    };

    const response = await fetch(`${BASE_URL}${endpoint}`, config);

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP Error: ${response.status}`);
    }

    return response.json() as Promise<T>;
}

export default api;
