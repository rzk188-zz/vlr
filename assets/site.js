"use strict";
function $(id) { return document.getElementById(id); }
function setText(id, v) { var e = $(id); if (e) e.textContent = v; }
function setHTML(id, v) { var e = $(id); if (e) e.innerHTML = v; }
function bind(id, ev, fn) { var e = $(id); if (e) e.addEventListener(ev, fn); }
var state = { teachers: [], companions: [], course: "one_on_one", tq: "", trole: "", tsort: "rating", cq: "", crole: "", csort: "rating", relayUrl: "", current: null, currentKind: "teacher", selTime: "", site: null};
var WEEK = ["週日", "週一", "週二", "週三", "週四", "週五", "週六"];
var COURSE_LABEL = { one_on_one: "1 對 1 課程", vod: "VOD 檢討"};
var PLAY_TYPE_LABELS = { ranked: "競技雙排", casual: "娛樂陪玩", practice: "新手陪練" };
function companionModes(t) {
var modes = (t.playTypes && t.playTypes.length ? t.playTypes : ["casual"]).map(function (p) { return PLAY_TYPE_LABELS[p] || p; });
if ((t.tags || []).indexOf("語音陪聊") !== -1 && modes.indexOf("語音陪聊") === -1) modes.push("語音陪聊");
return modes;
}
var IMG_BASE = "https://muse.ai/s/te-zhan-ying-hao-jiao-xue-gong-kai-ban-sr6xsxbbxyjqhc/wybtp0-u22bVECZxLOLfF_uq84ZQrAVAiiuHQq_Now8/assets/";

