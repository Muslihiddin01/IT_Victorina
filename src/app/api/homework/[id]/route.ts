import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  checkGithubRepo,
  checkSite,
  checkZip,
  cleanCode,
  cleanFileName,
  cleanGithubUrl,
  cleanSiteUrl,
  getHomework,
  MAX_ZIP_BYTES,
} from "@/lib/homework";
import { practiceDone, practiceProgress } from "@/lib/homework-practice";
import { markPenaltyHomework } from "@/lib/penalty";
import { HttpError, json, route } from "@/lib/http";

// POST /api/homework/:id — сдать задание (multipart/form-data): zip — файл, github, site — ссылки,
// code — JSON-массив с кодом по задачам.
// Нужны только те части, которые выбрал учитель. Архив можно не присылать заново, если он уже сдан.
// До срока сдачу можно менять сколько угодно. После срока: кто не сдал — сдаёт (с пометкой «с опозданием»),
// а кто сдал вовремя — уже ничего не меняет.
export const POST = route(async (req, { id }) => {
  const user = await requireUser(req, "student");
  const db = await getDb();
  const homework = await getHomework(db, id);

  const [mine] = await db.query("SELECT 1 FROM users WHERE id = $1::uuid AND group_id = $2::int", [
    user.id,
    homework.groupId,
  ]);
  if (!mine) throw new HttpError(403, "Это задание другой группы");

  const [before] = await db.query<{ has_zip: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM homework_zips z WHERE z.homework_id = s.homework_id AND z.user_id = s.user_id) AS has_zip
       FROM homework_submissions s WHERE s.homework_id = $1::int AND s.user_id = $2::uuid`,
    [homework.id, user.id],
  );
  if (before && Date.now() > homework.dueAt) throw new HttpError(409, "Срок прошёл — сданное задание уже не изменить");

  // Задачи из тренировки и печатание — обязательная часть. Домашка только из них сдаётся сама, без этой формы.
  const progress = (await practiceProgress(db, [homework], [user.id]))(homework, user.id);
  if (!practiceDone(homework, progress)) {
    throw new HttpError(400, "Сначала сделай всё из тренировки: задачи и печатание");
  }

  // Слишком большой запрос отсекаем ещё до чтения: архив до 4 МБ плюс ссылки и код
  if (Number(req.headers.get("content-length")) > MAX_ZIP_BYTES + 512 * 1024) {
    throw new HttpError(413, "Архив больше 4 МБ. Уберите из папки node_modules и большие картинки и сожмите снова");
  }
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw new HttpError(400, "Неверный формат запроса");
  }

  let zip: { name: string; bytes: Buffer } | null = null;
  if (homework.needs.zip) {
    const file = form.get("zip");
    if (file instanceof File && file.size > 0) {
      const bytes = Buffer.from(await file.arrayBuffer());
      checkZip(file.name, bytes);
      zip = { name: cleanFileName(file.name), bytes };
    } else if (!before?.has_zip) {
      throw new HttpError(400, "Прикрепите ZIP-архив проекта");
    }
  }
  const githubUrl = homework.needs.github ? cleanGithubUrl(form.get("github")) : null;
  const siteUrl = homework.needs.site ? cleanSiteUrl(form.get("site")) : null;
  const code = cleanCode(form.get("code"), homework.codeTasks);
  // Открываем ссылки по-настоящему: проект должен быть публичным, сайт — открываться
  await Promise.all([githubUrl && checkGithubRepo(githubUrl), siteUrl && checkSite(siteUrl)]);

  await db.tx(async (tx) => {
    await tx.query(
      `INSERT INTO homework_submissions (homework_id, user_id, zip_name, zip_size, github_url, site_url, code)
       VALUES ($1::int, $2::uuid, $3, $4::int, $5, $6, $7::text::jsonb)
       ON CONFLICT (homework_id, user_id) DO UPDATE SET
         zip_name = coalesce(EXCLUDED.zip_name, homework_submissions.zip_name),
         zip_size = coalesce(EXCLUDED.zip_size, homework_submissions.zip_size),
         github_url = EXCLUDED.github_url,
         site_url = EXCLUDED.site_url,
         code = EXCLUDED.code,
         updated_at = now()`,
      [homework.id, user.id, zip?.name ?? null, zip?.bytes.length ?? null, githubUrl, siteUrl, code && JSON.stringify(code)],
    );
    if (zip) {
      await tx.query(
        `INSERT INTO homework_zips (homework_id, user_id, data) VALUES ($1::int, $2::uuid, $3)
         ON CONFLICT (homework_id, user_id) DO UPDATE SET data = EXCLUDED.data`,
        [homework.id, user.id, zip.bytes.toString("base64")],
      );
    }
  });
  // Сдал во время отработки — домашняя часть отработки засчитана
  await markPenaltyHomework(db, homework.id, user.id);
  return json({ ok: true });
});
