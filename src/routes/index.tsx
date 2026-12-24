import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { unlockGate } from "../lib/gate.functions";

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
  const navigate = Route.useNavigate();
  const unlock = useServerFn(unlockGate);
  const [invalid, setInvalid] = useState(false);
  const mutation = useMutation({
    mutationFn: (password: string) => unlock({ data: { password } }),
    onSuccess: (result) => {
      if (result.ok) void navigate({ to: "/private" });
      else setInvalid(true);
    },
    onError: () => setInvalid(true),
  });
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6">
      <form className="w-full max-w-64" onSubmit={(event) => {
        event.preventDefault();
        if (mutation.isPending) return;
        const password = new FormData(event.currentTarget).get("password");
        if (typeof password === "string") mutation.mutate(password);
      }}>
      <input
        type="password"
        name="password"
        aria-label="كلمة المرور"
        aria-invalid={invalid}
        aria-busy={mutation.isPending}
        disabled={mutation.isPending}
        onChange={() => setInvalid(false)}
        autoComplete="off"
        spellCheck={false}
        autoFocus
        className="block h-10 w-full max-w-64 rounded-none border border-foreground/40 bg-background px-3 text-foreground outline-hidden focus:border-foreground aria-invalid:border-destructive"
      />
      </form>
    </main>
  );
}
