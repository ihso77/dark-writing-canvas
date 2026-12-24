import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Film, Image as ImageIcon, LoaderCircle, Lock, Upload } from "lucide-react";
import { getGateAccess, getMedia, requestUpload, revealMedia } from "../lib/gate.functions";

export const Route = createFileRoute("/private")({
  loader: async () => {
    const access = await getGateAccess();
    if (!access.allowed) throw redirect({ to: "/" });
    const media = await getMedia();
    return { expiresAt: access.expiresAt, media };
  },
  head: () => ({
    meta: [
      { title: "صفحة محمية" },
      { name: "description", content: "صفحة محمية برمز وقت مسقط." },
      { property: "og:title", content: "صفحة محمية" },
      { property: "og:description", content: "صفحة محمية برمز وقت مسقط." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600&display=swap",
      },
    ],
  }),
  component: PrivatePage,
});

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime";

type Item = Awaited<ReturnType<typeof getMedia>>[number];

function formatSize(bytes: number) {
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} ميجا`;
  return `${Math.max(1, Math.round(bytes / 1024))} كيلو`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("ar-OM", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Muscat",
  });
}
function formatLeft(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function MediaCard({ item, onExpired }: { item: Item; onExpired: () => void }) {
  const reveal = useServerFn(revealMedia);
  const [url, setUrl] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function show() {
    setBusy(true);
    setFailed(false);
    try {
      const res = await reveal({ data: { id: item.id } });
      if (res.ok) setUrl(res.url);
      else if (res.reason === "session") onExpired();
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  function hide() {
    setUrl(null);
    setReady(false);
  }

  function broken() {
    hide();
    setFailed(true);
  }

  const open = url !== null && ready;
  const loading = busy || (url !== null && !ready);
  const label = busy ? "جاري التحقق" : url && !ready ? "جاري التحميل" : failed ? "تعذّر العرض" : "مخفي";

  return (
    <article className="vault-card" data-open={open}>
      <div className="vault-preview">
        {url && item.kind === "image" && (
          <img className="vault-media" src={url} alt={item.name} onLoad={() => setReady(true)} onError={broken} />
        )}
        {url && item.kind === "video" && (
          <video
            className="vault-media"
            src={url}
            controls
            preload="metadata"
            onLoadedData={() => setReady(true)}
            onError={broken}
          />
        )}
        <div className="vault-veil" data-error={failed && !loading} aria-hidden={open}>
          {loading ? <LoaderCircle className="vault-spin" size={22} /> : <Lock size={22} />}
          <span>{label}</span>
        </div>
      </div>

      <div className="vault-body">
        <div className="vault-name" dir="auto" title={item.name}>
          {item.name}
        </div>
        <div className="vault-info">
          <span className="vault-kind">
            {item.kind === "image" ? <ImageIcon size={13} /> : <Film size={13} />}
            {item.kind === "image" ? "صورة" : "فيديو"}
          </span>
          <span>{formatSize(item.size_bytes)}</span>
        </div>
        <div className="vault-info">{formatDate(item.created_at)}</div>
      </div>

      <div className="vault-actions">
        <button type="button" className="vault-toggle" disabled={busy} onClick={url ? hide : show}>
          {url ? <EyeOff size={15} /> : <Eye size={15} />}
          {url ? "إخفاء" : "عرض"}
        </button>
      </div>
    </article>
  );
}

function PrivatePage() {
  const { expiresAt, media } = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const request = useServerFn(requestUpload);
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [isError, setIsError] = useState(false);
  const [left, setLeft] = useState<number | null>(null);

  const goHome = () => {
    void navigate({ to: "/" });
  };

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    const exit = setTimeout(() => {
      void navigate({ to: "/" });
    }, Math.max(0, expiresAt - Date.now()));
    return () => {
      clearInterval(timer);
      clearTimeout(exit);
    };
  }, [expiresAt, navigate]);

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    let done = 0;
    let stage = "";
    setBusy(true);
    setIsError(false);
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
      setIsError(true);
      setStatus(`فشل في مرحلة: ${stage} | ${detail} | نوع الملف: ${list[done]?.type}`);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
      if (done > 0) await router.invalidate();
    }
  }

  return (
    <main dir="rtl" aria-label="صفحة محمية" className="vault">
      <div className="vault-inner">
        <header className="vault-head">
          <div>
            <h1 className="vault-title">المحفوظات</h1>
            <p className="vault-meta">
              {media.length > 0 ? `${media.length} ملف محفوظ، كلها مخفية حتى تضغط عرض` : "لا يوجد شيء محفوظ بعد"}
            </p>
          </div>
          <div className="vault-tools">
            {left !== null && (
              <span className="vault-timer" data-low={left <= 10} role="timer">
                تنتهي الجلسة بعد {left} ثانية
              </span>
            )}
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
              className="vault-btn vault-btn--primary"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              {busy ? <LoaderCircle className="vault-spin" size={16} /> : <Upload size={16} />}
              رفع صور أو فيديوهات
            </button>
          </div>
        </header>

        {status && (
          <p className="vault-status" data-error={isError} role="status">
            {status}
          </p>
        )}

        {media.length === 0 ? (
          <div className="vault-empty">
            <Lock size={26} />
            <strong>الخزنة فاضية</strong>
            <span>ارفع أول صورة أو فيديو، وتنحفظ هنا كبطاقة مخفية.</span>
          </div>
        ) : (
          <section className="vault-grid" aria-label="الملفات المحفوظة">
            {media.map((item) => (
              <MediaCard key={item.id} item={item} onExpired={goHome} />
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
