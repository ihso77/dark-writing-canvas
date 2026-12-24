function config() {
  const url = process.env["SUPABASEURL"];
  const key = process.env["SUPABASESECRETKEY"];
  if (!url || !key) throw new Error("Supabase secrets are missing");
  return { url: url.replace(/\/$/, ""), key };
}

async function request(path: string, init: RequestInit = {}) {
  const { url, key } = config();
  const res = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: key, "Content-Type": "application/json", ...init.headers },
  });
  if (!res.ok) throw new Error(`Database error ${res.status}`);
  return res.json();
}

export type Note = { id: string; content: string; created_at: string };

export async function listNotes(): Promise<Note[]> {
  return request("notes?select=id,content,created_at&order=created_at.desc");
}

export async function addNote(content: string): Promise<Note[]> {
  return request("notes", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ content }),
  });
}
