/** Potongan badge berwarna angkatan beterbangan dari tombol saat pengguna mendaftar hadir. */
const COLORS = ["#1d4f91", "#8a2f3b", "#1e6b52", "#6a4190", "#f7b917", "#2a5c6b"];
export function celebrate(from: Element) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = from.getBoundingClientRect();
  for (let i = 0; i < 26; i++) {
    const s = document.createElement("span");
    s.style.cssText = `position:fixed;z-index:60;pointer-events:none;left:${r.left + r.width * Math.random()}px;top:${r.top + r.height / 2}px;width:14px;height:9px;border-radius:2px;outline:1px dashed #fff9;outline-offset:-2px;background:${COLORS[i % COLORS.length]}`;
    document.body.append(s);
    const x = (Math.random() - 0.5) * 260, y = -90 - Math.random() * 170, turn = Math.random() * 720 - 360;
    s.animate(
      [{ transform: "none", opacity: 1 }, { transform: `translate(${x}px,${y}px) rotate(${turn}deg)`, opacity: 1, offset: 0.45, easing: "ease-in" }, { transform: `translate(${x * 1.3}px,${y + 330}px) rotate(${turn * 2}deg)`, opacity: 0 }],
      { duration: 1300 + Math.random() * 500, easing: "ease-out" },
    ).onfinish = () => s.remove();
  }
}
