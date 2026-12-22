import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ customers: [] });
  }

  const washerId = (session.user as { id: string }).id;
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");

  if (!q || q.length < 2) {
    return NextResponse.json({ customers: [] });
  }

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("receipts")
    .select("customer_email")
    .eq("washer_id", washerId)
    .ilike("customer_email", `%${q}%`)
    .limit(50);

  if (error || !data) {
    return NextResponse.json({ customers: [] });
  }

  const seen = new Set<string>();
  const customers: { name: string; phone: string; email: string }[] = [];
  for (const row of data) {
    const email = row.customer_email || "";
    if (!email || seen.has(email)) continue;
    seen.add(email);
    customers.push({ name: "", phone: "", email });
    if (customers.length >= 5) break;
  }

  return NextResponse.json({ customers });
}
