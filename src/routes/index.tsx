import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "حقل كتابة" },
      { name: "description", content: "حقل كتابة على خلفية سوداء." },
      { property: "og:title", content: "حقل كتابة" },
      { property: "og:description", content: "حقل كتابة على خلفية سوداء." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6">
      <input
        type="password"
        aria-label="كلمة المرور"
        autoComplete="off"
        spellCheck={false}
        autoFocus
        className="block h-10 w-full max-w-64 rounded-none border border-foreground/40 bg-background px-3 text-foreground outline-hidden focus:border-foreground"
      />
    </main>
  );
}
