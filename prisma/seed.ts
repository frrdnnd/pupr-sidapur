/**
 * Seed data awal SIDAPUR.
 *
 * Bersifat idempotent (memakai upsert), jadi aman dijalankan berulang kali —
 * termasuk otomatis saat container produksi start.
 *
 * Menyiapkan:
 *   1. Master Category  : Perencanaan, Monev, Data Sektoral
 *   2. Master DocumentType per kategori
 *   3. Satu akun ADMIN default, kredensialnya diambil dari environment
 *      (ADMIN_EMAIL / ADMIN_PASSWORD) — tidak ada yang di-hardcode.
 */

import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/** Struktur master data awal: kategori -> daftar jenis dokumen. */
const MASTER_DATA: Record<string, string[]> = {
  Perencanaan: [
    "Renstra",
    "Renja",
    "RKA",
    "DPA",
    "KAK",
    "RAB",
    "DED",
    "Master Plan / Rencana Induk",
    "Studi Kelayakan (Feasibility Study)",
  ],
  Monev: [
    "LAKIP / LKjIP",
    "Laporan Bulanan",
    "Laporan Triwulanan",
    "Laporan Tahunan",
    "Capaian Kinerja / Realisasi Anggaran",
    "Evaluasi Renja",
    "SPM (Standar Pelayanan Minimal)",
  ],
  "Data Sektoral": [
    "Data Infrastruktur Jalan & Jembatan",
    "Data Perumahan & Kawasan Permukiman",
    "Data Irigasi & Sumber Daya Air",
    "Data Tata Ruang / Spasial (GIS)",
    "Data Aset",
    "Profil Dinas",
  ],
};

async function seedMasterData() {
  for (const [categoryName, typeNames] of Object.entries(MASTER_DATA)) {
    const category = await prisma.category.upsert({
      where: { name: categoryName },
      update: {},
      create: { name: categoryName },
    });

    for (const typeName of typeNames) {
      await prisma.documentType.upsert({
        where: {
          categoryId_name: { categoryId: category.id, name: typeName },
        },
        update: {},
        create: { name: typeName, categoryId: category.id },
      });
    }

    console.log(
      `  ✓ Kategori "${categoryName}" (${typeNames.length} jenis dokumen)`,
    );
  }
}

async function seedAdminUser() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Administrator SIDAPUR";

  if (!email || !password) {
    throw new Error(
      "ADMIN_EMAIL dan ADMIN_PASSWORD wajib diisi di file .env sebelum menjalankan seed.",
    );
  }

  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD minimal 8 karakter.");
  }

  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    // Jangan pernah menimpa password akun yang sudah ada — admin mungkin
    // sudah menggantinya lewat aplikasi.
    console.log(`  • Akun admin "${email}" sudah ada, dilewati.`);
    return;
  }

  await prisma.user.create({
    data: {
      name,
      email,
      password: await bcrypt.hash(password, 12),
      role: Role.ADMIN,
    },
  });

  console.log(`  ✓ Akun admin dibuat: ${email}`);
  console.log("    ⚠  Segera ganti password ini setelah login pertama kali.");
}

async function main() {
  console.log("Seeding SIDAPUR…");
  await seedMasterData();
  await seedAdminUser();
  console.log("Seed selesai.");
}

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
