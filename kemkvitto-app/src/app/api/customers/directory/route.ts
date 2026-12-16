import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const washerId = (session.user as { id: string }).id;
  const raw = new URL(request.url).searchParams.get("q") ?? "";
  const query = raw.trim().replace(/[%_,]/g, "");
  const supabase = createServiceClient();
  let rows = supabase
    .from("customers")
    .select("id, name, email")
    .eq("washer_id", washerId)
    .order("updated_at", { ascending: false })
    .limit(50);
  if (query) rows = rows.or(`name.ilike.%${query}%,email.ilike.%${query}%`);

  const { data, error } = await rows;
  if (error) {
    console.error("Customer directory error:", error.code);
    return NextResponse.json({ error: "Kunde inte hämta kunder" }, { status: 500 });
  }

  return NextResponse.json({
    customers: (data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
    })),
  });
}
