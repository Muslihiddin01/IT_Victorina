import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getHomework } from "@/lib/homework";
import { HttpError, route } from "@/lib/http";

// GET /api/admin/homework/:id/zip?user=UUID — скачать архив ученика.
// Имя файла — «логин — имя архива», чтобы в папке «Загрузки» сразу было видно, чей проект.
export const GET = route(async (req, { id }) => {
  await requireUser(req, "admin");
  const userId = req.nextUrl.searchParams.get("user") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(userId)) throw new HttpError(404, "Архив не найден");
  const db = await getDb();
  const homework = await getHomework(db, id);
  const [row] = await db.query<{ data: string; zip_name: string | null; login: string }>(
    `SELECT z.data, s.zip_name, u.login
       FROM homework_zips z
       JOIN homework_submissions s ON s.homework_id = z.homework_id AND s.user_id = z.user_id
       JOIN users u ON u.id = z.user_id
      WHERE z.homework_id = $1::int AND z.user_id = $2::uuid`,
    [homework.id, userId],
  );
  if (!row) throw new HttpError(404, "Архив не найден");
  const name = `${row.login} — ${row.zip_name ?? "project.zip"}`;
  return new Response(new Uint8Array(Buffer.from(row.data, "base64")), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${row.login.replace(/[^\w.-]/g, "_")}.zip"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
