/* Monthly check-in (30 Nov 2026). Link: my-month#d=<deal id>&k=<key> — the same private key as the client's
   live dashboard (my-card). The client approves what we plan for the month and tells us what changed.
   Every value from the server is set with textContent. Photos are shrunk to JPG on the device first. */
(function () {
  "use strict";
  var CFG = window.DR_CONFIG || {};
  var API = CFG.clientDashEndpoint || "https://sentiv-proxy-production.up.railway.app/api/rewards/dash";
  var $ = function (s) { return document.querySelector(s); };
  var hash = new URLSearchParams(String(location.hash || "").replace(/^#/, ""));
  var deal = hash.get("d") || "", key = hash.get("k") || "";
  var waNum = String(CFG.whatsapp || "").replace(/\D/g, "");
  document.querySelectorAll("[data-mc-wa]").forEach(function (a) {
    if (waNum) { a.href = "https://wa.me/" + waNum + "?text=" + encodeURIComponent("Hi, a question about my monthly check-in."); a.target = "_blank"; a.rel = "noopener"; }
    else a.removeAttribute("href");
  });
  var dashA = $("[data-mm-dash]");
  if (dashA && deal && key) { dashA.href = "my-card#d=" + encodeURIComponent(deal) + "&k=" + key; dashA.hidden = false; }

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
      (Array.isArray(c) ? c : [c]).forEach(function (x) { if (x != null && x !== false) el.appendChild(typeof x === "string" ? document.createTextNode(x) : x); });
    }
    return el;
  }
  var ymLabel = function (m) { var p = String(m).split("-"); return new Date(+p[0], (+p[1] || 1) - 1, 1).toLocaleString("en-ZA", { month: "long", year: "numeric" }); };
  var card = function (title, sub, attrs) { return h("section", Object.assign({ cls: "glass mc-card" }, attrs || {}), h("div", null, h("h2", { text: title }), sub ? h("p", { cls: "mc-sub", text: sub }) : null)); };
  var uid = 0;
  function area(name, label, hint, val, rows, max) {
    var id = "mm-" + name + "-" + (++uid);
    var t = h("textarea", { id: id, name: name, cls: "mc-note", rows: String(rows || 2), maxlength: String(max || 600), "data-mm-f": name });
    t.value = val || "";
    return h("div", { cls: "mm-q" }, h("label", { for: id, text: label }), hint ? h("small", { text: hint }) : null, t);
  }
  // Yes / no chips. onPick(true|false).
  function yesNo(yes, no, cur, onPick, label) {
    var g = h("div", { cls: "mm-yn mc-chips", role: "radiogroup", "aria-label": label });
    [["yes", yes, true], ["no", no, false]].forEach(function (o) {
      var b = h("button", { type: "button", cls: "mc-chip", role: "radio", "data-v": o[0], "aria-checked": cur === o[2] ? "true" : "false", text: o[1] });
      b.addEventListener("click", function () { g.querySelectorAll(".mc-chip").forEach(function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); }); onPick(o[2]); });
      g.appendChild(b);
    });
    return g;
  }

  // ---- photos: shrink on the device to a JPG under ~500 KB --------------------------------------
  function shrink(file) {
    return new Promise(function (ok, bad) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var tries = [[1600, 0.8], [1280, 0.72], [1024, 0.62], [800, 0.55]];
        for (var i = 0; i < tries.length; i++) {
          var sc = Math.min(1, tries[i][0] / Math.max(img.naturalWidth, img.naturalHeight));
          var c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.naturalWidth * sc)); c.height = Math.max(1, Math.round(img.naturalHeight * sc));
          var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
          var d = c.toDataURL("image/jpeg", tries[i][1]);
          if (d.length * 0.75 < 480 * 1024 || i === tries.length - 1) { URL.revokeObjectURL(url); return ok(d); }
        }
      };
      img.onerror = function () { URL.revokeObjectURL(url); bad(new Error("That file isn't a picture we can read.")); };
      img.src = url;
    });
  }

  var data = null;
  function render(d, again) {
    data = d;
    var a = d.answer || {};
    var form = $("[data-mm-root]");
    form.textContent = "";
    form.className = "mm-form";
    var first = d.contact ? "Hi " + d.contact + ". " : "";
    form.appendChild(h("div", { cls: "mc-head" }, h("div", null,
      h("span", { cls: "v2-kick", text: "Monthly check-in · " + ymLabel(d.month) }),
      h("h1", null, d.business, h("span", { cls: "mc-hl", text: "." })),
      h("p", { text: first + "A few quick questions so your card and Google profile stay up to date. About 3 minutes." }))));
    if (d.answer) form.appendChild(h("p", { cls: "mm-had", text: "You sent this on " + new Date(d.answer.at).toLocaleDateString("en-ZA", { day: "numeric", month: "long" }) + ". Change anything and send it again." }));

    // 1 · Approve what we plan
    var picks = {};
    (a.approvals || []).forEach(function (x) { picks[x.id] = { ok: x.ok, note: x.note || "" }; });
    if (d.items.length) {
      var ap = card("Please approve", "What we plan to do for you in " + ymLabel(d.month).split(" ")[0] + ".", { "data-mm-approve": "" });
      d.items.forEach(function (it) {
        var p = picks[it.id] || (picks[it.id] = { ok: null, note: "" });
        var note = h("textarea", { cls: "mc-note", rows: "2", maxlength: "500", placeholder: "What should we change?", "aria-label": "What to change: " + it.text.slice(0, 60) });
        note.value = p.note; note.hidden = p.ok !== false;
        note.addEventListener("input", function () { p.note = note.value; });
        ap.appendChild(h("div", { cls: "mm-item", "data-mm-item": it.id },
          h("span", { cls: "mm-kind", text: it.kind }), h("p", { cls: "mm-text", text: it.text }),
          yesNo("Yes, go ahead", "Change something", p.ok, function (v) { p.ok = v; note.hidden = v; if (!v) note.focus(); }, it.text.slice(0, 80)), note));
      });
      form.appendChild(ap);
    }

    // 2 · Results
    var rep = a.report ? { ok: a.report.ok, note: a.report.note || "" } : { ok: null, note: "" };
    var rc = card("Your results", "Do the numbers on your results page look right to you?", { "data-mm-report": "" });
    var rnote = h("textarea", { cls: "mc-note", rows: "2", maxlength: "500", placeholder: "What looks wrong?", "aria-label": "What looks wrong" });
    rnote.value = rep.note; rnote.hidden = rep.ok !== false;
    rnote.addEventListener("input", function () { rep.note = rnote.value; });
    rc.appendChild(yesNo("Yes, looks right", "Something's wrong", rep.ok, function (v) { rep.ok = v; rnote.hidden = v; if (!v) rnote.focus(); }, "Do the numbers look right?"));
    rc.appendChild(rnote);
    form.appendChild(rc);

    // 3 · Coming up
    var up = card("What's coming up", "Leave blank if nothing changes.");
    up.appendChild(area("specials", "Specials, events or new menu items", "We'll turn the good ones into messages to your members and Google posts.", a.specials, 3, 1000));
    up.appendChild(area("hours", "Changes to your opening hours", "Including public holidays and festive season hours.", a.hours, 2, 600));
    up.appendChild(area("prices", "Price changes", null, a.prices, 2, 600));
    form.appendChild(up);

    // 4 · Team
    var tm = card("Your team", "So the right people can scan cards at the till.");
    tm.appendChild(area("staffIn", "New staff who need to scan cards", "Their name and email address.", a.staffIn, 2, 600));
    tm.appendChild(area("staffOut", "Staff who left", "We'll remove their access.", a.staffOut, 2, 400));
    form.appendChild(tm);

    // 5 · Photos
    var pics = [];
    var pc = card("New photos", "Food, drinks, your shop or your team. We use them on Google and your card. Up to 4 at a time.", { "data-mm-photos": "" });
    if (a.photos) pc.appendChild(h("p", { cls: "mc-sub", text: a.photos + (a.photos === 1 ? " photo" : " photos") + " already sent this month." }));
    var row = h("div", { cls: "mm-pics" });
    var file = h("input", { type: "file", accept: "image/*", multiple: true, hidden: true, "aria-label": "Add photos" });
    var addB = h("button", { type: "button", cls: "mm-add", text: "+ Add photos" });
    var perr = h("p", { cls: "mm-err", "aria-live": "polite" });
    addB.addEventListener("click", function () { file.click(); });
    function drawPics() {
      row.textContent = "";
      pics.forEach(function (src, i) {
        var x = h("button", { type: "button", "aria-label": "Remove photo " + (i + 1), text: "✕" });
        x.addEventListener("click", function () { pics.splice(i, 1); drawPics(); });
        row.appendChild(h("div", { cls: "mm-pic" }, h("img", { src: src, alt: "Photo " + (i + 1) }), x));
      });
      if (pics.length < 4) row.appendChild(addB);
    }
    file.addEventListener("change", function () {
      var fs = Array.prototype.slice.call(file.files || []).slice(0, 4 - pics.length);
      file.value = ""; perr.textContent = fs.length ? "Getting your photos ready…" : "";
      Promise.all(fs.map(shrink)).then(function (out) { pics = pics.concat(out).slice(0, 4); perr.textContent = ""; drawPics(); })
        .catch(function (e) { perr.textContent = e.message; });
    });
    drawPics();
    pc.appendChild(row); pc.appendChild(file); pc.appendChild(perr);
    form.appendChild(pc);

    // 6 · Customers
    var cu = card("What customers say", null);
    cu.appendChild(area("feedback", "What are customers saying about the card?", "Which rewards get claimed, what they like, any complaints.", a.feedback, 3, 1000));
    cu.appendChild(area("other", "Anything else we should know?", null, a.other, 2, 1000));
    form.appendChild(cu);

    // Send
    var sc = h("section", { cls: "glass mc-card" });
    var nameId = "mm-name";
    var name = h("input", { id: nameId, cls: "mm-in", maxlength: "80", autocomplete: "name", value: a.name || d.contact || "" });
    var hp = h("input", { cls: "mm-hp", name: "website", tabindex: "-1", autocomplete: "off", "aria-hidden": "true" });
    var err = h("p", { cls: "mm-err", "aria-live": "polite" });
    var send = h("button", { type: "submit", cls: "cta mc-send", text: d.answer ? "Send my changes" : "Send my answers" });
    sc.appendChild(h("div", { cls: "mm-q" }, h("label", { for: nameId, text: "Your name" }), name));
    sc.appendChild(hp);
    sc.appendChild(h("div", { cls: "mm-send" }, send, err));
    form.appendChild(sc);

    form.onsubmit = function (ev) {
      ev.preventDefault();
      err.textContent = "";
      var missing = d.items.filter(function (it) { return picks[it.id].ok == null; });
      if (missing.length) { err.textContent = "Please say yes or change something for each plan item."; var el = form.querySelector('[data-mm-item="' + missing[0].id + '"]'); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
      var noNote = d.items.filter(function (it) { return picks[it.id].ok === false && picks[it.id].note.trim().length < 2; });
      if (noNote.length) { err.textContent = "Tell us what to change where you said Change something."; return; }
      if (rep.ok === false && rep.note.trim().length < 2) { err.textContent = "Tell us what looks wrong on your results."; return; }
      var body = { month: d.month, name: name.value, website: hp.value, approvals: d.items.map(function (it) { return { id: it.id, ok: picks[it.id].ok, note: picks[it.id].note }; }),
        report: rep.ok == null ? null : rep, photos: pics };
      form.querySelectorAll("[data-mm-f]").forEach(function (t) { body[t.getAttribute("data-mm-f")] = t.value; });
      send.disabled = true; send.textContent = "Sending…";
      fetch(API + "/" + encodeURIComponent(deal) + "/" + key + "/checkin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), referrerPolicy: "no-referrer" })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || "Couldn't send that. Please WhatsApp us."); return j; }); })
        .then(function () { show("done"); window.scrollTo(0, 0); })
        .catch(function (e) { err.textContent = e.message; send.disabled = false; send.textContent = d.answer ? "Send my changes" : "Send my answers"; });
    };
    if (again) window.scrollTo(0, 0);
  }

  function show(state) {
    ["loading", "error", "done"].forEach(function (s) { $("[data-mm-state=" + s + "]").hidden = state !== s; });
    $("[data-mm-root]").hidden = state !== "ok";
  }
  function load(again) {
    if (!deal || !/^[0-9a-f]{32}$/.test(key)) { show("error"); return; }
    show("loading");
    fetch(API + "/" + encodeURIComponent(deal) + "/" + key + "/checkin", { cache: "no-store", referrerPolicy: "no-referrer" })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || "Couldn't open the form right now. Try again in a minute."); return j; }); })
      .then(function (d) { document.title = d.business + " · monthly check-in | Digital Rewards"; render(d, again); show("ok"); })
      .catch(function (e) { $("[data-mm-error]").textContent = e.message; show("error"); });
  }
  $("[data-mm-again]").addEventListener("click", function () { load(true); });
  window.addEventListener("hashchange", function () { hash = new URLSearchParams(String(location.hash || "").replace(/^#/, "")); deal = hash.get("d") || ""; key = hash.get("k") || ""; load(false); });
  load(false);
})();
