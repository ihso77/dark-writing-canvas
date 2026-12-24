const TYPES: Record<string, { kind: "image" | "video"; ext: string }> = {
  "image/jpeg": { kind: "image", ext: "jpg" },
  "image/png": { kind: "image", ext: "png" },
  "image/webp": { kind: "image", ext: "webp" },
  "image/gif": { kind: "image", ext: "gif" },
  "video/mp4": { kind: "video", ext: "mp4" },
  "video/webm": { kind: "video", ext: "webm" },
  "video/quicktime": { kind: "video", ext: "mov" },
};
const MAX_BYTES = 52428800;

function config() {
  const url = process.env["SUPABASEURL"];
  const key = process.env["SUPABASESECRETKEY"];
  if (!url || !key) throw new Error("Supabase secrets are missing");
  return { url: url.replace(/\/$/, ""), key };
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { url, key } = config();
  const res = await fetch(`${url}${path}`, {
    ...init,
    headers: { apikey: key, "Content-Type": "application/json", ...init.headers },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Supabase error ${res.status}: ${text.slice(0, 200)}`);
  return (text ? JSON.parse(text) : null) as T;
}

export type MediaFile = {
  id: string;
  path: string;
  name: string;
  mime_type: string;
  size_bytes: number;
  kind: "image" | "video";
  created_at: string;
};

export async function createUpload(file: { name: string; type: string; size: number }) {
  const info = TYPES[file.type];
  if (!info) throw new Error(`Unsupported file type: ${file.type}`);
  if (file.size <= 0 || file.size > MAX_BYTES) throw new Error("File is empty or larger than 50MB");
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const path = `${info.kind}s/${yyyy}/${mm}/${crypto.randomUUID()}.${info.ext}`;

  const slot = await api<{ url: string }>(`/storage/v1/object/upload/sign/media/${path}`, {
    method: "POST",
    body: "{}",
  });
  await api("/rest/v1/media_files", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      path,
      name: file.name.slice(0, 200),
      mime_type: file.type,
      size_bytes: file.size,
      kind: info.kind,
    }),
  });
  const { url } = config();
  return { path, uploadUrl: `${url}/storage/v1${slot.url}` };
}

/** قائمة البطاقات: بيانات فقط، بدون روابط عرض. */
export async function listMedia(): Promise<MediaFile[]> {
  const rows = await api<MediaFile[]>(
    "/rest/v1/media_files?select=id,path,name,mime_type,size_bytes,kind,created_at&order=created_at.desc&limit=200",
  );
  if (rows.length === 0) return [];
  // نخفي الملفات اللي ما اكتمل رفعها: الرابط ما يتولد إلا للملف الموجود فعلاً
  const signed = await api<{ path: string; signedURL: string | null }[]>(
    "/storage/v1/object/sign/media",
    { method: "POST", body: JSON.stringify({ expiresIn: 60, paths: rows.map((r) => r.path) }) },
  );
  const exists = new Set(signed.filter((s) => s.signedURL).map((s) => s.path));
  return rows.filter((r) => exists.has(r.path));
}

/** رابط مؤقت (10 دقائق) لملف واحد. */
export async function signMedia(id: string): Promise<string | null> {
  const rows = await api<{ path: string }[]>(
    `/rest/v1/media_files?select=path&id=eq.${encodeURIComponent(id)}&limit=1`,
  );
  const row = rows[0];
  if (!row) return null;
  const signed = await api<{ signedURL: string }>(`/storage/v1/object/sign/media/${row.path}`, {
    method: "POST",
    body: JSON.stringify({ expiresIn: 600 }),
  });
  const { url } = config();
  return `${url}/storage/v1${signed.signedURL}`;
}
