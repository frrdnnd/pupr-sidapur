"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Alert,
  Button,
  buttonClass,
  Card,
  Field,
  inputClass,
} from "@/components/ui";
import {
  createDocument,
  updateDocument,
} from "@/app/(protected)/admin/dokumen/actions";
import { parseDriveLink } from "@/lib/drive";
import type { CategoryTree } from "@/lib/queries";
import { documentSchema, type DocumentInput } from "@/lib/validations";

export function DocumentForm({
  categories,
  document,
}: {
  categories: CategoryTree;
  /** Diisi saat mode edit. */
  document?: DocumentInput & { id: string };
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const isEdit = Boolean(document);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DocumentInput>({
    resolver: zodResolver(documentSchema),
    defaultValues: document ?? {
      categoryId: "",
      documentTypeId: "",
      name: "",
      year: new Date().getFullYear(),
      version: "",
      description: "",
      driveLink: "",
    },
  });

  // useWatch (bukan watch) agar aman terhadap memoisasi React Compiler.
  const categoryId = useWatch({ control, name: "categoryId" });
  const driveLink = useWatch({ control, name: "driveLink" });

  // Dropdown jenis dokumen bergantung pada kategori yang dipilih.
  const documentTypes = useMemo(
    () => categories.find((c) => c.id === categoryId)?.documentTypes ?? [],
    [categories, categoryId],
  );

  // Pratinjau hasil parsing link supaya admin tahu link-nya benar.
  const driveInfo = useMemo(
    () => (driveLink ? parseDriveLink(driveLink) : null),
    [driveLink],
  );

  async function onSubmit(values: DocumentInput) {
    setFormError(null);

    const result = document
      ? await updateDocument(document.id, values)
      : await createDocument(values);

    if (!result.ok) {
      setFormError(result.error);
      for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
        setError(field as keyof DocumentInput, { type: "server", message });
      }
      return;
    }

    router.push("/admin/dokumen");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {formError ? <Alert>{formError}</Alert> : null}

      <Card className="space-y-5 p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Kategori"
            htmlFor="categoryId"
            error={errors.categoryId?.message}
            required
          >
            <select
              id="categoryId"
              className={inputClass(Boolean(errors.categoryId))}
              {...register("categoryId", {
                // Reset jenis dokumen saat kategori berubah agar tidak
                // menyimpan pasangan kategori/jenis yang tidak cocok.
                onChange: () => setValue("documentTypeId", ""),
              })}
            >
              <option value="">— Pilih kategori —</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Jenis dokumen"
            htmlFor="documentTypeId"
            error={errors.documentTypeId?.message}
            hint={
              categoryId
                ? undefined
                : "Pilih kategori terlebih dahulu."
            }
            required
          >
            <select
              id="documentTypeId"
              disabled={!categoryId}
              className={inputClass(Boolean(errors.documentTypeId))}
              {...register("documentTypeId")}
            >
              <option value="">
                {categoryId ? "— Pilih jenis dokumen —" : "—"}
              </option>
              {documentTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field
          label="Nama dokumen"
          htmlFor="name"
          error={errors.name?.message}
          hint="Contoh: DPA Dinas PUPR-PKPP"
          required
        >
          <input
            id="name"
            type="text"
            className={inputClass(Boolean(errors.name))}
            placeholder="Nama dokumen"
            {...register("name")}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Tahun"
            htmlFor="year"
            error={errors.year?.message}
            required
          >
            <input
              id="year"
              type="number"
              inputMode="numeric"
              className={inputClass(Boolean(errors.year))}
              placeholder="2024"
              {...register("year", { valueAsNumber: true })}
            />
          </Field>

          <Field
            label="Versi"
            htmlFor="version"
            error={errors.version?.message}
            hint="Contoh: Murni, Perubahan, Revisi 1"
            required
          >
            <input
              id="version"
              type="text"
              list="version-options"
              className={inputClass(Boolean(errors.version))}
              placeholder="Murni"
              {...register("version")}
            />
            <datalist id="version-options">
              <option value="Murni" />
              <option value="Perubahan" />
              <option value="Final" />
              <option value="Draft" />
            </datalist>
          </Field>
        </div>

        <Field
          label="Keterangan"
          htmlFor="description"
          error={errors.description?.message}
          hint="Opsional — catatan tambahan mengenai dokumen ini."
        >
          <textarea
            id="description"
            rows={4}
            className={inputClass(Boolean(errors.description))}
            placeholder="Keterangan dokumen…"
            {...register("description")}
          />
        </Field>

        <Field
          label="Link Google Drive"
          htmlFor="driveLink"
          error={errors.driveLink?.message}
          hint="Tempel link berbagi dari Google Drive. Pastikan izin berbagi minimal 'siapa saja yang memiliki link' agar pratinjau tampil."
          required
        >
          <input
            id="driveLink"
            type="url"
            className={inputClass(Boolean(errors.driveLink))}
            placeholder="https://drive.google.com/file/d/…/view?usp=sharing"
            {...register("driveLink")}
          />
        </Field>

        {driveInfo?.id ? (
          <Alert tone="success">
            Link terdeteksi sebagai{" "}
            {driveInfo.kind === "folder" ? "folder" : "berkas"} Google Drive
            dengan ID <code className="font-mono text-xs">{driveInfo.id}</code>.
            {driveInfo.kind === "folder"
              ? " Folder tidak bisa dipratinjau, hanya bisa dibuka di Drive."
              : " Pratinjau akan tampil di halaman detail."}
          </Alert>
        ) : null}
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? "Menyimpan…"
            : isEdit
              ? "Simpan perubahan"
              : "Simpan dokumen"}
        </Button>
        <Link href="/admin/dokumen" className={buttonClass("secondary")}>
          Batal
        </Link>
      </div>
    </form>
  );
}
