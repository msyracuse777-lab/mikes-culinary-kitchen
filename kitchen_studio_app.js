/* ============================================================================
   MIKE'S CULINARY KITCHEN — v2.5 (CARBON & SOLAR AMBER STANDALONE ES MODULE)
   Phase A + B + D: Live Firestore onSnapshot Sync • UTC endsAt Timers • PWA
   7-Day Weekly Meal-Prep Board • T-48h / T-24h / Day-Of Shift-Aware Scheduler
   ============================================================================ */

const DEFAULT_MODEL = "gemini-3-flash-preview";
const FALLBACK_MODEL = "gemini-2.5-flash";
const DEFAULT_COLLECTION = "mikes_culinary_kitchen";
const LS_PREFIX = "mikes_culinary_kitchen_v3_";

const DEFAULT_HOUSE_PROFILE =
  "Dual-oven home kitchen (Oven 1 + Oven 2 + 4 burners). Favor high-protein density, lean cuts, bone broth over heavy cream, kosher salt, fresh herbs, clean acid balance, and restaurant-grade technique. Always provide dual US measurements and exact gram weights.";

const STATIC_MODEL_OPTIONS = [
  { id: "gemini-3-flash-preview", label: "gemini-3-flash-preview (Gemini 3 Flash — Fast & Vision)" },
  { id: "gemini-3-pro-preview", label: "gemini-3-pro-preview (Gemini 3 Pro — Deep Reasoning)" },
  { id: "gemini-2.5-flash", label: "gemini-2.5-flash (Stable Fallback — Fast & Vision)" },
  { id: "gemini-2.5-pro", label: "gemini-2.5-pro (Stable Deep Culinary Reasoning)" }
];

const INVALID_MODEL_RE = /^(gemini-1\.|gemini-2\.0|gemini-4-hydrogen|gemini-3\.8-flash)/i;

const MEAL_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MEAL_SLOTS = ["Breakfast", "Lunch", "Dinner", "Snack / Prep"];
const PREP_PHASES = [
  { key: "t48", short: "T-48h", label: "T-48h (2 Days Out)" },
  { key: "t24", short: "T-24h", label: "T-24h (1 Day Out)" },
  { key: "day0", short: "Day-Of", label: "Day-Of Execution" }
];

const DEFAULT_BLOCKED_SHIFTS = [
  { id: "sh_t48_default", phase: "T-48h", start: "10:00", end: "22:00", label: "Work Shift" },
  { id: "sh_t24_default", phase: "T-24h", start: "10:00", end: "22:00", label: "Work Shift" }
];

const STARTER_RECIPES = [
  {
    id: "rcp_starter_chicken_piccata",
    title: "High-Protein Lemon Caper Chicken Piccata",
    category: "High-Protein",
    tags: ["Italian", "Weeknight", "High-Protein"],
    servings: 4,
    prepMins: 15,
    cookMins: 20,
    ovenTempF: 0,
    equipment: ["12-inch stainless skillet", "Meat mallet", "Tongs"],
    macros: { calories: 410, protein: 52, carbs: 14, fat: 15 },
    ingredients: [
      { name: "Chicken breast cutlets, pounded thin", qty: 2, unit: "lb", grams: 907, aisle: "Meat & Seafood" },
      { name: "All-purpose flour (light dredge)", qty: 0.25, unit: "cup", grams: 30, aisle: "Pantry & Dry Goods" },
      { name: "Extra-virgin olive oil", qty: 2, unit: "tbsp", grams: 28, aisle: "Spices & Oils" },
      { name: "Unsalted butter, cold & cubed", qty: 2, unit: "tbsp", grams: 28, aisle: "Dairy & Eggs" },
      { name: "Shallots, finely minced", qty: 2, unit: "whole", grams: 60, aisle: "Produce" },
      { name: "Garlic cloves, minced", qty: 3, unit: "cloves", grams: 9, aisle: "Produce" },
      { name: "Dry white wine (Pinot Grigio or Sauvignon Blanc)", qty: 0.5, unit: "cup", grams: 120, aisle: "Pantry & Dry Goods" },
      { name: "Low-sodium chicken bone broth", qty: 0.75, unit: "cup", grams: 180, aisle: "Pantry & Dry Goods" },
      { name: "Fresh lemon juice", qty: 3, unit: "tbsp", grams: 45, aisle: "Produce" },
      { name: "Capers, drained", qty: 2, unit: "tbsp", grams: 20, aisle: "Pantry & Dry Goods" },
      { name: "Fresh flat-leaf parsley, chopped", qty: 3, unit: "tbsp", grams: 12, aisle: "Produce" }
    ],
    steps: [
      { text: "Pat chicken cutlets dry, season generously with kosher salt and cracked black pepper, and dust lightly with flour, shaking off excess.", mins: 4, station: "Prep" },
      { text: "Heat olive oil in a 12-inch skillet over medium-high heat until shimmering. Sear cutlets in two batches until golden brown, 3 minutes per side. Transfer to a warm plate.", mins: 12, station: "Front Right" },
      { text: "Lower heat to medium. Sauté shallots for 1 minute until translucent, then add garlic for 30 seconds until fragrant.", mins: 2, station: "Front Right" },
      { text: "Deglaze with white wine, scraping up browned fond, and reduce by half (about 2 minutes). Pour in chicken bone broth, lemon juice, and capers; simmer 3 minutes until glossy.", mins: 5, station: "Front Right" },
      { text: "Kill the heat, swirl in cold butter until emulsified, return chicken and resting juices to the pan, and finish with chopped parsley.", mins: 2, station: "Front Right" }
    ],
    notes: "Bone broth increases protein density and sauce sheen without heavy cream.",
    updatedAt: Date.now()
  },
  {
    id: "rcp_starter_sweet_potatoes",
    title: "Roasted Sweet Potatoes with Goat Cheese, Honey & Balsamic",
    category: "Holiday",
    tags: ["Holiday", "Sides", "Gluten-Free"],
    servings: 6,
    prepMins: 15,
    cookMins: 30,
    ovenTempF: 400,
    equipment: ["Rimmed sheet pan", "Parchment paper", "Mandoline or chef knife"],
    macros: { calories: 285, protein: 7, carbs: 42, fat: 10 },
    ingredients: [
      { name: "Sweet potatoes, sliced 1/4-inch rounds", qty: 3, unit: "lb", grams: 1360, aisle: "Produce" },
      { name: "Extra-virgin olive oil", qty: 3, unit: "tbsp", grams: 42, aisle: "Spices & Oils" },
      { name: "Fresh thyme leaves", qty: 1, unit: "tbsp", grams: 4, aisle: "Produce" },
      { name: "Crumbled creamy goat cheese", qty: 4, unit: "oz", grams: 113, aisle: "Dairy & Eggs" },
      { name: "Dried cranberries (Craisins)", qty: 0.5, unit: "cup", grams: 60, aisle: "Pantry & Dry Goods" },
      { name: "Warm honey", qty: 2, unit: "tbsp", grams: 42, aisle: "Pantry & Dry Goods" },
      { name: "Aged balsamic glaze", qty: 2, unit: "tbsp", grams: 34, aisle: "Spices & Oils" }
    ],
    steps: [
      { text: "Preheat Oven 1 to 400°F. Toss 1/4-inch sweet potato rounds with olive oil, thyme, kosher salt, and black pepper. Spread in a single layer on a parchment-lined sheet pan.", mins: 5, station: "Oven 1" },
      { text: "Roast for 25–30 minutes, flipping halfway through, until caramelized at the edges and fork-tender.", mins: 28, station: "Oven 1" },
      { text: "Transfer to a warm platter. Scatter goat cheese and dried cranberries over hot rounds, then drizzle with honey and balsamic glaze right before serving.", mins: 2, station: "Prep" }
    ],
    notes: "Even 1/4-inch slices guarantee crisp edges without scorching.",
    updatedAt: Date.now() - 1000
  }
];

const DEFAULT_STATIONS = [
  { id: "st_fl", label: "Front Left", kind: "burner", tempF: 0, dish: "", totalSec: 0, remainingSec: 0, running: false, endsAt: 0, alert: false },
  { id: "st_bl", label: "Back Left", kind: "burner", tempF: 0, dish: "", totalSec: 0, remainingSec: 0, running: false, endsAt: 0, alert: false },
  { id: "st_fr", label: "Front Right", kind: "burner", tempF: 0, dish: "", totalSec: 0, remainingSec: 0, running: false, endsAt: 0, alert: false },
  { id: "st_br", label: "Back Right", kind: "burner", tempF: 0, dish: "", totalSec: 0, remainingSec: 0, running: false, endsAt: 0, alert: false },
  { id: "st_o1", label: "Oven 1", kind: "oven", tempF: 400, dish: "", totalSec: 0, remainingSec: 0, running: false, endsAt: 0, alert: false },
  { id: "st_o2", label: "Oven 2", kind: "oven", tempF: 350, dish: "", totalSec: 0, remainingSec: 0, running: false, endsAt: 0, alert: false }
];

const AISLE_ORDER = [
  "Produce",
  "Meat & Seafood",
  "Dairy & Eggs",
  "Bakery",
  "Pantry & Dry Goods",
  "Spices & Oils",
  "Frozen & Other"
];

/* --- CRISP GEOMETRIC SVG ICONS --- */
const ICONS = {
  vault: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><rect x="3" y="4" width="18" height="16"/><line x1="8" y1="4" x2="8" y2="20"/><line x1="12" y1="9" x2="17" y2="9"/><line x1="12" y1="13" x2="17" y2="13"/></svg>`,
  ai_import: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><polygon points="12,2 15,9 22,12 15,15 12,22 9,15 2,12 9,9"/></svg>`,
  cook_mode: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><path d="M4 13h16v4a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-4z"/><line x1="2" y1="13" x2="22" y2="13"/><line x1="9" y1="4" x2="9" y2="9"/><line x1="15" y1="4" x2="15" y2="9"/></svg>`,
  timers: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><rect x="4" y="5" width="16" height="16"/><line x1="9" y1="2" x2="15" y2="2"/><polyline points="12,9 12,13 15,15"/></svg>`,
  macros: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><polyline points="3,17 9,11 13,15 21,7"/><polyline points="16,7 21,7 21,12"/></svg>`,
  grocery: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><polyline points="4,6 7,6 10,16 19,16 21,9 8,9"/><rect x="10" y="19" width="2" height="2"/><rect x="17" y="19" width="2" height="2"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><rect x="9" y="9" width="6" height="6"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>`,
  collapse: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><polyline points="15,6 9,12 15,18"/><line x1="5" y1="5" x2="5" y2="19"/></svg>`,
  expand: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><polyline points="9,6 15,12 9,18"/><line x1="19" y1="5" x2="19" y2="19"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`
};

/* --- UTILITIES --- */
const esc = (s) => String(s ?? "")
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

const uid = (prefix = "rcp") => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

function sanitizeModelId(raw) {
  const clean = String(raw || "").trim();
  if (!clean || INVALID_MODEL_RE.test(clean)) return DEFAULT_MODEL;
  return clean;
}

