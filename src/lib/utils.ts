/** Menggabungkan className secara kondisional. */
export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

/**
 * Mengubah nama kategori menjadi slug URL.
 * "Data Sektoral" -> "data-sektoral"
 *
 * Slug tidak disimpan di database (kategori adalah master data yang bisa
 * diubah admin), melainkan diturunkan dari nama saat runtime.
 */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const DATE_FORMAT = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "long",
  year: "numeric",
});

const DATETIME_FORMAT = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDate(date: Date): string {
  return DATE_FORMAT.format(date);
}

export function formatDateTime(date: Date): string {
  return `${DATETIME_FORMAT.format(date)} WIB`;
}