function esc(s) {
return String(s == null? "": s).replace(/[&<>"']/g, function (c) {
return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c];
});
}
function priceOf(t, course) {
if (course === "vod" && t.vodPricePerHour!= null) return t.vodPricePerHour;
return t.pricePerHour;
}
function priceUnit(course) { return course === "vod"? "/ 場檢討": "/ 堂 60 分鐘";}
function fmtDate(d) { return (d.getMonth() + 1) + "/" + d.getDate() + "（" + WEEK[d.getDay()] + "）";}
function isoDate(d) {
var m = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
return d.getFullYear() + "-" + m + "-" + day;
}
function sortedWeekdays(t) { return t.weekdays.slice().sort(function (a, b) { return a - b;});}
function nextSlot(t) {
var now = new Date();
for (var i = 0; i < 14; i++) {
var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
if (t.weekdays.indexOf(d.getDay()) === -1) continue;
var times = t.times.slice().sort();
for (var j = 0; j < times.length; j++) {
if (i === 0) {
var parts = times[j].split(":");
var slot = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +parts[0], +parts[1]);
if (slot <= now) continue;
}
return WEEK[d.getDay()] + " " + times[j];
}
}
return "";
}
function portraitHTML(t, kind) {
var first = esc((t.name || "?").trim().charAt(0));
var accent = /^#[0-9A-Fa-f]{6}$/.test(t.accent || "")? t.accent: "#ff4655";
var html = '<span class="phbg" style="background:linear-gradient(140deg,#101c26,' + accent + ' 130%)"><span class="ph-initial">' + first + "</span></span>";
if (t.photo) html += '<img src="' + esc(t.photo) + '" alt="' + esc(t.name) + ' 照片" loading="lazy" onerror="this.style.display=\'none\'">';
html += '<span class="overlay"></span>';
if (t.isDemo) html += '<span class="badge-demo">' + (kind === "companion"? "示範陪玩師": "示範教師") + "</span>";
html += '<span class="badge-rank cut7">' + esc(t.rank) + "</span>";
html += '<span class="nameblock"><span class="nm">' + esc(t.name) + '</span><br><span class="sub">' + esc(t.role) + " · " + esc(t.headline) + "</span></span>";
return html;
}
try { var _cp = new URLSearchParams(location.search).get("course"); if (_cp === "vod" || _cp === "one_on_one") state.course = _cp; } catch (e) {}
function render() {
renderTeachers();
renderCompanions();
}
function bindOpenButtons(grid, opener) {
Array.prototype.forEach.call(grid.querySelectorAll("[data-open]"), function (el) {
el.addEventListener("click", function () { opener(+el.getAttribute("data-open"));});
el.addEventListener("keydown", function (ev) {
if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); opener(+el.getAttribute("data-open"));}
});
});
}
function renderTeachers() {
var grid = document.getElementById("grid");
if (!grid) return;
var list = state.teachers.filter(function (t) {
if (t.courseTypes.indexOf(state.course) === -1) return false;
if (state.trole && t.role!== state.trole) return false;
if (state.tq) {
var hay = (t.name + " " + t.role + " " + t.rank + " " + t.agents.join(" ") + " " + t.topics.join(" ") + " " + t.headline).toLowerCase();
if (hay.indexOf(state.tq.toLowerCase()) === -1) return false;
}
return true;
});
list.sort(function (a, b) {
if (state.tsort === "price-asc") return priceOf(a, state.course) - priceOf(b, state.course);
if (state.tsort === "price-desc") return priceOf(b, state.course) - priceOf(a, state.course);
return b.rating - a.rating;
});
setText("result-count", "共 " + list.length + " 位教師 · 目前顯示「" + COURSE_LABEL[state.course] + "」價格");
if (!list.length) { grid.innerHTML = '<div class="empty">找不到符合條件的教師，換個篩選試試。</div>'; return;}
grid.innerHTML = list.map(function (t) {
var ns = nextSlot(t);
var wds = sortedWeekdays(t).map(function (w) { return WEEK[w];}).join("、");
var next = ns? "最近可上課：<b>" + esc(ns) + "</b>（" + esc(wds) + "）": "最近可上課：近期無時段（" + esc(wds) + "）";
return '<article class="tcard cut20">' +
'<div class="portrait" data-open="' + t.id + '" role="button" tabindex="0" aria-label="查看 ' + esc(t.name) + ' 介紹">' + portraitHTML(t, "teacher") + "</div>" +
'<div class="tbody">' +
'<p class="meta"><span class="role">' + esc(t.role) + '</span><span class="star">★ ' + t.rating.toFixed(1) + "</span></p>" +
'<p class="agents">主玩特務：' + esc(t.agents.join(" · ")) + "</p>" +
'<div class="tags">' + t.topics.map(function (x) { return "<span>" + esc(x) + "</span>";}).join("") + "</div>" +
'<p class="nextline">' + next + "</p>" +
'<div class="tfoot"><span class="tprice en">NT$' + priceOf(t, state.course) + " <small>" + priceUnit(state.course) + "</small></span>" +
'<button type="button" class="view-btn cut10" data-open="' + t.id + '">查看介紹</button></div>' +
"</div></article>";
}).join("");
bindOpenButtons(grid, openTeacher);
}
function renderCompanions() {
var grid = document.getElementById("c-grid");
if (!grid) return;
var list = state.companions.filter(function (t) {
if (state.crole && t.role!== state.crole) return false;
if (state.cq) {
var hay = (t.name + " " + t.role + " " + t.rank + " " + t.agents.join(" ") + " " + (t.tags || []).join(" ") + " " + t.headline).toLowerCase();
if (hay.indexOf(state.cq.toLowerCase()) === -1) return false;
}
return true;
});
list.sort(function (a, b) {
if (state.csort === "price-asc") return a.pricePerHour - b.pricePerHour;
if (state.csort === "price-desc") return b.pricePerHour - a.pricePerHour;
if (state.csort === "orders") return b.ordersCount - a.ordersCount;
return b.rating - a.rating;
});
setText("c-result-count", "共 " + list.length + " 位陪玩師 · 價格以每小時計");
if (!list.length) { grid.innerHTML = '<div class="empty">找不到符合條件的陪玩師，換個篩選試試。</div>'; return;}
grid.innerHTML = list.map(function (t) {
var ns = nextSlot(t);
var wds = sortedWeekdays(t).map(function (w) { return WEEK[w];}).join("、");
var next = ns? "最近可陪玩：<b>" + esc(ns) + "</b>（" + esc(wds) + "）": "最近可陪玩：近期無時段（" + esc(wds) + "）";
return '<article class="tcard cut20">' +
'<div class="portrait" data-open="' + t.id + '" role="button" tabindex="0" aria-label="查看 ' + esc(t.name) + ' 介紹">' + portraitHTML(t, "companion") + "</div>" +
'<div class="tbody">' +
'<p class="meta"><span class="role">' + esc(t.role) + '</span><span class="star">★ ' + t.rating.toFixed(1) + "</span><span>已接單 " + t.ordersCount + " 單</span></p>" +
'<p class="agents">主玩特務：' + esc(t.agents.join(" · ")) + "</p>" +
'<div class="tags">' + (t.tags || []).map(function (x) { return "<span>" + esc(x) + "</span>";}).join("") + "</div>" +
'<p class="nextline">' + next + "</p>" +
'<div class="tfoot"><span class="tprice en">NT$' + t.pricePerHour + " <small>/ 小時</small></span>" +
'<button type="button" class="view-btn cut10" data-open="' + t.id + '">查看介紹</button></div>' +
"</div></article>";
}).join("");
bindOpenButtons(grid, openCompanion);
}
function updateDemoBanner() {
var site = state.site || pickSite(null);
var banner = document.getElementById("demo-banner");
if (banner) { banner.textContent = site.demoBanner; banner.style.display = state.teachers.some(function (t) { return t.isDemo;})? "block": "none"; }
var cbanner = document.getElementById("c-demo-banner");
if (cbanner) {
cbanner.textContent = "目前陪玩師為示範資料，正式名單與照片更新中；價格與時段以陪玩師頁面為準。";
cbanner.style.display = state.companions.some(function (t) { return t.isDemo;})? "block": "none";
}
}
function pickCourse(course) {
if (!document.getElementById("grid")) { location.href = "teachers.html?course=" + course; return; }
setCourse(course);
}
function setCourse(course) {
state.course = course;
[["course-one", "one_on_one"], ["course-vod", "vod"], ["tg-one", "one_on_one"], ["tg-vod", "vod"], ["hero-one", "one_on_one"], ["hero-vod", "vod"]].forEach(function (p) {
var el = document.getElementById(p[0]); if (el) el.setAttribute("aria-pressed", course === p[1]? "true": "false");
});
setText("pick-one", course === "one_on_one"? "目前選擇": "就選這個");
setText("pick-vod", course === "vod"? "目前選擇": "就選這個");
render();
}
function openTeacher(id) {
var t = state.teachers.filter(function (x) { return x.id === id;})[0];
if (!t) return;
state.current = t;
state.currentKind = "teacher";
document.getElementById("m-intro-title").textContent = "教師介紹";
document.getElementById("m-style-title").textContent = "教學風格";
document.getElementById("m-info-title").textContent = "課程與價格";
document.getElementById("m-schedule-title").textContent = "可上課時段";
document.getElementById("f-course-label").textContent = "課型";
document.getElementById("hours-field").style.display = "none";
document.getElementById("f-topic-label").textContent = "想學主題（選填）";
document.getElementById("f-topic").placeholder = "例如：進點時機、殘局處理";
document.getElementById("f-note").textContent = "送出後教練會收到通知，並透過你留的聯絡方式與你確認。";
document.getElementById("m-portrait").innerHTML = portraitHTML(t, "teacher");
document.getElementById("m-name").textContent = t.name;
document.getElementById("m-sub").textContent = t.rank + " · " + t.role + " · 主玩 " + t.agents.join(" · ");
document.getElementById("m-tags").innerHTML = t.topics.map(function (x) { return "<span>" + esc(x) + "</span>";}).join("");
document.getElementById("m-intro").textContent = t.intro;
document.getElementById("m-style").textContent = t.teachingStyle;
var cells = [
["1 對 1 課程", "NT$" + priceOf(t, "one_on_one") + " / 堂"],
["VOD 檢討", "NT$" + priceOf(t, "vod") + " / 場"],
["評分", "★ " + t.rating.toFixed(1) + "（" + t.reviewCount + " 則評價）"]
];
document.getElementById("m-info").innerHTML = cells.map(function (c) {
return '<div class="info-cell"><div class="il">' + esc(c[0]) + '</div><div class="iv">' + esc(c[1]) + "</div></div>";
}).join("");
document.getElementById("m-schedule").textContent = "每週 " + sortedWeekdays(t).map(function (w) { return WEEK[w].replace("週", "");}).join("、") + " 開課，可選時段如下：";
document.getElementById("m-slots").innerHTML = t.times.slice().sort().map(function (tm) {
return '<span class="slot" aria-hidden="true">' + esc(tm) + "</span>";
}).join("");
var cs = document.getElementById("f-course");
cs.innerHTML = t.courseTypes.map(function (c) { return '<option value="' + c + '">' + COURSE_LABEL[c] + "（NT$" + priceOf(t, c) + " " + priceUnit(c) + "）</option>";}).join("");
cs.value = t.courseTypes.indexOf(state.course)!== -1? state.course: t.courseTypes[0];
fillDates(t);
syncForm();
var btn = document.getElementById("f-submit");
btn.disabled = false; btn.textContent = "送出預約"; btn.className = "submit cut12";
document.getElementById("f-msg").className = "msg";
document.getElementById("f-fallback").className = "fallback";
document.getElementById("backdrop").className = "backdrop open";
document.body.style.overflow = "hidden";
document.getElementById("modal-close").focus();
}
function openCompanion(id) {
var t = state.companions.filter(function (x) { return x.id === id;})[0];
if (!t) return;
state.current = t;
state.currentKind = "companion";
document.getElementById("m-intro-title").textContent = "陪玩師介紹";
document.getElementById("m-style-title").textContent = "陪玩風格";
document.getElementById("m-info-title").textContent = "陪玩與價格";
document.getElementById("m-schedule-title").textContent = "可陪玩時段";
document.getElementById("f-course-label").textContent = "陪玩模式";
document.getElementById("hours-field").style.display = "block";
document.getElementById("f-topic-label").textContent = "備註（選填）";
document.getElementById("f-topic").placeholder = "例如：想玩的模式、地圖，或想練的打法";
document.getElementById("f-note").textContent = "送出後陪玩師會收到通知，並透過你留的聯絡方式與你確認。";
document.getElementById("m-portrait").innerHTML = portraitHTML(t, "companion");
document.getElementById("m-name").textContent = t.name;
document.getElementById("m-sub").textContent = t.rank + " · " + t.role + " · 主玩 " + t.agents.join(" · ");
document.getElementById("m-tags").innerHTML = (t.tags || []).map(function (x) { return "<span>" + esc(x) + "</span>";}).join("");
document.getElementById("m-intro").textContent = t.intro;
document.getElementById("m-style").textContent = t.voiceStyle;
var cells = [
["陪玩價格", "NT$" + t.pricePerHour + " / 小時"],
["陪玩模式", companionModes(t).join("、")],
["評分", "★ " + t.rating.toFixed(1) + "（" + t.reviewCount + " 則評價）"],
["接單經驗", "已接單 " + t.ordersCount + " 單"]
];
document.getElementById("m-info").innerHTML = cells.map(function (c) {
return '<div class="info-cell"><div class="il">' + esc(c[0]) + '</div><div class="iv">' + esc(c[1]) + "</div></div>";
}).join("");
document.getElementById("m-schedule").textContent = "每週 " + sortedWeekdays(t).map(function (w) { return WEEK[w].replace("週", "");}).join("、") + " 可陪玩，可選時段如下：";
document.getElementById("m-slots").innerHTML = t.times.slice().sort().map(function (tm) {
return '<span class="slot" aria-hidden="true">' + esc(tm) + "</span>";
}).join("");
var cs = document.getElementById("f-course");
var modes = companionModes(t);
cs.innerHTML = modes.map(function (m) { return '<option value="' + esc(m) + '">' + esc(m) + "</option>";}).join("");
cs.value = modes[0];
document.getElementById("f-hours").value = "1";
fillDates(t);
syncForm();
var btn = document.getElementById("f-submit");
btn.disabled = false; btn.textContent = "送出預約"; btn.className = "submit cut12";
document.getElementById("f-msg").className = "msg";
document.getElementById("f-fallback").className = "fallback";
document.getElementById("backdrop").className = "backdrop open";
document.body.style.overflow = "hidden";
document.getElementById("modal-close").focus();
}
function fillDates(t) {
var sel = document.getElementById("f-date");
var now = new Date(), html = "";
for (var i = 0; i < 14; i++) {
var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
if (t.weekdays.indexOf(d.getDay()) === -1) continue;
html += '<option value="' + isoDate(d) + '">' + fmtDate(d) + "</option>";
}
sel.innerHTML = html || '<option value="">近期無可預約日期</option>';
fillTimes(t);
}
function fillTimes(t) {
var box = document.getElementById("f-times");
var dateVal = document.getElementById("f-date").value;
var now = new Date(), isToday = dateVal === isoDate(now);
var times = t.times.slice().sort().filter(function (tm) {
if (!isToday) return true;
var p = tm.split(":");
return new Date(now.getFullYear(), now.getMonth(), now.getDate(), +p[0], +p[1]) > now;
});
state.selTime = times.length? times[0]: "";
box.innerHTML = times.map(function (tm) {
return '<button type="button" class="slot" data-time="' + tm + '" aria-pressed="' + (tm === state.selTime? "true": "false") + '">' + tm + "</button>";
}).join("") || '<span class="m-bio">此日無可預約時段</span>';
Array.prototype.forEach.call(box.querySelectorAll(".slot"), function (b) {
b.addEventListener("click", function () {
state.selTime = b.getAttribute("data-time");
Array.prototype.forEach.call(box.querySelectorAll(".slot"), function (x) { x.setAttribute("aria-pressed", x === b? "true": "false");});
syncForm();
});
});
}
function syncForm() {
var t = state.current; if (!t) return;
var dateVal = document.getElementById("f-date").value;
var dateLabel = dateVal? fmtDate(new Date(dateVal + "T00:00:00")): "尚未選日期";
if (state.currentKind === "companion") {
document.getElementById("vod-wrap").style.display = "none";
var mode = document.getElementById("f-course").value;
var hours = +document.getElementById("f-hours").value || 1;
document.getElementById("f-summary").innerHTML =
"陪玩師：" + esc(t.name) + "<br>陪玩模式：" + esc(mode) + "<br>時間：" + esc(dateLabel) + " " + esc(state.selTime || "尚未選時段") +
"<br>時數：" + hours + " 小時<br>費用：NT$" + (t.pricePerHour * hours) + "（NT$" + t.pricePerHour + " / 小時）";
return;
}
var course = document.getElementById("f-course").value;
document.getElementById("vod-wrap").style.display = course === "vod"? "block": "none";
document.getElementById("f-summary").innerHTML =
"教師：" + esc(t.name) + "<br>課型：" + esc(COURSE_LABEL[course]) + "<br>時間：" + esc(dateLabel) + " " + esc(state.selTime || "尚未選時段") +
"<br>費用：NT$" + priceOf(t, course) + " " + priceUnit(course);
}
function bookingPayload() {
var t = state.current;
if (state.currentKind === "companion") {
var hours = +document.getElementById("f-hours").value || 1;
return {
serviceType: "companion",
companionId: t.id,
companion: t.name,
mode: document.getElementById("f-course").value,
hours: hours,
pricePerHour: t.pricePerHour,
totalPrice: t.pricePerHour * hours,
date: document.getElementById("f-date").value,
time: state.selTime,
nickname: document.getElementById("f-nick").value.trim(),
contact: document.getElementById("f-contact").value.trim(),
note: document.getElementById("f-topic").value.trim(),
website: document.getElementById("f-website").value
};
}
return {
serviceType: "teaching",
teacherId: t.id,
teacher: t.name,
courseType: document.getElementById("f-course").value,
date: document.getElementById("f-date").value,
time: state.selTime,
nickname: document.getElementById("f-nick").value.trim(),
contact: document.getElementById("f-contact").value.trim(),
vodLink: document.getElementById("f-vod").value.trim(),
topic: document.getElementById("f-topic").value.trim(),
website: document.getElementById("f-website").value
};
}
function bookingText(p) {
if (p.serviceType === "companion") {
var clines = ["特戰英豪陪玩預約", "陪玩師：" + p.companion, "陪玩模式：" + p.mode, "時數：" + p.hours + " 小時", "日期時間：" + p.date + " " + p.time, "暱稱：" + p.nickname, "聯絡方式：" + p.contact, "費用：NT$" + p.totalPrice + "（NT$" + p.pricePerHour + " / 小時）"];
if (p.note) clines.push("備註：" + p.note);
return clines.join("\n");
}
var lines = ["特戰英豪教學預約", "教師：" + p.teacher, "課型：" + COURSE_LABEL[p.courseType], "日期時間：" + p.date + " " + p.time, "暱稱：" + p.nickname, "聯絡方式：" + p.contact];
if (p.topic) lines.push("想學主題：" + p.topic);
if (p.courseType === "vod" && p.vodLink) lines.push("錄影連結：" + p.vodLink);
return lines.join("\n");
}
function showFallback(p) {
document.getElementById("f-copy").value = bookingText(p);
document.getElementById("f-fallback").className = "fallback show";
}
function showMsg(ok, text) {
var m = document.getElementById("f-msg");
m.className = "msg " + (ok? "ok": "err");
m.textContent = text;
}
bind("book-form", "submit", function (ev) {
ev.preventDefault();
var p = bookingPayload();
if (!p.date ||!p.time) { showMsg(false, "請選擇日期與時段。"); return;}
if (!p.nickname ||!p.contact) { showMsg(false, "請填暱稱與聯絡方式，對方才能聯繫你。"); return;}
if (p.serviceType !== "companion" && p.courseType === "vod" && p.vodLink &&!/^https?:\/\//i.test(p.vodLink)) { showMsg(false, "錄影連結格式不正確，請貼上完整網址。"); return;}
if (!state.relayUrl) {
showFallback(p);
showMsg(true, p.serviceType === "companion"? "預約訊息已產生，複製後傳給陪玩師即可完成預約。": "預約訊息已產生，複製後傳給教練即可完成預約。");
return;
}
var btn = document.getElementById("f-submit");
btn.disabled = true; btn.textContent = "送出中…";
fetch(state.relayUrl, { method: "POST", headers: { "Content-Type": "text/plain"}, body: JSON.stringify(p)})
.then(function (r) { return r.json();})
.then(function (data) {
if (data && data.ok) {
showMsg(true, p.serviceType === "companion"? "預約已送出！陪玩師收到通知後會透過你留的聯絡方式與你確認。": "預約已送出！教練收到通知後會透過你留的聯絡方式與你確認。");
document.getElementById("f-fallback").className = "fallback";
btn.className = "submit cut12 done"; btn.textContent = "已送出預約";
} else {
showMsg(false, "送出失敗，請稍後再試，或複製下方訊息傳給教練。");
showFallback(p);
btn.disabled = false; btn.textContent = "送出預約";
}
})
.catch(function () {
showMsg(false, "連線失敗，請稍後再試，或複製下方訊息傳給教練。");
showFallback(p);
btn.disabled = false; btn.textContent = "送出預約";
});
});
bind("f-copybtn", "click", function () {
var ta = document.getElementById("f-copy");
ta.select();
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(ta.value).then(function () { showMsg(true, "已複製預約訊息。");});
} else {
document.execCommand("copy");
showMsg(true, "已複製預約訊息。");
}
});
bind("f-course", "change", syncForm);
bind("f-hours", "change", syncForm);
bind("f-date", "change", function () { if (state.current) { fillTimes(state.current); syncForm();}});
function closeModal() {
document.getElementById("backdrop").className = "backdrop";
document.body.style.overflow = "";
}
bind("modal-close", "click", closeModal);
bind("backdrop", "click", function (ev) { if (ev.target === this) closeModal();});
document.addEventListener("keydown", function (ev) {
if (ev.key === "Escape" && document.getElementById("backdrop").classList.contains("open")) closeModal();
});
bind("course-one", "click", function () { pickCourse("one_on_one");});
bind("course-vod", "click", function () { pickCourse("vod");});
bind("tg-one", "click", function () { setCourse("one_on_one");});
bind("tg-vod", "click", function () { setCourse("vod");});
bind("hero-one", "click", function () { pickCourse("one_on_one");});
bind("hero-vod", "click", function () { pickCourse("vod");});
bind("q", "input", function () { state.tq = this.value; renderTeachers();});
bind("sort", "change", function () { state.tsort = this.value; renderTeachers();});
Array.prototype.forEach.call(document.querySelectorAll("#role-chips .chip"), function (chip) {
chip.addEventListener("click", function () {
Array.prototype.forEach.call(document.querySelectorAll("#role-chips .chip"), function (c) { c.setAttribute("aria-pressed", "false");});
chip.setAttribute("aria-pressed", "true");
state.trole = chip.getAttribute("data-role");
renderTeachers();
});
});
bind("cq", "input", function () { state.cq = this.value; renderCompanions();});
bind("csort", "change", function () { state.csort = this.value; renderCompanions();});
Array.prototype.forEach.call(document.querySelectorAll("#c-role-chips .chip"), function (chip) {
chip.addEventListener("click", function () {
Array.prototype.forEach.call(document.querySelectorAll("#c-role-chips .chip"), function (c) { c.setAttribute("aria-pressed", "false");});
chip.setAttribute("aria-pressed", "true");
state.crole = chip.getAttribute("data-role");
renderCompanions();
});
});