function fmtTime12(hhmm) {
  const m = String(hhmm || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return String(hhmm || "");
  let h = Number(m[1]);
  const min = m[2];
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${min} ${ampm}`;
}

function normalizeBlockedShifts(list) {
  if (!Array.isArray(list)) return DEFAULT_BLOCKED_SHIFTS.map(s => ({ ...s }));
  return list
    .filter(s => s && typeof s === "object")
    .map(s => ({
      id: String(s.id || uid("sh")),
      phase: ["T-48h", "T-24h", "Day-Of"].includes(s.phase) ? s.phase : "T-24h",
      start: /^\d{2}:\d{2}$/.test(String(s.start || "")) ? String(s.start) : "10:00",
      end: /^\d{2}:\d{2}$/.test(String(s.end || "")) ? String(s.end) : "22:00",
      label: String(s.label || "Work Shift").trim() || "Work Shift"
    }));
}

function normalizeOvenSchedule(raw) {
  if (!raw || typeof raw !== "object") return null;
  const strategy = String(raw.strategy || "").trim();
  const ovenAssignments = Array.isArray(raw.ovenAssignments)
    ? raw.ovenAssignments.map(a => ({
        station: String(a?.station || "Oven 1").trim(),
        tempF: Math.max(0, Number(a?.tempF) || 0),
        dishes: Array.isArray(a?.dishes) ? a.dishes.map(d => String(d).trim()).filter(Boolean) : []
      }))
    : [];

  const normTask = (t, fallbackPrefix, idx) => ({
    id: String(t?.id || `${fallbackPrefix}_${idx}_${uid("tsk")}`),
    time: String(t?.time || "").trim(),
    station: String(t?.station || "Prep").trim(),
    dish: String(t?.dish || "Kitchen Task").trim(),
    action: String(t?.action || "").trim(),
    durationMins: Math.max(0, Number(t?.durationMins) || 0),
    storageNote: String(t?.storageNote || "").trim(),
    done: Boolean(t?.done)
  });

  let phases = [];
  if (Array.isArray(raw.phases) && raw.phases.length) {
    phases = raw.phases.map((p, pIdx) => {
      const rawKey = String(p?.key || "").toLowerCase();
      const key = ["t48", "t24", "day0"].includes(rawKey)
        ? rawKey
        : (/48/.test(String(p?.label || "")) ? "t48" : /24/.test(String(p?.label || "")) ? "t24" : "day0");
      const meta = PREP_PHASES.find(x => x.key === key) || { key, short: key.toUpperCase(), label: String(p?.label || "Schedule") };
      const tasks = Array.isArray(p?.tasks)
        ? p.tasks.map((t, idx) => normTask(t, `${key}_${pIdx}`, idx)).filter(t => t.action || t.dish)
        : [];
      return {
        key,
        short: meta.short,
        label: String(p?.label || meta.label).trim(),
        windowNote: String(p?.windowNote || "").trim(),
        tasks
      };
    }).filter(p => p.tasks.length > 0);
  } else if (Array.isArray(raw.timeline) && raw.timeline.length) {
    phases = [{
      key: "day0",
      short: "Day-Of",
      label: "Day-Of Execution",
      windowNote: "",
      tasks: raw.timeline.map((t, idx) => normTask(t, "day0", idx)).filter(t => t.action || t.dish)
    }];
  }

  return {
    mode: raw.mode === "multiday" || phases.length > 1 ? "multiday" : "day0",
    serveTime: String(raw.serveTime || ""),
    strategy,
    ovenAssignments,
    phases
  };
}

function createEmptyMealPlan() {
  const days = {};
  for (const d of MEAL_DAYS) days[d] = [];
  return {
    targets: { protein: 200, calories: 2400 },
    days
  };
}

function normalizeMealPlan(raw) {
  const base = createEmptyMealPlan();
  if (!raw || typeof raw !== "object") return base;
  const tp = Number(raw?.targets?.protein);
  const tc = Number(raw?.targets?.calories);
  base.targets.protein = Number.isFinite(tp) && tp > 0 ? Math.round(tp) : 200;
  base.targets.calories = Number.isFinite(tc) && tc > 0 ? Math.round(tc) : 2400;

  for (const d of MEAL_DAYS) {
    const arr = Array.isArray(raw?.days?.[d]) ? raw.days[d] : [];
    base.days[d] = arr
      .filter(it => it && typeof it === "object" && it.recipeId)
      .map(it => ({
        id: String(it.id || uid("mp")),
        recipeId: String(it.recipeId),
        slot: MEAL_SLOTS.includes(it.slot) ? it.slot : "Dinner",
        servings: Math.max(0.5, Math.min(12, Math.round((Number(it.servings) || 1) * 2) / 2))
      }));
  }
  return base;
}

function getStationRemainingSec(st, now = Date.now()) {
  if (st.running && Number(st.endsAt) > 0) {
    return Math.max(0, Math.ceil((Number(st.endsAt) - now) / 1000));
  }
  return Math.max(0, Math.round(Number(st.remainingSec) || 0));
}

function normalizeStations(list, now = Date.now()) {
  if (!Array.isArray(list) || !list.length) return DEFAULT_STATIONS.map(s => ({ ...s }));
  return list.map(raw => {
    const endsAt = Number(raw?.endsAt) || 0;
    const wasRunning = Boolean(raw?.running);
    let running = wasRunning;
    let remainingSec = Math.max(0, Math.round(Number(raw?.remainingSec) || 0));
    let alert = Boolean(raw?.alert);
    let cleanEndsAt = endsAt;

    if (wasRunning && endsAt > 0) {
      const rem = Math.ceil((endsAt - now) / 1000);
      if (rem <= 0) {
        running = false;
        remainingSec = 0;
        cleanEndsAt = 0;
        alert = true;
      } else {
        remainingSec = rem;
      }
    } else if (wasRunning && endsAt <= 0) {
      running = false;
    }

    return {
      id: String(raw?.id || uid("st")),
      label: String(raw?.label || "Station"),
      kind: raw?.kind === "oven" ? "oven" : "burner",
      tempF: Math.max(0, Number(raw?.tempF) || 0),
      dish: String(raw?.dish || ""),
      totalSec: Math.max(remainingSec, Number(raw?.totalSec) || 0),
      remainingSec,
      running,
      endsAt: cleanEndsAt,
      alert
    };
  });
}

function fmtQty(n) {
  const num = Number(n);
  if (!Number.isFinite(num) || num <= 0) return "";
  if (Math.abs(num - Math.round(num)) < 0.04) return String(Math.round(num));
  const fracs = [[0.25, "1/4"], [0.33, "1/3"], [0.5, "1/2"], [0.67, "2/3"], [0.75, "3/4"]];
  const whole = Math.floor(num);
  const rem = num - whole;
  for (const [val, label] of fracs) {
    if (Math.abs(rem - val) < 0.05) return whole ? `${whole} ${label}` : label;
  }
  return Number(num.toFixed(2)).toString();
}

function fmtClock(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function normalizeAisle(raw) {
  const t = String(raw || "").toLowerCase();
  if (/produce|veg|fruit|herb|salad|onion|garlic|shallot|lemon|lime|potato|apple|greens|thyme|parsley/.test(t)) return "Produce";
  if (/meat|beef|chicken|turkey|pork|steak|sausage|seafood|fish|shrimp|salmon|butcher/.test(t)) return "Meat & Seafood";
  if (/dairy|milk|cream|cheese|butter|egg|yogurt/.test(t)) return "Dairy & Eggs";
  if (/bakery|bread|roll|bun|tortilla|pastry/.test(t)) return "Bakery";
  if (/spice|oil|vinegar|glaze|salt|pepper|seasoning/.test(t)) return "Spices & Oils";
  if (/frozen|ice/.test(t)) return "Frozen & Other";
  return "Pantry & Dry Goods";
}

function normalizeRecipe(raw) {
  const ingredients = Array.isArray(raw?.ingredients) ? raw.ingredients.map(i => ({
    name: String(i?.name || "").trim(),
    qty: Number(i?.qty) || 0,
    unit: String(i?.unit || "").trim(),
    grams: Number(i?.grams) || 0,
    aisle: normalizeAisle(i?.aisle || i?.name)
  })).filter(i => i.name) : [];

  const steps = Array.isArray(raw?.steps) ? raw.steps.map(st => {
    if (typeof st === "string") return { text: st.trim(), mins: 0, station: "Prep" };
    return {
      text: String(st?.text || "").trim(),
      mins: Math.max(0, Number(st?.mins) || 0),
      station: String(st?.station || "Prep").trim()
    };
  }).filter(s => s.text) : [];

  const m = raw?.macros || {};
  return {
    id: String(raw?.id || uid("rcp")),
    title: String(raw?.title || "Untitled Recipe").trim(),
    category: String(raw?.category || "Weeknight").trim(),
    tags: Array.isArray(raw?.tags) ? raw.tags.map(t => String(t).trim()).filter(Boolean) : [],
    servings: Math.max(1, Number(raw?.servings) || 4),
    prepMins: Math.max(0, Number(raw?.prepMins) || 15),
    cookMins: Math.max(0, Number(raw?.cookMins) || 25),
    ovenTempF: Math.max(0, Number(raw?.ovenTempF) || 0),
    equipment: Array.isArray(raw?.equipment) ? raw.equipment.map(e => String(e).trim()).filter(Boolean) : [],
    macros: {
      calories: Math.max(0, Math.round(Number(m.calories) || 0)),
      protein: Math.max(0, Math.round(Number(m.protein) || 0)),
      carbs: Math.max(0, Math.round(Number(m.carbs) || 0)),
      fat: Math.max(0, Math.round(Number(m.fat) || 0))
    },
    ingredients,
    steps,
    notes: String(raw?.notes || "").trim(),
    updatedAt: Number(raw?.updatedAt) || Date.now()
  };
}

function parseEditorIngredients(text) {
  return String(text || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(line => {
    if (line.includes("|")) {
      const [qty, unit, grams, name, aisle] = line.split("|").map(s => s.trim());
      return {
        qty: Number(qty) || 0,
        unit: unit || "",
        grams: Number(grams) || 0,
        name: name || line,
        aisle: normalizeAisle(aisle || name)
      };
    }
    const m = line.match(/^(\d+(?:\.\d+)?)\s+(lb|oz|cup|cups|tbsp|tsp|g|kg|ml|cloves|whole|can|cans)?\s+(.+)$/i);
    if (m) {
      return { qty: Number(m[1]), unit: m[2] || "", grams: 0, name: m[3].trim(), aisle: normalizeAisle(m[3]) };
    }
    return { qty: 0, unit: "", grams: 0, name: line, aisle: normalizeAisle(line) };
  });
}

function parseEditorSteps(text) {
  return String(text || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(line => {
    if (line.includes("|")) {
      const [mins, station, ...rest] = line.split("|").map(s => s.trim());
      return { mins: Math.max(0, Number(mins) || 0), station: station || "Prep", text: rest.join(" | ") || line };
    }
    return { mins: 0, station: "Prep", text: line };
  });
}

function playKitchenChime() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    [784, 1046.5, 1318.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.42);
    });
  } catch (_) {}
}

async function compressImageToBase64(file, maxDim = 1400) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format."));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        resolve({ mimeType: "image/jpeg", base64: dataUrl.split(",")[1], previewUrl: dataUrl });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* --- LIVE ISOLATED STORAGE ADAPTER (FIRESTORE v13 onSnapshot + LOCALSTORAGE) --- */
class KitchenStorage {
  constructor(config = {}) {
    this.collectionPrefix = config.collectionPrefix || DEFAULT_COLLECTION;
    this.fs = config.firestore || null;
    this.firebaseConfig = config.firebaseConfig || null;
    this.clientId = uid("dev");
    this.readyPromise = this.initStandaloneFirebase();
  }

  async initStandaloneFirebase() {
    if (this.fs || !this.firebaseConfig) return;
    try {
      const appMod = await import("https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js");
      const fsMod = await import("https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js");
      const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(this.firebaseConfig);
      this.fs = {
        db: fsMod.getFirestore(app),
        collection: fsMod.collection,
        doc: fsMod.doc,
        getDocs: fsMod.getDocs,
        setDoc: fsMod.setDoc,
        deleteDoc: fsMod.deleteDoc,
        onSnapshot: fsMod.onSnapshot
      };
    } catch (e) {
      console.warn("[KitchenStorage] Standalone Firebase init skipped (using localStorage):", e.message);
    }
  }

  get hasCloud() {
    return Boolean(this.fs?.db && this.fs?.setDoc && this.fs?.getDocs);
  }

  get canSubscribe() {
    return Boolean(this.hasCloud && typeof this.fs?.onSnapshot === "function");
  }

  lsKey(name) {
    return `${LS_PREFIX}${this.collectionPrefix}_${name}`;
  }

  loadLocal(name, fallback) {
    try {
      const raw = localStorage.getItem(this.lsKey(name));
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  saveLocal(name, data) {
    try {
      localStorage.setItem(this.lsKey(name), JSON.stringify(data));
    } catch (e) {
      console.warn("[KitchenStorage] localStorage write warning:", e.message);
    }
  }

  async loadRecipes() {
    await this.readyPromise;
    const local = this.loadLocal("recipes", null);
    if (!this.hasCloud) {
      if (Array.isArray(local) && local.length) return local.map(normalizeRecipe);
      this.saveLocal("recipes", STARTER_RECIPES);
      return STARTER_RECIPES.map(normalizeRecipe);
    }
    try {
      const snap = await this.fs.getDocs(this.fs.collection(this.fs.db, `${this.collectionPrefix}_recipes`));
      const remote = [];
      snap.forEach(d => remote.push(normalizeRecipe({ ...d.data(), id: d.id })));
      if (remote.length) {
        remote.sort((a, b) => b.updatedAt - a.updatedAt);
        this.saveLocal("recipes", remote);
        return remote;
      }
      const seed = Array.isArray(local) && local.length ? local.map(normalizeRecipe) : STARTER_RECIPES.map(normalizeRecipe);
      this.saveLocal("recipes", seed);
      return seed;
    } catch (e) {
      console.warn("[KitchenStorage] Firestore fallback to localStorage:", e.message);
      return Array.isArray(local) && local.length ? local.map(normalizeRecipe) : STARTER_RECIPES.map(normalizeRecipe);
    }
  }

  subscribeRecipes(onUpdate, onStatus) {
    if (!this.canSubscribe) return () => {};
    try {
      const colRef = this.fs.collection(this.fs.db, `${this.collectionPrefix}_recipes`);
      return this.fs.onSnapshot(
        colRef,
        (snap) => {
          onStatus?.(true);
          if (snap.metadata?.hasPendingWrites) return;
          const remote = [];
          snap.forEach(d => remote.push(normalizeRecipe({ ...d.data(), id: d.id })));
          if (!remote.length) return;
          remote.sort((a, b) => b.updatedAt - a.updatedAt);
          this.saveLocal("recipes", remote);
          onUpdate(remote);
        },
        (err) => {
          console.warn("[KitchenStorage] Recipes live listener paused:", err.message);
          onStatus?.(false);
        }
      );
    } catch (_) {
      return () => {};
    }
  }

  subscribeMeta(onUpdate, onStatus) {
    if (!this.canSubscribe) return () => {};
    try {
      const colRef = this.fs.collection(this.fs.db, `${this.collectionPrefix}_meta`);
      return this.fs.onSnapshot(
        colRef,
        (snap) => {
          onStatus?.(true);
          if (snap.metadata?.hasPendingWrites) return;
          snap.docChanges().forEach((change) => {
            if (change.type === "removed") return;
            const data = change.doc.data() || {};
            if (data.clientId && data.clientId === this.clientId) return;
            if (data.payload !== undefined) {
              this.saveLocal(change.doc.id, data.payload);
              onUpdate(change.doc.id, data.payload);
            }
          });
        },
        (err) => {
          console.warn("[KitchenStorage] Meta live listener paused:", err.message);
          onStatus?.(false);
        }
      );
    } catch (_) {
      return () => {};
    }
  }

  async saveRecipe(recipe, allRecipes) {
    const clean = normalizeRecipe({ ...recipe, updatedAt: Date.now() });
    this.saveLocal("recipes", allRecipes);
    await this.readyPromise;
    if (this.hasCloud) {
      try {
        await this.fs.setDoc(
          this.fs.doc(this.fs.db, `${this.collectionPrefix}_recipes`, clean.id),
          clean,
          { merge: true }
        );
      } catch (e) {
        console.warn("[KitchenStorage] Cloud save failed (saved locally):", e.message);
      }
    }
    return clean;
  }

  async deleteRecipe(id, allRecipes) {
    this.saveLocal("recipes", allRecipes);
    await this.readyPromise;
    if (this.hasCloud && this.fs.deleteDoc) {
      try {
        await this.fs.deleteDoc(this.fs.doc(this.fs.db, `${this.collectionPrefix}_recipes`, id));
      } catch (_) {}
    }
  }

  async saveMeta(key, payload) {
    this.saveLocal(key, payload);
    await this.readyPromise;
    if (this.hasCloud) {
      try {
        await this.fs.setDoc(
          this.fs.doc(this.fs.db, `${this.collectionPrefix}_meta`, key),
          { payload, updatedAt: Date.now(), clientId: this.clientId },
          { merge: true }
        );
      } catch (_) {}
    }
  }

  async loadMeta(key, fallback) {
    const local = this.loadLocal(key, null);
    await this.readyPromise;
    if (this.hasCloud) {
      try {
        const snap = await this.fs.getDocs(this.fs.collection(this.fs.db, `${this.collectionPrefix}_meta`));
        let hit = null;
        snap.forEach(d => { if (d.id === key) hit = d.data()?.payload; });
        if (hit !== null && hit !== undefined) {
          this.saveLocal(key, hit);
          return hit;
        }
      } catch (_) {}
    }
    return local !== null ? local : fallback;
  }
}

/* --- CARBON & SOLAR AMBER FUTURISTIC SHARP-EDGE STYLES --- */
const STYLES = `
:host {
  display: block;
  min-height: 100vh;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: #F1F5F9;
  background: #0B0B0D;
  --bg: #0B0B0D;
  --panel: #131419;
  --card: #171920;
  --card-hi: #1D2029;
  --ink: #F1F5F9;
  --muted: #8E97A8;
  --amber: #FF6B00;
  --amber-hi: #FFB020;
  --amber-dim: rgba(255, 107, 0, 0.14);
  --amber-glow: rgba(255, 107, 0, 0.34);
  --emerald: #10B981;
  --emerald-dim: rgba(16, 185, 129, 0.14);
  --danger: #EF4444;
  --danger-dim: rgba(239, 68, 68, 0.15);
  --border: #262A36;
  --border-hi: #3A4052;
  --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  --rail-w: 248px;
  --rail-slim: 68px;
}

* { box-sizing: border-box; }

/* Blueprint grid backdrop */
.app-frame {
  display: flex;
  min-height: 100vh;
  background-color: var(--bg);
  background-image:
    linear-gradient(rgba(255, 176, 32, 0.025) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 176, 32, 0.025) 1px, transparent 1px);
  background-size: 36px 36px;
}

/* --- COLLAPSIBLE SIDEBAR RAIL --- */
.sidebar {
  position: sticky;
  top: 0;
  height: 100vh;
  width: var(--rail-w);
  flex-shrink: 0;
  background: rgba(15, 16, 21, 0.96);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  transition: width 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.24s cubic-bezier(0.16, 1, 0.3, 1);
  z-index: 40;
  overflow: hidden;
}

.app-frame.collapsed .sidebar {
  width: var(--rail-slim);
}

.sb-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 16px 14px;
  border-bottom: 1px solid var(--border);
  min-height: 68px;
}

.sb-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  overflow: hidden;
  white-space: nowrap;
}

.sb-mark {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  border: 1.5px solid var(--amber);
  background: var(--amber-dim);
  color: var(--amber-hi);
  display: grid;
  place-items: center;
  font-family: var(--mono);
  font-weight: 800;
  font-size: 0.9rem;
  clip-path: polygon(0 0, calc(100% - 7px) 0, 100% 7px, 100% 100%, 7px 100%, 0 calc(100% - 7px));
}

.sb-title {
  font-size: 0.92rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ink);
  line-height: 1.15;
}

.sb-sub {
  font-family: var(--mono);
  font-size: 0.65rem;
  letter-spacing: 0.14em;
  color: var(--amber-hi);
  text-transform: uppercase;
}

.app-frame.collapsed .sb-title-wrap,
.app-frame.collapsed .nav-label,
.app-frame.collapsed .sb-foot-text {
  display: none;
}

.app-frame.collapsed .sb-head {
  justify-content: center;
  padding: 16px 8px;
}

.app-frame.collapsed .sb-brand {
  display: none;
}

.sb-nav {
  flex: 1;
  padding: 12px 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow-y: auto;
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 11px 12px;
  background: transparent;
  border: 1px solid transparent;
  color: var(--muted);
  font-size: 0.86rem;
  font-weight: 600;
  letter-spacing: 0.03em;
  text-align: left;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.14s, background 0.14s, border-color 0.14s;
}

.nav-item svg {
  width: 19px;
  height: 19px;
  flex-shrink: 0;
}

.nav-item:hover {
  color: var(--ink);
  background: rgba(255, 255, 255, 0.035);
  border-color: var(--border);
}

.nav-item.active {
  color: var(--amber-hi);
  background: var(--amber-dim);
  border-color: rgba(255, 107, 0, 0.45);
  box-shadow: inset 3px 0 0 var(--amber);
}

.app-frame.collapsed .nav-item {
  justify-content: center;
  padding: 12px 0;
}

.nav-badge {
  margin-left: auto;
  font-family: var(--mono);
  font-size: 0.7rem;
  padding: 2px 6px;
  background: var(--amber);
  color: #0B0B0D;
  font-weight: 800;
}

.app-frame.collapsed .nav-badge {
  position: absolute;
  top: 5px;
  right: 5px;
  padding: 1px 4px;
  font-size: 0.62rem;
}

.sb-foot {
  border-top: 1px solid var(--border);
  padding: 10px 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.icon-btn {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  background: var(--card);
  border: 1px solid var(--border);
  color: var(--muted);
  cursor: pointer;
  transition: all 0.14s;
}
.icon-btn svg { width: 17px; height: 17px; }
.icon-btn:hover { border-color: var(--amber); color: var(--amber-hi); }

.mobile-scrim {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(5, 6, 8, 0.72);
  backdrop-filter: blur(4px);
  z-index: 35;
}

@media (max-width: 860px) {
  .sidebar {
    position: fixed;
    left: 0;
    top: 0;
    bottom: 0;
    width: 268px !important;
    transform: translateX(-100%);
    box-shadow: 12px 0 40px rgba(0, 0, 0, 0.65);
  }
  .app-frame.mobile-open .sidebar {
    transform: translateX(0);
  }
  .app-frame.mobile-open .mobile-scrim {
    display: block;
    animation: fadeIn 0.18s ease-out;
  }
  .app-frame.collapsed .sb-title-wrap,
  .app-frame.collapsed .nav-label,
  .app-frame.collapsed .sb-foot-text,
  .app-frame.collapsed .sb-brand {
    display: flex;
  }
  .app-frame.collapsed .sb-title-wrap { display: block; }
  .app-frame.collapsed .nav-item { justify-content: flex-start; padding: 11px 12px; }
  .desktop-collapse-btn { display: none; }
}

/* --- WORKSPACE & TELEMETRY HEADER --- */
.workspace {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 25;
  background: rgba(11, 11, 13, 0.9);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--border);
  padding: 12px 20px;
}

.topbar-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.mobile-menu-btn {
  display: none;
}
@media (max-width: 860px) {
  .mobile-menu-btn { display: grid; }
}

.view-crumb {
  display: flex;
  align-items: center;
  gap: 10px;
}

.crumb-tag {
  font-family: var(--mono);
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: var(--amber-hi);
  padding: 3px 7px;
  border: 1px solid rgba(255, 107, 0, 0.4);
  background: var(--amber-dim);
}

.crumb-title {
  font-size: 1.02rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.status-group {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.sync-pill {
  font-family: var(--mono);
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding: 5px 10px;
  border: 1px solid rgba(16, 185, 129, 0.4);
  background: var(--emerald-dim);
  color: var(--emerald);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.sync-dot {
  width: 6px;
  height: 6px;
  background: var(--emerald);
  box-shadow: 0 0 8px var(--emerald);
}

.active-timers-strip {
  display: none;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--border);
}
.active-timers-strip.show { display: flex; }

.mini-timer {
  font-family: var(--mono);
  font-size: 0.76rem;
  font-weight: 700;
  padding: 5px 10px;
  border: 1px solid var(--amber);
  background: var(--amber-dim);
  color: var(--amber-hi);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.mini-timer.alert {
  background: var(--amber);
  color: #0B0B0D;
  animation: pulseAlert 0.9s infinite;
}

@keyframes pulseAlert {
  0%, 100% { box-shadow: 0 0 0 0 rgba(255, 107, 0, 0.75); }
  50% { box-shadow: 0 0 18px 2px rgba(255, 176, 32, 0.9); }
}

/* --- MAIN CONTENT --- */
.main {
  flex: 1;
  width: 100%;
  max-width: 1260px;
  margin: 0 auto;
  padding: 22px 20px 60px;
}

.section-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px;
  margin-bottom: 18px;
}

h2 {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--ink);
}

h3 {
  margin: 0 0 6px;
  font-size: 1.02rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--ink);
}

.muted { color: var(--muted); font-size: 0.88rem; }

/* Sharp-Edge Panel Cards */
.card {
  position: relative;
  background: var(--card);
  border: 1px solid var(--border);
  padding: 18px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
}
.card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 28px;
  height: 2px;
  background: var(--amber);
}

/* Sharp & Chamfered Buttons */
.btn {
  border: 1px solid var(--border-hi);
  background: var(--card-hi);
  color: var(--ink);
  font-family: inherit;
  font-weight: 700;
  font-size: 0.82rem;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 9px 14px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  transition: all 0.14s ease;
}
.btn:hover {
  border-color: var(--amber);
  color: var(--amber-hi);
  background: rgba(255, 107, 0, 0.08);
}
.btn:active { transform: translateY(1px); }

.btn-primary {
  background: linear-gradient(135deg, var(--amber), #E85900);
  border-color: var(--amber-hi);
  color: #0B0B0D;
  clip-path: polygon(0 0, calc(100% - 9px) 0, 100% 9px, 100% 100%, 9px 100%, 0 calc(100% - 9px));
}
.btn-primary:hover {
  background: linear-gradient(135deg, var(--amber-hi), var(--amber));
  color: #0B0B0D;
  box-shadow: 0 0 18px var(--amber-glow);
}

.btn-emerald {
  background: var(--emerald-dim);
  border-color: var(--emerald);
  color: var(--emerald);
}
.btn-emerald:hover {
  background: var(--emerald);
  color: #0B0B0D;
}

.btn-danger {
  background: var(--danger-dim);
  border-color: var(--danger);
  color: #FCA5A5;
}
.btn-danger:hover {
  background: var(--danger);
  color: #FFF;
}

.btn-ghost {
  background: transparent;
  border-color: transparent;
  color: var(--muted);
}
.btn-ghost:hover {
  background: rgba(255, 255, 255, 0.05);
  border-color: var(--border);
  color: var(--ink);
}

.btn-sm { padding: 6px 10px; font-size: 0.74rem; }
.btn-xs { padding: 3px 7px; font-size: 0.7rem; }
.btn-lg { padding: 14px 22px; font-size: 0.92rem; }
.btn:disabled { opacity: 0.45; cursor: not-allowed; }

/* Inputs */
input[type="text"], input[type="password"], input[type="number"], input[type="time"], select, textarea {
  width: 100%;
  font-family: inherit;
  font-size: 0.92rem;
  padding: 10px 12px;
  border: 1px solid var(--border-hi);
  background: #0E1015;
  color: var(--ink);
  border-radius: 0;
  transition: border-color 0.14s, box-shadow 0.14s;
}
input:focus, select:focus, textarea:focus {
  outline: none;
  border-color: var(--amber);
  box-shadow: 0 0 0 2px rgba(255, 107, 0, 0.22);
}
textarea { min-height: 108px; resize: vertical; line-height: 1.48; }

label.field-label {
  display: block;
  font-family: var(--mono);
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.11em;
  color: var(--amber-hi);
  margin-bottom: 6px;
}

.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
@media (max-width: 820px) {
  .grid-2, .grid-3 { grid-template-columns: 1fr; }
  .grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

/* Filter Chips & Badges */
.filter-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
  margin-bottom: 14px;
}
.search-box { flex: 1; min-width: 220px; }

.chip {
  border: 1px solid var(--border-hi);
  background: var(--panel);
  color: var(--muted);
  font-family: var(--mono);
  padding: 6px 11px;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  cursor: pointer;
  transition: all 0.14s;
}
.chip:hover { border-color: var(--amber); color: var(--ink); }
.chip.active {
  background: var(--amber);
  border-color: var(--amber-hi);
  color: #0B0B0D;
}

.badge {
  font-family: var(--mono);
  background: #202430;
  border: 1px solid var(--border-hi);
  color: var(--ink);
  padding: 3px 7px;
  font-weight: 700;
  font-size: 0.72rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.badge-protein {
  background: var(--emerald-dim);
  border-color: rgba(16, 185, 129, 0.45);
  color: var(--emerald);
}
.badge-oven {
  background: var(--amber-dim);
  border-color: rgba(255, 107, 0, 0.5);
  color: var(--amber-hi);
}
.badge-danger {
  background: var(--danger-dim);
  border-color: rgba(239, 68, 68, 0.55);
  color: #FCA5A5;
}

/* Vault Grid */
.recipe-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
  gap: 16px;
}

.rcp-card {
  position: relative;
  background: var(--card);
  border: 1px solid var(--border);
  padding: 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  transition: border-color 0.15s, transform 0.15s;
}
.rcp-card:hover {
  border-color: var(--amber);
  transform: translateY(-2px);
}
.rcp-card::after {
  content: "";
  position: absolute;
  top: 0;
  right: 0;
  width: 0;
  height: 0;
  border-style: solid;
  border-width: 0 12px 12px 0;
  border-color: transparent var(--amber) transparent transparent;
  opacity: 0.65;
}

.rcp-meta { display: flex; flex-wrap: wrap; gap: 6px; }
.rcp-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  border-top: 1px solid var(--border);
  padding-top: 12px;
}

