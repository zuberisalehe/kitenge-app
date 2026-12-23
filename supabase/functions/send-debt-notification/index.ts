import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://kitenge-house-pos.zuberisalehe41.workers.dev",
  "https://kitenge-house-pos-app.zuberisalehe41.workers.dev",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

function jsonResponse(body: Record<string, unknown>, status: number, origin: string | null) {
  const headers = new Headers({
    "Content-Type": "application/json",
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  });
  if (origin && allowedOrigins.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  return new Response(JSON.stringify(body), { status, headers });
}

const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, (ch) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[ch]!));

function debtState(debt: Record<string, unknown>) {
  const amount = Number(debt.amount) || 0;
  const paid = Number(debt.paid) || 0;
  const remaining = Math.max(0, amount - paid);
  if (remaining === 0) return "Limefungwa / limelipwa";
  const today = new Date().toISOString().slice(0, 10);
  if (debt.dueDate && String(debt.dueDate) < today) return "Limechelewa";
  if (paid > 0) return "Sehemu imelipwa";
  return "Bado halijalipwa";
}

Deno.serve(async (request) => {
  const origin = request.headers.get("Origin");
  if (request.method === "OPTIONS") {
    if (origin && !allowedOrigins.has(origin)) return jsonResponse({ error: "Origin haijaruhusiwa." }, 403, null);
    return jsonResponse({}, 200, origin);
  }
  if (request.method !== "POST") return jsonResponse({ error: "Njia hii inakubali POST pekee." }, 405, origin);
  if (origin && !allowedOrigins.has(origin)) return jsonResponse({ error: "Origin haijaruhusiwa." }, 403, null);
  const mediaType = (request.headers.get("Content-Type") || "").split(";", 1)[0].trim().toLowerCase();
  if (mediaType !== "application/json") return jsonResponse({ error: "Tuma taarifa kwa JSON pekee." }, 415, origin);
  const contentLength = Number(request.headers.get("Content-Length"));
  if (Number.isFinite(contentLength) && contentLength > 16_384) return jsonResponse({ error: "Ombi limezidi ukubwa unaoruhusiwa." }, 413, origin);

  const authorization = request.headers.get("Authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token) return jsonResponse({ error: "Ingia kwenye akaunti yako kwanza." }, 401, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseKey = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || Deno.env.get("SUPABASE_ANON_KEY");
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("DEBT_EMAIL_FROM");
  if (!supabaseUrl || !supabaseKey) return jsonResponse({ error: "Mipangilio ya Supabase haijakamilika." }, 503, origin);
  if (!resendKey || !from) return jsonResponse({ error: "Huduma ya email haijawekwa bado." }, 503, origin);

  let payload: { debtId?: string; event?: string; paymentAmount?: number; eventId?: string };
  try { payload = await request.json(); } catch { return jsonResponse({ error: "Ombi si JSON sahihi." }, 400, origin); }
  const validDebtId = typeof payload.debtId === "string" && /^d-(?:[0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.test(payload.debtId);
  if (!validDebtId || !["created", "updated", "payment"].includes(String(payload.event)) || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(payload.eventId || ""))) {
    return jsonResponse({ error: "Taarifa za deni si sahihi." }, 400, origin);
  }

  const supabase = createClient(supabaseUrl, supabaseKey, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: authData, error: authError } = await supabase.auth.getUser(token);
  if (authError || !authData.user) return jsonResponse({ error: "Kipindi cha kuingia kimeisha; ingia tena." }, 401, origin);
  const { data: shops, error: shopError } = await supabase.rpc("get_my_shop");
  if (shopError) return jsonResponse({ error: "Imeshindwa kupata duka lako." }, 403, origin);
  const shop = Array.isArray(shops) ? shops[0] : shops;
  if (!shop || shop.member_role !== "admin") return jsonResponse({ error: "Msimamizi wa duka pekee ndiye anayeweza kutuma taarifa hizi." }, 403, origin);

  const debts = Array.isArray(shop.state?.debts) ? shop.state.debts as Record<string, unknown>[] : [];
  const debt = debts.find((item) => item.id === payload.debtId);
  if (!debt || !debt.partyEmail || Number(debt.amount) <= 0) return jsonResponse({ error: "Deni au email yake haijapatikana." }, 404, origin);

  const amount = Number(debt.amount) || 0;
  const paid = Number(debt.paid) || 0;
  if (!Number.isFinite(amount) || !Number.isFinite(paid) || amount <= 0 || paid < 0 || paid > amount) {
    return jsonResponse({ error: "Kiasi cha deni kilichohifadhiwa si sahihi." }, 409, origin);
  }
  const remaining = Math.max(0, amount - paid);
  const paymentAmount = Number(payload.paymentAmount) || 0;
  if (String(payload.event) === "payment" && (!Number.isSafeInteger(paymentAmount) || paymentAmount <= 0 || paymentAmount > paid)) {
    return jsonResponse({ error: "Kiasi cha malipo si sahihi." }, 400, origin);
  }
  const isReceivable = debt.type === "receivable";
  const relation = isReceivable
    ? `Deni hili ni kiasi unachotakiwa kulipa kwa ${shop.shop_name}.`
    : `Deni hili ni kiasi ambacho ${shop.shop_name} inapaswa kukulipa.`;
  const eventLine = payload.event === "payment"
    ? `Malipo mapya yaliyorekodiwa: ${new Intl.NumberFormat("en-TZ").format(paymentAmount)} TSh.`
    : payload.event === "created" ? "Deni jipya limeandikwa kwenye kumbukumbu za duka." : "Taarifa za deni lako zimesasishwa.";
  const dueDate = debt.dueDate ? String(debt.dueDate) : "Haijawekwa";
  const subject = `Taarifa ya deni — ${shop.shop_name}`;
  const text = [
    `Habari ${String(debt.party)},`,
    "",
    `Hii ni taarifa ya deni lako katika ${shop.shop_name}.`,
    relation,
    eventLine,
    `Kiasi cha deni: ${new Intl.NumberFormat("en-TZ").format(amount)} TSh.`,
    `Jumla iliyolipwa: ${new Intl.NumberFormat("en-TZ").format(paid)} TSh.`,
    `Salio lililobaki: ${new Intl.NumberFormat("en-TZ").format(remaining)} TSh.`,
    `Hali: ${debtState(debt)}.`,
    `Tarehe ya kulipa: ${dueDate}.`,
    `Maelezo: ${String(debt.note || "Deni la duka")}.`,
    "",
    "Tafadhali wasiliana na duka letu kama taarifa hii ina kosa.",
  ].join("\n");
  const html = `<p>Habari ${escapeHtml(debt.party)},</p><p>Hii ni taarifa ya deni lako katika <strong>${escapeHtml(shop.shop_name)}</strong>. ${escapeHtml(relation)}</p><p>${escapeHtml(eventLine)}</p><ul><li>Kiasi cha deni: <strong>${new Intl.NumberFormat("en-TZ").format(amount)} TSh</strong></li><li>Jumla iliyolipwa: ${new Intl.NumberFormat("en-TZ").format(paid)} TSh</li><li>Salio lililobaki: <strong>${new Intl.NumberFormat("en-TZ").format(remaining)} TSh</strong></li><li>Hali: ${escapeHtml(debtState(debt))}</li><li>Tarehe ya kulipa: ${escapeHtml(dueDate)}</li></ul><p>Maelezo: ${escapeHtml(debt.note || "Deni la duka")}.</p><p>Tafadhali wasiliana na duka letu kama taarifa hii ina kosa.</p>`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": `Bearer ${resendKey}`, "Content-Type": "application/json", "Idempotency-Key": `debt-${payload.eventId}` },
    body: JSON.stringify({ from, to: [String(debt.partyEmail)], subject, text, html }),
  });
  if (!response.ok) return jsonResponse({ error: "Mtoa huduma wa email ameshindwa kutuma ujumbe." }, 502, origin);
  return jsonResponse({ sent: true }, 200, origin);
});
