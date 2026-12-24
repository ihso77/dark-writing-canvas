import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { getGateAccess, getMedia, requestUpload } from "../lib/gate.functions";

export const Route = createFileRoute("/private")({
  loader: async () => {
    const access = await getGateAccess();
    if (!access.allowed) throw redirect({ to: "/" });
    const media = await getMedia();
    return { expiresAt: access.expiresAt, media };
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

const ACCEPT =
  "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime";

function PrivatePage() {
  const { expiresAt, media } = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const request = useServerFn(requestUpload);
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => { void navigate({ to: "/" }); }, Math.max(0, expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [expiresAt, navigate]);

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    let done = 0;
    let stage = "";
    setBusy(true);
    try {
      for (const file of list) {
        setStatus(`جاري الرفع ${done + 1} من ${list.length}`);
        stage = "طلب رابط الرفع من الخادم";
        const { uploadUrl } = await request({
          data: { name: file.name, type: file.type, size: file.size },
        });
        stage = "رفع الملف إلى Supabase";
        const body = new FormData();
        body.append("cacheControl", "3600");
        body.append("", file);
        const res = await fetch(uploadUrl, { method: "PUT", body });
        if (!res.ok) throw new Error(`HTTP ${res.status} ${await res.text()}`);
        done++;
      }
      setStatus("");
    } catch (e) {
      const detail = e instanceof Error ? e.message.slice(0, 200) : "";
      setStatus(`فشل في مرحلة: ${stage} | ${detail} | نوع الملف: ${list[done]?.type}`);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
      if (done > 0) await router.invalidate();
    }
  }

  const images = media.filter((m) => m.kind === "image");
  const videos = media.filter((m) => m.kind === "video");

  return (
    <main aria-label="صفحة محمية" className="min-h-dvh bg-background p-6 text-foreground">
      <div className="mb-6 flex items-center gap-4">
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          multiple
          hidden
          onChange={(e) => void onFiles(e.target.files)}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="h-10 rounded-none border border-foreground/40 px-4 hover:border-foreground disabled:opacity-50"
        >
          رفع صور أو فيديوهات
        </button>
        {status && <span className="text-sm">{status}</span>}
      </div>

      {images.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-sm opacity-70">الصور ({images.length})</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {images.map((m) => (
              <img key={m.id} src={m.url} alt={m.name} loading="lazy" className="aspect-square w-full object-cover" />
            ))}
          </div>
        </section>
      )}

      {videos.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm opacity-70">الفيديوهات ({videos.length})</h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {videos.map((m) => (
              <video key={m.id} src={m.url} controls preload="metadata" className="aspect-video w-full bg-black" />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