/* Cook Mode */
.cook-layout {
  display: grid;
  grid-template-columns: 350px minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}
@media (max-width: 960px) { .cook-layout { grid-template-columns: 1fr; } }

.cook-step-hero {
  background: linear-gradient(180deg, #1A1D26 0%, #14161D 100%);
  border: 1px solid var(--amber);
  box-shadow: 0 0 24px rgba(255, 107, 0, 0.14);
  padding: 24px;
}

.step-counter {
  font-family: var(--mono);
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: var(--amber-hi);
  font-weight: 700;
  margin-bottom: 10px;
}

.step-text-xl {
  font-size: 1.38rem;
  line-height: 1.55;
  margin: 0 0 20px;
  color: var(--ink);
  font-weight: 500;
}

.cook-controls { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }

.check-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 9px 6px;
  border-bottom: 1px solid var(--border);
  cursor: pointer;
  font-size: 0.92rem;
}
.check-row:last-child { border-bottom: none; }
.check-row.done { opacity: 0.38; text-decoration: line-through; }
.check-row input { width: 18px; height: 18px; accent-color: var(--amber); flex-shrink: 0; margin-top: 2px; }

.voice-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  background: var(--panel);
  border: 1px solid var(--border);
  padding: 10px 14px;
  margin-bottom: 16px;
}
.voice-dot {
  display: inline-block;
  width: 9px;
  height: 9px;
  background: #4B5563;
  margin-right: 8px;
}
.voice-dot.live {
  background: var(--amber);
  box-shadow: 0 0 10px var(--amber-hi);
  animation: pulseAlert 1s infinite;
}

/* Multi-Burner, Dual-Oven & Phase D Multi-Day Shift-Aware Scheduler */
.station-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
  gap: 14px;
}

.station-card {
  background: var(--card);
  border: 1px solid var(--border);
  border-top: 3px solid var(--border-hi);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.station-card.oven { border-top-color: var(--amber); }
.station-card.burner { border-top-color: var(--amber-hi); }
.station-card.running {
  border-color: rgba(255, 107, 0, 0.55);
  box-shadow: 0 0 18px rgba(255, 107, 0, 0.14);
}
.station-card.alert {
  border-color: var(--amber-hi);
  background: rgba(255, 107, 0, 0.16);
  animation: pulseAlert 0.9s infinite;
}

.clock-big {
  font-family: var(--mono);
  font-size: 2.25rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: var(--amber-hi);
  text-align: center;
  padding: 8px 0;
  background: #0D0E12;
  border: 1px solid var(--border);
}

.shift-panel {
  background: #0E1015;
  border: 1px solid var(--border);
  border-left: 3px solid var(--danger);
  padding: 12px 14px;
  margin-bottom: 14px;
}
.shift-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 9px;
  background: var(--danger-dim);
  border: 1px solid rgba(239, 68, 68, 0.45);
  color: #FECACA;
  font-family: var(--mono);
  font-size: 0.74rem;
  font-weight: 700;
}
.shift-pill button {
  background: none;
  border: none;
  color: #FCA5A5;
  cursor: pointer;
  padding: 0 2px;
  font-weight: 800;
}
.shift-pill button:hover { color: #FFF; }

.phase-block {
  margin-top: 14px;
  padding: 14px;
  background: #0E1015;
  border: 1px solid var(--border);
}
.phase-block-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 1px solid var(--border);
}
.phase-title {
  font-family: var(--mono);
  font-size: 0.88rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--amber-hi);
}

.timeline-item {
  display: grid;
  grid-template-columns: 24px 98px minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  padding: 10px 14px;
  border-left: 3px solid var(--amber);
  background: #111319;
  border-top: 1px solid var(--border);
  border-right: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  margin-bottom: 8px;
}
.timeline-item.done {
  opacity: 0.45;
  border-left-color: var(--emerald);
}
.timeline-item.done .tl-action {
  text-decoration: line-through;
}
.timeline-item input[type="checkbox"] {
  width: 18px;
  height: 18px;
  accent-color: var(--emerald);
  cursor: pointer;
}
.tl-time { font-family: var(--mono); font-weight: 800; color: var(--amber-hi); font-size: 0.86rem; }
.tl-storage {
  margin-top: 4px;
  font-family: var(--mono);
  font-size: 0.72rem;
  color: var(--emerald);
}
@media (max-width: 720px) {
  .timeline-item {
    grid-template-columns: 24px minmax(0, 1fr);
    align-items: start;
  }
  .tl-time { grid-column: 2; }
  .tl-arm-wrap { grid-column: 2; }
}

/* Macros & 7-Day Weekly Meal-Prep Board */
.macro-box {
  background: #0E1015;
  border: 1px solid var(--border);
  padding: 12px 8px;
  text-align: center;
}
.macro-val { font-family: var(--mono); font-size: 1.4rem; font-weight: 800; color: var(--ink); }
.macro-lbl { font-family: var(--mono); font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--muted); margin-top: 2px; }

.mp-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
  gap: 14px;
}

.mp-day-card {
  position: relative;
  background: var(--card);
  border: 1px solid var(--border);
  border-top: 2px solid var(--border-hi);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.mp-day-card.hit-target {
  border-top-color: var(--emerald);
}
.mp-day-card.over-cal {
  border-top-color: var(--danger);
}

.mp-day-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-bottom: 1px solid var(--border);
  padding-bottom: 8px;
}
.mp-day-title {
  font-family: var(--mono);
  font-size: 0.92rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--amber-hi);
}

.mp-bars {
  display: flex;
  flex-direction: column;
  gap: 7px;
  background: #0E1015;
  border: 1px solid var(--border);
  padding: 9px 10px;
}
.mp-bar-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.mp-bar-meta {
  display: flex;
  justify-content: space-between;
  font-family: var(--mono);
  font-size: 0.7rem;
  letter-spacing: 0.04em;
}
.mp-bar-track {
  width: 100%;
  height: 5px;
  background: #1E222E;
  overflow: hidden;
}
.mp-bar-fill {
  height: 100%;
  background: var(--amber);
  transition: width 0.2s ease;
}
.mp-bar-fill.ok { background: var(--emerald); }
.mp-bar-fill.over { background: var(--danger); }

.mp-entry {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 9px 10px;
  background: #101218;
  border: 1px solid var(--border);
  border-left: 2px solid var(--amber);
}
.mp-entry-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}
.mp-entry-title {
  background: none;
  border: none;
  padding: 0;
  color: var(--ink);
  font-family: inherit;
  font-size: 0.86rem;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
}
.mp-entry-title:hover { color: var(--amber-hi); }

.mp-entry-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.mp-stepper {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: var(--mono);
  font-size: 0.74rem;
}

/* Grocery Aisle Cards */
.aisle-card {
  background: var(--card);
  border: 1px solid var(--border);
  padding: 14px 16px;
  margin-bottom: 12px;
}
.aisle-title {
  font-family: var(--mono);
  font-size: 0.86rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--amber-hi);
  border-bottom: 1px solid var(--border);
  padding-bottom: 7px;
  margin: 0 0 8px;
}

.photo-preview {
  max-width: 100%;
  max-height: 220px;
  border: 1px solid var(--amber);
  margin-top: 10px;
  object-fit: cover;
}

/* --- ANIMATED GLASS-OBSIDIAN MODALS & DIALOG BOXES --- */
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes fadeOut {
  from { opacity: 1; }
  to { opacity: 0; }
}
@keyframes modalPopIn {
  0% { opacity: 0; transform: translateY(18px) scale(0.96); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes modalPopOut {
  0% { opacity: 1; transform: translateY(0) scale(1); }
  100% { opacity: 0; transform: translateY(12px) scale(0.97); }
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 900;
  background: rgba(5, 6, 9, 0.78);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  animation: fadeIn 0.18s ease-out forwards;
}
.modal-backdrop.closing {
  animation: fadeOut 0.16s ease-in forwards;
}

.modal-box {
  width: 100%;
  max-width: 680px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  background: rgba(19, 21, 28, 0.97);
  border: 1px solid var(--amber);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.75), 0 0 28px rgba(255, 107, 0, 0.16);
  animation: modalPopIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  overflow: hidden;
}
.modal-box.sm { max-width: 440px; }
.modal-box.lg { max-width: 820px; }
.modal-backdrop.closing .modal-box {
  animation: modalPopOut 0.16s ease-in forwards;
}

.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 18px;
  background: #101218;
  border-bottom: 1px solid var(--border);
}
.modal-title {
  font-family: var(--mono);
  font-size: 0.92rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--amber-hi);
}

.modal-body {
  padding: 18px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.modal-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
  padding: 12px 18px;
  background: #101218;
  border-top: 1px solid var(--border);
}

.diff-col {
  background: #0E1015;
  border: 1px solid var(--border);
  padding: 12px;
}
.diff-col.proposed {
  border-color: var(--emerald);
  background: rgba(16, 185, 129, 0.06);
}

/* Toast */
.toast {
  position: fixed;
  bottom: 22px;
  right: 22px;
  background: #141720;
  border: 1px solid var(--amber);
  border-left: 4px solid var(--amber-hi);
  color: var(--ink);
  font-family: var(--mono);
  padding: 11px 16px;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  opacity: 0;
  transform: translateY(14px);
  pointer-events: none;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  z-index: 1000;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65);
}
.toast.show { opacity: 1; transform: translateY(0); }
`;

/* --- MAIN WEB COMPONENT --- */
class MikesCulinaryKitchen extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.config = {};
    this.storage = null;
    this.tickHandle = null;
    this.recognition = null;
    this.wakeLock = null;
    this.toastTimer = null;
    this.stationSaveTimer = null;
    this.mealPlanSaveTimer = null;
    this.pendingConfirmFn = null;
    this.unsubs = [];
    this.pendingRemoteRender = false;

    this.state = {
      tab: "vault",
      sidebarCollapsed: localStorage.getItem(`${LS_PREFIX}sb_collapsed`) === "1",
      mobileNavOpen: false,
      modal: null,
      liveConnected: false,

      recipes: [],
      search: "",
      activeTag: "All",
      selectedRecipeId: "",
      cookStepIdx: 0,
      cookChecked: {},
      cookRiffPrompt: "",
      voiceActive: false,
      voiceLog: 'Say: "Next", "Back", "Read", or "Timer 10 minutes"',
      wakeLockOn: false,
      busy: false,
      busyLabel: "",

      /* AI Studio & House Profile */
      aiMode: "generate",
      aiPrompt: "",
      aiPhoto: null,
      aiDraft: null,
      houseProfile: DEFAULT_HOUSE_PROFILE,

      /* Burners, Ovens & Phase D Shift-Aware Multi-Day Scheduler */
      stations: DEFAULT_STATIONS.map(s => ({ ...s })),
      ovenCount: 2,
      serveTime: "16:00",
      planMode: "multiday", /* "multiday" | "day0" */
      blockedShifts: DEFAULT_BLOCKED_SHIFTS.map(s => ({ ...s })),
      shiftDraftPhase: "T-48h",
      shiftDraftStart: "10:00",
      shiftDraftEnd: "22:00",
      shiftDraftLabel: "Work Shift",
      planRecipeIds: [],
      planCustomNotes: "",
      ovenSchedule: null,
      schedulePhaseFilter: "all", /* "all" | "t48" | "t24" | "day0" */

      /* Protein & Macros — Phase B Board + Scaler */
      macroSubTab: "board", /* "board" | "scaler" */
      mealPlan: createEmptyMealPlan(),
      mpDraftRecipeId: "",
      mpDraftSlot: "Lunch",
      mpDraftServings: 1,
      mpSelectedDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      scaleMultiplier: 1,
      macroGoalProtein: 45,
      macroGoalCalories: 550,

      /* Grocery */
      groceryRecipeIds: [],
      groceryItems: [],
      groceryCustomItem: "",

      /* Settings UI */
      showApiKey: false
    };
  }

  async init(config = {}) {
    this.config = {
      appName: config.appName || "Mike's Culinary Kitchen",
      model: sanitizeModelId(config.model || localStorage.getItem(`${LS_PREFIX}model`) || DEFAULT_MODEL),
      getApiKey: config.getApiKey || (() => ""),
      collectionPrefix: config.collectionPrefix || DEFAULT_COLLECTION,
      firestore: config.firestore || null,
      firebaseConfig: config.firebaseConfig || null
    };
    this.storage = new KitchenStorage(this.config);

    const [recipes, savedGrocery, savedStations, savedSchedule, savedProfile, savedMealPlan, savedShifts] = await Promise.all([
      this.storage.loadRecipes(),
      this.storage.loadMeta("grocery", []),
      this.storage.loadMeta("stations", null),
      this.storage.loadMeta("oven_schedule", null),
      this.storage.loadMeta("house_profile", DEFAULT_HOUSE_PROFILE),
      this.storage.loadMeta("meal_plan", null),
      this.storage.loadMeta("blocked_shifts", null)
    ]);

    this.state.recipes = recipes;
    this.state.selectedRecipeId = recipes[0]?.id || "";
    this.state.mpDraftRecipeId = recipes[0]?.id || "";
    this.state.groceryItems = Array.isArray(savedGrocery) ? savedGrocery : [];
    this.state.stations = normalizeStations(savedStations);
    this.state.ovenSchedule = normalizeOvenSchedule(savedSchedule);
    this.state.houseProfile = typeof savedProfile === "string" ? savedProfile : DEFAULT_HOUSE_PROFILE;
    this.state.mealPlan = normalizeMealPlan(savedMealPlan);
    if (Array.isArray(savedShifts)) {
      this.state.blockedShifts = normalizeBlockedShifts(savedShifts);
    }

    this.render();
    this.bindRootEvents();
    this.startGlobalClock();
    this.attachLiveSync();

    this._onKeyDown = (ev) => {
      if (ev.key === "Escape") {
        if (this.state.modal) this.closeModal();
        else if (this.state.mobileNavOpen) { this.state.mobileNavOpen = false; this.render(); }
      }
    };
    this._onVisibility = () => {
      if (!document.hidden) this.syncTimerTick();
    };
    document.addEventListener("keydown", this._onKeyDown);
    document.addEventListener("visibilitychange", this._onVisibility);
  }

  attachLiveSync() {
    this.unsubs.forEach(fn => { try { fn(); } catch (_) {} });
    this.unsubs = [];
    if (!this.storage?.canSubscribe) return;

    const setLive = (flag) => {
      if (this.state.liveConnected !== flag) {
        this.state.liveConnected = flag;
        this.patchSyncPill();
      }
    };

    const unsubRecipes = this.storage.subscribeRecipes((remoteRecipes) => {
      this.state.recipes = remoteRecipes;
      if (!this.state.recipes.some(r => r.id === this.state.selectedRecipeId)) {
        this.state.selectedRecipeId = remoteRecipes[0]?.id || "";
      }
      if (!this.state.recipes.some(r => r.id === this.state.mpDraftRecipeId)) {
        this.state.mpDraftRecipeId = remoteRecipes[0]?.id || "";
      }
      this.safeRender();
    }, setLive);

    const unsubMeta = this.storage.subscribeMeta((docId, payload) => {
      if (docId === "grocery" && Array.isArray(payload)) {
        this.state.groceryItems = payload;
        if (this.state.tab === "grocery") this.safeRender();
      } else if (docId === "stations" && Array.isArray(payload)) {
        this.state.stations = normalizeStations(payload);
        this.patchTimerDisplays();
        if (this.state.tab === "timers") this.safeRender();
      } else if (docId === "oven_schedule") {
        this.state.ovenSchedule = normalizeOvenSchedule(payload);
        if (this.state.tab === "timers") this.safeRender();
      } else if (docId === "blocked_shifts" && Array.isArray(payload)) {
        this.state.blockedShifts = normalizeBlockedShifts(payload);
        if (this.state.tab === "timers") this.safeRender();
      } else if (docId === "house_profile" && typeof payload === "string") {
        this.state.houseProfile = payload;
      } else if (docId === "meal_plan") {
        this.state.mealPlan = normalizeMealPlan(payload);
        if (this.state.tab === "macros") this.safeRender();
      }
    }, setLive);

    this.unsubs.push(unsubRecipes, unsubMeta);
  }

  isUserEditing() {
    if (this.state.modal) return true;
    const active = this.shadowRoot?.activeElement;
    if (!active) return false;
    return /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName);
  }

  safeRender() {
    if (this.isUserEditing()) {
      this.pendingRemoteRender = true;
      this.patchTimerDisplays();
      return;
    }
    this.pendingRemoteRender = false;
    this.render();
  }

  patchSyncPill() {
    const pill = this.shadowRoot?.querySelector("#sync-pill-label");
    if (!pill) return;
    pill.textContent = this.state.liveConnected
      ? "Live Sync · Firestore"
      : (this.storage?.hasCloud ? "Firestore + Local" : "Local Vault");
  }

  scheduleStationSave() {
    clearTimeout(this.stationSaveTimer);
    this.stationSaveTimer = setTimeout(() => {
      this.storage.saveMeta("stations", this.state.stations);
    }, 420);
  }

  scheduleMealPlanSave() {
    clearTimeout(this.mealPlanSaveTimer);
    this.mealPlanSaveTimer = setTimeout(() => {
      this.storage.saveMeta("meal_plan", this.state.mealPlan);
    }, 420);
  }

  disconnectedCallback() {
    if (this.tickHandle) clearInterval(this.tickHandle);
    if (this.stationSaveTimer) clearTimeout(this.stationSaveTimer);
    if (this.mealPlanSaveTimer) clearTimeout(this.mealPlanSaveTimer);
    if (this._onKeyDown) document.removeEventListener("keydown", this._onKeyDown);
    if (this._onVisibility) document.removeEventListener("visibilitychange", this._onVisibility);
    this.unsubs.forEach(fn => { try { fn(); } catch (_) {} });
    this.unsubs = [];
    this.stopVoice();
    this.releaseWakeLock();
  }

  /* --- ANIMATED MODAL & DIALOG CONTROLLER --- */
  openModal(type, data = {}) {
    this.state.modal = { type, data };
    this.renderModal();
  }

  openConfirm({ title, message, confirmLabel = "Confirm", danger = true, onConfirm }) {
    this.pendingConfirmFn = onConfirm;
    this.openModal("confirm", { title, message, confirmLabel, danger });
  }

  closeModal() {
    const backdrop = this.shadowRoot.querySelector(".modal-backdrop");
    if (!backdrop) {
      this.state.modal = null;
      this.pendingConfirmFn = null;
      return;
    }
    backdrop.classList.add("closing");
    setTimeout(() => {
      this.state.modal = null;
      this.pendingConfirmFn = null;
      this.renderModal();
      if (this.pendingRemoteRender) {
        this.pendingRemoteRender = false;
        this.render();
      }
    }, 155);
  }

  /* --- API KEY, HOUSE PROFILE & GEMINI STRUCTURED JSON --- */
  getSavedApiKey() {
    const fromCfg = typeof this.config.getApiKey === "function" ? String(this.config.getApiKey() || "").trim() : "";
    if (fromCfg) return fromCfg;
    for (const k of [`${LS_PREFIX}gemini_api_key`, "mikes_culinary_kitchen_v2_gemini_api_key", "mikes_culinary_kitchen_v1_gemini_api_key", "terrasole_gemini_api_key", "gemini_api_key", "GEMINI_API_KEY"]) {
      const v = String(localStorage.getItem(k) || "").trim();
      if (v) return v;
    }
    return "";
  }

  getHouseProfileBlock() {
    const p = String(this.state.houseProfile || "").trim();
    if (!p) return "";
    return `\nHouse Kitchen Profile (always apply unless explicitly overridden):\n${p}\n`;
  }

  async loadLiveModelsIntoSelect() {
    const apiKey = this.getSavedApiKey();
    const sel = this.shadowRoot?.querySelector("#set-model");
    if (!apiKey || !sel) return;
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
      if (!res.ok) return;
      const data = await res.json();
      const rawModels = Array.isArray(data?.models) ? data.models : [];
      const usable = rawModels
        .filter(m =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes("generateContent") &&
          typeof m.name === "string" &&
          /^models\/gemini-(2\.5|[3-9])/.test(m.name) &&
          !/(embedding|tts|image|audio|live|computer-use|robotics|deep-research)/i.test(m.name)
        )
        .map(m => {
          const id = m.name.replace(/^models\//, "");
          return {
            id,
            label: m.displayName ? `${m.displayName} (${id})` : id
          };
        });
      if (!usable.length) return;
      usable.sort((a, b) => b.id.localeCompare(a.id, undefined, { numeric: true }));
      const liveSel = this.shadowRoot?.querySelector("#set-model");
      if (!liveSel) return;
      const current = sanitizeModelId(localStorage.getItem(`${LS_PREFIX}model`) || this.config.model || DEFAULT_MODEL);
      const selectedId = usable.some(m => m.id === current) ? current : usable[0].id;
      liveSel.innerHTML = usable.map(m =>
        `<option value="${esc(m.id)}" ${m.id === selectedId ? "selected" : ""}>${esc(m.label)}</option>`
      ).join("");
    } catch (_) {}
  }

  async callGeminiJSON(promptText, imageObj = null) {
    const apiKey = this.getSavedApiKey();
    if (!apiKey) {
      this.openModal("settings", { notice: "Add your Google AI Studio Gemini API Key to unlock AI features." });
      throw new Error("Add your Gemini API key in Settings.");
    }

    const parts = [{ text: promptText }];
    if (imageObj?.base64) {
      parts.push({ inlineData: { mimeType: imageObj.mimeType || "image/jpeg", data: imageObj.base64 } });
    }

    const activeModel = sanitizeModelId(localStorage.getItem(`${LS_PREFIX}model`) || this.config.model || DEFAULT_MODEL);
    const models = [...new Set([activeModel, DEFAULT_MODEL, FALLBACK_MODEL])];
    let lastErr = null;

    for (const model of models) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: { responseMimeType: "application/json" }
        })
      });

      if (!res.ok) {
        const errTxt = await res.text().catch(() => "");
        lastErr = new Error(`Gemini (${model}) HTTP ${res.status}: ${errTxt.slice(0, 120)}`);
        continue;
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("").trim() || "";
      const cleaned = rawText.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/, "").trim();
      return JSON.parse(cleaned);
    }
    throw lastErr || new Error("Gemini request failed.");
  }

  toast(msg) {
    const el = this.shadowRoot.querySelector("#mck-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
  }

  setBusy(flag, label = "") {
    this.state.busy = flag;
    this.state.busyLabel = label;
    this.render();
  }

  getSelectedRecipe() {
    return this.state.recipes.find(r => r.id === this.state.selectedRecipeId) || this.state.recipes[0] || null;
  }

  /* --- GLOBAL MULTI-BURNER & OVEN UTC EPOCH CLOCK --- */
  startGlobalClock() {
    if (this.tickHandle) clearInterval(this.tickHandle);
    this.tickHandle = setInterval(() => this.syncTimerTick(), 1000);
  }

  syncTimerTick() {
    const now = Date.now();
    let anyRunning = false;
    let triggeredAlert = false;

    for (const st of this.state.stations) {
      if (st.running) {
        anyRunning = true;
        const rem = getStationRemainingSec(st, now);
        st.remainingSec = rem;
        if (rem <= 0) {
          st.remainingSec = 0;
          st.running = false;
          st.endsAt = 0;
          st.alert = true;
          triggeredAlert = true;
        }
      }
    }

    if (triggeredAlert) {
      playKitchenChime();
      this.toast("ALERT: Station timer complete");
      this.storage.saveMeta("stations", this.state.stations);
      if (this.state.tab === "timers") this.safeRender();
    }
    if (anyRunning || triggeredAlert) this.patchTimerDisplays();
  }

  patchTimerDisplays() {
    const root = this.shadowRoot;
    const now = Date.now();
    for (const st of this.state.stations) {
      const rem = getStationRemainingSec(st, now);
      st.remainingSec = rem;
      const clock = root.querySelector(`[data-clock-id="${st.id}"]`);
      if (clock) clock.textContent = fmtClock(rem);
    }
    const active = this.state.stations.filter(s => s.running || s.alert || s.remainingSec > 0);
    const badge = root.querySelector("#sb-timer-badge");
    if (badge) {
      badge.textContent = active.length ? String(active.length) : "";
      badge.style.display = active.length ? "inline-block" : "none";
    }
    const strip = root.querySelector("#active-timers-strip");
    if (!strip) return;
    if (!active.length) {
      strip.classList.remove("show");
      strip.innerHTML = "";
      return;
    }
    strip.classList.add("show");
    strip.innerHTML = active.map(s => `
      <span class="mini-timer ${s.alert ? "alert" : ""}" data-jump-timers="1">
        <span>${s.kind === "oven" ? "OVN" : "BRN"}</span>
        <span>${esc(s.label)}${s.dish ? ` · ${esc(s.dish.slice(0, 18))}` : ""}</span>
        <strong>${fmtClock(s.remainingSec)}</strong>
      </span>
    `).join("");
  }

  assignTimerToStation(mins, dishLabel = "", preferredStation = "") {
    const sec = Math.max(60, Math.round(Number(mins) * 60));
    let target = this.state.stations.find(s => preferredStation && s.label.toLowerCase() === preferredStation.toLowerCase());
    if (!target) target = this.state.stations.find(s => !s.running && s.remainingSec === 0);
    if (!target) target = this.state.stations[0];
    target.totalSec = sec;
    target.remainingSec = sec;
    target.running = true;
    target.endsAt = Date.now() + sec * 1000;
    target.alert = false;
    if (dishLabel) target.dish = dishLabel.slice(0, 42);
    this.storage.saveMeta("stations", this.state.stations);
    this.patchTimerDisplays();
    this.toast(`${mins}m armed on ${target.label} (synced)`);
  }

  /* --- HANDS-FREE VOICE ENGINE --- */
  speak(text) {
    try {
      if (!("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.98;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  toggleVoice() {
    if (this.state.voiceActive) {
      this.stopVoice();
      this.render();
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      this.toast("Speech Recognition requires Chrome or Edge.");
      return;
    }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-US";
    rec.onresult = (ev) => {
      const last = ev.results[ev.results.length - 1];
      const cmd = String(last?.[0]?.transcript || "").trim().toLowerCase();
      if (!cmd) return;
      this.state.voiceLog = `Heard: "${cmd}"`;
      this.handleVoiceCommand(cmd);
    };
    rec.onerror = () => { this.state.voiceActive = false; this.render(); };
    rec.onend = () => {
      if (this.state.voiceActive) {
        try { rec.start(); } catch (_) { this.state.voiceActive = false; this.render(); }
      }
    };
    try {
      rec.start();
      this.recognition = rec;
      this.state.voiceActive = true;
      this.state.voiceLog = 'Listening… Say "Next", "Back", "Read", or "Timer 10 minutes"';
      this.render();
    } catch (_) {
      this.toast("Microphone permission denied.");
    }
  }

  stopVoice() {
    this.state.voiceActive = false;
    if (this.recognition) {
      try { this.recognition.onend = null; this.recognition.stop(); } catch (_) {}
      this.recognition = null;
    }
  }

  handleVoiceCommand(cmd) {
    const rcp = this.getSelectedRecipe();
    if (!rcp) return;
    const timerMatch = cmd.match(/(?:timer|set timer|start timer)\s+(?:for\s+)?(\d+)\s*(minute|min|second|sec)/i);
    if (timerMatch) {
      const val = Number(timerMatch[1]);
      const mins = /sec/i.test(timerMatch[2]) ? Math.max(0.5, val / 60) : val;
      this.assignTimerToStation(mins, rcp.title);
      this.speak(`Timer set for ${timerMatch[1]} ${timerMatch[2]}s.`);
      this.render();
      return;
    }
    if (/\b(next|forward|continue)\b/.test(cmd)) {
      this.state.cookStepIdx = Math.min(rcp.steps.length - 1, this.state.cookStepIdx + 1);
      this.render();
      this.speak(rcp.steps[this.state.cookStepIdx]?.text || "");
    } else if (/\b(back|previous|repeat)\b/.test(cmd)) {
      if (!/\brepeat\b/.test(cmd)) this.state.cookStepIdx = Math.max(0, this.state.cookStepIdx - 1);
      this.render();
      this.speak(rcp.steps[this.state.cookStepIdx]?.text || "");
    } else if (/\b(read|speak|step)\b/.test(cmd)) {
      this.speak(rcp.steps[this.state.cookStepIdx]?.text || "");
      this.render();
    } else {
      this.render();
    }
  }

  async toggleWakeLock() {
    if (this.state.wakeLockOn) {
      this.releaseWakeLock();
      this.render();
      return;
    }
    try {
      if (navigator.wakeLock?.request) {
        this.wakeLock = await navigator.wakeLock.request("screen");
        this.state.wakeLockOn = true;
        this.toast("Wake Lock armed for counter display");
      } else {
        this.toast("Wake Lock unsupported on this browser");
      }
    } catch (_) {
      this.toast("Could not engage Wake Lock");
    }
    this.render();
  }

  releaseWakeLock() {
    if (this.wakeLock) {
      try { this.wakeLock.release(); } catch (_) {}
      this.wakeLock = null;
    }
    this.state.wakeLockOn = false;
  }

  /* --- AI WORKFLOWS (WITH HOUSE PROFILE & SHIFT-AWARE SCHEDULING) --- */
  async runAiGenerateOrImport() {
    const promptInput = this.state.aiPrompt.trim();
    if (!promptInput && !this.state.aiPhoto) {
      this.toast("Enter a prompt, paste recipe text, or attach a photo.");
      return;
    }
    const modeDesc = this.state.aiMode === "import"
      ? "Clean up and structure the pasted raw recipe text or notes. Strip filler and normalize every ingredient with both US qty/unit AND exact gram weights."
      : this.state.aiMode === "photo"
        ? "Analyze the attached cookbook page, handwritten recipe, or fridge/ingredient photo. Extract or create one complete chef-grade recipe with exact US qty/unit AND gram weights."
        : "Create one complete, restaurant-caliber home recipe based on the user's request. Include exact US qty/unit AND gram weights for every ingredient.";

    const schemaPrompt = `${modeDesc}${this.getHouseProfileBlock()}
