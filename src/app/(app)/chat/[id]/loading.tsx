export default function Loading() {
  return (
    <div role="status" aria-label="Memuat percakapan" className="fixed inset-0 z-50 space-y-4 bg-lantai p-4 pt-20 lg:static lg:h-full lg:rounded-2xl lg:pt-4">
      {["w-2/5", "ml-auto w-1/2", "w-3/5", "ml-auto w-1/3"].map((w) => <div key={w} className={`skeleton h-12 !rounded-2xl ${w}`} />)}
    </div>
  );
}
