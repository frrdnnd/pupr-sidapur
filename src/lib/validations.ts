import { z } from "zod";

/**
 * Semua skema validasi terpusat di sini supaya aturan yang dipakai
 * React Hook Form (client) identik dengan yang dipakai server action.
 */

const CURRENT_YEAR = new Date().getFullYear();

/** Host yang diterima sebagai link Google Drive. */
const DRIVE_HOSTS = [
  "drive.google.com",
  "docs.google.com",
  "drive.usercontent.google.com",
];

/**
 * Memastikan URL benar-benar mengarah ke Google Drive / Google Docs,
 * bukan sekadar URL valid.
 */
export function isGoogleDriveUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const host = url.hostname.toLowerCase();
    return DRIVE_HOSTS.some((allowed) => host === allowed);
  } catch {
    return false;
  }
}

export const loginSchema = z.object({
  email: z.string().min(1, "Email wajib diisi").email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const documentSchema = z.object({
  categoryId: z.string().min(1, "Kategori wajib dipilih"),
  documentTypeId: z.string().min(1, "Jenis dokumen wajib dipilih"),
  name: z
    .string()
    .trim()
    .min(3, "Nama dokumen minimal 3 karakter")
    .max(255, "Nama dokumen maksimal 255 karakter"),
  // Bukan z.coerce: input form dikirim sebagai number lewat `valueAsNumber`,
  // sehingga tipe input dan output skema tetap sama (dibutuhkan React Hook Form).
  year: z
    .number({ message: "Tahun wajib diisi dan harus berupa angka" })
    .int("Tahun harus berupa angka bulat")
    .min(1945, "Tahun minimal 1945")
    .max(CURRENT_YEAR + 10, `Tahun maksimal ${CURRENT_YEAR + 10}`),
  version: z
    .string()
    .trim()
    .min(1, "Versi wajib diisi")
    .max(120, "Versi maksimal 120 karakter"),
  description: z
    .string()
    .trim()
    .max(5000, "Keterangan maksimal 5000 karakter")
    .optional()
    .or(z.literal("")),
  driveLink: z
    .string()
    .trim()
    .min(1, "Link Google Drive wajib diisi")
    .max(600, "Link terlalu panjang")
    .refine(isGoogleDriveUrl, {
      message:
        "Harus berupa URL Google Drive yang valid (drive.google.com atau docs.google.com)",
    }),
});
export type DocumentInput = z.infer<typeof documentSchema>;

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama kategori minimal 2 karakter")
    .max(120, "Nama kategori maksimal 120 karakter"),
});
export type CategoryInput = z.infer<typeof categorySchema>;

export const documentTypeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama jenis dokumen minimal 2 karakter")
    .max(160, "Nama jenis dokumen maksimal 160 karakter"),
  categoryId: z.string().min(1, "Kategori wajib dipilih"),
});
export type DocumentTypeInput = z.infer<typeof documentTypeSchema>;

const passwordField = z
  .string()
  .min(8, "Password minimal 8 karakter")
  .max(72, "Password maksimal 72 karakter");

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nama minimal 3 karakter")
    .max(150, "Nama maksimal 150 karakter"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email wajib diisi")
    .email("Format email tidak valid")
    .max(190, "Email terlalu panjang"),
  password: passwordField,
  role: z.enum(["ADMIN", "STAFF"], { message: "Role tidak valid" }),
});
export type CreateUserInput = z.infer<typeof createUserSchema>;

export const resetPasswordSchema = z.object({
  userId: z.string().min(1),
  password: passwordField,
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Password saat ini wajib diisi"),
    newPassword: passwordField,
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "Password baru harus berbeda dari password saat ini",
    path: ["newPassword"],
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
