"use client";
import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { saveAppearance } from "@/actions/admin";
import { fileUrl } from "@/lib/format";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/settings-default";
import { LOGIN_LAYOUTS, THEMES, themeOf, themeStyle } from "@/lib/themes";
import { ActionForm, Checkbox, Input, PhotoInput, Submit, Textarea } from "./form";
import { LoginHero } from "./login-hero";

const paint = (key: string) => {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(themeStyle(key))) if (k.startsWith("--")) root.style.setProperty(k, v); else root.style.colorScheme = v;
};

export function AppearanceForm({ saved }: { saved: SiteSettings }) {
  const [theme, setTheme] = useState(themeOf(saved.theme).key as string);
  const [layout, setLayout] = useState(saved.loginLayout);
  const [title, setTitle] = useState(saved.loginTitle);
  const [text, setText] = useState(saved.loginText ?? "");
  const [image, setImage] = useState<string | null>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const savedTheme = useRef(saved.theme);
  useEffect(() => { savedTheme.current = saved.theme; }, [saved.theme]);
  // Pratinjau langsung di seluruh halaman; dikembalikan bila keluar tanpa menyimpan.
  useEffect(() => () => paint(savedTheme.current), []);

  return (
    <ActionForm action={saveAppearance} className="space-y-4">
      <fieldset className="panel p-5">
        <legend className="float-left mb-1 w-full text-lg font-bold">Tema warna</legend>
        <p className="clear-both text-sm text-abu">Ketuk untuk mencoba. Warna berlaku bagi semua pengguna setelah disimpan.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
          {Object.entries(THEMES).map(([key, t]) => (
            <label key={key} className="group cursor-pointer rounded-2xl p-1.5 ring-2 ring-garis transition-[box-shadow,transform] active:scale-[0.97] has-checked:ring-wear has-focus-visible:outline-3 has-focus-visible:outline-marka">
              <input type="radio" name="theme" value={key} checked={theme === key} onChange={() => { setTheme(key); paint(key); }} className="sr-only" />
              <span aria-hidden className="block overflow-hidden rounded-xl p-2.5" style={{ background: t.colors.lantai }}>
                <span className="flex items-center gap-1.5 rounded-lg p-2" style={{ background: t.colors.kartu }}><span className="size-5 rounded-full" style={{ background: t.colors.wear }} /><span className="h-2 flex-1 rounded-full" style={{ background: t.colors.garis }} /></span>
                <span className="mt-1.5 flex gap-1.5"><span className="h-5 flex-1 rounded-full" style={{ background: t.colors.wear }} /><span className="h-5 w-8 rounded-full" style={{ background: t.colors.marka }} /></span>
              </span>
              <span className="flex items-start justify-between gap-1 px-1.5 pb-1 pt-2"><span><span className="block text-sm font-bold">{t.label}</span><span className="block text-xs text-abu">{t.about}</span></span>{theme === key && <Check className="size-5 shrink-0 animate-pop text-tautan" aria-hidden />}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="panel space-y-5 p-5">
        <h2 className="text-lg font-bold">Halaman masuk</h2>
        <div className="overflow-hidden rounded-2xl" aria-label="Pratinjau halaman masuk" role="img">
          {layout === "polos" ? <div className="bg-lantai p-8 text-center"><p className="text-abu [overflow-wrap:anywhere]">{title}</p><div className="mx-auto mt-4 h-24 max-w-52 rounded-2xl bg-kartu" /></div>
            : <LoginHero small s={{ loginLayout: layout, loginTitle: title, loginText: text || null, logo: saved.logo, image: image ?? (saved.loginImage && fileUrl(saved.loginImage)) }} />}
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Tata letak</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {Object.entries(LOGIN_LAYOUTS).map(([key, l]) => (
              <label key={key} className="cursor-pointer rounded-xl p-3 ring-2 ring-garis transition-shadow has-checked:bg-wear-soft has-checked:ring-wear has-focus-visible:outline-3 has-focus-visible:outline-marka">
                <input type="radio" name="loginLayout" value={key} checked={layout === key} onChange={() => setLayout(key)} className="sr-only" />
                <span className="block text-sm font-bold">{l.label}</span><span className="block text-xs text-abu">{l.about}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className={layout === "foto" ? "space-y-1" : "hidden"}>
          <p className="mb-2 text-sm font-semibold">Foto latar</p>
          <PhotoInput name="loginImage" label={saved.loginImage ? "Ganti foto" : "Pilih foto sekolah"} hint="Foto mendatar paling cocok. Foto ini terlihat tanpa login." onPreview={setImage} />
        </div>
        {saved.loginImage && <Checkbox name="removeImage" label="Hapus foto latar yang tersimpan" />}
        <Input name="loginTitle" label="Judul" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        <Textarea name="loginText" label="Kalimat pendukung" optional rows={2} value={text} onChange={(e) => setText(e.target.value)} maxLength={300} />
        <Textarea name="loginNotice" label="Pengumuman" optional rows={2} defaultValue={saved.loginNotice ?? ""} maxLength={300} hint="Tampil di atas formulir masuk, misalnya informasi reuni" />
        <button type="button" className="link text-sm" onClick={() => { setTitle(DEFAULT_SETTINGS.loginTitle); setText(DEFAULT_SETTINGS.loginText ?? ""); setLayout("badge"); }}>Kembalikan tulisan dan tata letak bawaan</button>
      </div>

      <div className="panel space-y-4 p-5">
        <h2 className="text-lg font-bold">Logo</h2>
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {!logo && <img src={saved.logo ? fileUrl(saved.logo) : "/icons/icon-192.png"} alt="Logo saat ini" className="size-16 object-contain" />}
          <PhotoInput compact name="logo" label="Ganti logo" onPreview={setLogo} />
        </div>
        <p className="text-sm text-abu">Tampil di bagian atas aplikasi. PNG dengan latar transparan paling cocok.</p>
        {saved.logo && <Checkbox name="removeLogo" label="Kembali ke logo bawaan" />}
      </div>
      <div className="sticky bottom-24 z-10 mx-3 rounded-full bg-kartu p-2 shadow-lg sm:mx-0 lg:bottom-4"><Submit className="btn btn-primary w-full">Simpan tampilan</Submit></div>
    </ActionForm>
  );
}
