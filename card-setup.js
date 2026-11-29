// Client card setup form (29 Nov 2026). Steps, live card preview, logo → PNG, colours from the logo,
// and one JSON post to the proxy (C.cardBriefEndpoint). A link like card-setup?d=<deal id>&b=<business>
// ties the answers to the deal in the Sentiv Hub.
(function () {
  "use strict";
  var C = window.DR_CONFIG || {};
  var form = document.querySelector("[data-cs-form]");
  if (!form) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var qs = new URLSearchParams(location.search);
  var dealId = (qs.get("d") || "").replace(/[^A-Za-z0-9_\-]/g, "").slice(0, 60);
  if (qs.get("b")) form.business.value = qs.get("b").slice(0, 80);
  if (qs.get("n")) form.contact.value = qs.get("n").slice(0, 80);
  if (C.whatsapp) $$("[data-wa-link]").forEach(function (a) { a.href = "https://wa.me/" + C.whatsapp; });

  var STEPS = 6, step = 1;

  // ---- staff rows (v363): name + email per person who will scan ----
  var rowsBox = $("[data-staff-rows]");
  function staffRows() { return $$(".cs-srow", rowsBox); }
  function staffFix() {
    var r = staffRows();
    r.forEach(function (x) { x.querySelector("button").classList.toggle("off", r.length === 1); });
    $("[data-staff-add]").hidden = r.length >= 20;
  }
  function addStaff(focus) {
    var n = staffRows().length + 1, d = document.createElement("div");
    d.className = "cs-srow";
    d.innerHTML = '<input type="text" data-s="name" autocomplete="off" maxlength="80" placeholder="Name" aria-label="Person ' + n + ' name">' +
      '<input type="email" data-s="email" autocomplete="off" maxlength="120" placeholder="Email" aria-label="Person ' + n + ' email">' +
      '<button type="button" aria-label="Take this person off">&times;</button>';
    d.querySelector("button").addEventListener("click", function () { if (staffRows().length > 1) { rowsBox.removeChild(d); staffFix(); } });
    rowsBox.appendChild(d); staffFix();
    if (focus) d.querySelector("input").focus();
  }
  $("[data-staff-add]").addEventListener("click", function () { addStaff(true); });
  addStaff(false);
  function staffList() {
    return staffRows().map(function (r) { return { name: r.querySelector('[data-s="name"]').value.trim(), email: r.querySelector('[data-s="email"]').value.trim() }; })
      .filter(function (x) { return x.name || x.email; });
  }
  var img = { logo: "", cover: "" };
  var errBox = $("[data-cs-error]");
  function err(t) { errBox.textContent = t || ""; errBox.hidden = !t; }
  function val(n) { var el = form.elements[n]; if (!el) return ""; if (el.length !== undefined && !el.tagName) { for (var i = 0; i < el.length; i++) if (el[i].checked) return el[i].value; return ""; } return String(el.value || "").trim(); }
  function vals(n) { return $$('[name="' + n + '"]:checked', form).map(function (x) { return x.value; }); }

  // ---- steps ----
  function show(n) {
    step = n;
    $$(".cs-step", form).forEach(function (f) { f.hidden = +f.getAttribute("data-step") !== n; });
    $$(".cs-steps li").forEach(function (li) { var d = +li.getAttribute("data-dot"); li.classList.toggle("on", d === n); li.classList.toggle("ok", d < n); });
    $("[data-back]").hidden = n === 1;
    $("[data-next]").hidden = n === STEPS;
    $("[data-send]").hidden = n !== STEPS;
    err("");
    var top = form.getBoundingClientRect().top + window.scrollY - 20;
    if (window.scrollY > top) window.scrollTo({ top: top, behavior: "smooth" });
  }
  function check(n) {
    if (n === 1) {
      if (val("business").length < 2) return ["business", "Please enter your business name."];
      if (val("contact").length < 2) return ["contact", "Please enter your name."];
      if (!/^[+0-9 ()-]{9,16}$/.test(val("whatsapp")) || val("whatsapp").replace(/\D/g, "").length < 9) return ["whatsapp", "Please enter your WhatsApp number, e.g. 082 123 4567."];
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val("email"))) return ["email", "Please enter a valid email address."];
      if (!val("type")) return ["type", "Please choose your type of business."];
      var sl = staffList();
      for (var i = 0; i < sl.length; i++) {
        if (sl[i].name.length < 2) return ["", "Please add a name for each person who will scan, or clear the empty row."];
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(sl[i].email)) return ["", "Please enter a valid email for " + sl[i].name + ". It's how they log in."];
      }
    }
    if (n === 2 && !img.logo) return ["", "Please add your logo. A photo of it is fine if you don't have the file."];
    if (n === 3) {
      var t = val("cardType");
      if (t === "stamp") {
        if (!val("reward")) return ["reward", "Please say what the reward is, e.g. Free coffee."];
        if (!(+val("rewardAt") >= 2)) return ["rewardAt", "Please say after how many stamps."];
        if (val("earnOn") === "spend" && !(+val("earnSpend") > 0)) return ["earnSpend", "Please say how many rand earns 1 stamp."];
      }
      if (t === "points" && (!val("pointsReward") || !(+val("pointsAt") > 0))) return ["pointsReward", "Please fill in the reward and how many points it takes."];
      if (t === "cashback" && !(+val("cashbackPct") > 0)) return ["cashbackPct", "Please enter the cashback %."];
      if (t === "discount" && !(+val("discountPct") > 0)) return ["discountPct", "Please enter the discount %."];
      if (t === "membership" && !val("memberPerks")) return ["memberPerks", "Please say what members get."];
    }
    if (n === 6 && !form.consent.checked) return ["consent", "Please tick the box to agree."];
    return null;
  }
  function stop(bad) {
    err(bad[1]);
    var el = bad[0] && form.elements[bad[0]];
    if (el) { el = el.tagName ? el : el[0]; if (el && el.focus) el.focus(); }
  }
  $("[data-next]").addEventListener("click", function () { var bad = check(step); if (bad) return stop(bad); show(step + 1); });
  $("[data-back]").addEventListener("click", function () { show(step - 1); });

  // ---- show/hide parts ----
  function sync() {
    var t = val("cardType");
    $$("[data-for]", form).forEach(function (d) { d.hidden = d.getAttribute("data-for") !== t; });
    $$("[data-for-earn]", form).forEach(function (d) { d.hidden = d.getAttribute("data-for-earn") !== val("earnOn"); });
    ["welcome", "birthday", "referral"].forEach(function (k) { var o = $('[data-other="' + k + '"]', form); if (o) o.hidden = val(k) !== "other"; });
    // a birthday gift needs the birthday
    var bd = $("[data-bday]", form); if (bd && val("birthday") !== "none") bd.checked = true;
    paint();
  }
  form.addEventListener("change", sync);
  form.addEventListener("input", function (e) { if (e.target.matches("[data-live]")) paint(); });

  // ---- live preview ----
  var pass = $("[data-pass]");
  function qr() { var r = 7, c = "", n = 25; var rnd = function () { r = (r * 16807) % 2147483647; return r / 2147483647; };
    var fin = function (x, y) { return '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="#140E33"/><rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#fff"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="#140E33"/>'; };
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var f = (x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16); if (!f && rnd() > .52) c += '<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02" fill="#140E33"/>'; }
    return c + fin(0, 0) + fin(18, 0) + fin(0, 18); }
  $('[data-pv="qr"]').innerHTML = qr();
  function paint() {
    var bg = form.colorBg.value, fg = form.colorText.value, t = val("cardType");
    pass.style.setProperty("--bg", bg); pass.style.setProperty("--fg", fg);
    $('[data-hex="bg"]').textContent = bg.toUpperCase(); $('[data-hex="fg"]').textContent = fg.toUpperCase();
    $('[data-pv="name"]').textContent = val("business") || "Your business";
    var st = $('[data-pv="stamps"]'), big = $('[data-pv="big"]');
    var reward = "Free coffee", cnt = "", lab = "STAMPS";
    if (t === "stamp" || t === "unsure") {
      var at = Math.max(2, Math.min(30, +val("rewardAt") || 10)), have = Math.max(1, Math.round(at * 0.6));
      var h = ""; for (var i = 0; i < at; i++) h += '<i class="' + (i < have ? "f" : "") + '"></i>';
      st.innerHTML = h; st.style.gridTemplateColumns = "repeat(" + (at > 12 ? 6 : 5) + ",1fr)";
      st.hidden = false; big.hidden = true;
      reward = (t === "stamp" && val("reward")) || "Free coffee"; cnt = have + "/" + at;
    } else {
      st.hidden = true; big.hidden = false;
      if (t === "points") { big.innerHTML = "1,250 pts<small>Points balance</small>"; reward = val("pointsReward") || "Your reward"; lab = "REWARD AT"; cnt = (val("pointsAt") || "…") + " pts"; }
      if (t === "cashback") { big.innerHTML = "R86.50<small>Cashback to spend</small>"; reward = (val("cashbackPct") || "…") + "% back"; lab = "LEVEL"; cnt = "Member"; }
      if (t === "discount") { big.innerHTML = (val("discountPct") || "…") + "% off<small>Every visit</small>"; reward = val("discountOn") || "Member discount"; lab = "LEVEL"; cnt = "Member"; }
      if (t === "membership") { big.innerHTML = (val("memberName") || "Members Club") + "<small>Active</small>"; reward = (val("memberPerks") || "Member perks").split(/[,\n]/)[0]; lab = "VALID TO"; cnt = "31/12"; }
    }
    $('[data-pv="reward"]').textContent = reward.slice(0, 40);
    $('[data-pv="cnt"]').textContent = cnt; $('[data-pv="cntlab"]').textContent = lab;
    var lg = $('[data-pv="logo"]');
    if (img.logo) { lg.innerHTML = '<img alt="" src="' + img.logo + '">'; lg.classList.add("has"); }
    var cv = $('[data-pv="cover"]');
    if (img.cover) { cv.style.backgroundImage = "url(" + img.cover + ")"; cv.hidden = false; } else cv.hidden = true;
  }

  // ---- images ----
  function load(file) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { ok(im); }; im.onerror = function () { no(new Error("bad")); }; im.src = u;
    });
  }
  function draw(im, max, type, q) {
    var w = im.naturalWidth || im.width || 600, h = im.naturalHeight || im.height || 600;
    var s = Math.min(1, max / Math.max(w, h)); w = Math.max(1, Math.round(w * s)); h = Math.max(1, Math.round(h * s));
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var x = c.getContext("2d"); x.drawImage(im, 0, 0, w, h);
    return { url: c.toDataURL(type, q), ctx: x, w: w, h: h };
  }
  function hex(r, g, b) { return "#" + [r, g, b].map(function (v) { return ("0" + v.toString(16)).slice(-2); }).join("").toUpperCase(); }
  function palette(im) {
    var d = draw(im, 64, "image/png"), px = d.ctx.getImageData(0, 0, d.w, d.h).data, b = {};
    for (var i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 160) continue;
      var r = px[i], g = px[i + 1], bl = px[i + 2], mx = Math.max(r, g, bl), mn = Math.min(r, g, bl);
      var k = (r >> 5) + "," + (g >> 5) + "," + (bl >> 5);
      var e = b[k] || (b[k] = { n: 0, r: 0, g: 0, b: 0, sat: 0 });
      e.n++; e.r += r; e.g += g; e.b += bl; e.sat += mx - mn;
    }
    return Object.keys(b).map(function (k) { var e = b[k]; return { c: hex(Math.round(e.r / e.n), Math.round(e.g / e.n), Math.round(e.b / e.n)), n: e.n, s: e.sat / e.n }; })
      .sort(function (a, z) { return (z.n * (1 + z.s / 64)) - (a.n * (1 + a.s / 64)); }).slice(0, 6).map(function (x) { return x.c; });
  }
  function lum(h) { var n = parseInt(h.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
  function pickBg(c) { form.colorBg.value = c.toLowerCase(); form.colorText.value = lum(c) > 0.62 ? "#15122b" : "#ffffff"; paint(); }
  function swatches(list) {
    var row = $("[data-swatch-row]"); row.innerHTML = "";
    list.forEach(function (c) { var bt = document.createElement("button"); bt.type = "button"; bt.style.background = c; bt.title = c; bt.setAttribute("aria-label", "Use " + c + " as the card colour"); bt.addEventListener("click", function () { pickBg(c); }); row.appendChild(bt); });
    $("[data-swatches]").hidden = !list.length;
    var strong = list.filter(function (c) { var l = lum(c); return l > 0.08 && l < 0.92; })[0];
    if (strong && form.colorBg.value.toUpperCase() === "#5B49E0") pickBg(strong);
  }
  $$("[data-file]").forEach(function (inp) {
    inp.addEventListener("change", function () {
      var f = inp.files && inp.files[0], kind = inp.getAttribute("data-file");
      if (!f) return;
      if (f.size > 15 * 1024 * 1024) { err("That picture is too big. Please use one under 15 MB."); return; }
      err("");
      load(f).then(function (im) {
        var out;
        if (kind === "logo") {
          out = draw(im, 600, "image/png");
          if (out.url.length > 900000) out = draw(im, 380, "image/png");
          img.logo = out.url; swatches(palette(im));
        } else {
          out = draw(im, 1200, "image/jpeg", 0.82);
          if (out.url.length > 600000) out = draw(im, 900, "image/jpeg", 0.75);
          img.cover = out.url;
        }
        var pv = $('[data-prev="' + kind + '"]'); pv.src = out.url; pv.hidden = false;
        $('[data-drop="' + kind + '"] [data-drop-txt] b').textContent = kind === "logo" ? "Logo added. Tap to change" : "Photo added. Tap to change";
        paint();
      }).catch(function () { err("We couldn't open that picture. Please try a PNG or JPG."); });
    });
  });

  // ---- send ----
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    for (var n = 1; n <= STEPS; n++) { var bad = check(n); if (bad) { show(n); return stop(bad); } }
    var body = {
      d: dealId, page: location.pathname, website: val("website"),
      business: val("business"), contact: val("contact"), whatsapp: val("whatsapp"), email: val("email"), type: val("type"),
      branches: val("branches"), staff: Math.max(1, staffList().length), staffList: staffList(),
      logo: img.logo, cover: img.cover, colorBg: form.colorBg.value, colorText: form.colorText.value,
      cardType: val("cardType"), earnOn: val("earnOn"), earnSpend: val("earnSpend"), minSpend: val("minSpend"), reward: val("reward"), rewardAt: val("rewardAt"),
      pointsPer10: val("pointsPer10"), pointsAt: val("pointsAt"), pointsReward: val("pointsReward"),
      cashbackPct: val("cashbackPct"), cashbackMin: val("cashbackMin"), discountPct: val("discountPct"), discountOn: val("discountOn"),
      memberPrice: val("memberPrice"), memberName: val("memberName"), memberPerks: val("memberPerks"),
      welcome: val("welcome"), welcomeText: val("welcomeText"), birthday: val("birthday"), birthdayText: val("birthdayText"),
      referral: val("referral"), referralText: val("referralText"), expiry: val("expiry"), askFor: vals("askFor"),
      shopPhone: val("shopPhone"), site: val("site"), address: val("address"), hours: val("hours"), instagram: val("instagram"), facebook: val("facebook"),
      google: val("google"), terms: val("terms"),
      goals: vals("goals"), quietDays: vals("quietDays"), avgSpend: val("avgSpend"), perDay: val("perDay"), push: val("push"), notes: val("notes"),
      consent: form.consent.checked,
    };
    var btn = $("[data-send]"); btn.disabled = true; btn.textContent = "Sending…"; err("");
    if (!C.cardBriefEndpoint) { err("The form isn't switched on yet. Please WhatsApp us."); btn.disabled = false; btn.textContent = "Send to Digital Rewards"; return; }
    fetch(C.cardBriefEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (!x.ok) throw new Error((x.j && x.j.error) || "Could not send. Please WhatsApp us.");
        form.hidden = true; $("[data-cs-done]").hidden = false;
        window.scrollTo({ top: 0, behavior: "smooth" });
        if (window.gtag) window.gtag("event", "card_setup_sent", { card_type: body.cardType });
      })
      .catch(function (ex) { err(ex.message || "Could not send. Please WhatsApp us."); btn.disabled = false; btn.textContent = "Send to Digital Rewards"; });
  });

  sync(); show(1);
})();
