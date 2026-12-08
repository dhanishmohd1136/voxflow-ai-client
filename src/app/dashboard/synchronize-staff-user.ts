"use server";

import { auth } from "@clerk/nextjs/server";

type SyncResult = "ready" | "sign-in-required" | "ineligible" | "unavailable";

export async function synchronizeStaffUser(): Promise<SyncResult> {
  try {
    const { userId, getToken } = await auth();
    const token = userId ? await getToken() : null;
    if (!token) {
      return "sign-in-required";
    }

    const endpoint = new URL("/auth/sync", process.env.VOXFLOW_API_URL || "http://127.0.0.1:8000");
    const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname);
    if (endpoint.protocol !== "https:" && !(endpoint.protocol === "http:" && isLoopback)) {
      return "unavailable";
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8_000),
    });

    switch (response.status) {
      case 200:
        return "ready";
      case 401:
        return "sign-in-required";
      case 403:
        return "ineligible";
      default:
        return "unavailable";
    }
  } catch {
    return "unavailable";
  }
}
