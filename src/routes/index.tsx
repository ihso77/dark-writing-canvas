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
    <main className="min-h-screen bg-background">
      <textarea
        aria-label="حقل كتابة"
        autoFocus
        className="block min-h-screen w-full resize-none bg-background text-foreground outline-hidden"
      />
    </main>
  );
}
