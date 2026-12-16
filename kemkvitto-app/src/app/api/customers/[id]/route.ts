import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";
import { deleteOwnedCustomer } from "@/lib/customer-purge";
import { clearCustomerReceipts, deleteCustomerRow } from "@/lib/customer-purge-db";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const washerId = (session.user as { id: string }).id;
  const { id } = await params;
  const supabase = createServiceClient();

  try {
    const result = await deleteOwnedCustomer(
      async (customerId) => {
        const { data, error } = await supabase
          .from("customers")
          .select("id, washer_id, email")
          .eq("id", customerId)
          .maybeSingle();
        if (error) throw new Error(error.code || "purge-load");
        if (!data) return null;
        return { id: String(data.id), washerId: String(data.washer_id), email: String(data.email) };
      },
      {
        clearReceipts: (ownerId, email, customerId) => clearCustomerReceipts(supabase, ownerId, email, customerId),
        deleteCustomer: (ownerId, customerId) => deleteCustomerRow(supabase, ownerId, customerId),
      },
      washerId,
      id,
    );
    if (result.status === 404) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, receipts: result.receipts });
  } catch (err) {
    console.error("customer delete failed", err instanceof Error ? err.message : "error");
    return NextResponse.json({ error: "Kunde inte ta bort kunden" }, { status: 500 });
  }
}
