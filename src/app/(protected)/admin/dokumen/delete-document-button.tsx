"use client";

import { ConfirmButton } from "@/components/confirm-button";
import { deleteDocument } from "@/app/(protected)/admin/dokumen/actions";

export function DeleteDocumentButton({
  id,
  name,
}: {
  id: string;
  name: string;
}) {
  return (
    <ConfirmButton
      label="Hapus"
      title="Hapus dokumen?"
      message={`Dokumen "${name}" akan dihapus dari SIDAPUR. Berkas di Google Drive tidak ikut terhapus. Tindakan ini tidak bisa dibatalkan.`}
      action={() => deleteDocument(id)}
    />
  );
}
