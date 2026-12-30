import "server-only";
import { SCHOOL } from "./constants";
import { db } from "./db";

export const yearOptions = () => {
  const last = new Date().getFullYear() + 1;
  return Array.from({ length: last - SCHOOL.firstGraduationYear + 1 }, (_, i) => ({ value: last - i, label: String(last - i) }));
};
export const getMajorOptions = async () =>
  (await db.major.findMany({ orderBy: { name: "asc" } })).map((m) => ({ value: m.id, label: `${m.name} (${m.code})` }));
