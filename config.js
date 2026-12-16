// Digital Rewards website settings. Fill these in before going live.
// Anything left empty is simply hidden on the site (no broken buttons).
window.DR_CONFIG = {
  // WhatsApp number in international format, digits only, e.g. "27821234567"
  whatsapp: "27732532235",
  // Phone number as people should see it, e.g. "082 123 4567"
  phone: "073 253 2235",
  email: "",
  hours: "",
  // Where the lead form posts (JSON, POST). Leave empty to send the lead by WhatsApp instead.
  leadEndpoint: "https://sentiv-proxy-production.up.railway.app/api/rewards/web-lead",
  // Where the Area Partner application form posts (kept apart from sales leads).
  partnerEndpoint: "https://sentiv-proxy-production.up.railway.app/api/rewards/partner-apply",
  // Where the Refer a business page gets a personal share code.
  referrerEndpoint: "https://sentiv-proxy-production.up.railway.app/api/rewards/referrer",
  // Where the client card setup form (card-setup.html) posts its answers, logo and photo.
  cardBriefEndpoint: "https://sentiv-proxy-production.up.railway.app/api/rewards/card-brief",
  // Where a client's private live dashboard (my-card.html) reads its numbers.
  clientDashEndpoint: "https://sentiv-proxy-production.up.railway.app/api/rewards/dash",
  // Where the calculators save the numbers visitors try (no personal details).
  calcEndpoint: "https://sentiv-proxy-production.up.railway.app/api/rewards/calc",
  // Google Analytics 4 measurement ID, e.g. "G-XXXXXXXXXX"
  ga4: "G-V5GFM1ZWYL",
  // Meta Pixel ID, e.g. "123456789012345"
  metaPixel: "",
  // About page founder photo, e.g. "brand/founder.jpg" (portrait, about 4:5). Empty shows a "K" monogram.
  founderPhoto: "brand/founder.jpg"
};
