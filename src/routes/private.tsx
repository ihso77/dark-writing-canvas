import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { getGateAccess } from "../lib/gate.functions";

export const Route = createFileRoute("/private")({
  loader: async () => {
    const access = await getGateAccess();
    if (!access.allowed) throw redirect({ to: "/" });
    return { expiresAt: access.expiresAt };
  },
  head: () => ({ meta: [
    { title: "صفحة محمية" },
    { name: "description", content: "صفحة محمية برمز وقت مسقط." },
    { property: "og:title", content: "صفحة محمية" },
    { property: "og:description", content: "صفحة محمية برمز وقت مسقط." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: PrivatePage,
});

function PrivatePage() {
  const { expiresAt } = Route.useLoaderData();
  const navigate = Route.useNavigate();
  useEffect(() => {
    const timer = setTimeout(() => { void navigate({ to: "/" }); }, Math.max(0, expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [expiresAt, navigate]);
  return <main aria-label="صفحة محمية" className="min-h-dvh bg-background" />;
}