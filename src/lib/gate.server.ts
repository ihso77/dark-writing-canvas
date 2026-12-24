import { useSession } from "@tanstack/react-start/server";
import { codeHash, muscatCodeAt } from "./muscat-code.server";

export async function gateSession() {
  const password = process.env["SESSION_SECRET"];
  if (!password || password.length < 32) throw new Error("Session secret is missing");
  return useSession<{ codeVersion?: string }>({
    password,
    name: "muscat-minute-gate",
    maxAge: 60,
    cookie: { httpOnly: true, secure: true, sameSite: "none", partitioned: true, path: "/" },
  });
}

export async function currentGateAccess() {
  const session = await gateSession();
  const now = new Date();
  const allowed = session.data.codeVersion === codeHash(muscatCodeAt(now));
  return { allowed, expiresAt: (Math.floor(now.getTime() / 60000) + 1) * 60000 };
}