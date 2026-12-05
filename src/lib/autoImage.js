// Title ke mutabiq Wikipedia se dish ki photo dhoondta hai.
// Wikipedia ki REST API browser se seedha call hoti hai (CORS allowed hai, koi API key nahi chahiye).
const WIKI_SUMMARY = "https://en.wikipedia.org/api/rest_v1/page/summary/";

// Title ko clean karta hai: "(fork)" ya "(copy)" hata deta hai
function cleanTitle(title) {
  return String(title ?? "")
    .replace(/\s*\((fork|copy)\)\s*$/i, "")
    .trim();
}

// Ek term ke liye Wikipedia summary se thumbnail nikalta hai
async function fetchThumbnail(term) {
  const slug = encodeURIComponent(term.trim().replace(/\s+/g, "_"));
  try {
    const res = await fetch(WIKI_SUMMARY + slug);
    if (!res.ok) return null;
    const data = await res.json();
    // Disambiguation pages (jaise "Pulao (disambiguation)") par photo galat ho sakti hai
    if (data.type === "disambiguation") return null;
    const src = data.thumbnail?.source ?? data.originalimage?.source;
    if (!src || /\.svg(\?|$)/i.test(src)) return null;
    // Chhoti thumbnail ko 800px tak bada karke maangte hain
    return src.replace(/\/\d+px-/, "/800px-");
  } catch {
    return null;
  }
}

// Poora title pehle, phir bina pehle lafz ke, phir bina aakhri lafz ke try karta hai.
// Jaise "Chicken Karahi" -> "Chicken Karahi", "Karahi"
export async function findDishImage(title) {
  const clean = cleanTitle(title);
  if (!clean) return null;

  const words = clean.split(/\s+/);
  const candidates = [clean];
  if (words.length > 1) {
    candidates.push(words.slice(1).join(" "));
    candidates.push(words.slice(0, -1).join(" "));
  }

  for (const term of [...new Set(candidates)]) {
    const url = await fetchThumbnail(term);
    if (url) return url;
  }
  return null;
}
