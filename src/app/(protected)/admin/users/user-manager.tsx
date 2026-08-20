"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Role } from "@prisma/client";

import { ConfirmButton } from "@/components/confirm-button";
import {
  Alert,
  Badge,
  Button,
  buttonClass,
  Card,
  Field,
  inputClass,
} from "@/components/ui";
import {
  changeUserRole,
  createUser,
  deleteUser,
  resetUserPassword,
  setUserCategories,
} from "@/app/(protected)/admin/users/actions";
import type { ActionResult } from "@/lib/action-result";
import { formatDate } from "@/lib/utils";
import { createUserSchema, type CreateUserInput } from "@/lib/validations";

interface CategoryOption {
  id: string;
  name: string;
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
  categories: CategoryOption[];
  _count: { documents: number };
}

export function UserManager({
  users,
  categories,
  currentUserId,
}: {
  users: UserRow[];
  categories: CategoryOption[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [banner, setBanner] = useState<
    { tone: "success" | "error"; text: string } | null
  >(null);

  function report(result: ActionResult<unknown>) {
    setBanner(
      result.ok
        ? { tone: "success", text: result.message ?? "Berhasil." }
        : { tone: "error", text: result.error },
    );
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {banner ? <Alert tone={banner.tone}>{banner.text}</Alert> : null}

      <CreateUserCard categories={categories} onResult={report} />

      <Card className="overflow-x-auto">
        <table className="w-full min-w-2xl text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                Nama
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Role
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Bidang
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Dokumen
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Dibuat
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <UserRowItem
                key={user.id}
                user={user}
                categories={categories}
                isSelf={user.id === currentUserId}
                onResult={report}
              />
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function UserRowItem({
  user,
  categories,
  isSelf,
  onResult,
}: {
  user: UserRow;
  categories: CategoryOption[];
  isSelf: boolean;
  onResult: (result: ActionResult<unknown>) => void;
}) {
  const [resetting, setResetting] = useState(false);
  const [editingAccess, setEditingAccess] = useState(false);
  const [selected, setSelected] = useState<string[]>(
    user.categories.map((c) => c.id),
  );
  const [newPassword, setNewPassword] = useState("");
  const [pending, startTransition] = useTransition();

  function saveAccess() {
    startTransition(async () => {
      const result = await setUserCategories({
        userId: user.id,
        categoryIds: selected,
      });
      onResult(result);
      if (result.ok) setEditingAccess(false);
    });
  }

  function submitReset(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await resetUserPassword({
        userId: user.id,
        password: newPassword,
      });
      onResult(result);
      if (result.ok) {
        setNewPassword("");
        setResetting(false);
      }
    });
  }

  function toggleRole() {
    startTransition(async () => {
      onResult(
        await changeUserRole(user.id, user.role === "ADMIN" ? "STAFF" : "ADMIN"),
      );
    });
  }

  return (
    <>
      <tr className="hover:bg-slate-50">
        <td className="px-4 py-3">
          <p className="font-medium text-slate-900">
            {user.name}
            {isSelf ? (
              <span className="ml-2 text-xs font-normal text-slate-400">
                (Anda)
              </span>
            ) : null}
          </p>
          <p className="text-xs text-slate-500">{user.email}</p>
        </td>
        <td className="px-4 py-3">
          <Badge tone={user.role === "ADMIN" ? "amber" : "slate"}>
            {user.role === "ADMIN" ? "Administrator" : "Staff"}
          </Badge>
        </td>
        <td className="px-4 py-3">
          {user.role === "ADMIN" ? (
            <span className="text-xs text-slate-500">Semua kategori</span>
          ) : user.categories.length === 0 ? (
            <span className="text-xs text-slate-500">Semua kategori</span>
          ) : (
            <div className="flex flex-wrap gap-1">
              {user.categories.map((category) => (
                <Badge key={category.id} tone="brand">
                  {category.name}
                </Badge>
              ))}
            </div>
          )}
        </td>
        <td className="px-4 py-3 tabular-nums text-slate-600">
          {user._count.documents}
        </td>
        <td className="px-4 py-3 whitespace-nowrap text-slate-500">
          {formatDate(user.createdAt)}
        </td>
        <td className="px-4 py-3">
          <div className="flex flex-wrap items-center justify-end gap-3">
            {user.role === "STAFF" ? (
              <button
                type="button"
                onClick={() => setEditingAccess((value) => !value)}
                className="text-sm font-medium text-brand-700 hover:underline"
              >
                {editingAccess ? "Tutup" : "Batasi bidang"}
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setResetting((value) => !value)}
              className="text-sm font-medium text-brand-700 hover:underline"
            >
              {resetting ? "Tutup" : "Reset password"}
            </button>

            {isSelf ? null : (
              <>
                <button
                  type="button"
                  onClick={toggleRole}
                  disabled={pending}
                  className="text-sm font-medium text-slate-600 hover:text-slate-900 hover:underline disabled:opacity-50"
                >
                  Jadikan {user.role === "ADMIN" ? "Staff" : "Admin"}
                </button>
                <ConfirmButton
                  label="Hapus"
                  title="Hapus akun?"
                  message={`Akun "${user.name}" (${user.email}) akan dihapus permanen dan tidak bisa login lagi.`}
                  action={() => deleteUser(user.id)}
                  onDone={onResult}
                />
              </>
            )}
          </div>
        </td>
      </tr>

      {editingAccess ? (
        <tr className="bg-slate-50">
          <td colSpan={6} className="px-4 py-4">
            <p className="text-sm font-medium text-slate-700">
              Batasi akses {user.name} ke bidang tertentu
            </p>
            <p className="mt-1 mb-3 text-xs text-slate-500">
              Tanpa centang, akun ini bebas melihat dan mengunduh semua
              dokumen. Centang hanya bila aksesnya perlu dipersempit.
            </p>
            {categories.length === 0 ? (
              <p className="text-sm text-slate-500">
                Belum ada kategori. Tambahkan lebih dulu di Master Data.
              </p>
            ) : (
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {categories.map((category) => (
                  <label
                    key={category.id}
                    className="flex items-center gap-2 text-sm text-slate-700"
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-300 text-brand-600"
                      checked={selected.includes(category.id)}
                      onChange={(event) =>
                        setSelected((current) =>
                          event.target.checked
                            ? [...current, category.id]
                            : current.filter((id) => id !== category.id),
                        )
                      }
                    />
                    {category.name}
                  </label>
                ))}
              </div>
            )}
            <div className="mt-4 flex gap-3">
              <Button type="button" onClick={saveAccess} disabled={pending}>
                {pending ? "Menyimpan…" : "Simpan akses"}
              </Button>
              <button
                type="button"
                className={buttonClass("secondary")}
                onClick={() => {
                  setSelected(user.categories.map((c) => c.id));
                  setEditingAccess(false);
                }}
              >
                Batal
              </button>
            </div>

          </td>
        </tr>
      ) : null}

      {resetting ? (
        <tr className="bg-slate-50">
          <td colSpan={6} className="px-4 py-4">
            <form onSubmit={submitReset} className="flex flex-wrap items-end gap-3">
              <div className="min-w-64 flex-1">
                <label
                  htmlFor={`pwd-${user.id}`}
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Password baru untuk {user.email}
                </label>
                <input
                  id={`pwd-${user.id}`}
                  type="text"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="Minimal 8 karakter"
                  autoComplete="off"
                  className={inputClass()}
                />
              </div>
              <Button
                type="submit"
                disabled={pending || newPassword.length < 8}
              >
                {pending ? "Menyimpan…" : "Simpan password"}
              </Button>
              <button
                type="button"
                className={buttonClass("secondary")}
                onClick={() => {
                  setNewPassword("");
                  setResetting(false);
                }}
              >
                Batal
              </button>
            </form>
            <p className="mt-2 text-xs text-slate-500">
              Password ditampilkan apa adanya agar bisa disalin dan disampaikan
              ke pengguna. Minta pengguna segera menggantinya lewat menu
              &ldquo;Ubah Password&rdquo;.
            </p>
          </td>
        </tr>
      ) : null}
    </>
  );
}

function CreateUserCard({
  categories,
  onResult,
}: {
  categories: CategoryOption[];
  onResult: (result: ActionResult<unknown>) => void;
}) {
  const [open, setOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserInput>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "STAFF",
      categoryIds: [],
    },
  });

  // useWatch (bukan watch) agar aman terhadap memoisasi React Compiler.
  const role = useWatch({ control, name: "role" });

  async function onSubmit(values: CreateUserInput) {
    const result = await createUser(values);
    onResult(result);

    if (!result.ok) {
      for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
        setError(field as keyof CreateUserInput, { type: "server", message });
      }
      return;
    }

    reset();
    setOpen(false);
  }

  if (!open) {
    return <Button onClick={() => setOpen(true)}>+ Tambah Akun</Button>;
  }

  return (
    <Card className="p-6">
      <h2 className="mb-4 text-base font-semibold text-slate-900">
        Tambah Akun Baru
      </h2>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nama lengkap" htmlFor="user-name" error={errors.name?.message} required>
            <input
              id="user-name"
              type="text"
              className={inputClass(Boolean(errors.name))}
              placeholder="Budi Santoso"
              {...register("name")}
            />
          </Field>

          <Field label="Email" htmlFor="user-email" error={errors.email?.message} required>
            <input
              id="user-email"
              type="email"
              autoComplete="off"
              className={inputClass(Boolean(errors.email))}
              placeholder="budi@dinas.go.id"
              {...register("email")}
            />
          </Field>

          <Field
            label="Password awal"
            htmlFor="user-password"
            error={errors.password?.message}
            hint="Minimal 8 karakter. Sampaikan ke pengguna lalu minta segera diganti."
            required
          >
            <input
              id="user-password"
              type="text"
              autoComplete="new-password"
              className={inputClass(Boolean(errors.password))}
              {...register("password")}
            />
          </Field>

          <Field label="Role" htmlFor="user-role" error={errors.role?.message} required>
            <select
              id="user-role"
              className={inputClass(Boolean(errors.role))}
              {...register("role")}
            >
              <option value="STAFF">Staff — hanya baca &amp; unduh</option>
              <option value="ADMIN">Administrator — akses penuh</option>
            </select>
          </Field>
        </div>

        {role === "STAFF" ? (
          <fieldset>
            <legend className="text-sm font-medium text-slate-700">
              Batasi ke bidang tertentu <span className="font-normal text-slate-500">(opsional)</span>
            </legend>
            <p className="mt-1 mb-3 text-xs text-slate-500">
              <strong>Kosongkan saja</strong> bila akun ini boleh melihat dan
              mengunduh seluruh dokumen — ini pengaturan bawaannya. Centang
              hanya bila aksesnya perlu dipersempit ke bidang tertentu.
            </p>
            {categories.length === 0 ? (
              <p className="text-sm text-slate-500">
                Belum ada kategori. Tambahkan lebih dulu di Master Data.
              </p>
            ) : (
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {categories.map((category) => (
                  <label
                    key={category.id}
                    className="flex items-center gap-2 text-sm text-slate-700"
                  >
                    <input
                      type="checkbox"
                      value={category.id}
                      className="h-4 w-4 rounded border-slate-300 text-brand-600"
                      {...register("categoryIds")}
                    />
                    {category.name}
                  </label>
                ))}
              </div>
            )}
          </fieldset>
        ) : (
          <p className="text-sm text-slate-500">
            Administrator otomatis dapat mengakses seluruh kategori.
          </p>
        )}

        <div className="flex gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Menyimpan…" : "Buat akun"}
          </Button>
          <button
            type="button"
            className={buttonClass("secondary")}
            onClick={() => {
              reset();
              setOpen(false);
            }}
          >
            Batal
          </button>
        </div>
      </form>
    </Card>
  );
}
