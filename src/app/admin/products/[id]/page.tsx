import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/session";

export default async function ProductEditorPage() {
  await requireStaff();
  redirect("/admin/products");
}
