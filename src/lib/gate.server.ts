import { useSession } from "@tanstack/react-start/server";

export const SESSION_MS = 15 * 60 * 1000;

export async function gateSession() {
  const password = process.env["SESSION_SECRET"];
  if (!password || password.length < 32) throw new Error("Session secret is missing");
  return useSession<{ unlockedAt?: number }>({
    password,
    name: "muscat-minute-gate",
    maxAge: SESSION_MS / 1000,
    cookie: { httpOnly: true, secure: true, sameSite: "none", partitioned: true, path: "/" },
  });
}

export async function currentGateAccess() {
  const session = await gateSession();
  const now = Date.now();
  const at = session.data.unlockedAt;
  if (typeof at !== "number" || at > now || now - at >= SESSION_MS) {
    return { allowed: false, expiresAt: now };
  }
  return { allowed: true, expiresAt: at + SESSION_MS };
}