var DEFAULT_SITE = {"heroEyebrow": "VALORANT COACHING", "heroTitle": "特戰英豪教學<br><span>1 對 1 教練</span>陪你上分", "heroSubtitle": "不用再自己猜問題出在哪。高牌位教練一對一即時指導，或逐回合檢討你的對戰錄影，找出卡關的關鍵，一堂課修好一個問題。", "heroImage": IMG_BASE + "hero.webp", "courseImages": {"oneOnOne": IMG_BASE + "hero.webp", "vod": IMG_BASE + "vod.webp"}, "demoBanner": "目前教師為示範資料，正式名單與照片更新中；價格與時段以教師頁面為準。", "skills": [{"title": "瞄準與身法", "desc": "急停、預瞄與爆頭線，把對槍從碰運氣變成穩定輸出。"}, {"title": "技能運用", "desc": "閃、煙與道具的點位和時機，讓技能真正幫到隊友進點。"}, {"title": "地圖理解", "desc": "每張地圖的關鍵角度、反清路線與守點站位，練成肌肉記憶。"}, {"title": "經濟局決策", "desc": "什麼時候買、什麼時候存，用經濟與回合節奏贏下槍法贏不了的回合。"}, {"title": "殘局處理", "desc": "1 對多時用時間、聲音和站位換勝率，殘局不再慌。"}, {"title": "溝通與指揮", "desc": "清楚報點、喊戰術，讓隊友跟得上你的節奏。"}], "courses": {"oneOnOne": {"title": "1 對 1 課程", "desc": "即時互動", "points": ["與教練語音連線即時上課", "靶場、死鬥與自訂對局實作糾正", "課後附本週練習菜單", "適合想改習慣、練槍法與道具"]}, "vod": {"title": "VOD 檢討", "desc": "彈性時間", "points": ["上傳你的對戰錄影連結", "教練逐回合拆解決策與失誤", "標好時間軸，重點一次講清楚", "適合槍法到瓶頸、想靠決策上分"]}}, "steps": [{"title": "挑教師與課程", "desc": "依角色、專長與價格找到適合你的教練，先看完整介紹與教學風格。"}, {"title": "送出預約", "desc": "選課型、日期與時段，填暱稱和聯絡方式送出，教練會收到通知。"}, {"title": "準時上線開打", "desc": "1 對 1 準時上線連線；VOD 檢討先準備好對戰錄影連結。"}], "faqs": [{"q": "1 對 1 和 VOD 檢討差在哪？", "a": "1 對 1 是與教練即時連線，邊打邊改習慣；VOD 檢討是你提供對戰錄影，教練逐回合拆解你的決策與失誤。想練槍法與道具選 1 對 1，想找出一直輸的原因選 VOD 檢討。"}, {"q": "新手可以上課嗎？", "a": "可以。多位教練有新手入門專長，會從站位、聽聲辨位與基礎技能開始教，節奏放慢、術語講白話。"}, {"q": "預約後多久會收到回覆？", "a": "預約送出後教練會收到通知，並透過你留的聯絡方式聯繫你確認。建議留下常用的 Discord 或其他聯絡方式，確認會更快。"}, {"q": "VOD 檢討的錄影要怎麼準備？", "a": "把一場完整對戰錄影上傳到你常用的影片平台，預約時貼上連結即可。選一場你覺得「明明打得不差卻輸了」的對局，檢討效果最好。"}, {"q": "可以改期或取消嗎？", "a": "需要改期或取消時，直接透過教練聯繫你的方式提前告知即可，雙方再約新的時間。"}], "footerNote": "特戰英豪教學 · 本站為非官方粉絲教學服務，與 Riot Games 無關。", "companions": {"eyebrow": "COMPANION PLAY", "title": "陪玩服務", "subtitle": "想輕鬆打、想上分、想有人陪聊？挑一位陪玩師，選好模式與時數，馬上開打。"}};
function sanitizeTitle(html) {
var out = esc(html);
out = out.replace(/&lt;br\s*\/?&gt;/gi, "<br>");
out = out.replace(/&lt;span&gt;/gi, "<span>").replace(/&lt;\/span&gt;/gi, "</span>");
return out.replace(/\n/g, "<br>");
}
function pickSite(data) {
var out = JSON.parse(JSON.stringify(DEFAULT_SITE));
if (!data || typeof data!== "object") return out;
["heroEyebrow", "heroTitle", "heroSubtitle", "heroImage", "demoBanner", "footerNote"].forEach(function (k) {
if (typeof data[k] === "string" && data[k]) out[k] = data[k];
});
if (data.courseImages && typeof data.courseImages === "object") {
["oneOnOne", "vod"].forEach(function (k) {
if (typeof data.courseImages[k] === "string" && data.courseImages[k]) out.courseImages[k] = data.courseImages[k];
});
}
if (Array.isArray(data.skills) && data.skills.length) out.skills = data.skills;
if (Array.isArray(data.steps) && data.steps.length) out.steps = data.steps;
if (Array.isArray(data.faqs) && data.faqs.length) out.faqs = data.faqs;
if (data.courses) {
["oneOnOne", "vod"].forEach(function (k) {
var c = data.courses[k];
if (c && typeof c === "object") {
if (typeof c.title === "string" && c.title) out.courses[k].title = c.title;
if (typeof c.desc === "string") out.courses[k].desc = c.desc;
if (Array.isArray(c.points) && c.points.length) out.courses[k].points = c.points;
}
});
}
if (data.companions && typeof data.companions === "object") {
["eyebrow", "title", "subtitle"].forEach(function (k) {
if (typeof data.companions[k] === "string" && data.companions[k]) out.companions[k] = data.companions[k];
});
}
return out;
}
function setImg(id, src) {
var img = document.getElementById(id);
if (!img) return;
img.onerror = function () { img.style.display = "none";};
img.style.display = "";
img.src = src;
}
function renderSite(site) {
state.site = site;
setText("c-eyebrow", site.companions.eyebrow);
setText("c-title", site.companions.title);
setText("c-desc", site.companions.subtitle);
updateDemoBanner();
setText("hero-eyebrow", site.heroEyebrow);
setHTML("hero-title", sanitizeTitle(site.heroTitle));
setText("hero-subtitle", site.heroSubtitle);
setImg("hero-img", site.heroImage);
setImg("cimg-one", site.courseImages.oneOnOne);
setImg("cimg-vod", site.courseImages.vod);
setText("demo-banner", site.demoBanner);
setText("footer-note", site.footerNote);
setHTML("skills-list", site.skills.map(function (sk, i) {
var no = String(i + 1).padStart(2, "0");
return '<div class="skill"><div class="no en">' + no + "</div><h3>" + esc(sk.title) + "</h3><p>" + esc(sk.desc) + "</p></div>";
}).join(""));
setText("tag-one", site.courses.oneOnOne.desc);
setText("title-one", site.courses.oneOnOne.title);
setHTML("points-one", site.courses.oneOnOne.points.map(function (x) { return "<li>" + esc(x) + "</li>";}).join(""));
setText("tag-vod", site.courses.vod.desc);
setText("title-vod", site.courses.vod.title);
setHTML("points-vod", site.courses.vod.points.map(function (x) { return "<li>" + esc(x) + "</li>";}).join(""));
setHTML("steps-list", site.steps.map(function (st, i) {
var no = String(i + 1).padStart(2, "0");
return '<div class="step"><div class="no">' + no + "</div><h3>" + esc(st.title) + "</h3><p>" + esc(st.desc) + "</p></div>";
}).join(""));
setHTML("faq-list", site.faqs.map(function (f) {
return '<details class="faq"><summary>' + esc(f.q) + '</summary><div class="a">' + esc(f.a) + "</div></details>";
}).join(""));
}
function load() {
renderSite(pickSite(null));
fetch("site.json?v=" + Date.now()).then(function (r) {
if (!r.ok) throw new Error("site load failed");
return r.json();
}).then(function (data) { renderSite(pickSite(data));}).catch(function () { /* keep built-in defaults */});
fetch("config.json?v=" + Date.now()).then(function (r) { return r.json();}).then(function (c) {
state.relayUrl = (c && c.relayUrl) || "";
}).catch(function () { state.relayUrl = "";});
fetch("teachers.json?v=" + Date.now()).then(function (r) {
if (!r.ok) throw new Error("load failed");
return r.json();
}).then(function (data) {
state.teachers = ((data && data.teachers) || []).filter(function (t) { return !t.hidden; });
setText("stat-teachers", state.teachers.length);
setText("cta-teachers-count", state.teachers.length);
if (state.teachers.some(function (t) { return t.isDemo;})) {
setText("stat-teachers-lbl", "位教師（示範資料）");
}
updateDemoBanner();
if (state.teachers.length) {
var minOne = Math.min.apply(null, state.teachers.map(function (t) { return priceOf(t, "one_on_one");}));
var minVod = Math.min.apply(null, state.teachers.map(function (t) { return priceOf(t, "vod");}));
setText("stat-price", "NT$" + Math.min(minOne, minVod) + " 起");
setText("cta-teachers-price", "NT$" + Math.min(minOne, minVod) + " 起");
setText("from-one", "NT$" + minOne);
setText("from-vod", "NT$" + minVod);
}
setCourse(state.course);
}).catch(function () {
setHTML("grid", '<div class="empty">教師資料載入失敗，請重新整理頁面。</div>');
});
fetch("companions.json?v=" + Date.now()).then(function (r) {
if (!r.ok) throw new Error("companions load failed");
return r.json();
}).then(function (data) {
state.companions = ((data && data.companions) || []).filter(function (t) { return !t.hidden; });
setText("stat-companions", state.companions.length);
setText("cta-companions-count", state.companions.length);
if (state.companions.some(function (t) { return t.isDemo;})) {
setText("stat-companions-lbl", "位陪玩師（示範資料）");
}
if (state.companions.length) {
var minComp = Math.min.apply(null, state.companions.map(function (t) { return t.pricePerHour;}));
setHTML("hero-companion-note", "不想上課也沒關係：另有陪玩服務，" + state.companions.length + " 位陪玩師提供競技雙排、娛樂陪玩與語音陪聊，NT$" + minComp + " / 小時起。 <a href=\"companions.html\" style=\"color:#ff8a94;font-weight:800;text-decoration:underline\">查看陪玩師 →</a>");
}
updateDemoBanner();
renderCompanions();
}).catch(function () { /* 陪玩資料載入失敗時保留教學服務 */});
}
load();
(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var hero = document.querySelector(".hero");

  /* hero 光暈跟隨滑鼠 + 圖片視差 */
  var heroImg = document.querySelector(".hero-img");
  if (hero && !reduced) {
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
      hero.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%");
      if (heroImg) {
        var dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5;
        heroImg.style.transform = "translate(" + (dx * -10) + "px," + (dy * -8) + "px)";
      }
    });
    hero.addEventListener("pointerleave", function () { if (heroImg) heroImg.style.transform = ""; });
  }

  /* 捲動進場 */
  function watchReveal(scope) {
    var els = (scope || document).querySelectorAll(".head,.skill,.course,.tcard,.step,.faq-item,.demo-banner");
    els.forEach(function (el, i) {
      if (el.classList.contains("fx-reveal")) return;
      el.classList.add("fx-reveal");
      el.style.transitionDelay = Math.min(i % 6, 5) * 60 + "ms";
      io.observe(el);
    });
  }
  var io = ("IntersectionObserver" in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add("fx-in"); io.unobserve(en.target); }
    });
  }, { threshold: .12 }) : null;
  if (io && !reduced) {
    watchReveal(document);
    ["grid", "c-grid"].forEach(function (gid) {
      var g = document.getElementById(gid);
      if (g && "MutationObserver" in window) {
        new MutationObserver(function () { watchReveal(g); }).observe(g, { childList: true });
      }
    });
  }

  /* 卡片 3D 傾斜 */
  if (!reduced && window.matchMedia("(pointer: fine)").matches) {
    document.addEventListener("pointermove", function (e) {
      var card = e.target.closest ? e.target.closest(".tcard") : null;
      document.querySelectorAll(".tcard.fx-tilt").forEach(function (c) {
        if (c !== card) { c.style.transform = ""; c.classList.remove("fx-tilt"); }
      });
      if (!card) return;
      var r = card.getBoundingClientRect();
      var dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5;
      card.classList.add("fx-tilt");
      card.style.setProperty("--gx", ((dx + .5) * 100) + "%");
      card.style.setProperty("--gy", ((dy + .5) * 100) + "%");
      card.style.transform = "perspective(900px) rotateY(" + (dx * 5) + "deg) rotateX(" + (dy * -5) + "deg) translateY(-6px)";
    });
  }

  /* 數字跳動 */
  function countUp(el) {
    var raw = el.textContent || "";
    var m = raw.match(/([\d,]+)/);
    if (!m) return;
    var target = parseInt(m[1].replace(/,/g, ""), 10);
    if (!isFinite(target) || target <= 0) return;
    var prefix = raw.slice(0, m.index), suffix = raw.slice(m.index + m[1].length);
    var start = null, dur = 900;
    function frame(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + Math.round(target * eased).toLocaleString("en-US") + suffix;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  if (!reduced && "MutationObserver" in window) {
    ["stat-teachers", "stat-companions", "stat-price"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var done = false;
      new MutationObserver(function () {
        if (done) return;
        if (/\d/.test(el.textContent || "")) { done = true; countUp(el); }
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
  }

  /* 導覽列陰影 + 回到頂部 */
  var nav = document.querySelector("nav");
  var topBtn = document.createElement("button");
  topBtn.type = "button";
  topBtn.className = "fx-top";
  topBtn.setAttribute("aria-label", "回到頂部");
  topBtn.textContent = "↑";
  topBtn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }); });
  document.body.appendChild(topBtn);
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY || 0;
      if (nav) nav.classList.toggle("fx-scrolled", y > 10);
      topBtn.classList.toggle("fx-show", y > 600);
      ticking = false;
    });
  }, { passive: true });

  /* ===== 第二波 ===== */
  /* 捲動進度條 */
  var bar = document.createElement("div");
  bar.className = "fx-progress";
  document.body.appendChild(bar);
  window.addEventListener("scroll", function () {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
  }, { passive: true });

  /* hero 斜紋裝飾 */
  if (hero) {
    var slashes = document.createElement("div");
    slashes.className = "fx-slashes";
    slashes.setAttribute("aria-hidden", "true");
    hero.appendChild(slashes);
  }

  /* hero 粒子 */
  if (hero && !reduced) {
    var canvas = document.createElement("canvas");
    canvas.className = "fx-particles";
    canvas.setAttribute("aria-hidden", "true");
    hero.appendChild(canvas);
    var ctx = canvas.getContext && canvas.getContext("2d");
    if (ctx) {
      var parts = [], W = 0, H = 0, running = true;
      function sizeCanvas() {
        W = canvas.width = hero.clientWidth;
        H = canvas.height = hero.clientHeight;
      }
      sizeCanvas();
      window.addEventListener("resize", sizeCanvas);
      for (var i = 0; i < 42; i++) {
        parts.push({
          x: Math.random() * 1200, y: Math.random() * 600,
          r: Math.random() * 2 + .6, s: Math.random() * .5 + .15,
          drift: Math.random() * .4 - .2, red: Math.random() < .55,
          a: Math.random() * .5 + .2
        });
      }
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) { running = en[0].isIntersecting; }).observe(hero);
      }
      (function tick() {
        requestAnimationFrame(tick);
        if (!running || !W) return;
        ctx.clearRect(0, 0, W, H);
        parts.forEach(function (p) {
          p.y -= p.s; p.x += p.drift;
          if (p.y < -4) { p.y = H + 4; p.x = Math.random() * W; }
          if (p.x < -4) p.x = W + 4; if (p.x > W + 4) p.x = -4;
          ctx.beginPath();
          ctx.arc(p.x % (W + 8), p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.red ? "rgba(255,70,85," + p.a + ")" : "rgba(236,232,225," + (p.a * .7) + ")";
          ctx.fill();
        });
      })();
    }
  }

  /* hero 準心跟隨 */
  if (hero && !reduced && window.matchMedia("(pointer: fine)").matches) {
    var cross = document.createElement("div");
    cross.className = "fx-cross";
    cross.setAttribute("aria-hidden", "true");
    cross.innerHTML = "<i></i>";
    hero.appendChild(cross);
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      cross.style.left = (e.clientX - r.left) + "px";
      cross.style.top = (e.clientY - r.top) + "px";
      cross.style.opacity = "1";
    });
    hero.addEventListener("pointerleave", function () { cross.style.opacity = "0"; });
  }

  /* chip 漣漪 */
  document.addEventListener("click", function (e) {
    var chip = e.target.closest ? e.target.closest(".chip") : null;
    if (!chip || reduced) return;
    var r = chip.getBoundingClientRect();
    var rip = document.createElement("span");
    rip.className = "fx-ripple";
    var size = Math.max(r.width, r.height);
    rip.style.width = rip.style.height = size + "px";
    rip.style.left = (e.clientX - r.left - size / 2) + "px";
    rip.style.top = (e.clientY - r.top - size / 2) + "px";
    chip.appendChild(rip);
    setTimeout(function () { rip.remove(); }, 600);
  });

  /* 分類捲動偵測（scrollspy） */
  if ("IntersectionObserver" in window) {
    var spyMap = { skills: "intro", courses: "intro", teachers: "teachers", companions: "companions", how: "how", faq: "faq" };
    var spyLinks = document.querySelectorAll("[data-spy]");
    function setSpy(key) {
      spyLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-spy") === key); });
    }
    var spyIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        if (spyMap[en.target.id]) setSpy(spyMap[en.target.id]);
      });
    }, { rootMargin: "-30% 0px -55% 0px" });
    if (/teachers\.html/.test(location.pathname)) setSpy("teachers");
    if (/companions\.html/.test(location.pathname)) setSpy("companions");
    ["skills", "courses", "teachers", "companions", "how", "faq"].forEach(function (id) {
      var s = document.getElementById(id);
      if (s) spyIO.observe(s);
    });
  }

  /* 價格變動彈跳 */
  if (!reduced && "MutationObserver" in window) {
    ["from-one", "from-vod", "stat-price"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      new MutationObserver(function () {
        el.classList.remove("fx-pop");
        void el.offsetWidth;
        el.classList.add("fx-pop");
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
  }
})();