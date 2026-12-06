import { AdminLogin } from "@/components/views/AdminLogin";
import { isAdmin } from "@/lib/server/session";

export const metadata = { title: "Sign in" };

export default async function Page() {
  return <AdminLogin signedIn={await isAdmin()} />;
}