User input: ${promptInput || "(See attached photo)"}

Return ONLY valid JSON matching this exact shape:
{
  "title": "string",
  "category": "Weeknight | High-Protein | Italian | Holiday | Meal Prep | Baking | Sides",
  "tags": ["string"],
  "servings": 4,
  "prepMins": 15,
  "cookMins": 30,
  "ovenTempF": 0,
  "equipment": ["string"],
  "macros": { "calories": 450, "protein": 40, "carbs": 30, "fat": 16 },
  "ingredients": [
    { "name": "string", "qty": 1.5, "unit": "lb", "grams": 680, "aisle": "Produce | Meat & Seafood | Dairy & Eggs | Bakery | Pantry & Dry Goods | Spices & Oils | Frozen & Other" }
  ],
  "steps": [
    { "text": "Clear actionable instruction", "mins": 10, "station": "Prep | Front Left | Front Right | Back Left | Back Right | Oven 1 | Oven 2" }
  ],
  "notes": "Chef tip on technique, seasoning, or make-ahead prep"
}`;

    this.setBusy(true, this.state.aiPhoto ? "Scanning photo via Gemini Vision…" : "Synthesizing structured recipe…");
    try {
      const json = await this.callGeminiJSON(schemaPrompt, this.state.aiMode === "photo" ? this.state.aiPhoto : null);
      this.state.aiDraft = normalizeRecipe(json);
      this.toast("Recipe drafted — inspect & save to vault");
    } catch (e) {
      this.toast(e.message || "AI recipe synthesis failed.");
    } finally {
      this.setBusy(false);
    }
  }

  async runChefRiff() {
    const rcp = this.getSelectedRecipe();
    const request = this.state.cookRiffPrompt.trim();
    if (!rcp || !request) {
      this.toast("Enter a swap or riff directive first.");
      return;
    }
    const prompt = `You are a culinary R&D chef. Rebalance this recipe for the requested swap or riff while preserving salt/acid/fat/heat balance and adjusting cook times accurately.${this.getHouseProfileBlock()}
Original Recipe JSON: ${JSON.stringify(rcp)}
User Request: "${request}"

Return ONLY valid JSON:
{
  "summary": "2-sentence explanation of how flavors, technique, and cook time were rebalanced",
  "recipe": {
    "title": "string",
    "category": "string",
    "tags": ["string"],
    "servings": ${rcp.servings},
    "prepMins": ${rcp.prepMins},
    "cookMins": ${rcp.cookMins},
    "ovenTempF": ${rcp.ovenTempF},
    "equipment": ["string"],
    "macros": { "calories": 0, "protein": 0, "carbs": 0, "fat": 0 },
    "ingredients": [{ "name": "string", "qty": 1, "unit": "cup", "grams": 120, "aisle": "Produce" }],
    "steps": [{ "text": "string", "mins": 5, "station": "Front Right" }],
    "notes": "string"
  }
}`;

    this.setBusy(true, "Rebalancing flavor & timing ratios…");
    try {
      const res = await this.callGeminiJSON(prompt);
      const proposed = normalizeRecipe({ ...res.recipe, id: uid("rcp") });
      this.setBusy(false);
      this.openModal("diff", {
        heading: "Chef Riff — Diff Preview",
        summary: String(res.summary || "Recipe rebalanced."),
        original: rcp,
        proposed
      });
    } catch (e) {
      this.setBusy(false);
      this.toast(e.message || "Chef Riff failed.");
    }
  }

  async runMacroOptimizer() {
    const rcp = this.getSelectedRecipe();
    if (!rcp) return;
    const prompt = `Optimize this recipe to target approximately ${this.state.macroGoalProtein}g protein and <= ${this.state.macroGoalCalories} calories per serving without sacrificing restaurant-quality flavor. Provide dual US + gram weights.${this.getHouseProfileBlock()}
Recipe JSON: ${JSON.stringify(rcp)}

Return ONLY valid JSON:
{
  "summary": "Concise explanation of the exact swaps/ratios changed to hit the macro goal",
  "recipe": {
    "title": "string",
    "category": "High-Protein",
    "tags": ["High-Protein"],
    "servings": ${rcp.servings},
    "prepMins": ${rcp.prepMins},
    "cookMins": ${rcp.cookMins},
    "ovenTempF": ${rcp.ovenTempF},
    "equipment": ["string"],
    "macros": { "calories": 0, "protein": 0, "carbs": 0, "fat": 0 },
    "ingredients": [{ "name": "string", "qty": 1, "unit": "lb", "grams": 454, "aisle": "Meat & Seafood" }],
    "steps": [{ "text": "string", "mins": 5, "station": "Front Right" }],
    "notes": "string"
  }
}`;

    this.setBusy(true, "Optimizing protein & calorie density…");
    try {
      const res = await this.callGeminiJSON(prompt);
      const proposed = normalizeRecipe({ ...res.recipe, id: uid("rcp") });
      this.setBusy(false);
      this.openModal("diff", {
        heading: "High-Protein Macro Optimization — Diff Preview",
        summary: String(res.summary || "Macros optimized."),
        original: rcp,
        proposed
      });
    } catch (e) {
      this.setBusy(false);
      this.toast(e.message || "Macro optimizer failed.");
    }
  }

  async runOvenConflictResolver() {
    const chosen = this.state.recipes.filter(r => this.state.planRecipeIds.includes(r.id));
    if (!chosen.length && !this.state.planCustomNotes.trim()) {
      this.toast("Select at least one recipe or add custom dishes.");
      return;
    }

    const isMulti = this.state.planMode === "multiday";
    const shifts = isMulti
      ? this.state.blockedShifts
      : this.state.blockedShifts.filter(s => s.phase === "Day-Of");

    const shiftLines = shifts.length
      ? shifts.map(s => `- ${s.phase}: BLOCKED ${fmtTime12(s.start)} to ${fmtTime12(s.end)} (${s.label}) — ZERO active kitchen tasks allowed inside this window.`).join("\n")
      : "- None specified.";

    const modeInstructions = isMulti
      ? `Build a 3-phase multi-day prep and execution run sheet across:
1) "t48" (T-48h / 2 Days Out): brining, stock/sauce bases, hearty casserole assembly, washing/trimming hardy veg, and cold-holding.
2) "t24" (T-24h / 1 Day Out): par-cooking sides, chopping aromatics, cold salads/desserts, staging roasting pans, and covered fridge storage.
3) "day0" (Day-Of Execution): pulling cold dishes to temper, dual-oven roasting, rack sharing, covered-to-uncovered finishing, resting/carving windows, and landing every dish hot at ${fmtTime12(this.state.serveTime)}.
CRITICAL: Strictly respect every Blocked Work Shift window below—schedule prep ONLY before shift start or after shift end (with explicit cold-hold/reheat instructions in storageNote).`
      : `Build a single-phase Day-Of execution timeline ("day0") ending cleanly at ${fmtTime12(this.state.serveTime)}, strictly avoiding any Day-Of blocked windows below.`;

    const prompt = `You are an executive chef scheduling a home kitchen. ${modeInstructions}
Available Equipment: ${this.state.ovenCount} oven(s) (Oven 1${this.state.ovenCount >= 2 ? ", Oven 2" : ""}) and 4 stovetop burners (Front Left, Back Left, Front Right, Back Right).
Resolve oven temperature conflicts (assign distinct temps across Oven 1 and Oven 2, use covered baking/rack sharing, and schedule carving/resting windows so everything lands hot).${this.getHouseProfileBlock()}

Blocked Work Shift & Commute Windows (HARD BLACKOUTS):
${shiftLines}

Selected Recipes: ${JSON.stringify(chosen.map(r => ({
  title: r.title, prepMins: r.prepMins, cookMins: r.cookMins, ovenTempF: r.ovenTempF, notes: r.notes
})))}
Additional Custom Dishes / Roast Weights / Constraints: ${this.state.planCustomNotes || "None"}

