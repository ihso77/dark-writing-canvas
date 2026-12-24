import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const unlockGate = createServerFn({ method: "POST" })
  .inputValidator(z.object({ password: z.string().max(128) }))
  .handler(async ({ data }) => {
    const { isCurrentMuscatCode, codeHash, muscatCodeAt } = await import("./muscat-code.server");
    const { gateSession } = await import("./gate.server");
    const now = new Date();
    if (!isCurrentMuscatCode(data.password, now)) return { ok: false };
    const session = await gateSession();
    await session.update({ codeVersion: codeHash(muscatCodeAt(now)) });
    return { ok: true };
  });

export const getGateAccess = createServerFn({ method: "GET" }).handler(async () => {
  const { currentGateAccess } = await import("./gate.server");
  return currentGateAccess();
});
export const getNotes = createServerFn({ method: "GET" }).handler(async () => {
  const { currentGateAccess } = await import("./gate.server");
  if (!(await currentGateAccess()).allowed) throw new Error("Unauthorized");
  const { listNotes } = await import("./notes.server");
  return listNotes();
});

export const saveNote = createServerFn({ method: "POST" })
  .inputValidator(z.object({ content: z.string().min(1).max(10000) }))
  .handler(async ({ data }) => {
    const { currentGateAccess } = await import("./gate.server");
    if (!(await currentGateAccess()).allowed) throw new Error("Unauthorized");
    const { addNote } = await import("./notes.server");
    return addNote(data.content);
  });

async function requireGate() {
  const { currentGateAccess } = await import("./gate.server");
  if (!(await currentGateAccess()).allowed) throw new Error("Unauthorized");
}

export const requestUpload = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      name: z.string().min(1).max(200),
      type: z.string().max(100),
      size: z.number().int().positive(),
    }),
  )
  .handler(async ({ data }) => {
    await requireGate();
    const { createUpload } = await import("./media.server");
    return createUpload(data);
  });

export const getMedia = createServerFn({ method: "GET" }).handler(async () => {
  await requireGate();
  const { listMedia } = await import("./media.server");
  return listMedia();
});

export const revealMedia = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.uuid() }))
  .handler(async ({ data }) => {
    const { currentGateAccess } = await import("./gate.server");
    if (!(await currentGateAccess()).allowed) return { ok: false as const, reason: "session" as const };
    const { signMedia } = await import("./media.server");
    const url = await signMedia(data.id);
    return url ? { ok: true as const, url } : { ok: false as const, reason: "missing" as const };
  });
