import type { Session } from "next-auth";

import { prisma } from "@/lib/prisma";

/**
 * Aturan akses dokumen.
 *
 * Secara bawaan SELURUH pegawai yang sudah login dapat mencari, membuka, dan
 * mengunduh semua dokumen — sesuai kebutuhan dinas, karena antar bidang memang
 * saling membutuhkan data.
 *
 * Pembatasan per bidang tetap tersedia bila suatu saat diperlukan: begitu
 * admin mencentang kategori tertentu untuk sebuah akun staff, akun itu hanya
 * melihat kategori tersebut. Selama tidak dicentang apa pun, akunnya bebas
 * melihat semua.
 *
 * ADMIN selalu melihat semuanya dan tidak terpengaruh pengaturan ini.
 */

/** `null` berarti tanpa batas. Array berarti hanya kategori tersebut. */
export type AllowedCategories = string[] | null;

export async function getAllowedCategoryIds(
  user: Pick<Session["user"], "id" | "role">,
): Promise<AllowedCategories> {
  if (user.role === "ADMIN") return null;

  const rows = await prisma.category.findMany({
    where: { allowedUsers: { some: { id: user.id } } },
    select: { id: true },
  });

  // Tidak ada pembatasan yang ditetapkan admin -> boleh melihat semuanya.
  return rows.length === 0 ? null : rows.map((row) => row.id);
}

export function isCategoryAllowed(
  allowed: AllowedCategories,
  categoryId: string,
): boolean {
  return allowed === null || allowed.includes(categoryId);
}
