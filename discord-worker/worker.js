// 特戰英豪教學 × 陪玩店 — Discord Bot Worker（Cloudflare Workers）
//
// 功能：
// 1. POST /booking：接收網站預約（教學/陪玩），以 Bot 身分把通知貼到 Discord 頻道，
//    訊息帶「完成接單／完成課程」與「取消預約」兩個 Discord 內按鈕。
// 2. POST /interactions：Discord 按鈕互動端點。點「完成」→ 把 GitHub 上
//    companions.json 的 ordersCount（或 teachers.json 的 lessonsCount）+1，
//    並把原訊息改成已完成狀態、移除按鈕（防重複點）。
//
// 需要的 Secrets（wrangler secret put 或 Cloudflare 後臺設定）：
//   DISCORD_BOT_TOKEN   Bot Token
//   DISCORD_PUBLIC_KEY  Application 的 Public Key（驗證 Discord 簽章）
//   DISCORD_CHANNEL_ID  接收預約通知的頻道 ID
//   GITHUB_TOKEN        只限 rzk188-zz/vlr、Contents 讀寫的權杖

const GITHUB_REPO = "rzk188-zz/vlr";
const ALLOWED_ORIGIN = "https://rzk188-zz.github.io";

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...extraHeaders },
  });
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

function clean(v, max) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

// ---------- Discord 簽章驗證（Ed25519） ----------
function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  return bytes;
}

async function verifyDiscordSignature(request, bodyText, publicKeyHex) {
  const signature = request.headers.get("x-signature-ed25519");
  const timestamp = request.headers.get("x-signature-timestamp");
  if (!signature || !timestamp || !publicKeyHex) return false;
  try {
    const key = await crypto.subtle.importKey(
      "raw",
      hexToBytes(publicKeyHex),
      { name: "Ed25519" },
      false,
      ["verify"]
    );
    const msg = new TextEncoder().encode(timestamp + bodyText);
    return await crypto.subtle.verify("Ed25519", key, hexToBytes(signature), msg);
  } catch (e) {
    return false;
  }
}

// ---------- GitHub 計數 +1 ----------
async function incrementCount(env, kind, id) {
  const file = kind === "companion" ? "companions.json" : "teachers.json";
  const listKey = kind === "companion" ? "companions" : "teachers";
  const field = kind === "companion" ? "ordersCount" : "lessonsCount";
  const api = `https://api.github.com/repos/${GITHUB_REPO}/contents/${file}`;
  const headers = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "vlr-discord-worker",
  };
  const getRes = await fetch(api + "?ref=main", { headers });
  if (!getRes.ok) return { ok: false, error: "github_get_" + getRes.status };
  const data = await getRes.json();
  const text = new TextDecoder().decode(
    Uint8Array.from(atob(data.content.replace(/\n/g, "")), (c) => c.charCodeAt(0))
  );
  const doc = JSON.parse(text);
  const item = (doc[listKey] || []).find((x) => Number(x.id) === Number(id));
  if (!item) return { ok: false, error: "not_found" };
  item[field] = (Number(item[field]) || 0) + 1;
  doc.updatedAt = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
  const putRes = await fetch(api, {
    method: "PUT",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: `Increment ${field} for ${item.name} via Discord button`,
      content: btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(doc, null, 2)))),
      sha: data.sha,
      branch: "main",
    }),
  });
  if (!putRes.ok) return { ok: false, error: "github_put_" + putRes.status };
  return { ok: true, name: item.name, count: item[field] };
}

