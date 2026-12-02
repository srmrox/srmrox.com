// Where is the visitor? A rough guess from their IP address (get.geojs.io: free, no key, no cookies),
// with the browser's time zone as the fallback. Used for the wall clock and the view out of the window.
// The guess is kept for the browser session only.

const API = "https://get.geojs.io/v1/ip/geo.json";
const KEY = "place";

// Time zone -> country, for the fallback when the IP lookup fails.
const TZ_CC = {
  "Asia/Karachi": "PK", "Asia/Kolkata": "IN", "Asia/Calcutta": "IN", "Asia/Dhaka": "BD", "Asia/Dubai": "AE",
  "Asia/Riyadh": "SA", "Asia/Qatar": "QA", "Europe/Istanbul": "TR", "Africa/Cairo": "EG", "Europe/London": "GB",
  "Europe/Dublin": "IE", "Europe/Paris": "FR", "Europe/Berlin": "DE", "Europe/Amsterdam": "NL", "Europe/Rome": "IT",
  "Europe/Madrid": "ES", "Europe/Lisbon": "PT", "Europe/Oslo": "NO", "Europe/Stockholm": "SE",
  "Europe/Copenhagen": "DK", "Europe/Zurich": "CH", "Europe/Athens": "GR", "Europe/Moscow": "RU",
  "America/New_York": "US", "America/Chicago": "US", "America/Denver": "US", "America/Los_Angeles": "US",
  "America/Phoenix": "US", "America/Toronto": "CA", "America/Vancouver": "CA", "America/Mexico_City": "MX",
  "America/Sao_Paulo": "BR", "America/Argentina/Buenos_Aires": "AR", "Asia/Tokyo": "JP", "Asia/Shanghai": "CN",
  "Asia/Seoul": "KR", "Asia/Singapore": "SG", "Asia/Kuala_Lumpur": "MY", "Asia/Jakarta": "ID",
  "Asia/Bangkok": "TH", "Australia/Sydney": "AU", "Australia/Melbourne": "AU", "Pacific/Auckland": "NZ",
  "Africa/Johannesburg": "ZA",
};

export function validZone(tz) {
  try { new Intl.DateTimeFormat("en", { timeZone: tz }); return !!tz; } catch (e) { return false; }
}

function fromBrowser() {
  let tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  const city = tz.split("/").pop().replace(/_/g, " ");
  return { city, cc: TZ_CC[tz] || "", tz, source: "browser" };
}

export async function guessPlace(timeoutMs = 2500) {
  try { const c = JSON.parse(sessionStorage.getItem(KEY) || "null"); if (c && c.cc) return c; } catch (e) {}
  const fallback = fromBrowser();
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
    const r = await fetch(API, { signal: ctl.signal, credentials: "omit", referrerPolicy: "no-referrer" });
    clearTimeout(t);
    const j = await r.json();
    const place = {
      city: j.city || "", cc: (j.country_code || "").toUpperCase(),
      tz: validZone(j.timezone) ? j.timezone : fallback.tz, source: "ip",
    };
    if (!place.cc) return fallback;
    try { sessionStorage.setItem(KEY, JSON.stringify(place)); } catch (e) {}
    return place;
  } catch (e) {
    return fallback;
  }
}

// Hours, minutes and seconds now in a time zone (local browser time if the zone is unknown).
export function timeIn(tz) {
  const d = new Date();
  if (!validZone(tz)) return { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() };
  const p = {};
  new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" })
    .formatToParts(d).forEach((x) => (p[x.type] = +x.value));
  return { h: p.hour, m: p.minute, s: p.second };
}
