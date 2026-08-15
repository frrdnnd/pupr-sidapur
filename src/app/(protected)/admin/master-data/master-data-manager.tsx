"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { ConfirmButton } from "@/components/confirm-button";
import {
  Alert,
  Badge,
  Button,
  buttonClass,
  Card,
  inputClass,
} from "@/components/ui";
import {
  createCategory,
  createDocumentType,
  deleteCategory,
  deleteDocumentType,
  updateCategory,
  updateDocumentType,
} from "@/app/(protected)/admin/master-data/actions";

interface DocumentTypeRow {
  id: string;
  name: string;
  categoryId: string;
  _count: { documents: number };
}

interface CategoryRow {
  id: string;
  name: string;
  _count: { documents: number };
  documentTypes: DocumentTypeRow[];
}

/**
 * Pengelolaan master data dibuat inline (edit di tempat) karena datanya
 * sederhana — hanya nama — sehingga tidak perlu halaman terpisah.
 */
export function MasterDataManager({
  categories,
}: {
  categories: CategoryRow[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleResult(result: {
    ok: boolean;
    message?: string;
    error?: string;
  }) {
    if (result.ok) {
      setError(null);
      setMessage(result.message ?? "Tersimpan.");
    } else {
      setMessage(null);
      setError(result.error ?? "Terjadi kesalahan.");
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert>{error}</Alert> : null}

      <Card className="p-5">
        <h2 className="mb-1 text-base font-semibold text-slate-900">
          Tambah Kategori
        </h2>
        <p className="mb-4 text-sm text-slate-500">
          Kategori adalah pengelompokan besar, misal &ldquo;Perencanaan&rdquo;.
        </p>
        <AddCategoryForm onResult={handleResult} />
      </Card>

      {categories.map((category) => (
        <CategoryCard
          key={category.id}
          category={category}
          categories={categories}
          onResult={handleResult}
        />
      ))}

      {categories.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">
          Belum ada kategori. Tambahkan kategori pertama di atas.
        </p>
      ) : null}
    </div>
  );
}

function AddCategoryForm({
  onResult,
}: {
  onResult: (result: { ok: boolean; message?: string; error?: string }) => void;
}) {
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;

    startTransition(async () => {
      const result = await createCategory({ name });
      onResult(result);
      if (result.ok) setName("");
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap gap-3">
      <input
        type="text"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Nama kategori baru"
        aria-label="Nama kategori baru"
        className={`${inputClass()} max-w-sm flex-1`}
      />
      <Button type="submit" disabled={pending || !name.trim()}>
        {pending ? "Menyimpan…" : "Tambah"}
      </Button>
    </form>
  );
}

function CategoryCard({
  category,
  categories,
  onResult,
}: {
  category: CategoryRow;
  categories: CategoryRow[];
  onResult: (result: { ok: boolean; message?: string; error?: string }) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [pending, startTransition] = useTransition();

  function saveName(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await updateCategory(category.id, { name });
      onResult(result);
      if (result.ok) setEditing(false);
    });
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 bg-slate-50 px-5 py-4">
        {editing ? (
          <form onSubmit={saveName} className="flex flex-1 flex-wrap gap-2">
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-label={`Nama kategori ${category.name}`}
              className={`${inputClass()} max-w-xs flex-1`}
              autoFocus
            />
            <Button type="submit" disabled={pending}>
              {pending ? "…" : "Simpan"}
            </Button>
            <button
              type="button"
              className={buttonClass("secondary")}
              onClick={() => {
                setName(category.name);
                setEditing(false);
              }}
            >
              Batal
            </button>
          </form>
        ) : (
          <>
            <div className="flex-1">
              <h3 className="text-base font-semibold text-slate-900">
                {category.name}
              </h3>
              <p className="text-xs text-slate-500">
                {category._count.documents} dokumen ·{" "}
                {category.documentTypes.length} jenis dokumen
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="text-sm font-medium text-brand-700 hover:underline"
            >
              Ubah nama
            </button>
            <ConfirmButton
              label="Hapus kategori"
              title="Hapus kategori?"
              message={`Kategori "${category.name}" beserta ${category.documentTypes.length} jenis dokumen di dalamnya akan dihapus. Hanya bisa dilakukan bila belum ada dokumen yang memakainya.`}
              action={() => deleteCategory(category.id)}
              onDone={onResult}
            />
          </>
        )}
      </div>

      <div className="px-5 py-4">
        <h4 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
          Jenis Dokumen
        </h4>

        {category.documentTypes.length === 0 ? (
          <p className="mb-4 text-sm text-slate-400">
            Belum ada jenis dokumen pada kategori ini.
          </p>
        ) : (
          <ul className="mb-4 divide-y divide-slate-100">
            {category.documentTypes.map((type) => (
              <DocumentTypeRowItem
                key={type.id}
                type={type}
                categories={categories}
                onResult={onResult}
              />
            ))}
          </ul>
        )}

        <AddDocumentTypeForm categoryId={category.id} onResult={onResult} />
      </div>
    </Card>
  );
}

function DocumentTypeRowItem({
  type,
  categories,
  onResult,
}: {
  type: DocumentTypeRow;
  categories: CategoryRow[];
  onResult: (result: { ok: boolean; message?: string; error?: string }) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(type.name);
  const [categoryId, setCategoryId] = useState(type.categoryId);
  const [pending, startTransition] = useTransition();

  function save(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await updateDocumentType(type.id, { name, categoryId });
      onResult(result);
      if (result.ok) setEditing(false);
    });
  }

  if (editing) {
    return (
      <li className="py-2">
        <form onSubmit={save} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-label={`Nama jenis dokumen ${type.name}`}
            className={`${inputClass()} min-w-48 flex-1`}
            autoFocus
          />
          <select
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            aria-label="Pindah ke kategori"
            className={`${inputClass()} w-auto`}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <Button type="submit" disabled={pending}>
            {pending ? "…" : "Simpan"}
          </Button>
          <button
            type="button"
            className={buttonClass("secondary")}
            onClick={() => {
              setName(type.name);
              setCategoryId(type.categoryId);
              setEditing(false);
            }}
          >
            Batal
          </button>
        </form>
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center gap-3 py-2.5">
      <span className="flex-1 text-sm text-slate-800">{type.name}</span>
      <Badge tone={type._count.documents > 0 ? "brand" : "slate"}>
        {type._count.documents} dokumen
      </Badge>
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="text-sm font-medium text-brand-700 hover:underline"
      >
        Ubah
      </button>
      <ConfirmButton
        label="Hapus"
        title="Hapus jenis dokumen?"
        message={`Jenis dokumen "${type.name}" akan dihapus. Hanya bisa dilakukan bila belum ada dokumen yang memakainya.`}
        action={() => deleteDocumentType(type.id)}
        onDone={onResult}
      />
    </li>
  );
}

function AddDocumentTypeForm({
  categoryId,
  onResult,
}: {
  categoryId: string;
  onResult: (result: { ok: boolean; message?: string; error?: string }) => void;
}) {
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;

    startTransition(async () => {
      const result = await createDocumentType({ name, categoryId });
      onResult(result);
      if (result.ok) setName("");
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap gap-2 border-t border-dashed border-slate-200 pt-4">
      <input
        type="text"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Nama jenis dokumen baru"
        aria-label="Nama jenis dokumen baru"
        className={`${inputClass()} max-w-sm flex-1`}
      />
      <Button type="submit" variant="secondary" disabled={pending || !name.trim()}>
        {pending ? "Menyimpan…" : "+ Tambah jenis"}
      </Button>
    </form>
  );
}