// ---------- 預約通知 ----------
function buildBookingMessage(body) {
  const bookingId = crypto.randomUUID();
  if (body.serviceType === "companion") {
    const MODES = ["娛樂陪玩", "上分陪玩", "語音陪聊", "競技雙排", "新手陪練"];
    const companion = clean(body.companion, 40);
    const companionId = Number(body.companionId);
    const mode = clean(body.mode, 20);
    const hours = Number(body.hours);
    const date = clean(body.date, 20);
    const time = clean(body.time, 20);
    const nickname = clean(body.nickname, 40);
    const contact = clean(body.contact, 80);
    const note = clean(body.note, 200);
    const total = Number(body.totalPrice);
    if (!companion || !companionId || !MODES.includes(mode) || !(hours >= 1 && hours <= 12) || !date || !time || !nickname || !contact) {
      return { error: "missing_fields" };
    }
    const fields = [
      { name: "陪玩師", value: companion, inline: true },
      { name: "陪玩模式", value: mode, inline: true },
      { name: "時數", value: hours + " 小時", inline: true },
      { name: "日期時間", value: date + " " + time, inline: true },
      { name: "玩家暱稱", value: nickname, inline: true },
      { name: "聯絡方式", value: contact, inline: true },
    ];
    if (isFinite(total) && total > 0) fields.push({ name: "總價", value: "NT$" + Math.round(total), inline: true });
    if (note) fields.push({ name: "備註", value: note, inline: false });
    return {
      message: {
        embeds: [{
          title: "🎮 新的陪玩預約",
          color: 0xff8fb5,
          fields,
          footer: { text: "來自特戰英豪陪玩店" },
          timestamp: new Date().toISOString(),
        }],
        components: [{
          type: 1,
          components: [
            { type: 2, style: 3, label: "✅ 完成接單（接單數 +1）", custom_id: `complete:companion:${companionId}:${bookingId}` },
            { type: 2, style: 4, label: "取消預約", custom_id: `cancel:companion:${companionId}:${bookingId}` },
          ],
        }],
        allowed_mentions: { parse: [] },
      },
    };
  }

  const COURSE_TYPES = { one_on_one: "1 對 1 課程", vod: "VOD 檢討" };
  const teacher = clean(body.teacher, 40);
  const teacherId = Number(body.teacherId);
  const courseType = clean(body.courseType, 20);
  const date = clean(body.date, 20);
  const time = clean(body.time, 20);
  const nickname = clean(body.nickname, 40);
  const contact = clean(body.contact, 80);
  const vodLink = clean(body.vodLink, 300);
  const topic = clean(body.topic, 120);
  if (!teacher || !teacherId || !COURSE_TYPES[courseType] || !date || !time || !nickname || !contact) {
    return { error: "missing_fields" };
  }
  if (courseType === "vod" && vodLink && !/^https?:\/\//i.test(vodLink)) return { error: "bad_vod_link" };
  const fields = [
    { name: "教師", value: teacher, inline: true },
    { name: "課型", value: COURSE_TYPES[courseType], inline: true },
    { name: "日期時間", value: date + " " + time, inline: true },
    { name: "學員暱稱", value: nickname, inline: true },
    { name: "聯絡方式", value: contact, inline: true },
  ];
  if (topic) fields.push({ name: "想學主題", value: topic, inline: false });
  if (courseType === "vod" && vodLink) fields.push({ name: "錄影連結", value: vodLink, inline: false });
  return {
    message: {
      embeds: [{
        title: "🎯 新的課程預約",
        color: 0xff4655,
        fields,
        footer: { text: "來自特戰英豪教學公開版" },
        timestamp: new Date().toISOString(),
      }],
      components: [{
        type: 1,
        components: [
          { type: 2, style: 3, label: "✅ 完成課程（堂數 +1）", custom_id: `complete:teacher:${teacherId}:${bookingId}` },
          { type: 2, style: 4, label: "取消預約", custom_id: `cancel:teacher:${teacherId}:${bookingId}` },
        ],
      }],
      allowed_mentions: { parse: [] },
    },
  };
}

async function handleBooking(request, env) {
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ ok: false, error: "bad_json" }, 400, corsHeaders());
  }
  if (body.website) return json({ ok: true }, 200, corsHeaders()); // honeypot
  const built = buildBookingMessage(body);
  if (built.error) return json({ ok: false, error: built.error }, 400, corsHeaders());
  const res = await fetch(`https://discord.com/api/v10/channels/${env.DISCORD_CHANNEL_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(built.message),
  });
  if (!res.ok) return json({ ok: false, error: "discord_failed" }, 502, corsHeaders());
  return json({ ok: true }, 200, corsHeaders());
}

// ---------- 按鈕互動 ----------
function updatedMessage(interaction, statusText, color) {
  const embed = (interaction.message.embeds && interaction.message.embeds[0]) || {};
  const fields = (embed.fields || []).filter((f) => f.name !== "狀態");
  fields.push({ name: "狀態", value: statusText, inline: false });
  return {
    type: 7, // UPDATE_MESSAGE
    data: {
      embeds: [{ ...embed, color, fields }],
      components: [],
      allowed_mentions: { parse: [] },
    },
  };
}

function ephemeral(text) {
  return { type: 4, data: { content: text, flags: 64 } };
}

async function handleInteraction(request, env) {
  const bodyText = await request.text();
  const valid = await verifyDiscordSignature(request, bodyText, env.DISCORD_PUBLIC_KEY);
  if (!valid) return new Response("invalid signature", { status: 401 });
  const interaction = JSON.parse(bodyText);

  if (interaction.type === 1) return json({ type: 1 }); // PING
  if (interaction.type !== 3) return json(ephemeral("不支援的互動。"));

  const customId = (interaction.data && interaction.data.custom_id) || "";
  const parts = customId.split(":");
  const [action, kind, idStr] = parts;
  const id = Number(idStr);
  if (!id || (kind !== "companion" && kind !== "teacher")) return json(ephemeral("按鈕資料不正確。"));

  const who = (interaction.member && interaction.member.user && interaction.member.user.username) ||
    (interaction.user && interaction.user.username) || "有人";

  if (action === "cancel") {
    return json(updatedMessage(interaction, `❌ 已取消（由 ${who} 操作）`, 0x808080));
  }
  if (action === "complete") {
    const result = await incrementCount(env, kind, id);
    if (!result.ok) {
      return json(ephemeral(`更新失敗（${result.error}），請稍後再點一次，或檢查 Worker 的 GITHUB_TOKEN 設定。`));
    }
    const label = kind === "companion" ? "接單數" : "授課堂數";
    return json(updatedMessage(interaction, `✅ 已完成（由 ${who} 操作）・${result.name} ${label} ${result.count}`, 0x2ecc71));
  }
  return json(ephemeral("不支援的按鈕。"));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders() });
    if (url.pathname === "/interactions" && request.method === "POST") return handleInteraction(request, env);
    if (url.pathname === "/booking" && request.method === "POST") return handleBooking(request, env);
    if (url.pathname === "/" && request.method === "GET") return json({ ok: true, service: "vlr-discord-worker" });
    return json({ ok: false, error: "not_found" }, 404);
  },
};

// 供本機測試引用
export const _test = { buildBookingMessage, verifyDiscordSignature, incrementCount, updatedMessage };
