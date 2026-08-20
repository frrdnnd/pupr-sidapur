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
import type { CategoryTree } from "@/lib/queries";
import {
  documentFormSchema,
  type DocumentFormInput,
} from "@/lib/validations";

export function DocumentForm({
  categories,
  document,
  driveReady,
}: {
  categories: CategoryTree;
  /** Diisi saat mode edit. */
  document?: DocumentFormInput & { id: string; driveLink: string };
  /** Apakah akun Google Drive dinas sudah diotorisasi. */
  driveReady: boolean;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const isEdit = Boolean(document);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DocumentFormInput>({
    resolver: zodResolver(documentFormSchema),
    defaultValues: document ?? {
      categoryId: "",
      documentTypeId: "",
      name: "",
      year: new Date().getFullYear(),
      version: "",
      description: "",
    },
  });

  // useWatch (bukan watch) agar aman terhadap memoisasi React Compiler.
  const categoryId = useWatch({ control, name: "categoryId" });

  // Dropdown jenis dokumen bergantung pada kategori yang dipilih.
  const documentTypes = useMemo(
    () => categories.find((c) => c.id === categoryId)?.documentTypes ?? [],
    [categories, categoryId],
  );

  async function onSubmit(values: DocumentFormInput) {
    setFormError(null);
    setFileError(null);

    if (!document && !file) {
      setFileError("Pilih file yang akan diunggah.");
      return;
    }

    const result = document
      ? await updateDocument(document.id, values, file ?? undefined)
      : await createDocument(values, file!);

    if (!result.ok) {
      setFormError(result.error);
      for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
        if (field === "file") setFileError(message);
        else setError(field as keyof DocumentFormInput, { type: "server", message });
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
          hint="Contoh: DPA Dinas PUPR"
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
          label={document ? "Ganti file" : "Upload file"}
          htmlFor="file"
          error={fileError ?? undefined}
          hint={
            document
              ? "Opsional. Kosongkan bila tetap memakai berkas yang sekarang. Maksimal 100 MB."
              : "Berkas diunggah ke Google Drive dinas. Maksimal 100 MB."
          }
          required={!document}
        >
          <input
            id="file"
            type="file"
            className={inputClass(Boolean(fileError))}
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setFileError(null);
            }}
          />
        </Field>

        {driveReady ? (
          <Alert tone="success">
            Berkas akan tersimpan di Google Drive dinas, di dalam folder sesuai
            kategori yang dipilih.
          </Alert>
        ) : (
          <Alert>
            Google Drive dinas belum diotorisasi, sehingga berkas belum bisa
            diunggah. Hubungi pengelola aplikasi untuk menjalankan{" "}
            <code className="font-mono text-xs">npm run drive:auth</code>.
          </Alert>
        )}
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
