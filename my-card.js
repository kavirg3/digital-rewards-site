/* Client live dashboard (29 Nov 2026; 10 more parts 30 Nov 2026). The link is my-card#d=<deal id>&k=<key>;
   the key never leaves the hash, so it stays out of server logs. Every value from the server is set with
   textContent — customer and staff names are typed by people and are never parsed as HTML. */
(function () {
  "use strict";
  var CFG = window.DR_CONFIG || {};
  var API = CFG.clientDashEndpoint || "https://sentiv-proxy-production.up.railway.app/api/rewards/dash";
  var $ = function (s) { return document.querySelector(s); };
  var hash = new URLSearchParams(String(location.hash || "").replace(/^#/, ""));
  var deal = hash.get("d") || "", key = hash.get("k") || "";
  var waNum = String(CFG.whatsapp || "").replace(/\D/g, "");
  document.querySelectorAll("[data-mc-wa]").forEach(function (a) {
    if (waNum) { a.href = "https://wa.me/" + waNum + "?text=" + encodeURIComponent("Hi, a question about my loyalty card dashboard."); a.target = "_blank"; a.rel = "noopener"; }
    else a.removeAttribute("href");
  });

  // ---- tiny DOM helper -------------------------------------------------------------
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "text") el.textContent = v;
      else if (k === "cls") el.className = v;
      else el.setAttribute(k, v === true ? "" : v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      (Array.isArray(c) ? c : [c]).forEach(function (x) { if (x != null && x !== false) el.appendChild(typeof x === "string" || typeof x === "number" ? document.createTextNode(String(x)) : x); });
    }
    return el;
  }
  var SVG = "http://www.w3.org/2000/svg";
  function s(tag, attrs) { var el = document.createElementNS(SVG, tag); Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); }); return el; }
  var n0 = function (n) { return Number(n || 0).toLocaleString("en-US"); };
  var rand = function (n) { return "R" + Math.round(Number(n) || 0).toLocaleString("en-US"); };
  var pct = function (a, b) { return b ? Math.round(a / b * 100) + "%" : "—"; };
  var monthName = function (d) { return d.toLocaleString("en-ZA", { month: "long" }); };
  var now = new Date();
  var thisMonth = monthName(now), lastMonth = monthName(new Date(now.getFullYear(), now.getMonth() - 1, 1)), nextMonth = monthName(new Date(now.getFullYear(), now.getMonth() + 1, 1));
  var DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  var hr = function (x) { return (x < 10 ? "0" : "") + x + ":00"; };
  var ago = function (ms) {
    if (!ms) return "";
    var d = Math.floor((Date.now() - ms) / 864e5);
    return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 60 ? d + " days ago" : Math.round(d / 30) + " months ago";
  };
  var ymLabel = function (m) { var p = String(m).split("-"); return new Date(+p[0], (+p[1] || 1) - 1, 1).toLocaleString("en-ZA", { month: "long", year: "numeric" }); };
  function delta(cur, prev, what) {
    if (prev == null) return null;
    var d = (cur || 0) - (prev || 0);
    var cls = d > 0 ? "mc-up" : d < 0 ? "mc-down" : "mc-flat";
    return h("span", { cls: "mc-delta" }, h("b", { cls: cls, text: (d > 0 ? "▲ " : d < 0 ? "▼ " : "") + (d > 0 ? "+" : "") + n0(d) }), " vs " + (what || lastMonth) + " (" + n0(prev) + ")");
  }
  function stat(label, value, sub, extra) {
    return h("div", { cls: "glass mc-card mc-stat mc-s3" }, h("span", { cls: "mc-lab", text: label }), h("span", { cls: "mc-big", text: value }), sub, extra);
  }
  function card(title, sub, attrs) {
    return h("section", Object.assign({ cls: "glass mc-card" }, attrs || {}), h("div", null, h("h2", { text: title }), sub ? h("p", { cls: "mc-sub", text: sub }) : null));
  }
  function list(items, row) { return h("ul", { cls: "mc-list" }, items.map(row)); }
  function bar(now, target) { return h("span", { cls: "mc-meter mc-meter-lg" }, h("i", { style: "width:" + Math.min(100, Math.max(3, Math.round((now || 0) / (target || 1) * 100))) + "%" })); }
  // Lay out cards in rows: two in a row share it, one alone takes the full width.
  function rows(grid, groups) {
    groups.forEach(function (g) {
      var cs = g.cards.filter(Boolean);
      if (!cs.length) return;
      cs.forEach(function (c, i) { c.classList.add(cs.length === 1 ? "mc-s12" : (g.split ? g.split[i] : "mc-s6")); grid.appendChild(c); });
    });
  }

  // ---- chart: visits per day, last 30 days ----------------------------------------------
  function chart(days) {
    var total = days.reduce(function (a, x) { return a + x.n; }, 0);
    var wrap = h("div", { cls: "mc-chart-wrap" });
    if (!total) { wrap.appendChild(h("p", { cls: "mc-empty", text: "No visits in the last 30 days yet. They show here as soon as staff scan cards." })); return wrap; }
    var W = 600, H = 180, L = 28, B = 22, T = 8;
    var max = Math.max.apply(null, days.map(function (x) { return x.n; }));
    var top = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
    var svg = s("svg", { viewBox: "0 0 " + W + " " + H, class: "mc-chart", role: "img", "aria-label": n0(total) + " visits in the last 30 days" });
    for (var g = 0; g <= 4; g++) {
      var y = T + (H - T - B) * (1 - g / 4);
      svg.appendChild(s("line", { x1: L, x2: W, y1: y, y2: y, class: "grid" }));
      var t = s("text", { x: L - 6, y: y + 4, "text-anchor": "end" }); t.textContent = String(Math.round(top * g / 4)); svg.appendChild(t);
    }
    var step = (W - L) / days.length, bw = Math.max(3, step - 4);
    var tip = h("div", { cls: "mc-tip", hidden: true });
    days.forEach(function (x, i) {
      var bh = (H - T - B) * (x.n / top);
      var r = s("rect", { x: L + i * step + (step - bw) / 2, y: H - B - bh, width: bw, height: Math.max(bh, x.n ? 2 : 0), rx: Math.min(3, bw / 2), class: "bar" + (i === days.length - 1 ? " today" : "") });
      var hit = s("rect", { x: L + i * step, y: T, width: step, height: H - T - B, fill: "transparent" });
      var label = new Date(x.d + "T12:00:00").toLocaleDateString("en-ZA", { weekday: "short", day: "numeric", month: "short" });
      var show = function () { tip.hidden = false; tip.textContent = label + ": " + x.n + (x.n === 1 ? " visit" : " visits"); var bb = svg.getBoundingClientRect(); tip.style.left = ((L + (i + 0.5) * step) / W * bb.width) + "px"; tip.style.top = ((H - B - bh) / H * bb.height - 6) + "px"; };
      hit.addEventListener("mouseenter", show); hit.addEventListener("click", show);
      hit.addEventListener("mouseleave", function () { tip.hidden = true; });
      svg.appendChild(r); svg.appendChild(hit);
      if (i === 0 || i === days.length - 1 || (i % 7 === 0 && i < days.length - 4)) {
        var lt = s("text", { x: L + (i + 0.5) * step, y: H - 6, "text-anchor": i === 0 ? "start" : i === days.length - 1 ? "end" : "middle" });
        lt.textContent = i === days.length - 1 ? "Today" : new Date(x.d + "T12:00:00").toLocaleDateString("en-ZA", { day: "numeric", month: "short" });
        svg.appendChild(lt);
      }
    });
    wrap.appendChild(svg); wrap.appendChild(tip);
    return wrap;
  }

  // ---- heat map: visits by weekday × hour -------------------------------------------------
  function heat(hm) {
    var from = Math.max(0, hm.from), to = Math.min(23, hm.to);
    var max = 0; hm.grid.forEach(function (r) { r.forEach(function (n) { if (n > max) max = n; }); });
    var cols = to - from + 1;
    var tbl = h("div", { cls: "mc-heat", style: "grid-template-columns:42px repeat(" + cols + ",minmax(0,1fr))", role: "img", "aria-label": "Busiest: " + DAYS[hm.bestDay] + "s around " + hr(hm.bestHour) });
    tbl.appendChild(h("span"));
    for (var x = from; x <= to; x++) tbl.appendChild(h("span", { cls: "mc-hh", text: (x - from) % (cols > 10 ? 3 : 2) === 0 ? String(x) : "" }));
    hm.grid.forEach(function (r, d) {
      tbl.appendChild(h("span", { cls: "mc-hd", text: DAYS[d].slice(0, 3) }));
      for (var x2 = from; x2 <= to; x2++) {
        var n = r[x2], a = max ? n / max : 0;
        tbl.appendChild(h("span", { cls: "mc-hc", title: DAYS[d] + " " + hr(x2) + ": " + n + (n === 1 ? " visit" : " visits"), style: n ? "background:rgba(158,139,255," + (0.15 + a * 0.85).toFixed(2) + ")" : "" }));
      }
    });
    return tbl;
  }

  // ---- ask for a campaign ------------------------------------------------------------------
  function askBox(d) {
    var c = card("Ask for a campaign", "Tell us what you need. We plan it and send it to your members.", { "data-mc-ask": "" });
    var goals = d.goals || [];
    var picked = "";
    var chips = h("div", { cls: "mc-chips", role: "radiogroup", "aria-label": "What is the campaign for?" });
    goals.forEach(function (g) {
      var b = h("button", { type: "button", cls: "mc-chip", role: "radio", "aria-checked": "false", text: g });
      b.addEventListener("click", function () { picked = g; chips.querySelectorAll(".mc-chip").forEach(function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); }); });
      chips.appendChild(b);
    });
    var note = h("textarea", { cls: "mc-note", rows: "3", maxlength: "500", placeholder: "Anything we should know? e.g. Tuesdays are quiet, new winter menu from 1 June…", "aria-label": "Notes for the campaign" });
    var msg = h("p", { cls: "mc-sub", "aria-live": "polite" });
    var send = h("button", { type: "button", cls: "cta mc-send", text: "Send request" });
    send.addEventListener("click", function () {
      if (!picked) { msg.textContent = "Pick what the campaign is for."; return; }
      send.disabled = true; msg.textContent = "Sending…";
      fetch(API + "/" + encodeURIComponent(deal) + "/" + key + "/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ goal: picked, note: note.value }), referrerPolicy: "no-referrer" })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || "Couldn't send that. Please WhatsApp us."); return j; }); })
        .then(function (j) { note.value = ""; msg.textContent = "Sent ✓ We'll WhatsApp you with a plan."; reqList(j.requests || []); })
        .catch(function (e) { msg.textContent = e.message; })
        .then(function () { send.disabled = false; });
    });
    var reqWrap = h("div");
    function reqList(rs) {
      reqWrap.textContent = "";
      if (!rs.length) return;
      reqWrap.appendChild(h("span", { cls: "mc-lab", text: "Your requests" }));
      reqWrap.appendChild(list(rs, function (r) {
        return h("li", null, h("span", { cls: "mc-dot" + (r.status === "done" ? "" : " wait") }), h("span", { cls: "nm", text: r.goal }), h("span", { cls: "v", text: (r.status === "done" ? "Done ✓" : "We're on it") + " · " + new Date(r.at).toLocaleDateString("en-ZA", { day: "numeric", month: "short" }) }));
      }));
    }
    reqList(d.requests || []);
    c.appendChild(chips); c.appendChild(note); c.appendChild(h("div", { cls: "mc-row" }, send, msg)); c.appendChild(reqWrap);
    return c;
  }

  // ---- message your members (Hub v397) -----------------------------------------------------
  // One card, two tabs: send a message yourself (4-digit PIN from Digital Rewards, 1 a day, 3 a week),
  // or ask us to plan a campaign (the old Ask for a campaign form, moved into the second tab).
  var IDEAS = [
    ["Quiet-day special", "Quiet day special! Show your card today and get a little extra with your order. See you soon."],
    ["Something new", "Something new just arrived! Pop in this week and be one of the first to try it."],
    ["Weekend treat", "This weekend only: double stamps on your card. See you soon!"],
    ["Holiday hours", "Our holiday hours: open [days and times]. Thank you for your support this year!"]
  ];
  function lockScreen(d, ta) {
    var body = h("p", { cls: "mm-nb", text: ta.value || "Your message shows here." });
    var name = (d.card && d.card.name) || d.business;
    var t = new Date();
    var el = h("div", { cls: "mm-phone", "aria-hidden": "true" },
      h("div", { cls: "mm-notch" }),
      h("div", { cls: "mm-time" }, h("span", { cls: "mm-date", text: t.toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long" }) }),
        h("span", { cls: "mm-clock", text: t.toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", hour12: false }) })),
      h("div", { cls: "mm-note" },
        h("div", { cls: "mm-nh" }, h("span", { cls: "mm-ico", text: String(d.business || "D").trim().charAt(0).toUpperCase() }), h("b", { text: name }), h("span", { cls: "mm-now", text: "now" })),
        body));
    ta.addEventListener("input", function () { body.textContent = ta.value || "Your message shows here."; });
    return el;
  }
  function sentRows(wrap, ms) {
    wrap.textContent = "";
    var rs = (ms && ms.sent) || [];
    if (!rs.length) return;
    wrap.appendChild(h("span", { cls: "mc-lab", text: "Messages you sent" }));
    wrap.appendChild(h("ul", { cls: "mc-list" }, rs.map(function (r) {
      var when = new Date(r.sendAt || r.at), day = when.toLocaleDateString("en-ZA", { day: "numeric", month: "short" });
      var meta = r.status === "scheduled" ? "Goes out " + day + " at " + when.toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", hour12: false })
        : day + (r.sent != null ? " · sent to " + n0(r.sent) : "") + (r.back != null ? " · " + n0(r.back) + " came back within 7 days" : "");
      return h("li", { cls: "mc-camp" }, h("span", { cls: "msg", text: "“" + r.message + "”" }), h("span", { cls: "meta", text: meta }));
    })));
  }
  function messagesBox(d, askC) {
    var ms = d.messages, members = ms.members != null ? ms.members : (d.members && d.members.total) || 0;
    var ta = h("textarea", { cls: "mc-note mm-ta", rows: "3", maxlength: String(ms.maxLen || 300), placeholder: "e.g. Free muffin with any coffee today. Show your card at the till.", "aria-label": "Your message" });
    var count = h("span", { cls: "mm-count", text: "0/" + (ms.maxLen || 300) });
    ta.addEventListener("input", function () { count.textContent = ta.value.length + "/" + (ms.maxLen || 300); });
    var ideas = h("div", { cls: "mc-chips" }, IDEAS.map(function (x) {
      var b = h("button", { type: "button", cls: "mc-chip", text: x[0] });
      b.addEventListener("click", function () { ta.value = x[1]; ta.dispatchEvent(new Event("input")); ta.focus(); });
      return b;
    }));
    var later = false;
    var when = h("input", { type: "datetime-local", cls: "mc-note mm-at", "aria-label": "Send at", hidden: true });
    var seg = h("div", { cls: "mm-when", role: "radiogroup", "aria-label": "When to send" });
    [["Send now", false], ["Pick a time", true]].forEach(function (x) {
      var b = h("button", { type: "button", cls: "mm-seg", role: "radio", "aria-checked": x[1] === later ? "true" : "false", text: x[0] });
      b.addEventListener("click", function () { later = x[1]; when.hidden = !later; seg.querySelectorAll(".mm-seg").forEach(function (y) { y.setAttribute("aria-checked", y === b ? "true" : "false"); }); });
      seg.appendChild(b);
    });
    var pills = h("p", { cls: "mm-rules" });
    var go = h("button", { type: "button", cls: "cta mc-send mm-go" });
    var msg = h("p", { cls: "mc-sub", "aria-live": "polite" });
    var pinIn = h("input", { cls: "mm-pin", type: "password", inputmode: "numeric", autocomplete: "off", maxlength: "4", pattern: "[0-9]*", placeholder: "••••", "aria-label": "Your 4-digit PIN" });
    var send = h("button", { type: "button", cls: "cta mc-send", text: "Send" });
    var pinStep = h("div", { cls: "mm-pinstep", hidden: true },
      h("b", { text: "Enter your 4-digit PIN to send" }),
      h("div", { cls: "mc-row" }, pinIn, send, (function () { var c = h("button", { type: "button", cls: "mc-btn", text: "Back" }); c.addEventListener("click", function () { pinStep.hidden = true; go.hidden = false; }); return c; })()),
      h("p", { cls: "mc-sub", text: "Forgot your PIN? WhatsApp us and we'll send it again." }));
    function setLeft(m) {
      ms = m || ms;
      pills.textContent = "";
      var l = ms.left || { today: 0, week: 0 };
      pills.appendChild(h("span", { cls: "mm-pill", text: (ms.perDay || 1) + " a day" }));
      pills.appendChild(h("span", { cls: "mm-pill", text: n0(l.week) + " left this week" }));
      pills.appendChild(document.createTextNode(" Goes to every member's phone. Keep it short and give them a reason to come in."));
      var blocked = !l.today || !l.week;
      go.disabled = blocked;
      go.textContent = blocked ? (!l.today ? "Today's message is sent" : "This week's messages are sent") : "Send to " + n0(members) + " members";
    }
    go.addEventListener("click", function () {
      msg.textContent = "";
      if (ta.value.trim().length < 3) { msg.textContent = "Write your message first."; ta.focus(); return; }
      if (later && !when.value) { msg.textContent = "Pick the day and time."; when.focus(); return; }
      go.hidden = true; pinStep.hidden = false; pinIn.value = ""; pinIn.focus();
    });
    send.addEventListener("click", function () {
      if (!/^\d{4}$/.test(pinIn.value)) { msg.textContent = "Type your 4-digit PIN."; return; }
      send.disabled = true; msg.textContent = "Sending…";
      var body = { message: ta.value, pin: pinIn.value };
      if (later && when.value) body.at = new Date(when.value).toISOString();
      fetch(API + "/" + encodeURIComponent(deal) + "/" + key + "/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), referrerPolicy: "no-referrer" })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || "Couldn't send that. Please WhatsApp us."); return j; }); })
        .then(function (j) {
          msg.textContent = j.done || "Sent ✓";
          ta.value = ""; ta.dispatchEvent(new Event("input")); pinIn.value = ""; pinStep.hidden = true; go.hidden = false;
          if (j.messages) { if (j.messages.members == null) j.messages.members = members; setLeft(j.messages); sentRows(sentWrap, j.messages); }
        })
        .catch(function (e) { msg.textContent = e.message; pinIn.value = ""; pinIn.focus(); })
        .then(function () { send.disabled = false; });
    });
    pinIn.addEventListener("keydown", function (e) { if (e.key === "Enter") send.click(); });
    var sentWrap = h("div", { cls: "mm-sent" });
    setLeft(ms); sentRows(sentWrap, ms);
    var mine = h("div", { cls: "mm-grid" },
      h("div", { cls: "mm-comp" }, h("span", { cls: "mc-lab", text: "Need an idea?" }), ideas, h("div", { cls: "mm-tawrap" }, ta, count), seg, when, pills, h("div", { cls: "mc-row" }, go), pinStep, msg),
      h("div", { cls: "mm-ph" }, lockScreen(d, ta), h("p", { cls: "mc-sub mm-cap", text: "What your members will see" })));
    var tabs = h("div", { cls: "mm-tabs", role: "tablist", "aria-label": "How to send" });
    var c = h("section", { cls: "glass mc-card mm-card mc-noprint", "data-mc-ask": "", "data-mc-messages": "" },
      h("div", null, h("h2", { text: "Message your members" }), h("p", { cls: "mc-sub", text: "Send a special yourself in a minute, or tell us what you need and we'll plan it." })),
      tabs, mine, askC, sentWrap);
    if (askC) { askC.classList.add("mm-ask"); askC.removeAttribute("data-mc-ask"); askC.hidden = true; }
    [["Send it myself", mine], ["Ask Digital Rewards to do it", askC]].forEach(function (x, i) {
      if (!x[1]) return;
      var b = h("button", { type: "button", role: "tab", cls: "mm-tab", "aria-selected": i === 0 ? "true" : "false", text: x[0] });
      b.addEventListener("click", function () {
        tabs.querySelectorAll(".mm-tab").forEach(function (y) { y.setAttribute("aria-selected", y === b ? "true" : "false"); });
        mine.hidden = i !== 0; if (askC) askC.hidden = i !== 1;
      });
      tabs.appendChild(b);
    });
    return c;
  }

  // ---- the page --------------------------------------------------------------------------
  function render(d) {
    var root = $("[data-mc-root]");
    root.textContent = "";
    root.appendChild(h("div", { cls: "mc-head" },
      h("div", null,
        h("span", { cls: "v2-kick", text: d.ready ? "Your loyalty card · live" : "Your loyalty card" }),
        h("h1", null, d.business, h("span", { cls: "mc-hl", text: "." })),
        h("p", { text: d.ready ? "How your card is doing in " + thisMonth + ", compared with " + lastMonth + "." : "Your card is being set up. Your numbers show here as soon as it's live." }))));
    var grid = h("div", { cls: "mc-grid" });
    root.appendChild(grid);
    var v = d.visits || null, au = d.automations || [];

    if (d.ready) {
      var m = d.members || {}, rw = d.rewards || {}, ps = d.pushes || null;
      grid.appendChild(stat("Card members", n0(m.total), h("span", { cls: "mc-delta" }, h("b", { cls: m.thisMonth ? "mc-up" : "mc-flat", text: "+" + n0(m.thisMonth) }), " joined in " + thisMonth + " (" + n0(m.lastMonth) + " in " + lastMonth + ")")));
      grid.appendChild(stat("Visits in " + thisMonth, v ? n0(v.thisMonth) : "—", v ? delta(v.thisMonth, v.lastMonth) : h("span", { cls: "mc-delta", text: "Visit history isn't available right now" })));
      grid.appendChild(stat("Came back after a message", ps ? n0(ps.cameBack) : "—", h("span", { cls: "mc-delta", text: ps ? "Last 30 days, from " + n0(ps.sent) + " messages sent" : "No messages sent yet" })));
      grid.appendChild(stat("Rewards claimed", rw.claimedThisMonth == null ? "—" : n0(rw.claimedThisMonth), rw.claimedThisMonth == null ? null : delta(rw.claimedThisMonth, rw.claimedLastMonth),
        rw.waiting ? h("span", { cls: "mc-delta", text: n0(rw.waiting) + (rw.waiting === 1 ? " reward is" : " rewards are") + " waiting to be claimed" }) : null));

      // Money band + 1 · return on the fee
      var mo = d.money || {};
      if (mo.thisMonth || mo.lastMonth) {
        var cur = mo.thisMonth || { amount: 0, basis: (mo.lastMonth || {}).basis };
        var t = cur.basis === "recorded"
          ? "Spent by members on return visits in " + thisMonth + ", as recorded at your till."
          : "From members coming back in " + thisMonth + ": " + n0(v && v.repeatThisMonth) + " repeat visits × " + rand(mo.avgSpend) + " average spend.";
        var roi = d.roi && d.roi.thisMonth != null ? d.roi : null;
        grid.appendChild(h("section", { cls: "glass mc-card mc-money mc-s12", "data-mc-money": "" },
          h("span", { cls: "mc-big", text: (cur.basis === "estimate" ? "≈ " : "") + rand(cur.amount) }),
          h("div", { cls: "mc-money-t" }, h("span", { cls: "mc-lab", text: "Money from members coming back" }), h("p", { text: t }),
            mo.lastMonth ? h("p", { cls: "mc-sub", text: lastMonth + ": " + (mo.lastMonth.basis === "estimate" ? "≈ " : "") + rand(mo.lastMonth.amount) }) : null),
          roi ? h("div", { cls: "mc-roi", "data-mc-roi": "" }, h("span", { cls: "mc-roi-n", text: roi.thisMonth.toFixed(1) + "×" }),
            h("span", { cls: "mc-sub", text: "your " + rand(roi.fee) + " monthly fee" + (roi.lastMonth != null ? " (" + roi.lastMonth.toFixed(1) + "× in " + lastMonth + ")" : "") })) : null));
      }
    }

    // 3 · The 90-day promise
    var pr = d.promise, prC = null;
    if (pr) {
      var over = Date.now() > pr.end;
      prC = card("Our 90-day promise", pr.met ? "Promise met ✓ Thank you for growing with us." : over ? "We keep working for you, free of charge, until we hit it." : n0(pr.daysLeft) + " days left.", { "data-mc-promise": "" });
      if (pr.members) prC.appendChild(h("div", { cls: "mc-goal" }, h("div", { cls: "mc-goal-t" }, h("span", { text: "Card members" }), h("b", { text: (pr.members.now == null ? "—" : n0(pr.members.now)) + " of " + n0(pr.members.target) })), bar(pr.members.now, pr.members.target)));
      if (pr.reviews) prC.appendChild(h("div", { cls: "mc-goal" }, h("div", { cls: "mc-goal-t" }, h("span", { text: "New Google reviews" }), h("b", { text: n0(pr.reviews.now) + " of " + n0(pr.reviews.target) })), bar(pr.reviews.now, pr.reviews.target)));
    }
    // 9 · Compared with other businesses
    var bm = d.benchmark, bmC = null;
    if (bm) {
      var who = bm.group ? bm.group.replace(/s?$/, "s") : "businesses on Digital Rewards";
      bmC = card("Compared with similar businesses", "Members who visited in the last 30 days.", { "data-mc-bench": "" });
      bmC.appendChild(h("div", { cls: "mc-bench" },
        h("div", null, h("span", { cls: "mc-big", text: bm.rate + "%" }), h("span", { cls: "mc-sub", text: "yours" })),
        h("div", null, h("span", { cls: "mc-big mc-dim", text: bm.avg + "%" }), h("span", { cls: "mc-sub", text: "average of " + n0(bm.peers) + " " + who }))));
      bmC.appendChild(h("p", { cls: "mc-band mc-band-" + bm.band, text: bm.band === "top" ? "You're in the top third. Great work." : bm.band === "middle" ? "You're in the middle third. More scanning at the till and a monthly offer will lift you." : "You're in the bottom third. Let's talk about a campaign to bring members back." }));
    }

    var c1 = null, c2 = null, heatC = null, funC = null, c3 = null, c4 = null, c5 = null, staffC = null, bdC = null, c6 = null, workC = null, askC = null;
    if (d.ready) {
      if (d.daily) { c1 = card("Visits per day", "Last 30 days. One visit = one card scanned."); c1.appendChild(chart(d.daily)); }
      c2 = card("Where members joined from", "All time, with " + thisMonth + " in brackets.");
      var src = d.sources || [];
      if (!src.length) c2.appendChild(h("p", { cls: "mc-empty", text: "No members yet." }));
      else {
        var mx = Math.max.apply(null, src.map(function (x) { return x.total; }));
        c2.appendChild(h("ul", { cls: "mc-list mc-src" }, src.map(function (x) {
          return h("li", null, h("span", { cls: "nm", text: x.name }), h("span", { cls: "mc-meter" }, h("i", { style: "width:" + Math.max(4, Math.round(x.total / mx * 100)) + "%" })), h("span", { cls: "v", text: n0(x.total) + (x.thisMonth ? " (+" + n0(x.thisMonth) + ")" : "") }));
        })));
      }
      // 4 · Busiest times
      if (d.heat) {
        heatC = card("Your busiest times", "Visits by day and hour, last 60 days.", { "data-mc-heat": "" });
        heatC.appendChild(heat(d.heat));
        heatC.appendChild(h("p", { cls: "mc-sub", text: "Busiest: " + DAYS[d.heat.bestDay] + "s around " + hr(d.heat.bestHour) + ". Quietest: " + DAYS[d.heat.quietDay] + "s, a good day for a members-only offer." }));
      }
      // 6 · Sign-up funnel
      if (d.funnel) {
        var f = d.funnel.thisMonth || { opened: 0, filled: 0, added: 0 };
        funC = card("How sign-ups are going", thisMonth + ". From seeing your QR code to having the card on their phone.", { "data-mc-funnel": "" });
        funC.appendChild(h("ol", { cls: "mc-funnel" },
          h("li", null, h("b", { text: n0(f.opened) }), h("span", { text: "opened the join page" })),
          h("li", null, h("b", { text: n0(f.filled) }), h("span", { text: "signed up" }), h("em", { text: pct(f.filled, f.opened) })),
          h("li", null, h("b", { text: n0(f.added) }), h("span", { text: "added it to their phone" }), h("em", { text: pct(f.added, f.filled) }))));
        var tip = !f.opened ? "Nobody opened the join page yet this month. Make sure the QR stand is on the counter where people pay."
          : f.filled / f.opened < 0.4 ? "Many open the page but don't sign up. Staff saying “scan this for a free stamp” makes a big difference."
          : "Good sign-up rate. Keep the QR code visible and keep asking.";
        funC.appendChild(h("p", { cls: "mc-sub", text: tip + (d.funnel.lastMonth ? " " + lastMonth + ": " + n0(d.funnel.lastMonth.added) + " added." : "") }));
      }
      c3 = card("Messages that bring them back", "Sent to customers' phones automatically. Last 30 days.");
      if (!au.length) c3.appendChild(h("p", { cls: "mc-empty", text: "No automatic messages switched on yet." }));
      else c3.appendChild(list(au, function (x) { return h("li", null, h("span", { cls: "mc-dot" + (x.on ? "" : " off"), title: x.on ? "On" : "Off" }), h("span", { cls: "nm", text: x.title }), h("span", { cls: "v", text: x.sent == null ? (x.on ? "On" : "Off") : n0(x.sent) + " sent" })); }));
      var cp = d.campaigns || [];
      if (cp.length) {
        c3.appendChild(h("span", { cls: "mc-lab", text: "Special offers sent" }));
        c3.appendChild(h("ul", { cls: "mc-list" }, cp.map(function (x) { return h("li", { cls: "mc-camp" }, h("span", { cls: "msg", text: "“" + x.message + "”" }), h("span", { cls: "meta", text: new Date(x.at).toLocaleDateString("en-ZA", { day: "numeric", month: "long" }) + " · sent to " + n0(x.sent) })); })));
      }
      c4 = card("Your best customers", "Most visits since they joined.");
      var rg = d.regulars || [];
      if (!rg.length) c4.appendChild(h("p", { cls: "mc-empty", text: "Your regulars show here after their first visits." }));
      else c4.appendChild(list(rg, function (x, i) {
        var c = x.visits ? n0(x.visits) + (x.visits === 1 ? " visit" : " visits") : n0(x.stamps) + (x.stamps === 1 ? " stamp" : " stamps");
        return h("li", null, h("span", { cls: "rk", text: String(i + 1) }), h("span", { cls: "nm", text: x.name }), h("span", { cls: "v", text: c + (x.last ? " · " + ago(x.last) : "") }));
      }));
      var q = d.quiet || { count: 0, list: [] };
      c5 = card("Gone quiet", "Members with no visit in the last 30 days.");
      c5.appendChild(h("div", { cls: "mc-quiet-n" }, h("span", { cls: "mc-big", text: n0(q.count) }), h("span", { cls: "mc-sub", text: q.count === 1 ? "member" : "members" })));
      if (q.list && q.list.length) c5.appendChild(list(q.list, function (x) { return h("li", null, h("span", { cls: "nm", text: x.name }), h("span", { cls: "v", text: "last visit " + ago(x.last) })); }));
      var comeback = au.some(function (x) { return x.id === "comeback" && x.on; });
      c5.appendChild(h("p", { cls: "mc-sub", text: (q.neverBack ? n0(q.neverBack) + " joined over a month ago and haven't had a first visit yet. " : "") +
        (comeback ? "Your “We miss you” message is on, so they get a nudge automatically." : q.count ? "Ask us to switch on a “We miss you” message to win them back." : "Nobody has drifted away. Great.") }));
      // 5 · Scans per staff member
      if (d.staff && d.staff.length) {
        staffC = card("Scans by your staff", "Cards scanned in " + thisMonth + " (" + lastMonth + " in brackets).", { "data-mc-staff": "" });
        var top = Math.max(1, Math.max.apply(null, d.staff.map(function (x) { return x.thisMonth; })));
        staffC.appendChild(h("ul", { cls: "mc-list mc-src" }, d.staff.map(function (x) {
          return h("li", null, h("span", { cls: "nm", text: x.name }), h("span", { cls: "mc-meter" }, h("i", { style: "width:" + Math.max(x.thisMonth ? 4 : 0, Math.round(x.thisMonth / top * 100)) + "%" })),
            h("span", { cls: "v" + (x.thisMonth ? "" : " mc-warn"), text: n0(x.thisMonth) + " (" + n0(x.lastMonth) + ")" }));
        })));
        var idle = d.staff.filter(function (x) { return !x.thisMonth && x.name !== "Not linked to a staff login"; });
        staffC.appendChild(h("p", { cls: "mc-sub", text: idle.length ? idle.map(function (x) { return x.name; }).join(", ") + (idle.length === 1 ? " hasn't" : " haven't") + " scanned a card this month. A quick reminder at the next team meeting helps." : "Everyone is scanning. A card that isn't scanned is a customer who doesn't come back." }));
      }
      // 7 · Birthdays this week
      if (d.birthdaysKnown) {
        bdC = card("Birthdays this week", "Say happy birthday when they come in.", { "data-mc-bday": "" });
        var bd = d.birthdays || [];
        if (!bd.length) bdC.appendChild(h("p", { cls: "mc-empty", text: "No member birthdays in the next 7 days." }));
        else bdC.appendChild(list(bd, function (x) { return h("li", null, h("span", { cls: "rk", text: "🎂" }), h("span", { cls: "nm", text: x.name }), h("span", { cls: "v" + (x.inDays === 0 ? " mc-today" : ""), text: x.inDays === 0 ? "Today" : x.inDays === 1 ? "Tomorrow" : x.date })); }));
        if (!au.some(function (x) { return x.id === "birthday" && x.on; })) bdC.appendChild(h("p", { cls: "mc-sub", text: "Ask us to switch on an automatic birthday treat." }));
      }
    }

    // Google
    var g = d.google;
    if (g) {
      c6 = card("Your Google profile", g.now ? "Checked by our team for " + ymLabel(g.now.m) + "." : "Where you started.");
      var bx = h("div", { cls: "mc-g" });
      var tile = function (k, nowV, wasV, fmt) {
        if (nowV == null && wasV == null) return;
        bx.appendChild(h("div", null, h("span", { cls: "gk", text: k }), h("span", { cls: "gn", text: nowV != null ? fmt(nowV) : fmt(wasV) }),
          nowV != null && wasV != null ? h("span", { cls: "gw", text: "was " + fmt(wasV) + " before we started" }) : null));
      };
      var b = g.before || {}, nw = g.now || {};
      tile("Star rating", nw.rating, b.rating, function (x) { return Number(x).toFixed(1) + " ★"; });
      if (g.newReviewsTotal || b.reviews != null) bx.appendChild(h("div", null, h("span", { cls: "gk", text: "New reviews since we started" }), h("span", { cls: "gn", text: "+" + n0(g.newReviewsTotal) }),
        b.reviews != null ? h("span", { cls: "gw", text: "now about " + n0(b.reviews + g.newReviewsTotal) + " in total" }) : null));
      tile("Google Maps position", nw.rank, b.rank, function (x) { return "#" + n0(x); });
      tile("Calls from Google", nw.calls, b.calls, function (x) { return n0(x) + "/mo"; });
      c6.appendChild(bx);
    }

    // 2 · What we did this month + next month's plan
    var w = d.work || {}, done = (w.auto || []).concat(w.extra || []);
    if (done.length || (w.plan || []).length) {
      workC = card("What we did for you in " + thisMonth, null, { "data-mc-work": "" });
      if (done.length) workC.appendChild(h("ul", { cls: "mc-ticks" }, done.map(function (x) { return h("li", { text: x }); })));
      else workC.appendChild(h("p", { cls: "mc-empty", text: "This month's work shows here as it happens." }));
      if ((w.plan || []).length) {
        workC.appendChild(h("span", { cls: "mc-lab", text: "Planned for " + nextMonth }));
        workC.appendChild(h("ul", { cls: "mc-plan" }, w.plan.map(function (x) { return h("li", { text: x }); })));
      }
    }
    // 8 · Ask for a campaign — inside "Message your members" when the client may send messages themselves (Hub v397)
    if (d.goals && d.goals.length) askC = askBox(d);
    var msgC = d.ready && d.messages && d.messages.on ? messagesBox(d, askC) : null;
    // 11 · Monthly check-in (30 Nov 2026) — the form lives on my-month with the same key
    var ck = d.checkin, ckC = null;
    if (ck && ck.month) {
      var ckMon = ymLabel(ck.month).split(" ")[0];
      ckC = h("section", { cls: "glass mc-card mc-ck mc-noprint", "data-mc-checkin": "" },
        h("div", { cls: "mc-ck-t" }, h("h2", { text: "Monthly check-in · " + ckMon }),
          h("p", { cls: "mc-sub", text: ck.answeredAt ? "Sent ✓ on " + new Date(ck.answeredAt).toLocaleDateString("en-ZA", { day: "numeric", month: "long" }) + ". You can still change your answers."
            : ck.toApprove ? ck.toApprove + (ck.toApprove === 1 ? " plan needs" : " plans need") + " your OK, plus a few quick questions about specials, hours, staff and photos."
            : "A few quick questions about specials, hours, staff and photos." })),
        h("a", { cls: ck.answeredAt ? "mc-btn" : "cta mc-send", href: "my-month#d=" + encodeURIComponent(deal) + "&k=" + key, text: ck.answeredAt ? "Change my answers" : "Open the check-in →" }));
    }

    rows(grid, [
      { cards: [ckC] },
      { cards: [msgC] },
      { cards: msgC ? [workC, prC] : [workC, askC] },
      { cards: msgC ? [bmC] : [prC, bmC] },
      { cards: [c1, c2], split: ["mc-s8", "mc-s4"] },
      { cards: [heatC, funC], split: ["mc-s7", "mc-s5"] },
      { cards: [c3, c4] },
      { cards: [c5, staffC] },
      { cards: [bdC, c6] },
    ]);

    // Share your card
    if (d.ready && d.card && (d.card.qrLink || d.card.installLink)) {
      grid.appendChild(h("section", { cls: "glass mc-card mc-share mc-s12 mc-noprint" },
        d.card.qrLink ? h("img", { src: d.card.qrLink, alt: "QR code to join " + (d.card.name || "your card"), width: 112, height: 112, loading: "lazy" }) : null,
        h("div", { cls: "mc-share-t" }, h("h2", { text: "Get more members" }),
          h("p", { text: "Print this QR code for the till, or send the link to customers on WhatsApp." }),
          h("div", { cls: "mc-btns" },
            d.card.installLink ? h("a", { cls: "mc-btn", href: d.card.installLink, target: "_blank", rel: "noopener", text: "Open the join link ↗" }) : null,
            d.card.installLink ? (function () { var b2 = h("button", { cls: "mc-btn", type: "button", text: "Copy link" }); b2.addEventListener("click", function () { try { navigator.clipboard.writeText(d.card.installLink).then(function () { b2.textContent = "Copied ✓"; }); } catch (e) { /* old browser */ } }); return b2; })() : null,
            d.card.qrLink ? h("a", { cls: "mc-btn", href: d.card.qrLink, target: "_blank", rel: "noopener", text: "QR code ↗" }) : null))));
    }
  }

  // ---- load ---------------------------------------------------------------------------
  var refreshBtn = $("[data-mc-refresh]"), pdfBtn = $("[data-mc-pdf]");
  function show(state) {
    $("[data-mc-state=loading]").hidden = state !== "loading";
    $("[data-mc-state=error]").hidden = state !== "error";
    $("[data-mc-root]").hidden = state !== "ok";
  }
  function load(fresh) {
    if (!deal || !/^[0-9a-f]{32}$/.test(key)) { show("error"); return; }
    if (refreshBtn) refreshBtn.disabled = true;
    fetch(API + "/" + encodeURIComponent(deal) + "/" + key + (fresh ? "?fresh=1" : ""), { cache: "no-store", referrerPolicy: "no-referrer" })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || "Couldn't load your numbers right now. Try again in a minute."); return j; }); })
      .then(function (d) {
        // Don't wipe a half-typed campaign request on the 10-minute auto refresh.
        var typing = document.activeElement && document.activeElement.closest && document.activeElement.closest("[data-mc-ask]");
        if (typing && !fresh) return;
        document.title = d.business + " · card results | Digital Rewards";
        render(d); show("ok");
        $("[data-mc-live]").hidden = false; refreshBtn.hidden = false; if (pdfBtn) pdfBtn.hidden = false;
        $("[data-mc-updated]").textContent = "Updated " + new Date(d.updatedAt || Date.now()).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" });
        var pd = $("[data-mc-printdate]"); if (pd) pd.textContent = "Digital Rewards · " + d.business + " · " + new Date().toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" });
      })
      .catch(function (e) {
        if (!$("[data-mc-root]").hidden) { $("[data-mc-updated]").textContent = "Couldn't refresh"; return; }
        $("[data-mc-error]").textContent = e.message; show("error");
      })
      .then(function () { if (refreshBtn) refreshBtn.disabled = false; });
  }
  if (refreshBtn) refreshBtn.addEventListener("click", function () { load(true); });
  // 10 · Download as PDF: the browser's own "Save as PDF", with a print layout (my-card.css @media print)
  if (pdfBtn) pdfBtn.addEventListener("click", function () { window.print(); });
  window.addEventListener("hashchange", function () { hash = new URLSearchParams(String(location.hash || "").replace(/^#/, "")); deal = hash.get("d") || ""; key = hash.get("k") || ""; show("loading"); load(false); });
  setInterval(function () { if (!document.hidden && !$("[data-mc-root]").hidden) load(false); }, 10 * 60e3);
  load(false);
})();
