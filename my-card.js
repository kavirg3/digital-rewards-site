/* Client live dashboard (29 Nov 2026). The link is my-card#d=<deal id>&k=<key>; the key never
   leaves the hash, so it stays out of server logs. Every value from the server is set with
   textContent — customer names are typed by the public and are never parsed as HTML. */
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
  var monthName = function (d) { return d.toLocaleString("en-ZA", { month: "long" }); };
  var now = new Date();
  var thisMonth = monthName(now), lastMonth = monthName(new Date(now.getFullYear(), now.getMonth() - 1, 1));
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
    return h("div", { cls: "glass mc-card mc-stat mc-s3" },
      h("span", { cls: "mc-lab", text: label }),
      h("span", { cls: "mc-big", text: value }),
      sub, extra);
  }
  function card(cls, title, sub) {
    var c = h("section", { cls: "glass mc-card " + cls }, h("div", null, h("h2", { text: title }), sub ? h("p", { cls: "mc-sub", text: sub }) : null));
    return c;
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

    if (d.ready) {
      var m = d.members || {}, v = d.visits || null, rw = d.rewards || {}, ps = d.pushes || null;
      grid.appendChild(stat("Card members", n0(m.total), h("span", { cls: "mc-delta" }, h("b", { cls: m.thisMonth ? "mc-up" : "mc-flat", text: "+" + n0(m.thisMonth) }), " joined in " + thisMonth + " (" + n0(m.lastMonth) + " in " + lastMonth + ")")));
      grid.appendChild(stat("Visits in " + thisMonth, v ? n0(v.thisMonth) : "—", v ? delta(v.thisMonth, v.lastMonth) : h("span", { cls: "mc-delta", text: "Visit history isn't available right now" })));
      grid.appendChild(stat("Came back after a message", ps ? n0(ps.cameBack) : "—", h("span", { cls: "mc-delta", text: ps ? "Last 30 days, from " + n0(ps.sent) + " messages sent" : "No messages sent yet" })));
      grid.appendChild(stat("Rewards claimed", rw.claimedThisMonth == null ? "—" : n0(rw.claimedThisMonth), rw.claimedThisMonth == null ? null : delta(rw.claimedThisMonth, rw.claimedLastMonth),
        rw.waiting ? h("span", { cls: "mc-delta", text: n0(rw.waiting) + (rw.waiting === 1 ? " reward is" : " rewards are") + " waiting to be claimed" }) : null));

      // Money band
      var mo = d.money || {};
      if (mo.thisMonth || mo.lastMonth) {
        var cur = mo.thisMonth || { amount: 0, basis: (mo.lastMonth || {}).basis };
        var t = cur.basis === "recorded"
          ? "Spent by members on return visits in " + thisMonth + ", as recorded at your till."
          : "From members coming back in " + thisMonth + ": " + n0(v && v.repeatThisMonth) + " repeat visits × " + rand(mo.avgSpend) + " average spend.";
        grid.appendChild(h("section", { cls: "glass mc-card mc-money mc-s12" },
          h("span", { cls: "mc-big", text: (cur.basis === "estimate" ? "≈ " : "") + rand(cur.amount) }),
          h("div", { cls: "mc-money-t" }, h("span", { cls: "mc-lab", text: "Money from members coming back" }), h("p", { text: t }),
            mo.lastMonth ? h("p", { cls: "mc-sub", text: lastMonth + ": " + (mo.lastMonth.basis === "estimate" ? "≈ " : "") + rand(mo.lastMonth.amount) }) : null)));
      }

      // Visits chart
      if (d.daily) {
        var c1 = card("mc-s8", "Visits per day", "Last 30 days. One visit = one card scanned.");
        c1.appendChild(chart(d.daily));
        grid.appendChild(c1);
      }
      // Where members came from
      var c2 = card(d.daily ? "mc-s4" : "mc-s6", "Where members joined from", "All time, with " + thisMonth + " in brackets.");
      var src = d.sources || [];
      if (!src.length) c2.appendChild(h("p", { cls: "mc-empty", text: "No members yet." }));
      else {
        var mx = Math.max.apply(null, src.map(function (x) { return x.total; }));
        c2.appendChild(h("ul", { cls: "mc-list mc-src" }, src.map(function (x) {
          return h("li", null, h("span", { cls: "nm", text: x.name }), h("span", { cls: "mc-meter" }, h("i", { style: "width:" + Math.max(4, Math.round(x.total / mx * 100)) + "%" })), h("span", { cls: "v", text: n0(x.total) + (x.thisMonth ? " (+" + n0(x.thisMonth) + ")" : "") }));
        })));
      }
      grid.appendChild(c2);

      // Messages we send for you
      var c3 = card("mc-s6", "Messages that bring them back", "Sent to customers' phones automatically. Last 30 days.");
      var au = d.automations || [];
      if (!au.length) c3.appendChild(h("p", { cls: "mc-empty", text: "No automatic messages switched on yet." }));
      else c3.appendChild(h("ul", { cls: "mc-list" }, au.map(function (x) {
        return h("li", null, h("span", { cls: "mc-dot" + (x.on ? "" : " off"), title: x.on ? "On" : "Off" }), h("span", { cls: "nm", text: x.title }), h("span", { cls: "v", text: x.sent == null ? (x.on ? "On" : "Off") : n0(x.sent) + " sent" }));
      })));
      var cp = d.campaigns || [];
      if (cp.length) {
        c3.appendChild(h("span", { cls: "mc-lab", text: "Special offers sent" }));
        c3.appendChild(h("ul", { cls: "mc-list" }, cp.map(function (x) {
          return h("li", { cls: "mc-camp" }, h("span", { cls: "msg", text: "“" + x.message + "”" }), h("span", { cls: "meta", text: new Date(x.at).toLocaleDateString("en-ZA", { day: "numeric", month: "long" }) + " · sent to " + n0(x.sent) }));
        })));
      }
      grid.appendChild(c3);

      // Best customers
      var c4 = card("mc-s6", "Your best customers", "Most visits since they joined.");
      var rg = d.regulars || [];
      if (!rg.length) c4.appendChild(h("p", { cls: "mc-empty", text: "Your regulars show here after their first visits." }));
      else c4.appendChild(h("ul", { cls: "mc-list" }, rg.map(function (x, i) {
        var c = x.visits ? n0(x.visits) + (x.visits === 1 ? " visit" : " visits") : n0(x.stamps) + (x.stamps === 1 ? " stamp" : " stamps");
        return h("li", null, h("span", { cls: "rk", text: String(i + 1) }), h("span", { cls: "nm", text: x.name }), h("span", { cls: "v", text: c + (x.last ? " · " + ago(x.last) : "") }));
      })));
      grid.appendChild(c4);

      // Gone quiet
      var q = d.quiet || { count: 0, list: [] };
      var c5 = card("mc-s6", "Gone quiet", "Members with no visit in the last 30 days.");
      c5.appendChild(h("div", { cls: "mc-quiet-n" }, h("span", { cls: "mc-big", text: n0(q.count) }), h("span", { cls: "mc-sub", text: q.count === 1 ? "member" : "members" })));
      if (q.list && q.list.length) c5.appendChild(h("ul", { cls: "mc-list" }, q.list.map(function (x) {
        return h("li", null, h("span", { cls: "nm", text: x.name }), h("span", { cls: "v", text: "last visit " + ago(x.last) }));
      })));
      var comeback = au.some(function (x) { return x.id === "comeback" && x.on; });
      c5.appendChild(h("p", { cls: "mc-sub", text: (q.neverBack ? n0(q.neverBack) + " joined over a month ago and haven't had a first visit yet. " : "") +
        (comeback ? "Your “We miss you” message is on, so they get a nudge automatically." : q.count ? "Ask us to switch on a “We miss you” message to win them back." : "Nobody has drifted away. Great.") }));
      grid.appendChild(c5);
    }

    // Google
    var g = d.google;
    if (g) {
      var c6 = card(d.ready ? "mc-s6" : "mc-s12", "Your Google profile", g.now ? "Checked by our team for " + ymLabel(g.now.m) + "." : "Where you started.");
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
      grid.appendChild(c6);
    }

    // Share your card
    if (d.ready && d.card && (d.card.qrLink || d.card.installLink)) {
      var c7 = h("section", { cls: "glass mc-card mc-share " + (g ? "mc-s12" : "mc-s6") },
        d.card.qrLink ? h("img", { src: d.card.qrLink, alt: "QR code to join " + (d.card.name || "your card"), width: 112, height: 112, loading: "lazy" }) : null,
        h("div", { cls: "mc-share-t" }, h("h2", { text: "Get more members" }),
          h("p", { text: "Print this QR code for the till, or send the link to customers on WhatsApp." }),
          h("div", { cls: "mc-btns" },
            d.card.installLink ? h("a", { cls: "mc-btn", href: d.card.installLink, target: "_blank", rel: "noopener", text: "Open the join link ↗" }) : null,
            d.card.installLink ? (function () { var b2 = h("button", { cls: "mc-btn", type: "button", text: "Copy link" }); b2.addEventListener("click", function () { try { navigator.clipboard.writeText(d.card.installLink).then(function () { b2.textContent = "Copied ✓"; }); } catch (e) { /* old browser */ } }); return b2; })() : null,
            d.card.qrLink ? h("a", { cls: "mc-btn", href: d.card.qrLink, target: "_blank", rel: "noopener", text: "QR code ↗" }) : null)));
      grid.appendChild(c7);
    }
  }

  // ---- load ---------------------------------------------------------------------------
  var refreshBtn = $("[data-mc-refresh]");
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
        document.title = d.business + " · card results | Digital Rewards";
        render(d); show("ok");
        $("[data-mc-live]").hidden = false; refreshBtn.hidden = false;
        $("[data-mc-updated]").textContent = "Updated " + new Date(d.updatedAt || Date.now()).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" });
      })
      .catch(function (e) {
        if (!$("[data-mc-root]").hidden) { $("[data-mc-updated]").textContent = "Couldn't refresh"; return; }
        $("[data-mc-error]").textContent = e.message; show("error");
      })
      .then(function () { if (refreshBtn) refreshBtn.disabled = false; });
  }
  if (refreshBtn) refreshBtn.addEventListener("click", function () { load(true); });
  window.addEventListener("hashchange", function () { hash = new URLSearchParams(String(location.hash || "").replace(/^#/, "")); deal = hash.get("d") || ""; key = hash.get("k") || ""; show("loading"); load(false); });
  setInterval(function () { if (!document.hidden && !$("[data-mc-root]").hidden) load(false); }, 10 * 60e3);
  load(false);
})();
