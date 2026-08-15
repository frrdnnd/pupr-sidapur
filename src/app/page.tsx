import { redirect } from "next/navigation";

// Tidak ada landing page publik — semua diarahkan ke dashboard,
// middleware yang akan melempar ke /login bila belum autentikasi.
export default function RootPage() {
  redirect("/dashboard");
}
