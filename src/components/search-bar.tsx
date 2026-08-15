import { buttonClass } from "@/components/ui";

/**
 * Search bar berbasis form GET biasa — hasil pencarian tetap bisa
 * di-bookmark / dibagikan lewat URL, dan tidak perlu JavaScript.
 */
export function SearchBar({
  action,
  defaultValue = "",
  placeholder = "Cari dokumen…",
  hiddenFields,
}: {
  action: string;
  defaultValue?: string;
  placeholder?: string;
  hiddenFields?: Record<string, string | undefined>;
}) {
  return (
    <form action={action} method="get" className="flex gap-2">
      {Object.entries(hiddenFields ?? {}).map(([name, value]) =>
        value ? (
          <input key={name} type="hidden" name={name} value={value} />
        ) : null,
      )}

      <div className="relative flex-1">
        <svg
          className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-slate-400"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M9 3.5a5.5 5.5 0 1 0 3.4 9.83l3.63 3.64a.75.75 0 1 0 1.06-1.06l-3.63-3.64A5.5 5.5 0 0 0 9 3.5ZM5 9a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z"
            clipRule="evenodd"
          />
        </svg>
        <input
          type="search"
          name="q"
          defaultValue={defaultValue}
          placeholder={placeholder}
          aria-label="Cari dokumen"
          className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-10 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-200 focus:outline-none"
        />
      </div>

      <button type="submit" className={buttonClass("primary", "shrink-0")}>
        Cari
      </button>
    </form>
  );
}