Return ONLY valid JSON matching this exact shape:
{
  "mode": "${isMulti ? "multiday" : "day0"}",
  "serveTime": "${this.state.serveTime}",
  "strategy": "2-sentence overview of oven temp splits, rack sharing, resting windows, and how prep works around blocked work shifts",
  "ovenAssignments": [
    { "station": "Oven 1", "tempF": 350, "dishes": ["string"] }
  ],
  "phases": [
    {
      "key": "${isMulti ? "t48 | t24 | day0" : "day0"}",
      "label": "${isMulti ? "T-48h (2 Days Out)" : "Day-Of Execution"}",
      "windowNote": "Short cue of open prep window (e.g., Pre-shift 7:30–9:30 AM)",
      "tasks": [
        {
          "time": "8:00 AM",
          "station": "Prep | Oven 1 | Oven 2 | Front Left | Front Right | Back Left | Back Right | Rest / Hold",
          "dish": "string",
          "action": "Concrete step",
          "durationMins": 30,
          "storageNote": "Optional cold-hold, cover/uncover, or temper cue (empty string if none)"
        }
      ]
    }
  ]
}`;

    this.setBusy(true, isMulti ? "Building T-48h / T-24h / Day-Of shift-aware plan…" : "Resolving oven temps & resting windows…");
    try {
      const res = await this.callGeminiJSON(prompt);
      const clean = normalizeOvenSchedule({ ...res, mode: this.state.planMode, serveTime: this.state.serveTime });
      this.state.ovenSchedule = clean;
      this.state.schedulePhaseFilter = "all";
      await this.storage.saveMeta("oven_schedule", clean);
      this.toast(isMulti ? "Multi-day shift-aware run sheet built" : "Master oven timeline built");
    } catch (e) {
      this.toast(e.message || "Timeline synthesis failed.");
    } finally {
      this.setBusy(false);
    }
  }

  /* --- GROCERY MERGERS (SINGLE & FULL-WEEK MEAL PREP) --- */
  mergeScaledBatchesToGrocery(batches) {
    const merged = new Map();
    for (const { recipe, scale } of batches) {
      for (const ing of recipe.ingredients) {
        const key = `${ing.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}|${ing.unit.toLowerCase()}`;
        const addQty = (ing.qty || 0) * scale;
        const addGrams = (ing.grams || 0) * scale;
        const prev = merged.get(key);
        if (prev) {
          prev.qty = Number((prev.qty + addQty).toFixed(2));
          prev.grams = Math.round(prev.grams + addGrams);
          if (!prev.sources.includes(recipe.title)) prev.sources.push(recipe.title);
        } else {
          merged.set(key, {
            id: uid("grc"),
            name: ing.name,
            qty: Number(addQty.toFixed(2)),
            unit: ing.unit || "",
            grams: Math.round(addGrams),
            aisle: normalizeAisle(ing.aisle || ing.name),
            checked: false,
            sources: [recipe.title]
          });
        }
      }
    }
    const existingCustom = this.state.groceryItems.filter(i => i.isCustom && !i.checked);
    return [...merged.values(), ...existingCustom];
  }

  async buildGroceryFromSelected() {
    const chosen = this.state.recipes.filter(r => this.state.groceryRecipeIds.includes(r.id));
    if (!chosen.length) {
      this.toast("Select at least one recipe to merge.");
      return;
    }
    this.state.groceryItems = this.mergeScaledBatchesToGrocery(chosen.map(recipe => ({ recipe, scale: 1 })));
    await this.storage.saveMeta("grocery", this.state.groceryItems);
    this.toast(`Merged ${this.state.groceryItems.length} aisle items`);
    this.render();
  }

  async buildGroceryFromMealPlan() {
    const byId = new Map(this.state.recipes.map(r => [r.id, r]));
    const servingsByRecipe = new Map();
    let totalServings = 0;

    for (const day of MEAL_DAYS) {
      const entries = this.state.mealPlan.days[day] || [];
      for (const entry of entries) {
        if (!byId.has(entry.recipeId)) continue;
        const srv = Math.max(0.5, Number(entry.servings) || 1);
        servingsByRecipe.set(entry.recipeId, (servingsByRecipe.get(entry.recipeId) || 0) + srv);
        totalServings += srv;
      }
    }

    if (!servingsByRecipe.size) {
      this.toast("Slot at least one recipe onto the 7-day board first.");
      return;
    }

    const batches = [];
    for (const [rcpId, scheduledServings] of servingsByRecipe.entries()) {
      const recipe = byId.get(rcpId);
      const scale = scheduledServings / Math.max(1, Number(recipe.servings) || 1);
      batches.push({ recipe, scale });
    }

    this.state.groceryRecipeIds = [...servingsByRecipe.keys()];
    this.state.groceryItems = this.mergeScaledBatchesToGrocery(batches);
    await this.storage.saveMeta("grocery", this.state.groceryItems);
    this.state.tab = "grocery";
    this.toast(`Merged ${Number(totalServings.toFixed(1))} weekly servings → ${this.state.groceryItems.length} aisle items`);
    this.render();
  }

  /* --- JSON BACKUP & RESTORE --- */
  exportVaultJson() {
    const payload = {
      app: this.config.appName,
      version: "2.5",
      exportedAt: new Date().toISOString(),
      houseProfile: this.state.houseProfile,
      mealPlan: this.state.mealPlan,
      blockedShifts: this.state.blockedShifts,
      ovenSchedule: this.state.ovenSchedule,
      recipes: this.state.recipes,
      groceryItems: this.state.groceryItems
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `mikes_culinary_kitchen_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    this.toast("Backup exported (.json)");
  }

  async importVaultJson(file) {
    try {
      const parsed = JSON.parse(await file.text());
      const incoming = Array.isArray(parsed) ? parsed : (parsed.recipes || []);
      if (!incoming.length) throw new Error("No recipes found in JSON file.");
      const existingIds = new Set(this.state.recipes.map(r => r.id));
      let added = 0;
      for (const raw of incoming) {
        const clean = normalizeRecipe(raw);
        if (!existingIds.has(clean.id)) {
          this.state.recipes.unshift(clean);
          await this.storage.saveRecipe(clean, this.state.recipes);
          added++;
        }
      }
      if (typeof parsed.houseProfile === "string" && parsed.houseProfile.trim()) {
        this.state.houseProfile = parsed.houseProfile.trim();
        await this.storage.saveMeta("house_profile", this.state.houseProfile);
      }
      if (parsed.mealPlan && typeof parsed.mealPlan === "object") {
        this.state.mealPlan = normalizeMealPlan(parsed.mealPlan);
        await this.storage.saveMeta("meal_plan", this.state.mealPlan);
      }
      if (Array.isArray(parsed.blockedShifts)) {
        this.state.blockedShifts = normalizeBlockedShifts(parsed.blockedShifts);
        await this.storage.saveMeta("blocked_shifts", this.state.blockedShifts);
      }
      if (parsed.ovenSchedule && typeof parsed.ovenSchedule === "object") {
        this.state.ovenSchedule = normalizeOvenSchedule(parsed.ovenSchedule);
        await this.storage.saveMeta("oven_schedule", this.state.ovenSchedule);
      }
      this.toast(`Imported ${added} recipe${added === 1 ? "" : "s"}`);
      this.closeModal();
      this.render();
    } catch (e) {
      this.toast(`Import error: ${e.message}`);
    }
  }

  /* --- VIEW RENDERERS --- */
  renderVault() {
    const allTags = ["All", ...new Set(this.state.recipes.flatMap(r => [r.category, ...(r.tags || [])]).filter(Boolean))];
    const q = this.state.search.trim().toLowerCase();
    const filtered = this.state.recipes.filter(r => {
      const tagOk = this.state.activeTag === "All" || r.category === this.state.activeTag || (r.tags || []).includes(this.state.activeTag);
      if (!tagOk) return false;
      if (!q) return true;
      const hay = `${r.title} ${r.category} ${(r.tags || []).join(" ")} ${r.ingredients.map(i => i.name).join(" ")}`.toLowerCase();
      return hay.includes(q);
    });

    return `
      <div class="section-head">
        <div>
          <h2>Recipe Vault</h2>
          <div class="muted">${this.state.recipes.length} indexed recipes · Dual US & gram measurements</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary" data-switch-tab="ai_import">+ AI Recipe / Photo</button>
          <button class="btn" data-open-editor="new">+ Manual Recipe</button>
        </div>
      </div>

      <div class="filter-row">
        <div class="search-box">
          <input type="text" id="vault-search" placeholder="Filter by dish, protein, ingredient, or tag…" value="${esc(this.state.search)}">
        </div>
      </div>
      <div class="filter-row">
        ${allTags.slice(0, 12).map(t => `
          <button class="chip ${this.state.activeTag === t ? "active" : ""}" data-filter-tag="${esc(t)}">${esc(t)}</button>
        `).join("")}
      </div>

      ${!filtered.length ? `<div class="card"><p class="muted">No recipes match that filter. Launch <strong>AI Studio</strong> or click <strong>+ Manual Recipe</strong>.</p></div>` : `
        <div class="recipe-grid">
          ${filtered.map(r => `
            <article class="rcp-card">
              <div>
                <div class="rcp-meta" style="margin-bottom:8px;">
                  <span class="badge">${esc(r.category)}</span>
                  ${r.macros?.protein ? `<span class="badge badge-protein">${r.macros.protein}g P · ${r.macros.calories} kcal</span>` : ""}
                  ${r.ovenTempF ? `<span class="badge badge-oven">${r.ovenTempF}°F</span>` : ""}
                </div>
                <h3>${esc(r.title)}</h3>
                <div class="muted" style="margin-top:6px;font-family:var(--mono);font-size:0.78rem;">
                  PREP ${r.prepMins}M · COOK ${r.cookMins}M · SRV ${r.servings} · ${r.ingredients.length} ING
                </div>
              </div>
              <div class="rcp-actions">
                <button class="btn btn-primary btn-sm" data-open-cook="${esc(r.id)}">Cook</button>
                <button class="btn btn-sm" data-open-editor="${esc(r.id)}">Edit</button>
                <button class="btn btn-sm" data-open-scale="${esc(r.id)}">Macros</button>
                <button class="btn btn-sm" data-add-grocery="${esc(r.id)}">+ List</button>
                <button class="btn btn-ghost btn-sm" data-delete-rcp="${esc(r.id)}" title="Delete">✕</button>
              </div>
            </article>
          `).join("")}
        </div>
      `}
    `;
  }

  renderAiImport() {
    const d = this.state.aiDraft;
    return `
      <div class="section-head">
        <div>
          <h2>AI Studio & Vision Importer</h2>
          <div class="muted">Generate chef specs, sanitize raw blog text, or scan a cookbook page / fridge photo.</div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;">
        <div class="filter-row">
          <button class="chip ${this.state.aiMode === "generate" ? "active" : ""}" data-ai-mode="generate">Chef Generator</button>
          <button class="chip ${this.state.aiMode === "import" ? "active" : ""}" data-ai-mode="import">Clean Messy Text</button>
          <button class="chip ${this.state.aiMode === "photo" ? "active" : ""}" data-ai-mode="photo">Gemini Vision Photo</button>
        </div>

        ${this.state.aiMode === "photo" ? `
          <div style="margin-bottom:12px;">
            <label class="field-label">Capture or Upload Cookbook Page / Handwritten Card / Fridge</label>
            <input type="file" accept="image/*" capture="environment" id="ai-photo-input">
            ${this.state.aiPhoto?.previewUrl ? `<img class="photo-preview" src="${this.state.aiPhoto.previewUrl}" alt="Uploaded recipe preview">` : ""}
          </div>
        ` : ""}

        <label class="field-label">
          ${this.state.aiMode === "import" ? "Paste raw recipe text or rough notes" : this.state.aiMode === "photo" ? "Optional directive (e.g. boost protein to 50g, dual-oven split)" : "Dish specification"}
        </label>
        <textarea id="ai-prompt-input" placeholder="${
          this.state.aiMode === "import"
            ? "Paste messy notes or blog text—Gemini strips filler and normalizes exact gram weights + step timers…"
            : "E.g., High-protein Tuscan turkey meatballs with braised cannellini beans, 48g+ protein per serving, 35 min total…"
        }">${esc(this.state.aiPrompt)}</textarea>

        <div style="display:flex;gap:10px;align-items:center;margin-top:12px;flex-wrap:wrap;">
          <button class="btn btn-primary" data-run-ai="1" ${this.state.busy ? "disabled" : ""}>
            ${this.state.busy ? esc(this.state.busyLabel || "Processing…") : "Synthesize Recipe"}
          </button>
          ${d ? `<button class="btn btn-ghost btn-sm" data-clear-draft="1">Discard Draft</button>` : ""}
        </div>
      </div>

      ${d ? `
        <div class="card">
          <div class="section-head">
            <div>
              <div class="rcp-meta" style="margin-bottom:6px;">
                <span class="badge">${esc(d.category)}</span>
                <span class="badge badge-protein">${d.macros.protein}g P · ${d.macros.calories} kcal</span>
                ${d.ovenTempF ? `<span class="badge badge-oven">${d.ovenTempF}°F Oven</span>` : ""}
              </div>
              <h3>${esc(d.title)}</h3>
              <div class="muted">Serves ${d.servings} · Prep ${d.prepMins}m · Cook ${d.cookMins}m · ${d.macros.carbs}g C / ${d.macros.fat}g F</div>
            </div>
            <button class="btn btn-emerald" data-save-draft="1">Commit to Vault ✓</button>
          </div>

          <div class="grid-2">
            <div>
              <label class="field-label">Ingredients (${d.ingredients.length})</label>
              ${d.ingredients.map(i => `
                <div style="padding:6px 0;border-bottom:1px solid var(--border);font-size:0.88rem;">
                  <strong style="color:var(--amber-hi);">${fmtQty(i.qty)} ${esc(i.unit)}</strong>
                  ${i.grams ? `<span class="muted">(${i.grams}g)</span>` : ""} — ${esc(i.name)}
                </div>
              `).join("")}
            </div>
            <div>
              <label class="field-label">Execution Steps (${d.steps.length})</label>
              ${d.steps.map((s, idx) => `
                <div style="padding:7px 0;border-bottom:1px solid var(--border);font-size:0.88rem;">
                  <strong style="font-family:var(--mono);color:var(--amber-hi);">0${idx + 1}.</strong> ${esc(s.text)}
                  ${s.mins ? `<span class="badge" style="margin-left:6px;">${s.mins}m · ${esc(s.station)}</span>` : ""}
                </div>
              `).join("")}
              ${d.notes ? `<p class="muted" style="margin-top:10px;"><strong>Chef Note:</strong> ${esc(d.notes)}</p>` : ""}
            </div>
          </div>
        </div>
      ` : ""}
    `;
  }

  renderCookMode() {
    const rcp = this.getSelectedRecipe();
    if (!rcp) return `<div class="card"><p class="muted">Save or create a recipe first to engage Cook Mode.</p></div>`;
    const stepIdx = Math.max(0, Math.min(rcp.steps.length - 1, this.state.cookStepIdx));
    const step = rcp.steps[stepIdx] || { text: "No steps recorded.", mins: 0, station: "Prep" };

    return `
      <div class="section-head">
        <div style="flex:1;min-width:240px;">
          <label class="field-label">Active Dish Telemetry</label>
          <select id="cook-recipe-select">
            ${this.state.recipes.map(r => `<option value="${esc(r.id)}" ${r.id === rcp.id ? "selected" : ""}>${esc(r.title)}</option>`).join("")}
          </select>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn ${this.state.wakeLockOn ? "btn-emerald" : ""}" data-toggle-wakelock="1">
            ${this.state.wakeLockOn ? "Wake Lock: ON" : "Keep Awake"}
          </button>
          <button class="btn ${this.state.voiceActive ? "btn-primary" : ""}" data-toggle-voice="1">
            ${this.state.voiceActive ? "Stop Voice" : "Voice Control"}
          </button>
          <button class="btn" data-open-editor="${esc(rcp.id)}">Edit</button>
        </div>
      </div>

      <div class="voice-bar">
        <div>
          <span class="voice-dot ${this.state.voiceActive ? "live" : ""}"></span>
          <strong style="font-family:var(--mono);font-size:0.8rem;text-transform:uppercase;">${this.state.voiceActive ? "Mic Armed" : "Voice Standby"}</strong>
          <span class="muted" style="margin-left:8px;">${esc(this.state.voiceLog)}</span>
        </div>
        <button class="btn btn-sm" data-read-step="1">Read Step</button>
      </div>

      <div class="cook-layout">
        <div class="card">
          <div class="section-head" style="margin-bottom:8px;">
            <h3>Mise en Place</h3>
            <span class="badge">SRV ${rcp.servings}</span>
          </div>
          ${rcp.ingredients.map((ing, i) => {
            const key = `${rcp.id}_${i}`;
            const checked = Boolean(this.state.cookChecked[key]);
            return `
              <label class="check-row ${checked ? "done" : ""}">
                <input type="checkbox" data-cook-check="${esc(key)}" ${checked ? "checked" : ""}>
                <span>
                  <strong style="color:var(--amber-hi);">${fmtQty(ing.qty)} ${esc(ing.unit)}</strong>
                  ${ing.grams ? `<span class="muted">(${ing.grams}g)</span>` : ""}
                  ${esc(ing.name)}
                </span>
              </label>
            `;
          }).join("")}
        </div>

        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="cook-step-hero">
            <div class="step-counter">
              STEP 0${stepIdx + 1} / 0${rcp.steps.length} · ${esc(step.station || "Station")}
              ${rcp.ovenTempF ? ` · OVEN ${rcp.ovenTempF}°F` : ""}
            </div>
            <p class="step-text-xl">${esc(step.text)}</p>
            <div class="cook-controls">
              <button class="btn btn-lg" data-step-nav="-1" ${stepIdx === 0 ? "disabled" : ""}>← Prev</button>
              <button class="btn btn-primary btn-lg" data-step-nav="1" ${stepIdx >= rcp.steps.length - 1 ? "disabled" : ""}>Next Step →</button>
              ${step.mins > 0 ? `
                <button class="btn btn-emerald btn-lg" data-send-step-timer="${step.mins}" data-step-station="${esc(step.station)}">
                  Arm ${step.mins}m (${esc(step.station)})
                </button>
              ` : ""}
            </div>
          </div>

          <div class="card">
            <h3>Chef Riff & Smart Ingredient Swap</h3>
            <div class="muted" style="margin-bottom:10px;">Rebalance salt, acid, fat, heat, and timing live—preview changes side-by-side before saving.</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <input type="text" id="riff-input" style="flex:1;min-width:220px;" placeholder="E.g., No shallots (have red onion), swap white wine for broth, add Calabrian chili…" value="${esc(this.state.cookRiffPrompt)}">
              <button class="btn btn-primary" data-run-riff="1" ${this.state.busy ? "disabled" : ""}>
                ${this.state.busy ? "Rebalancing…" : "Run Chef Riff"}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  renderTimersAndOvens() {
    const sched = this.state.ovenSchedule;
    const now = Date.now();
    const isMulti = this.state.planMode === "multiday";
    const visibleShifts = isMulti
      ? this.state.blockedShifts
      : this.state.blockedShifts.filter(s => s.phase === "Day-Of");

    const allPhases = sched?.phases || [];
    const filteredPhases = this.state.schedulePhaseFilter === "all"
      ? allPhases
      : allPhases.filter(p => p.key === this.state.schedulePhaseFilter);

    return `
      <div class="section-head">
        <div>
          <h2>Burners & Dual-Oven Command</h2>
          <div class="muted">Live UTC-synced 4-burner & dual-oven clocks + T-48h / T-24h / Day-Of Shift-Aware Planner.</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-sm" data-add-station="1">+ Custom Timer</button>
          <button class="btn btn-danger btn-sm" data-reset-all-timers="1">Reset All</button>
        </div>
      </div>

      <div class="station-grid" style="margin-bottom:22px;">
        ${this.state.stations.map(st => {
          const rem = getStationRemainingSec(st, now);
          return `
          <div class="station-card ${st.kind} ${st.running ? "running" : ""} ${st.alert ? "alert" : ""}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong style="font-family:var(--mono);font-size:0.86rem;letter-spacing:0.06em;text-transform:uppercase;">
                ${st.kind === "oven" ? "🔥" : "●"} ${esc(st.label)}
              </strong>
              ${st.kind === "oven" ? `
                <div style="display:flex;align-items:center;gap:4px;">
                  <input type="number" data-st-temp="${esc(st.id)}" value="${st.tempF || 350}" style="width:76px;padding:4px 7px;font-family:var(--mono);font-size:0.82rem;">
                  <span class="muted" style="font-family:var(--mono);font-size:0.75rem;">°F</span>
                </div>
              ` : `<span class="badge">Burner</span>`}
            </div>
            <input type="text" data-st-dish="${esc(st.id)}" placeholder="Assign dish / pan…" value="${esc(st.dish)}" style="padding:7px 10px;font-size:0.84rem;">
            <div class="clock-big" data-clock-id="${esc(st.id)}">${fmtClock(rem)}</div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:center;">
              <button class="btn btn-sm" data-st-add="${esc(st.id)}" data-mins="1">+1m</button>
              <button class="btn btn-sm" data-st-add="${esc(st.id)}" data-mins="5">+5m</button>
              <button class="btn btn-sm" data-st-add="${esc(st.id)}" data-mins="15">+15m</button>
              <button class="btn btn-sm" data-st-add="${esc(st.id)}" data-mins="30">+30m</button>
            </div>
            <div style="display:flex;gap:6px;margin-top:2px;">
              <button class="btn ${st.running ? "btn-emerald" : "btn-primary"} btn-sm" style="flex:1;" data-st-toggle="${esc(st.id)}">
                ${st.alert ? "Silence" : st.running ? "Pause" : "Start"}
              </button>
              <button class="btn btn-sm" data-st-reset="${esc(st.id)}">Clear</button>
            </div>
          </div>
        `;
        }).join("")}
      </div>

      <div class="card">
        <div class="section-head">
          <div>
            <h3>AI Multi-Oven & Multi-Day Shift-Aware Planner</h3>
            <div class="muted">Splits T-48h / T-24h prep around blocked work shifts and resolves dual-oven temp conflicts back from serve time.</div>
          </div>
          <div class="filter-row" style="margin-bottom:0;">
            <button class="chip ${isMulti ? "active" : ""}" data-plan-mode="multiday">Multi-Day (T-48h / T-24h / Day-Of)</button>
            <button class="chip ${!isMulti ? "active" : ""}" data-plan-mode="day0">Day-Of Only</button>
          </div>
        </div>

        <div class="grid-3" style="margin-bottom:14px;">
          <div>
            <label class="field-label">Target Serve Time</label>
            <input type="time" id="plan-serve-time" value="${esc(this.state.serveTime)}">
          </div>
          <div>
            <label class="field-label">Active Ovens</label>
            <select id="plan-oven-count">
              <option value="1" ${this.state.ovenCount === 1 ? "selected" : ""}>1 Oven</option>
              <option value="2" ${this.state.ovenCount === 2 ? "selected" : ""}>2 Ovens (Dual)</option>
            </select>
          </div>
          <div style="display:flex;align-items:flex-end;">
            <button class="btn btn-primary" style="width:100%;" data-run-oven-ai="1" ${this.state.busy ? "disabled" : ""}>
              ${this.state.busy ? "Calculating…" : isMulti ? "Build Multi-Day Run Sheet" : "Build Day-Of Timeline"}
            </button>
          </div>
        </div>

        <div class="shift-panel">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
            <div>
              <label class="field-label" style="margin-bottom:2px;color:#FCA5A5;">Blocked Work Shift & Commute Windows (Hard Blackouts)</label>
              <div class="muted" style="font-size:0.78rem;">Gemini schedules zero kitchen prep inside these hours and routes make-ahead steps into open morning/late windows.</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-xs" data-shift-preset="hospitality">10a–10p (T-48h & T-24h)</button>
              <button class="btn btn-ghost btn-xs" data-shift-preset="clear">Clear All</button>
            </div>
          </div>

          <div class="filter-row" style="margin-bottom:10px;">
            ${!visibleShifts.length
              ? `<span class="muted" style="font-size:0.8rem;">No blocked windows active${!isMulti ? " for Day-Of" : ""}. Add a shift below if you're working around prep days.</span>`
              : visibleShifts.map(s => `
                <span class="shift-pill">
                  <span>${esc(s.phase)} · ${fmtTime12(s.start)}–${fmtTime12(s.end)} (${esc(s.label)})</span>
                  <button data-del-shift="${esc(s.id)}" title="Remove blackout">✕</button>
                </span>
              `).join("")}
          </div>

          <div class="grid-4" style="align-items:end;">
            <div>
              <label class="field-label">Day Window</label>
              <select id="sh-phase" style="padding:7px 9px;font-size:0.84rem;">
                ${(isMulti ? ["T-48h", "T-24h", "Day-Of"] : ["Day-Of"]).map(p => `<option value="${p}" ${this.state.shiftDraftPhase === p ? "selected" : ""}>${p}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="field-label">Blocked From / To</label>
              <div style="display:flex;gap:5px;">
                <input type="time" id="sh-start" value="${esc(this.state.shiftDraftStart)}" style="padding:7px 6px;font-size:0.82rem;">
                <input type="time" id="sh-end" value="${esc(this.state.shiftDraftEnd)}" style="padding:7px 6px;font-size:0.82rem;">
              </div>
            </div>
            <div>
              <label class="field-label">Label</label>
              <input type="text" id="sh-label" value="${esc(this.state.shiftDraftLabel)}" placeholder="Work Shift / Commute" style="padding:7px 9px;font-size:0.84rem;">
            </div>
            <div>
              <button class="btn btn-sm" style="width:100%;" data-add-shift="1">+ Add Blackout</button>
            </div>
          </div>
        </div>

        <label class="field-label">Select Vault Recipes</label>
        <div class="filter-row">
          ${this.state.recipes.map(r => {
            const on = this.state.planRecipeIds.includes(r.id);
            return `<button class="chip ${on ? "active" : ""}" data-toggle-plan-rcp="${esc(r.id)}">${esc(r.title)}${r.ovenTempF ? ` (${r.ovenTempF}°F)` : ""}</button>`;
          }).join("")}
        </div>

        <label class="field-label">Custom Dishes, Roast Weights & Constraints</label>
        <textarea id="plan-custom-notes" style="min-height:74px;" placeholder="E.g., 14 lb turkey + 6 lb turkey breast, scratch green bean casserole (45m prep, covered 30m + uncovered 10m), broccoli cauliflower casserole T-48h morning, maple Brussels sprouts, 45m carving rest…">${esc(this.state.planCustomNotes)}</textarea>

        ${sched && allPhases.length ? `
          <div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--border);">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px;">
              <p style="margin:0;flex:1;min-width:240px;line-height:1.48;">
                <strong style="color:var(--amber-hi);">EXECUTION STRATEGY:</strong> ${esc(sched.strategy || "")}
              </p>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button class="btn btn-sm" data-copy-schedule="1">Copy Run Sheet</button>
                <button class="btn btn-danger btn-sm" data-clear-schedule="1">Clear</button>
              </div>
            </div>

            ${Array.isArray(sched.ovenAssignments) && sched.ovenAssignments.length ? `
              <div class="filter-row">
                ${sched.ovenAssignments.map(a => `<span class="badge badge-oven">${esc(a.station)}${a.tempF ? ` @ ${a.tempF}°F` : ""} → ${esc((a.dishes || []).join(", "))}</span>`).join("")}
              </div>
            ` : ""}

            ${allPhases.length > 1 ? `
              <div class="filter-row" style="margin-bottom:8px;">
                <button class="chip ${this.state.schedulePhaseFilter === "all" ? "active" : ""}" data-sched-phase="all">All Phases</button>
                ${allPhases.map(p => {
                  const doneCount = p.tasks.filter(t => t.done).length;
                  return `<button class="chip ${this.state.schedulePhaseFilter === p.key ? "active" : ""}" data-sched-phase="${p.key}">${esc(p.short)} (${doneCount}/${p.tasks.length})</button>`;
                }).join("")}
              </div>
            ` : ""}

            ${filteredPhases.map(phase => {
              const doneCount = phase.tasks.filter(t => t.done).length;
              return `
                <div class="phase-block">
                  <div class="phase-block-head">
                    <div>
                      <span class="phase-title">${esc(phase.label)}</span>
                      ${phase.windowNote ? `<span class="muted" style="margin-left:10px;font-size:0.8rem;">${esc(phase.windowNote)}</span>` : ""}
                    </div>
                    <span class="badge ${doneCount === phase.tasks.length ? "badge-protein" : ""}">${doneCount}/${phase.tasks.length} DONE</span>
                  </div>
                  ${phase.tasks.map(t => `
                    <div class="timeline-item ${t.done ? "done" : ""}">
                      <input type="checkbox" data-sched-check="${esc(t.id)}" ${t.done ? "checked" : ""} aria-label="Mark task complete">
                      <div class="tl-time">${esc(t.time)}</div>
                      <div>
                        <strong>${esc(t.dish)}</strong> <span class="badge" style="margin-left:6px;">${esc(t.station)}</span>
                        <div class="muted tl-action" style="margin-top:3px;">${esc(t.action)}</div>
                        ${t.storageNote ? `<div class="tl-storage">↳ ${esc(t.storageNote)}</div>` : ""}
                      </div>
                      <div class="tl-arm-wrap">
                        ${t.durationMins > 0 ? `<button class="btn btn-emerald btn-sm" data-load-tl-task="${esc(t.id)}">Arm ${t.durationMins}m</button>` : ""}
                      </div>
                    </div>
                  `).join("")}
                </div>
              `;
            }).join("")}
          </div>
        ` : ""}
      </div>
    `;
  }

  renderMealPrepBoard() {
    const byId = new Map(this.state.recipes.map(r => [r.id, r]));
    const plan = this.state.mealPlan;
    const tPro = Math.max(1, Number(plan.targets.protein) || 200);
    const tCal = Math.max(1, Number(plan.targets.calories) || 2400);
    const draftRcpId = byId.has(this.state.mpDraftRecipeId)
      ? this.state.mpDraftRecipeId
      : (this.state.recipes[0]?.id || "");

    const daySummaries = MEAL_DAYS.map(day => {
      const entries = (plan.days[day] || []).filter(e => byId.has(e.recipeId));
      const totals = { calories: 0, protein: 0, carbs: 0, fat: 0, servings: 0 };
      for (const e of entries) {
        const r = byId.get(e.recipeId);
        const s = Number(e.servings) || 1;
        totals.calories += Math.round((r.macros.calories || 0) * s);
        totals.protein += Math.round((r.macros.protein || 0) * s);
        totals.carbs += Math.round((r.macros.carbs || 0) * s);
        totals.fat += Math.round((r.macros.fat || 0) * s);
        totals.servings += s;
      }
      return { day, entries, totals };
    });

    const plannedDays = daySummaries.filter(d => d.entries.length > 0);
    const avgPro = plannedDays.length ? Math.round(plannedDays.reduce((a, d) => a + d.totals.protein, 0) / plannedDays.length) : 0;
    const avgCal = plannedDays.length ? Math.round(plannedDays.reduce((a, d) => a + d.totals.calories, 0) / plannedDays.length) : 0;
    const totalWeekServings = Number(daySummaries.reduce((a, d) => a + d.totals.servings, 0).toFixed(1));

    return `
      <div class="card" style="margin-bottom:16px;">
        <div class="section-head" style="margin-bottom:14px;">
          <div>
            <h3>Weekly Targets & Fueling Telemetry</h3>
            <div class="muted">Live-synced 7-day macro planner with exact batch scaling into Grocery List.</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary" data-mp-push-grocery="1" ${totalWeekServings <= 0 ? "disabled" : ""}>Push Week to Grocery List (${totalWeekServings} srv)</button>
            <button class="btn btn-danger btn-sm" data-mp-clear-week="1" ${totalWeekServings <= 0 ? "disabled" : ""}>Clear Week</button>
          </div>
        </div>

        <div class="grid-4" style="margin-bottom:14px;">
          <div class="macro-box">
            <label class="field-label" style="margin-bottom:4px;">Daily Protein Goal (g)</label>
            <input type="number" id="mp-target-pro" value="${tPro}" style="text-align:center;font-family:var(--mono);font-weight:800;padding:6px;">
          </div>
          <div class="macro-box">
            <label class="field-label" style="margin-bottom:4px;">Daily Calorie Cap</label>
            <input type="number" id="mp-target-cal" value="${tCal}" style="text-align:center;font-family:var(--mono);font-weight:800;padding:6px;">
          </div>
          <div class="macro-box">
            <div class="macro-val" style="color:var(--emerald);">${avgPro}g</div>
            <div class="macro-lbl">Avg Protein (${plannedDays.length}/7d)</div>
          </div>
          <div class="macro-box">
            <div class="macro-val">${avgCal}</div>
            <div class="macro-lbl">Avg kcal / Planned Day</div>
          </div>
        </div>

        <div style="border-top:1px solid var(--border);padding-top:14px;">
          <label class="field-label">Batch-Slot Vault Recipe Across Days</label>
          <div class="grid-3" style="margin-bottom:10px;">
            <div>
              <select id="mp-pick-rcp">
                ${this.state.recipes.map(r => `<option value="${esc(r.id)}" ${r.id === draftRcpId ? "selected" : ""}>${esc(r.title)} (${r.macros.protein}g P · ${r.macros.calories} kcal)</option>`).join("")}
              </select>
            </div>
            <div style="display:flex;gap:8px;">
              <select id="mp-pick-slot" style="flex:1;">
                ${MEAL_SLOTS.map(s => `<option value="${esc(s)}" ${this.state.mpDraftSlot === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
              </select>
              <input type="number" id="mp-pick-srv" step="0.5" min="0.5" max="10" value="${this.state.mpDraftServings}" style="width:78px;font-family:var(--mono);text-align:center;" title="Servings per day">
            </div>
            <div>
              <button class="btn btn-emerald" style="width:100%;" data-mp-add="1">+ Slot to ${this.state.mpSelectedDays.length} Day${this.state.mpSelectedDays.length === 1 ? "" : "s"}</button>
            </div>
          </div>

          <div class="filter-row" style="margin-bottom:0;">
            ${MEAL_DAYS.map(d => {
              const on = this.state.mpSelectedDays.includes(d);
              return `<button class="chip ${on ? "active" : ""}" data-mp-day-pick="${d}">${d}</button>`;
            }).join("")}
            <button class="btn btn-ghost btn-xs" data-mp-preset="weekdays">Mon–Fri</button>
            <button class="btn btn-ghost btn-xs" data-mp-preset="all">All 7</button>
            <button class="btn btn-ghost btn-xs" data-mp-preset="clear">None</button>
          </div>
        </div>
      </div>

      <div class="mp-grid">
        ${daySummaries.map(({ day, entries, totals }, idx) => {
          const proPct = Math.min(100, Math.round((totals.protein / tPro) * 100));
          const calPct = Math.min(100, Math.round((totals.calories / tCal) * 100));
          const hitPro = totals.protein >= tPro * 0.9;
          const overCal = totals.calories > tCal * 1.05;
          const cardClass = overCal ? "over-cal" : (hitPro ? "hit-target" : "");
          const nextDay = MEAL_DAYS[idx + 1] || "";

          return `
            <section class="mp-day-card ${cardClass}">
              <div class="mp-day-head">
                <div style="display:flex;align-items:center;gap:8px;">
                  <span class="mp-day-title">${day}</span>
                  <span class="badge">${entries.length} ${entries.length === 1 ? "meal" : "meals"}</span>
                </div>
                <div style="display:flex;gap:4px;">
                  ${entries.length && nextDay ? `<button class="btn btn-ghost btn-xs" data-mp-copy-next="${day}" title="Copy ${day} to ${nextDay}">→ ${nextDay}</button>` : ""}
                  ${entries.length ? `<button class="btn btn-ghost btn-xs" data-mp-clear-day="${day}" title="Clear ${day}">✕</button>` : ""}
                </div>
              </div>

              <div class="mp-bars">
                <div class="mp-bar-row">
                  <div class="mp-bar-meta">
                    <span style="color:${hitPro ? "var(--emerald)" : "var(--amber-hi)"};">PROTEIN ${totals.protein}g / ${tPro}g</span>
                    <span class="muted">${Math.round((totals.protein / tPro) * 100)}%</span>
                  </div>
                  <div class="mp-bar-track"><div class="mp-bar-fill ${hitPro ? "ok" : ""}" style="width:${proPct}%;"></div></div>
                </div>
                <div class="mp-bar-row">
                  <div class="mp-bar-meta">
                    <span style="color:${overCal ? "#FCA5A5" : "var(--ink)"};">CALORIES ${totals.calories} / ${tCal}</span>
                    <span class="muted">${totals.carbs}g C · ${totals.fat}g F</span>
                  </div>
                  <div class="mp-bar-track"><div class="mp-bar-fill ${overCal ? "over" : ""}" style="width:${calPct}%;"></div></div>
                </div>
              </div>

              ${!entries.length ? `<div class="muted" style="font-size:0.82rem;padding:6px 2px;">No meals slotted. Pick ${day} above to batch-assign.</div>` : `
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${entries.map(e => {
                    const r = byId.get(e.recipeId);
                    const s = Number(e.servings) || 1;
                    const ep = Math.round((r.macros.protein || 0) * s);
                    const ec = Math.round((r.macros.calories || 0) * s);
                    return `
                      <div class="mp-entry">
                        <div class="mp-entry-top">
                          <div>
                            <span class="badge" style="margin-bottom:4px;display:inline-block;">${esc(e.slot)}</span>
                            <div><button class="mp-entry-title" data-open-cook="${esc(r.id)}" title="Open in Cook Mode">${esc(r.title)}</button></div>
                          </div>
                          <button class="btn btn-ghost btn-xs" data-mp-del="${esc(e.id)}" data-day="${day}" title="Remove">✕</button>
                        </div>
                        <div class="mp-entry-foot">
                          <span class="badge badge-protein">${ep}g P · ${ec} kcal</span>
                          <div class="mp-stepper">
                            <button class="btn btn-xs" data-mp-adj="${esc(e.id)}" data-day="${day}" data-delta="-0.5">−</button>
                            <span style="min-width:44px;text-align:center;color:var(--amber-hi);font-weight:800;">${s} srv</span>
                            <button class="btn btn-xs" data-mp-adj="${esc(e.id)}" data-day="${day}" data-delta="0.5">+</button>
                          </div>
                        </div>
                      </div>
                    `;
                  }).join("")}
                </div>
              `}
            </section>
          `;
        }).join("")}
      </div>
    `;
  }

  renderMacrosScaler() {
    const rcp = this.getSelectedRecipe();
    const isBoard = this.state.macroSubTab !== "scaler";

    const headerHtml = `
      <div class="section-head">
        <div>
          <h2>Protein & Macro Command</h2>
          <div class="muted">7-day meal-prep macro targeting, precision batch scaling, and AI protein optimization.</div>
        </div>
        <div class="filter-row" style="margin-bottom:0;">
          <button class="chip ${isBoard ? "active" : ""}" data-macro-view="board">7-Day Prep Board</button>
          <button class="chip ${!isBoard ? "active" : ""}" data-macro-view="scaler">Batch Scaler & AI</button>
        </div>
      </div>
    `;

    if (!this.state.recipes.length) {
      return `${headerHtml}<div class="card"><p class="muted">Save a recipe first to build your weekly prep board or scale macros.</p></div>`;
    }

    if (isBoard) {
      return `${headerHtml}${this.renderMealPrepBoard()}`;
    }

    const mult = Math.max(0.25, Number(this.state.scaleMultiplier) || 1);
    const scaledServings = Number((rcp.servings * mult).toFixed(1));

    return `
      ${headerHtml}
      <div class="grid-2">
        <div class="card">
          <label class="field-label">Select Recipe</label>
          <select id="macro-recipe-select" style="margin-bottom:12px;">
            ${this.state.recipes.map(r => `<option value="${esc(r.id)}" ${r.id === rcp.id ? "selected" : ""}>${esc(r.title)}</option>`).join("")}
          </select>

          <label class="field-label">Batch Multiplier (${mult}x → ${scaledServings} servings)</label>
          <div class="filter-row">
            ${[0.5, 1, 1.5, 2, 3].map(m => `
              <button class="chip ${Math.abs(mult - m) < 0.01 ? "active" : ""}" data-set-mult="${m}">${m}x</button>
            `).join("")}
            <input type="number" step="0.25" min="0.25" max="10" id="custom-mult-input" value="${mult}" style="width:82px;padding:5px 8px;font-family:var(--mono);font-size:0.8rem;" title="Custom multiplier">
          </div>

          <div class="grid-4" style="margin:12px 0;">
            <div class="macro-box"><div class="macro-val">${rcp.macros.calories}</div><div class="macro-lbl">kcal / srv</div></div>
            <div class="macro-box"><div class="macro-val" style="color:var(--emerald);">${rcp.macros.protein}g</div><div class="macro-lbl">Protein</div></div>
            <div class="macro-box"><div class="macro-val">${rcp.macros.carbs}g</div><div class="macro-lbl">Carbs</div></div>
            <div class="macro-box"><div class="macro-val">${rcp.macros.fat}g</div><div class="macro-lbl">Fat</div></div>
          </div>

          <label class="field-label">Scaled Spec (${mult}x Batch)</label>
          ${rcp.ingredients.map(i => `
            <div style="padding:6px 0;border-bottom:1px solid var(--border);font-size:0.88rem;">
              <strong style="color:var(--amber-hi);">${fmtQty(i.qty * mult)} ${esc(i.unit)}</strong>
              ${i.grams ? `<span class="muted">(${Math.round(i.grams * mult)}g)</span>` : ""} — ${esc(i.name)}
            </div>
          `).join("")}
        </div>

        <div class="card">
          <h3>AI High-Protein Macro Optimizer</h3>
          <div class="muted" style="margin-bottom:14px;">Re-engineers lean protein density and calorie caps per serving, then opens a side-by-side Diff Preview modal.</div>

          <div class="grid-2" style="margin-bottom:14px;">
            <div>
              <label class="field-label">Target Protein (g / srv)</label>
              <input type="number" id="macro-goal-protein" value="${this.state.macroGoalProtein}">
            </div>
            <div>
              <label class="field-label">Max Calories (kcal / srv)</label>
              <input type="number" id="macro-goal-cal" value="${this.state.macroGoalCalories}">
            </div>
          </div>

          <button class="btn btn-primary" data-run-macro-ai="1" ${this.state.busy ? "disabled" : ""}>
            ${this.state.busy ? "Optimizing…" : "Optimize & Preview Diff"}
          </button>
        </div>
      </div>
    `;
  }

  renderGrocery() {
    const grouped = new Map();
    for (const a of AISLE_ORDER) grouped.set(a, []);
    for (const item of this.state.groceryItems) {
      const a = normalizeAisle(item.aisle);
      if (!grouped.has(a)) grouped.set(a, []);
      grouped.get(a).push(item);
    }

    return `
      <div class="section-head">
        <div>
          <h2>Aisle-Grouped Grocery Builder</h2>
          <div class="muted">Merge duplicate ingredients across recipes or push your full 7-day meal-prep board.</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-sm" data-copy-grocery="1">Copy Unchecked</button>
          <button class="btn btn-danger btn-sm" data-clear-checked="1">Clear Checked</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;">
        <label class="field-label">Select Recipes for Grocery Run</label>
        <div class="filter-row">
          ${this.state.recipes.map(r => {
            const on = this.state.groceryRecipeIds.includes(r.id);
            return `<button class="chip ${on ? "active" : ""}" data-toggle-grc-rcp="${esc(r.id)}">${esc(r.title)}</button>`;
          }).join("")}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary" data-build-grocery="1">Build / Merge Aisle List</button>
          <input type="text" id="grocery-custom-input" style="flex:1;min-width:200px;" placeholder="Quick add extra item (e.g., Kosher salt, heavy foil)…" value="${esc(this.state.groceryCustomItem)}">
          <button class="btn" data-add-custom-grc="1">+ Add Item</button>
        </div>
      </div>

      ${!this.state.groceryItems.length ? `<div class="card"><p class="muted">No active grocery items. Pick recipes above or tap <strong>Push Week to Grocery List</strong> on your 7-Day Prep Board.</p></div>` : `
        ${[...grouped.entries()].filter(([, list]) => list.length > 0).map(([aisle, list]) => `
          <div class="aisle-card">
            <h3 class="aisle-title">${esc(aisle)} · ${list.length}</h3>
            ${list.map(it => `
              <label class="check-row ${it.checked ? "done" : ""}">
                <input type="checkbox" data-grc-check="${esc(it.id)}" ${it.checked ? "checked" : ""}>
                <span>
                  ${it.qty ? `<strong style="color:var(--amber-hi);">${fmtQty(it.qty)} ${esc(it.unit)}</strong> ` : ""}
                  ${it.grams ? `<span class="muted">(${it.grams}g)</span> ` : ""}
                  ${esc(it.name)}
                </span>
              </label>
            `).join("")}
          </div>
        `).join("")}
      `}
    `;
  }

  /* --- MODAL RENDERER (DOM-ISOLATED FOR SILKY ANIMATIONS) --- */
  renderModal() {
    const host = this.shadowRoot.querySelector("#mck-modal-root");
    if (!host) return;
    const m = this.state.modal;
    if (!m) { host.innerHTML = ""; return; }

    if (m.type === "confirm") {
      const { title, message, confirmLabel, danger } = m.data;
      host.innerHTML = `
        <div class="modal-backdrop" data-modal-backdrop="1">
          <div class="modal-box sm" role="dialog" aria-modal="true">
            <div class="modal-head">
              <span class="modal-title">${esc(title || "Confirm Action")}</span>
              <button class="icon-btn" data-close-modal="1">✕</button>
            </div>
            <div class="modal-body">
              <p style="margin:0;line-height:1.5;">${esc(message)}</p>
            </div>
            <div class="modal-foot">
              <button class="btn" data-close-modal="1">Cancel</button>
              <button class="btn ${danger ? "btn-danger" : "btn-primary"}" data-confirm-ok="1">${esc(confirmLabel || "Confirm")}</button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (m.type === "settings") {
      const savedKey = this.getSavedApiKey();
      const savedModel = sanitizeModelId(localStorage.getItem(`${LS_PREFIX}model`) || this.config.model || DEFAULT_MODEL);
      const modelOptions = STATIC_MODEL_OPTIONS.some(o => o.id === savedModel)
        ? STATIC_MODEL_OPTIONS
        : [{ id: savedModel, label: `${savedModel} (Saved)` }, ...STATIC_MODEL_OPTIONS];

      host.innerHTML = `
        <div class="modal-backdrop" data-modal-backdrop="1">
          <div class="modal-box" role="dialog" aria-modal="true">
            <div class="modal-head">
              <span class="modal-title">System Settings & Vault Sync</span>
              <button class="icon-btn" data-close-modal="1">✕</button>
            </div>
            <div class="modal-body">
              ${m.data?.notice ? `<div class="badge badge-oven" style="padding:8px 10px;text-transform:none;">${esc(m.data.notice)}</div>` : ""}

              <div>
                <label class="field-label">Google AI Studio Gemini API Key (Stored Locally)</label>
                <div style="display:flex;gap:8px;">
                  <input type="${this.state.showApiKey ? "text" : "password"}" id="set-api-key" placeholder="AIzaSy..." value="${esc(savedKey)}">
                  <button class="btn btn-sm" data-toggle-key-vis="1">${this.state.showApiKey ? "Hide" : "Show"}</button>
                </div>
              </div>

              <div>
                <label class="field-label">Gemini Model</label>
                <select id="set-model">
                  ${modelOptions.map(o => `<option value="${esc(o.id)}" ${savedModel === o.id ? "selected" : ""}>${esc(o.label)}</option>`).join("")}
                </select>
              </div>

              <div>
                <label class="field-label">House Kitchen Profile (Auto-Injected Into All AI Prompts · Cloud Synced)</label>
                <textarea id="set-house-profile" style="min-height:84px;" placeholder="Equipment, protein targets, flavor rules, dietary notes…">${esc(this.state.houseProfile)}</textarea>
              </div>

              <div style="border-top:1px solid var(--border);padding-top:14px;">
                <label class="field-label">Storage & Portable JSON Backup</label>
                <div class="muted" style="margin-bottom:10px;">
                  Active Backend: <strong style="color:var(--emerald);">${this.state.liveConnected ? "Firebase Live Sync (onSnapshot) + Offline PWA" : this.storage?.hasCloud ? "Firebase Firestore + Local Mirror" : "Local Browser Vault + Portable JSON"}</strong>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button class="btn btn-sm" data-export-json="1">Export Vault (.json)</button>
                  <label class="btn btn-sm" style="cursor:pointer;">Import Vault (.json)<input type="file" accept=".json" data-import-json="1" style="display:none;"></label>
                </div>
              </div>
            </div>
            <div class="modal-foot">
              <button class="btn" data-close-modal="1">Close</button>
              <button class="btn btn-primary" data-save-settings="1">Save Settings</button>
            </div>
          </div>
        </div>
      `;
      this.loadLiveModelsIntoSelect();
      return;
    }

    if (m.type === "editor") {
      const r = m.data?.recipe || null;
      const ingLines = r ? r.ingredients.map(i => `${i.qty || ""} | ${i.unit || ""} | ${i.grams || ""} | ${i.name} | ${i.aisle}`).join("\n") : "";
      const stepLines = r ? r.steps.map(s => `${s.mins || 0} | ${s.station || "Prep"} | ${s.text}`).join("\n") : "";
      host.innerHTML = `
        <div class="modal-backdrop" data-modal-backdrop="1">
          <div class="modal-box lg" role="dialog" aria-modal="true">
            <div class="modal-head">
              <span class="modal-title">${r ? "Edit Recipe" : "New Manual Recipe"}</span>
              <button class="icon-btn" data-close-modal="1">✕</button>
            </div>
            <div class="modal-body">
              <div class="grid-2">
                <div>
                  <label class="field-label">Recipe Title</label>
                  <input type="text" id="ed-title" value="${esc(r?.title || "")}" placeholder="E.g., Cast-Iron Herb Ribeye">
                </div>
                <div>
                  <label class="field-label">Category</label>
                  <input type="text" id="ed-cat" value="${esc(r?.category || "Weeknight")}" placeholder="High-Protein, Italian, Holiday…">
                </div>
              </div>

              <div class="grid-4">
                <div><label class="field-label">Servings</label><input type="number" id="ed-srv" value="${r?.servings ?? 4}"></div>
                <div><label class="field-label">Prep (m)</label><input type="number" id="ed-prep" value="${r?.prepMins ?? 15}"></div>
                <div><label class="field-label">Cook (m)</label><input type="number" id="ed-cook" value="${r?.cookMins ?? 25}"></div>
                <div><label class="field-label">Oven (°F)</label><input type="number" id="ed-oven" value="${r?.ovenTempF ?? 0}"></div>
              </div>

              <div class="grid-4">
                <div><label class="field-label">Calories</label><input type="number" id="ed-cal" value="${r?.macros?.calories ?? 0}"></div>
                <div><label class="field-label">Protein (g)</label><input type="number" id="ed-pro" value="${r?.macros?.protein ?? 0}"></div>
                <div><label class="field-label">Carbs (g)</label><input type="number" id="ed-carb" value="${r?.macros?.carbs ?? 0}"></div>
                <div><label class="field-label">Fat (g)</label><input type="number" id="ed-fat" value="${r?.macros?.fat ?? 0}"></div>
              </div>

              <div>
                <label class="field-label">Ingredients (one per line: qty | unit | grams | name | aisle — or plain text)</label>
                <textarea id="ed-ing" style="font-family:var(--mono);font-size:0.8rem;">${esc(ingLines)}</textarea>
              </div>

              <div>
                <label class="field-label">Steps (one per line: mins | station | instruction — or plain text)</label>
                <textarea id="ed-steps" style="font-family:var(--mono);font-size:0.8rem;">${esc(stepLines)}</textarea>
              </div>

              <div>
                <label class="field-label">Chef Notes</label>
                <input type="text" id="ed-notes" value="${esc(r?.notes || "")}" placeholder="Make-ahead tips, plating, resting cues…">
              </div>
            </div>
            <div class="modal-foot">
              <button class="btn" data-close-modal="1">Cancel</button>
              <button class="btn btn-primary" data-save-editor="${esc(r?.id || "new")}">Save Recipe ✓</button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (m.type === "diff") {
      const { heading, summary, original, proposed } = m.data;
      const dPro = (proposed.macros.protein || 0) - (original.macros.protein || 0);
      const dCal = (proposed.macros.calories || 0) - (original.macros.calories || 0);
      host.innerHTML = `
        <div class="modal-backdrop" data-modal-backdrop="1">
          <div class="modal-box lg" role="dialog" aria-modal="true">
            <div class="modal-head">
              <span class="modal-title">${esc(heading || "AI Diff Preview")}</span>
              <button class="icon-btn" data-close-modal="1">✕</button>
            </div>
            <div class="modal-body">
              <div style="background:var(--amber-dim);border-left:3px solid var(--amber);padding:10px 12px;font-size:0.9rem;">
                <strong style="color:var(--amber-hi);">REBALANCE SUMMARY:</strong> ${esc(summary)}
              </div>

              <div class="grid-2">
                <div class="diff-col">
                  <label class="field-label">Original · ${esc(original.title)}</label>
                  <div class="rcp-meta" style="margin-bottom:10px;">
                    <span class="badge">${original.macros.calories} kcal</span>
                    <span class="badge">${original.macros.protein}g P</span>
                    <span class="badge">${original.macros.carbs}g C</span>
                    <span class="badge">${original.macros.fat}g F</span>
                  </div>
                  ${original.ingredients.map(i => `<div class="muted" style="font-size:0.82rem;padding:3px 0;border-bottom:1px solid var(--border);">${fmtQty(i.qty)} ${esc(i.unit)} ${esc(i.name)}</div>`).join("")}
                </div>

                <div class="diff-col proposed">
                  <label class="field-label" style="color:var(--emerald);">Proposed · ${esc(proposed.title)}</label>
                  <div class="rcp-meta" style="margin-bottom:10px;">
                    <span class="badge">${proposed.macros.calories} kcal (${dCal >= 0 ? "+" : ""}${dCal})</span>
                    <span class="badge badge-protein">${proposed.macros.protein}g P (${dPro >= 0 ? "+" : ""}${dPro}g)</span>
                    <span class="badge">${proposed.macros.carbs}g C</span>
                    <span class="badge">${proposed.macros.fat}g F</span>
                  </div>
                  ${proposed.ingredients.map(i => `<div style="font-size:0.82rem;padding:3px 0;border-bottom:1px solid var(--border);"><strong style="color:var(--amber-hi);">${fmtQty(i.qty)} ${esc(i.unit)}</strong> ${i.grams ? `(${i.grams}g)` : ""} ${esc(i.name)}</div>`).join("")}
                </div>
              </div>
            </div>
            <div class="modal-foot">
              <button class="btn" data-close-modal="1">Dismiss</button>
              <button class="btn" data-commit-diff="replace">Overwrite Original</button>
              <button class="btn btn-primary" data-commit-diff="new">Save as New Version ✓</button>
            </div>
          </div>
        </div>
      `;
    }
  }

  /* --- MAIN SHELL RENDERER --- */
  render() {
    const navItems = [
      ["vault", "Recipe Vault"],
      ["ai_import", "AI Studio & Photo"],
      ["cook_mode", "Cook Mode"],
      ["timers", "Burners & Ovens"],
      ["macros", "Protein & Macros"],
      ["grocery", "Grocery List"]
    ];
    const currentLabel = navItems.find(([id]) => id === this.state.tab)?.[1] || "Kitchen OS";

    let bodyHtml = "";
    if (this.state.tab === "vault") bodyHtml = this.renderVault();
    else if (this.state.tab === "ai_import") bodyHtml = this.renderAiImport();
    else if (this.state.tab === "cook_mode") bodyHtml = this.renderCookMode();
    else if (this.state.tab === "timers") bodyHtml = this.renderTimersAndOvens();
    else if (this.state.tab === "macros") bodyHtml = this.renderMacrosScaler();
    else if (this.state.tab === "grocery") bodyHtml = this.renderGrocery();

    const frameClasses = [
      "app-frame",
      this.state.sidebarCollapsed ? "collapsed" : "",
      this.state.mobileNavOpen ? "mobile-open" : ""
    ].filter(Boolean).join(" ");

    const syncLabel = this.state.liveConnected
      ? "Live Sync · Firestore"
      : (this.storage?.hasCloud ? "Firestore + Local" : "Local Vault");

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="${frameClasses}">
        <div class="mobile-scrim" data-close-mobile-nav="1"></div>

        <aside class="sidebar" aria-label="Primary Navigation">
          <div class="sb-head">
            <div class="sb-brand">
              <div class="sb-mark">MK</div>
              <div class="sb-title-wrap">
                <div class="sb-title">Mike's Kitchen</div>
                <div class="sb-sub">Culinary OS v2.5</div>
              </div>
            </div>
            <button class="icon-btn desktop-collapse-btn" data-toggle-sidebar="1" title="${this.state.sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}">
              ${this.state.sidebarCollapsed ? ICONS.expand : ICONS.collapse}
            </button>
          </div>

          <nav class="sb-nav">
            ${navItems.map(([id, label]) => `
              <button class="nav-item ${this.state.tab === id ? "active" : ""}" data-tab="${id}" title="${esc(label)}">
                ${ICONS[id]}
                <span class="nav-label">${esc(label)}</span>
                ${id === "timers" ? `<span id="sb-timer-badge" class="nav-badge" style="display:none;"></span>` : ""}
              </button>
            `).join("")}
          </nav>

          <div class="sb-foot">
            <button class="nav-item" data-open-settings="1" title="Settings & API Key">
              ${ICONS.settings}
              <span class="nav-label">Settings & Sync</span>
            </button>
          </div>
        </aside>

        <div class="workspace">
          <header class="topbar">
            <div class="topbar-row">
              <div class="view-crumb">
                <button class="icon-btn mobile-menu-btn" data-open-mobile-nav="1" title="Open menu">${ICONS.menu}</button>
                <span class="crumb-tag">OS // 2.5</span>
                <span class="crumb-title">${esc(currentLabel)}</span>
              </div>
              <div class="status-group">
                <span class="sync-pill">
                  <span class="sync-dot"></span>
                  <span id="sync-pill-label">${syncLabel}</span>
                </span>
                <button class="btn btn-sm" data-open-settings="1">API / Backup</button>
              </div>
            </div>
            <div id="active-timers-strip" class="active-timers-strip"></div>
          </header>

          <main class="main">${bodyHtml}</main>
        </div>

        <div id="mck-modal-root"></div>
        <div id="mck-toast" class="toast"></div>
      </div>
    `;
    this.patchTimerDisplays();
    this.renderModal();
  }

  /* --- DELEGATED EVENT WIRING --- */
  bindRootEvents() {
    const root = this.shadowRoot;

    root.addEventListener("input", (ev) => {
      const t = ev.target;
      if (t.id === "vault-search") {
        this.state.search = t.value;
        this.render();
        const el = root.querySelector("#vault-search");
        el?.focus();
        el?.setSelectionRange(el.value.length, el.value.length);
      } else if (t.id === "ai-prompt-input") this.state.aiPrompt = t.value;
      else if (t.id === "riff-input") this.state.cookRiffPrompt = t.value;
      else if (t.id === "plan-serve-time") this.state.serveTime = t.value;
      else if (t.id === "plan-custom-notes") this.state.planCustomNotes = t.value;
      else if (t.id === "sh-start") this.state.shiftDraftStart = t.value;
      else if (t.id === "sh-end") this.state.shiftDraftEnd = t.value;
      else if (t.id === "sh-label") this.state.shiftDraftLabel = t.value;
      else if (t.id === "macro-goal-protein") this.state.macroGoalProtein = Number(t.value) || 40;
      else if (t.id === "macro-goal-cal") this.state.macroGoalCalories = Number(t.value) || 550;
      else if (t.id === "mp-target-pro") {
        const v = Math.round(Number(t.value));
        if (v > 0) { this.state.mealPlan.targets.protein = v; this.scheduleMealPlanSave(); }
      } else if (t.id === "mp-target-cal") {
        const v = Math.round(Number(t.value));
        if (v > 0) { this.state.mealPlan.targets.calories = v; this.scheduleMealPlanSave(); }
      } else if (t.id === "mp-pick-srv") {
        const v = Number(t.value);
        if (v >= 0.5 && v <= 12) this.state.mpDraftServings = Math.round(v * 2) / 2;
      } else if (t.id === "custom-mult-input") {
        const val = Number(t.value);
        if (val >= 0.25 && val <= 10) { this.state.scaleMultiplier = val; this.render(); }
      } else if (t.id === "grocery-custom-input") this.state.groceryCustomItem = t.value;
      else if (t.dataset.stDish) {
        const st = this.state.stations.find(s => s.id === t.dataset.stDish);
        if (st) { st.dish = t.value; this.scheduleStationSave(); }
      } else if (t.dataset.stTemp) {
        const st = this.state.stations.find(s => s.id === t.dataset.stTemp);
        if (st) { st.tempF = Number(t.value) || 0; this.scheduleStationSave(); }
      }
    });

    root.addEventListener("change", async (ev) => {
      const t = ev.target;
      if (t.id === "cook-recipe-select" || t.id === "macro-recipe-select") {
        this.state.selectedRecipeId = t.value;
        this.state.cookStepIdx = 0;
        this.render();
      } else if (t.id === "mp-pick-rcp") {
        this.state.mpDraftRecipeId = t.value;
      } else if (t.id === "mp-pick-slot") {
        this.state.mpDraftSlot = t.value;
      } else if (t.id === "sh-phase") {
        this.state.shiftDraftPhase = t.value;
      } else if (t.id === "mp-target-pro" || t.id === "mp-target-cal") {
        await this.storage.saveMeta("meal_plan", this.state.mealPlan);
        this.render();
      } else if (t.id === "plan-oven-count") {
        this.state.ovenCount = Number(t.value) || 2;
      } else if (t.id === "ai-photo-input" && t.files?.[0]) {
        try {
          this.state.aiPhoto = await compressImageToBase64(t.files[0]);
          this.toast("Image compressed & loaded for Vision");
          this.render();
        } catch (e) {
          this.toast(e.message);
        }
      } else if (t.dataset.importJson && t.files?.[0]) {
        await this.importVaultJson(t.files[0]);
      } else if (t.dataset.cookCheck) {
        this.state.cookChecked[t.dataset.cookCheck] = t.checked;
        this.render();
      } else if (t.dataset.schedCheck && this.state.ovenSchedule?.phases) {
        const taskId = t.dataset.schedCheck;
        for (const p of this.state.ovenSchedule.phases) {
          const hit = p.tasks.find(x => x.id === taskId);
          if (hit) { hit.done = t.checked; break; }
        }
        await this.storage.saveMeta("oven_schedule", this.state.ovenSchedule);
        this.render();
      } else if (t.dataset.grcCheck) {
        const it = this.state.groceryItems.find(x => x.id === t.dataset.grcCheck);
        if (it) {
          it.checked = t.checked;
          await this.storage.saveMeta("grocery", this.state.groceryItems);
          this.render();
        }
      }
    });

    root.addEventListener("click", async (ev) => {
      if (ev.target.dataset?.modalBackdrop) { this.closeModal(); return; }
      if (ev.target.dataset?.closeMobileNav) { this.state.mobileNavOpen = false; this.render(); return; }

      const btn = ev.target.closest("button, [data-jump-timers]");
      if (!btn) return;

      /* Sidebar & Navigation */
      if (btn.dataset.toggleSidebar) {
        this.state.sidebarCollapsed = !this.state.sidebarCollapsed;
        localStorage.setItem(`${LS_PREFIX}sb_collapsed`, this.state.sidebarCollapsed ? "1" : "0");
        this.render();
        return;
      }
      if (btn.dataset.openMobileNav) { this.state.mobileNavOpen = true; this.render(); return; }
      if (btn.dataset.jumpTimers) { this.state.tab = "timers"; this.state.mobileNavOpen = false; this.render(); return; }
      if (btn.dataset.tab) { this.state.tab = btn.dataset.tab; this.state.mobileNavOpen = false; this.render(); return; }
      if (btn.dataset.switchTab) { this.state.tab = btn.dataset.switchTab; this.render(); return; }
      if (btn.dataset.filterTag) { this.state.activeTag = btn.dataset.filterTag; this.render(); return; }

      /* Modal Controls */
      if (btn.dataset.closeModal) { this.closeModal(); return; }
      if (btn.dataset.confirmOk) {
        const fn = this.pendingConfirmFn;
        this.closeModal();
        if (typeof fn === "function") await fn();
        return;
      }
      if (btn.dataset.openSettings) {
        this.state.mobileNavOpen = false;
        this.openModal("settings");
        return;
      }
      if (btn.dataset.toggleKeyVis) {
        const curVal = root.querySelector("#set-api-key")?.value;
        if (curVal !== undefined) localStorage.setItem(`${LS_PREFIX}gemini_api_key`, curVal.trim());
        const curProf = root.querySelector("#set-house-profile")?.value;
        if (curProf !== undefined) this.state.houseProfile = curProf;
        this.state.showApiKey = !this.state.showApiKey;
        this.renderModal();
        return;
      }
      if (btn.dataset.saveSettings) {
        const k = String(root.querySelector("#set-api-key")?.value || "").trim();
        const mod = sanitizeModelId(root.querySelector("#set-model")?.value || DEFAULT_MODEL);
        const prof = String(root.querySelector("#set-house-profile")?.value ?? "").trim();
        if (k) localStorage.setItem(`${LS_PREFIX}gemini_api_key`, k);
        localStorage.setItem(`${LS_PREFIX}model`, mod);
        this.config.model = mod;
        this.state.houseProfile = prof;
        await this.storage.saveMeta("house_profile", prof);
        this.toast("Settings & House Profile saved ✓");
        this.closeModal();
        return;
      }
      if (btn.dataset.exportJson) { this.exportVaultJson(); return; }

      /* Manual Recipe Editor Modal */
      if (btn.dataset.openEditor) {
        const id = btn.dataset.openEditor;
        const recipe = id === "new" ? null : this.state.recipes.find(r => r.id === id) || null;
        this.openModal("editor", { recipe });
        return;
      }
      if (btn.dataset.saveEditor) {
        const mode = btn.dataset.saveEditor;
        const title = String(root.querySelector("#ed-title")?.value || "").trim();
        if (!title) { this.toast("Recipe title is required."); return; }
        const existing = mode !== "new" ? this.state.recipes.find(r => r.id === mode) : null;
        const draft = normalizeRecipe({
          ...(existing || {}),
          id: existing ? existing.id : uid("rcp"),
          title,
          category: root.querySelector("#ed-cat")?.value || "Weeknight",
          servings: Number(root.querySelector("#ed-srv")?.value) || 4,
          prepMins: Number(root.querySelector("#ed-prep")?.value) || 0,
          cookMins: Number(root.querySelector("#ed-cook")?.value) || 0,
          ovenTempF: Number(root.querySelector("#ed-oven")?.value) || 0,
          macros: {
            calories: Number(root.querySelector("#ed-cal")?.value) || 0,
            protein: Number(root.querySelector("#ed-pro")?.value) || 0,
            carbs: Number(root.querySelector("#ed-carb")?.value) || 0,
            fat: Number(root.querySelector("#ed-fat")?.value) || 0
          },
          ingredients: parseEditorIngredients(root.querySelector("#ed-ing")?.value),
          steps: parseEditorSteps(root.querySelector("#ed-steps")?.value),
          notes: root.querySelector("#ed-notes")?.value || ""
        });
        if (existing) {
          this.state.recipes = this.state.recipes.map(r => r.id === existing.id ? draft : r);
        } else {
          this.state.recipes.unshift(draft);
          this.state.selectedRecipeId = draft.id;
        }
        await this.storage.saveRecipe(draft, this.state.recipes);
        this.closeModal();
        this.toast(existing ? "Recipe updated ✓" : "Recipe added to Vault ✓");
        this.render();
        return;
      }

      /* AI Diff Modal Commit */
      if (btn.dataset.commitDiff && this.state.modal?.type === "diff") {
        const mode = btn.dataset.commitDiff;
        const { original, proposed } = this.state.modal.data;
        const saved = normalizeRecipe(mode === "replace" ? { ...proposed, id: original.id } : { ...proposed, id: uid("rcp") });
        if (mode === "replace") {
          this.state.recipes = this.state.recipes.map(r => r.id === original.id ? saved : r);
        } else {
          this.state.recipes.unshift(saved);
          this.state.selectedRecipeId = saved.id;
        }
        await this.storage.saveRecipe(saved, this.state.recipes);
        this.state.cookRiffPrompt = "";
        this.closeModal();
        this.toast(mode === "replace" ? "Recipe overwritten ✓" : "New version saved ✓");
        this.render();
        return;
      }

      /* Vault Actions */
      if (btn.dataset.openCook) {
        this.state.selectedRecipeId = btn.dataset.openCook;
        this.state.cookStepIdx = 0;
        this.state.tab = "cook_mode";
        this.render();
        return;
      }
      if (btn.dataset.openScale) {
        this.state.selectedRecipeId = btn.dataset.openScale;
        this.state.scaleMultiplier = 1;
        this.state.macroSubTab = "scaler";
        this.state.tab = "macros";
        this.render();
        return;
      }
      if (btn.dataset.addGrocery) {
        const id = btn.dataset.addGrocery;
        if (!this.state.groceryRecipeIds.includes(id)) this.state.groceryRecipeIds.push(id);
        this.state.tab = "grocery";
        await this.buildGroceryFromSelected();
        return;
      }
      if (btn.dataset.deleteRcp) {
        const id = btn.dataset.deleteRcp;
        const r = this.state.recipes.find(x => x.id === id);
        this.openConfirm({
          title: "Delete Recipe",
          message: `Permanently remove "${r?.title || "this recipe"}" from your vault?`,
          confirmLabel: "Delete",
          danger: true,
          onConfirm: async () => {
            this.state.recipes = this.state.recipes.filter(x => x.id !== id);
            await this.storage.deleteRecipe(id, this.state.recipes);
            this.toast("Recipe deleted");
            this.render();
          }
        });
        return;
      }

      /* AI Studio */
      if (btn.dataset.aiMode) { this.state.aiMode = btn.dataset.aiMode; this.render(); return; }
      if (btn.dataset.runAi) { await this.runAiGenerateOrImport(); return; }
      if (btn.dataset.clearDraft) { this.state.aiDraft = null; this.render(); return; }
      if (btn.dataset.saveDraft && this.state.aiDraft) {
        const r = normalizeRecipe({ ...this.state.aiDraft, id: uid("rcp") });
        this.state.recipes.unshift(r);
        this.state.selectedRecipeId = r.id;
        await this.storage.saveRecipe(r, this.state.recipes);
        this.state.aiDraft = null;
        this.state.aiPrompt = "";
        this.state.aiPhoto = null;
        this.state.tab = "vault";
        this.toast("Recipe saved to Vault ✓");
        this.render();
        return;
      }

      /* Cook Mode */
      if (btn.dataset.toggleVoice) { this.toggleVoice(); return; }
      if (btn.dataset.toggleWakelock) { await this.toggleWakeLock(); return; }
      if (btn.dataset.readStep) {
        const r = this.getSelectedRecipe();
        this.speak(r?.steps?.[this.state.cookStepIdx]?.text || "");
        return;
      }
      if (btn.dataset.stepNav) {
        const r = this.getSelectedRecipe();
        this.state.cookStepIdx = Math.max(0, Math.min((r?.steps?.length || 1) - 1, this.state.cookStepIdx + Number(btn.dataset.stepNav)));
        this.render();
        return;
      }
      if (btn.dataset.sendStepTimer) {
        const r = this.getSelectedRecipe();
        this.assignTimerToStation(Number(btn.dataset.sendStepTimer), r?.title || "Cook Step", btn.dataset.stepStation || "");
        return;
      }
      if (btn.dataset.runRiff) { await this.runChefRiff(); return; }

      /* Burners, Ovens & Phase D Shift-Aware Scheduler */
      if (btn.dataset.addStation) {
        const num = this.state.stations.length + 1;
        this.state.stations.push({ id: uid("st"), label: `Aux ${num}`, kind: "burner", tempF: 0, dish: "", totalSec: 0, remainingSec: 0, running: false, endsAt: 0, alert: false });
        await this.storage.saveMeta("stations", this.state.stations);
        this.render();
        return;
      }
      if (btn.dataset.resetAllTimers) {
        this.openConfirm({
          title: "Reset All Stations",
          message: "Clear all active countdowns and dish notes across every burner and oven?",
          confirmLabel: "Reset All",
          danger: true,
          onConfirm: async () => {
            this.state.stations = DEFAULT_STATIONS.map(s => ({ ...s }));
            await this.storage.saveMeta("stations", this.state.stations);
            this.toast("All stations cleared");
            this.render();
          }
        });
        return;
      }
      if (btn.dataset.stAdd) {
        const st = this.state.stations.find(s => s.id === btn.dataset.stAdd);
        if (st) {
          const addSec = Number(btn.dataset.mins) * 60;
          st.alert = false;
          if (st.running) {
            st.endsAt = Math.max(Date.now(), Number(st.endsAt) || Date.now()) + addSec * 1000;
            st.remainingSec = getStationRemainingSec(st);
          } else {
            st.remainingSec = getStationRemainingSec(st) + addSec;
          }
          st.totalSec = Math.max(st.totalSec, st.remainingSec);
          this.storage.saveMeta("stations", this.state.stations);
          this.render();
        }
        return;
      }
      if (btn.dataset.stToggle) {
        const st = this.state.stations.find(s => s.id === btn.dataset.stToggle);
        if (st) {
          if (st.alert) {
            st.alert = false;
            st.endsAt = 0;
            st.remainingSec = 0;
          } else if (st.running) {
            st.remainingSec = getStationRemainingSec(st);
            st.running = false;
            st.endsAt = 0;
          } else if (st.remainingSec > 0) {
            st.running = true;
            st.endsAt = Date.now() + st.remainingSec * 1000;
          } else {
            this.toast("Add time (+1m / +5m / +15m) before starting.");
          }
          this.storage.saveMeta("stations", this.state.stations);
          this.render();
        }
        return;
      }
      if (btn.dataset.stReset) {
        const st = this.state.stations.find(s => s.id === btn.dataset.stReset);
        if (st) {
          st.running = false; st.alert = false; st.remainingSec = 0; st.totalSec = 0; st.endsAt = 0;
          this.storage.saveMeta("stations", this.state.stations);
          this.render();
        }
        return;
      }
      if (btn.dataset.planMode) {
        this.state.planMode = btn.dataset.planMode;
        if (this.state.planMode === "day0") this.state.shiftDraftPhase = "Day-Of";
        this.render();
        return;
      }
      if (btn.dataset.shiftPreset) {
        if (btn.dataset.shiftPreset === "hospitality") {
          this.state.planMode = "multiday";
          this.state.blockedShifts = DEFAULT_BLOCKED_SHIFTS.map(s => ({ ...s, id: uid("sh") }));
          this.toast("Loaded 10:00 AM–10:00 PM shift blackouts");
        } else {
          this.state.blockedShifts = [];
          this.toast("Cleared blocked windows");
        }
        await this.storage.saveMeta("blocked_shifts", this.state.blockedShifts);
        this.render();
        return;
      }
      if (btn.dataset.addShift) {
        const phase = String(root.querySelector("#sh-phase")?.value || this.state.shiftDraftPhase || "T-24h");
        const start = String(root.querySelector("#sh-start")?.value || this.state.shiftDraftStart || "10:00");
        const end = String(root.querySelector("#sh-end")?.value || this.state.shiftDraftEnd || "22:00");
        const label = String(root.querySelector("#sh-label")?.value || this.state.shiftDraftLabel || "Work Shift").trim() || "Work Shift";
        this.state.blockedShifts.push({ id: uid("sh"), phase, start, end, label });
        await this.storage.saveMeta("blocked_shifts", this.state.blockedShifts);
        this.toast(`Blackout added on ${phase}`);
        this.render();
        return;
      }
      if (btn.dataset.delShift) {
        this.state.blockedShifts = this.state.blockedShifts.filter(s => s.id !== btn.dataset.delShift);
        await this.storage.saveMeta("blocked_shifts", this.state.blockedShifts);
        this.render();
        return;
      }
      if (btn.dataset.togglePlanRcp) {
        const id = btn.dataset.togglePlanRcp;
        this.state.planRecipeIds = this.state.planRecipeIds.includes(id)
          ? this.state.planRecipeIds.filter(x => x !== id)
          : [...this.state.planRecipeIds, id];
        this.render();
        return;
      }
      if (btn.dataset.runOvenAi) { await this.runOvenConflictResolver(); return; }
      if (btn.dataset.schedPhase) {
        this.state.schedulePhaseFilter = btn.dataset.schedPhase;
        this.render();
        return;
      }
      if (btn.dataset.loadTlTask && this.state.ovenSchedule?.phases) {
        const taskId = btn.dataset.loadTlTask;
        for (const p of this.state.ovenSchedule.phases) {
          const hit = p.tasks.find(x => x.id === taskId);
          if (hit) {
            this.assignTimerToStation(hit.durationMins, hit.dish, hit.station);
            break;
          }
        }
        return;
      }
      if (btn.dataset.copySchedule && this.state.ovenSchedule?.phases) {
        const lines = [];
        if (this.state.ovenSchedule.strategy) lines.push(`STRATEGY: ${this.state.ovenSchedule.strategy}`, "");
        for (const p of this.state.ovenSchedule.phases) {
          lines.push(`=== ${p.label}${p.windowNote ? ` (${p.windowNote})` : ""} ===`);
          for (const t of p.tasks) {
            lines.push(`${t.done ? "[x]" : "[ ]"} ${t.time} [${t.station}] ${t.dish}: ${t.action}${t.storageNote ? ` (${t.storageNote})` : ""}`);
          }
          lines.push("");
        }
        navigator.clipboard?.writeText(lines.join("\n"));
        this.toast("Run sheet copied to clipboard");
        return;
      }
      if (btn.dataset.clearSchedule) {
        this.openConfirm({
          title: "Clear Prep Run Sheet",
          message: "Remove the current generated multi-day / oven timeline from synced storage?",
          confirmLabel: "Clear Timeline",
          danger: true,
          onConfirm: async () => {
            this.state.ovenSchedule = null;
            await this.storage.saveMeta("oven_schedule", null);
            this.toast("Timeline cleared");
            this.render();
          }
        });
        return;
      }

      /* Macros & Phase B 7-Day Meal-Prep Board */
      if (btn.dataset.macroView) {
        this.state.macroSubTab = btn.dataset.macroView;
        this.render();
        return;
      }
      if (btn.dataset.mpDayPick) {
        const d = btn.dataset.mpDayPick;
        this.state.mpSelectedDays = this.state.mpSelectedDays.includes(d)
          ? this.state.mpSelectedDays.filter(x => x !== d)
          : MEAL_DAYS.filter(x => x === d || this.state.mpSelectedDays.includes(x));
        this.render();
        return;
      }
      if (btn.dataset.mpPreset) {
        const p = btn.dataset.mpPreset;
        if (p === "weekdays") this.state.mpSelectedDays = ["Mon", "Tue", "Wed", "Thu", "Fri"];
        else if (p === "all") this.state.mpSelectedDays = [...MEAL_DAYS];
        else this.state.mpSelectedDays = [];
        this.render();
        return;
      }
      if (btn.dataset.mpAdd) {
        const rcpId = String(root.querySelector("#mp-pick-rcp")?.value || this.state.mpDraftRecipeId || "").trim();
        const slot = String(root.querySelector("#mp-pick-slot")?.value || this.state.mpDraftSlot || "Lunch");
        const srv = Math.max(0.5, Math.min(12, Math.round((Number(root.querySelector("#mp-pick-srv")?.value) || this.state.mpDraftServings || 1) * 2) / 2));
        if (!rcpId || !this.state.recipes.some(r => r.id === rcpId)) {
          this.toast("Select a recipe first.");
          return;
        }
        if (!this.state.mpSelectedDays.length) {
          this.toast("Select at least one day (Mon–Sun).");
          return;
        }
        this.state.mpDraftRecipeId = rcpId;
        this.state.mpDraftSlot = slot;
        this.state.mpDraftServings = srv;
        for (const day of this.state.mpSelectedDays) {
          this.state.mealPlan.days[day].push({
            id: uid("mp"),
            recipeId: rcpId,
            slot,
            servings: srv
          });
        }
        await this.storage.saveMeta("meal_plan", this.state.mealPlan);
        this.toast(`Slotted to ${this.state.mpSelectedDays.join(", ")}`);
        this.render();
        return;
      }
      if (btn.dataset.mpAdj) {
        const day = btn.dataset.day;
        const entry = (this.state.mealPlan.days[day] || []).find(e => e.id === btn.dataset.mpAdj);
        if (entry) {
          const next = Math.round((Number(entry.servings) + Number(btn.dataset.delta)) * 2) / 2;
          entry.servings = Math.max(0.5, Math.min(12, next));
          await this.storage.saveMeta("meal_plan", this.state.mealPlan);
          this.render();
        }
        return;
      }
      if (btn.dataset.mpDel) {
        const day = btn.dataset.day;
        this.state.mealPlan.days[day] = (this.state.mealPlan.days[day] || []).filter(e => e.id !== btn.dataset.mpDel);
        await this.storage.saveMeta("meal_plan", this.state.mealPlan);
        this.render();
        return;
      }
      if (btn.dataset.mpCopyNext) {
        const day = btn.dataset.mpCopyNext;
        const idx = MEAL_DAYS.indexOf(day);
        const nextDay = MEAL_DAYS[idx + 1];
        if (nextDay && this.state.mealPlan.days[day]?.length) {
          const clones = this.state.mealPlan.days[day].map(e => ({ ...e, id: uid("mp") }));
          this.state.mealPlan.days[nextDay] = [...this.state.mealPlan.days[nextDay], ...clones];
          await this.storage.saveMeta("meal_plan", this.state.mealPlan);
          this.toast(`Copied ${day} meals → ${nextDay}`);
          this.render();
        }
        return;
      }
      if (btn.dataset.mpClearDay) {
        const day = btn.dataset.mpClearDay;
        this.state.mealPlan.days[day] = [];
        await this.storage.saveMeta("meal_plan", this.state.mealPlan);
        this.toast(`Cleared ${day}`);
        this.render();
        return;
      }
      if (btn.dataset.mpClearWeek) {
        this.openConfirm({
          title: "Clear 7-Day Prep Board",
          message: "Remove all slotted recipes across Monday through Sunday? Your daily protein and calorie targets will stay saved.",
          confirmLabel: "Clear Week",
          danger: true,
          onConfirm: async () => {
            for (const d of MEAL_DAYS) this.state.mealPlan.days[d] = [];
            await this.storage.saveMeta("meal_plan", this.state.mealPlan);
            this.toast("Weekly board cleared");
            this.render();
          }
        });
        return;
      }
      if (btn.dataset.mpPushGrocery) {
        await this.buildGroceryFromMealPlan();
        return;
      }
      if (btn.dataset.setMult) { this.state.scaleMultiplier = Number(btn.dataset.setMult) || 1; this.render(); return; }
      if (btn.dataset.runMacroAi) { await this.runMacroOptimizer(); return; }

      /* Grocery */
      if (btn.dataset.toggleGrcRcp) {
        const id = btn.dataset.toggleGrcRcp;
        this.state.groceryRecipeIds = this.state.groceryRecipeIds.includes(id)
          ? this.state.groceryRecipeIds.filter(x => x !== id)
          : [...this.state.groceryRecipeIds, id];
        this.render();
        return;
      }
      if (btn.dataset.buildGrocery) { await this.buildGroceryFromSelected(); return; }
      if (btn.dataset.addCustomGrc) {
        const txt = this.state.groceryCustomItem.trim();
        if (!txt) return;
        this.state.groceryItems.push({
          id: uid("grc"), name: txt, qty: 0, unit: "", grams: 0,
          aisle: normalizeAisle(txt), checked: false, isCustom: true, sources: ["Manual"]
        });
        this.state.groceryCustomItem = "";
        await this.storage.saveMeta("grocery", this.state.groceryItems);
        this.render();
        return;
      }
      if (btn.dataset.clearChecked) {
        this.openConfirm({
          title: "Clear Checked Items",
          message: "Remove all checked-off groceries from your active trip list?",
          confirmLabel: "Clear Checked",
          danger: false,
          onConfirm: async () => {
            this.state.groceryItems = this.state.groceryItems.filter(i => !i.checked);
            await this.storage.saveMeta("grocery", this.state.groceryItems);
            this.toast("Checked items cleared");
            this.render();
          }
        });
        return;
      }
      if (btn.dataset.copyGrocery) {
        const lines = this.state.groceryItems
          .filter(i => !i.checked)
          .map(i => `- [${i.aisle}] ${i.qty ? `${fmtQty(i.qty)} ${i.unit} ` : ""}${i.name}`);
        navigator.clipboard?.writeText(lines.join("\n"));
        this.toast("Unchecked list copied");
      }
    });
  }
}

if (!customElements.get("mikes-culinary-kitchen")) {
  customElements.define("mikes-culinary-kitchen", MikesCulinaryKitchen);
}

export function mountKitchenStudio(target, config = {}) {
  const host = typeof target === "string" ? document.querySelector(target) : target;
  if (!host) throw new Error(`mountKitchenStudio: target "${target}" not found.`);
  host.innerHTML = "";
  const el = document.createElement("mikes-culinary-kitchen");
  host.appendChild(el);
  el.init(config);
  return el;
}
