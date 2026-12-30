import type { CurrentUser } from "./auth";
/** Hanya data yang dibutuhkan tampilan yang dikirim ke browser. */
export const toViewer = (u: CurrentUser) => ({
  id: u.id,
  name: u.name,
  photo: u.photo,
  graduationYear: u.graduationYear,
  jobTitle: u.jobTitle,
  company: u.company,
  major: { code: u.major.code },
  admin: u.role === "ADMIN",
});
