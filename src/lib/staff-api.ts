import "server-only";

import { auth } from "@clerk/nextjs/server";

/** Send a request with the current Clerk token, or return null when the session is missing. */
export async function requestStaffApi(path: string, options: RequestInit = {}): Promise<Response | null> {
  const { userId, getToken } = await auth();
  if (!userId) {
    return null;
  }

  const token = await getToken();
  if (!token) {
    return null;
  }

  const endpoint = new URL(path, process.env.VOXFLOW_API_URL || "http://127.0.0.1:8000");
  const loopbackHosts = ["localhost", "127.0.0.1", "[::1]"];
  const usesHttps = endpoint.protocol === "https:";
  const usesLocalHttp = endpoint.protocol === "http:" && loopbackHosts.includes(endpoint.hostname);
  if (!usesHttps && !usesLocalHttp) {
    throw new Error("Invalid staff API URL");
  }

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);

  // Keep credentials on the server and prevent forwarding them across redirects.
  return fetch(endpoint, {
    ...options,
    headers,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8_000),
  });
}
