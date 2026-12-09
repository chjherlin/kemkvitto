import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";
import { sendReceiptEmail } from "@/lib/email";
import { loadMailWasher } from "@/lib/mail-washer";
import { buildReceiptInsert } from "@/lib/receipt-insert";
import { normalizeCustomerEmail } from "@/lib/customer-email";
import { receiptEmailRejection, shouldSaveCustomer } from "@/lib/email-address";
import { serviceQuantityRejection, servicesForStorage } from "@/lib/service-counts";
import { saveCustomerByEmail } from "@/app/api/customers/route";
import { formatReceiptNumber, parseReceiptCounter } from "@/lib/receipt-number";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const washerId = (session.user as { id: string }).id;
  const {
    receiptNumber, nextReceiptNumber, oneTime, tagNumber, garments, deliveryDate, dropOffDate,
    comment, customerName, customerPhone, customerEmail, amountTotal, services,
  } = await request.json();

  if (!receiptNumber || !garments || !deliveryDate) {
    return NextResponse.json(
      { error: "Obligatoriska falt saknas" },
      { status: 400 }
    );
  }

  const emailError = receiptEmailRejection(customerEmail);
  if (emailError) {
    return NextResponse.json({ error: emailError.error }, { status: emailError.status });
  }

  const serviceError = serviceQuantityRejection(services);
  if (serviceError) {
    return NextResponse.json({ error: serviceError.error }, { status: serviceError.status });
  }
  const storedServices = servicesForStorage(services);

  const supabase = createServiceClient();

  const storedReceiptNumber = oneTime
    ? String(receiptNumber)
    : formatReceiptNumber(parseReceiptCounter(String(receiptNumber)));

  const insertData = buildReceiptInsert({
    washerId,
    receiptNumber: storedReceiptNumber,
    tagNumber,
    garments,
    deliveryDate,
    dropOffDate,
    comment,
    customerName,
    customerPhone,
    customerEmail,
    amountTotal,
    services: storedServices,
  });

  const { data, error } = await supabase
    .from("receipts")
    .insert(insertData)
    .select("*")
    .single();

  if (error) {
    console.error("Receipt insert error:", error.code, error.message);
    return NextResponse.json(
      { error: `Kunde inte skapa kvitto: ${error.message}` },
      { status: 500 }
    );
  }

  // Update next_receipt_number — client sends the correct next value
  // (for special receipts the regular counter is preserved, not incremented past the special number)
  const storedNext = nextReceiptNumber ?? receiptNumber + 1;
  await supabase
    .from("washers")
    .update({ next_receipt_number: storedNext })
    .eq("id", washerId);

  const normalizedEmail = normalizeCustomerEmail(customerEmail);
  let emailSent = false;
  try {
    const washer = await loadMailWasher(supabase, washerId);
    const receiptForEmail = {
      ...data!,
      customer_email: normalizedEmail,
      customer_name: customerName || null,
      customer_phone: customerPhone || null,
      drop_off_date: dropOffDate || null,
      services: storedServices,
    };
    await sendReceiptEmail(receiptForEmail, washer);
    emailSent = true;
  } catch (err) {
    console.error("Failed to send receipt email:", err);
  }

  if (shouldSaveCustomer(emailSent)) {
    await saveCustomerByEmail(supabase, washerId, normalizedEmail);
  }

  return NextResponse.json({ id: data!.id, emailSent, nextReceiptNumber: storedNext }, { status: 201 });
}
