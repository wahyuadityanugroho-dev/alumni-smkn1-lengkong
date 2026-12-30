import { AppearanceForm } from "@/components/appearance-form";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export default async function Page() {
  await requireAdmin();
  return <div className="max-w-3xl space-y-4"><PageTitle title="Tampilan">Atur warna aplikasi, halaman masuk, dan logo.</PageTitle><AppearanceForm saved={await getSettings()} /></div>;
}
