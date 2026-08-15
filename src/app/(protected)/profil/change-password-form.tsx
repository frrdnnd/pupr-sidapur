"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { changeOwnPassword } from "@/app/(protected)/profil/actions";
import { Alert, Button, Field, inputClass } from "@/components/ui";
import {
  changePasswordSchema,
  type ChangePasswordInput,
} from "@/lib/validations";

export function ChangePasswordForm() {
  const [banner, setBanner] = useState<
    { tone: "success" | "error"; text: string } | null
  >(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: ChangePasswordInput) {
    const result = await changeOwnPassword(values);

    if (!result.ok) {
      setBanner({ tone: "error", text: result.error });
      for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
        setError(field as keyof ChangePasswordInput, {
          type: "server",
          message,
        });
      }
      return;
    }

    setBanner({ tone: "success", text: result.message ?? "Password diubah." });
    reset();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {banner ? <Alert tone={banner.tone}>{banner.text}</Alert> : null}

      <Field
        label="Password saat ini"
        htmlFor="currentPassword"
        error={errors.currentPassword?.message}
        required
      >
        <input
          id="currentPassword"
          type="password"
          autoComplete="current-password"
          className={inputClass(Boolean(errors.currentPassword))}
          {...register("currentPassword")}
        />
      </Field>

      <Field
        label="Password baru"
        htmlFor="newPassword"
        error={errors.newPassword?.message}
        hint="Minimal 8 karakter."
        required
      >
        <input
          id="newPassword"
          type="password"
          autoComplete="new-password"
          className={inputClass(Boolean(errors.newPassword))}
          {...register("newPassword")}
        />
      </Field>

      <Field
        label="Konfirmasi password baru"
        htmlFor="confirmPassword"
        error={errors.confirmPassword?.message}
        required
      >
        <input
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          className={inputClass(Boolean(errors.confirmPassword))}
          {...register("confirmPassword")}
        />
      </Field>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Menyimpan…" : "Ubah password"}
      </Button>
    </form>
  );
}
