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
