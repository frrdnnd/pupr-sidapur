"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { buttonClass, type ButtonVariant } from "@/components/ui";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

/**
 * Tombol aksi destruktif dengan dialog konfirmasi.
 * Dipakai untuk hapus dokumen, kategori, jenis dokumen, dan user.
 */
export function ConfirmButton({
  label,
  title,
  message,
  confirmLabel = "Ya, hapus",
  variant = "danger",
  className,
  action,
  onDone,
}: {
  label: React.ReactNode;
  title: string;
  message: string;
  confirmLabel?: string;
  variant?: ButtonVariant;
  className?: string;
  action: () => Promise<ActionResult<unknown>>;
  onDone?: (result: ActionResult<unknown>) => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOpen(false);
      onDone?.(result);
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        className={cn(
          "text-sm font-medium text-red-600 transition-colors hover:text-red-800 hover:underline",
          className,
        )}
      >
        {label}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget && !pending) setOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2
              id="confirm-title"
              className="text-base font-semibold text-slate-900"
            >
              {title}
            </h2>
            <p className="mt-2 text-sm text-slate-600">{message}</p>

            {error ? (
              <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={pending}
                onClick={() => setOpen(false)}
                className={buttonClass("secondary")}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={handleConfirm}
                className={buttonClass(variant)}
              >
                {pending ? "Memproses…" : confirmLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
