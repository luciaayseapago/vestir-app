/* ===========================
   VESTE — app.js
   =========================== */

// En producción (Vercel) usa la serverless function para proteger la API key.
// En local puedes usar directamente la API de Anthropic si añades la key aquí (solo para pruebas).
const API_URL = "/api/outfit";

// ── State ──────────────────────────────────────────────
const state = {
  garments: [], // { id, file, dataUrl, name }
  selectedStyles: [],
  outfits: [],
};

// ── DOM Refs ───────────────────────────────────────────
const uploadZone    = document.getElementById("uploadZone");
const fileInput     = document.getElementById("fileInput");
const uploadBtn     = document.getElementById("uploadBtn");
const garmentsGrid  = document.getElementById("garmentsGrid");
const generateBar   = document.getElementById("generateBar");
const garmentCount  = document.getElementById("garmentCount");
const generateBtn   = document.getElementById("generateBtn");
const prefsSection  = document.getElementById("prefsSection");
const analyzeBtn    = document.getElementById("analyzeBtn");
const outfitsSection = document.getElementById("outfits");
const outfitsContainer = document.getElementById("outfitsContainer");
const regenerateBtn = document.getElementById("regenerateBtn");
const loadingOverlay = document.getElementById("loadingOverlay");
const loadingMsg    = document.getElementById("loadingMsg");
const occasionSelect = document.getElementById("occasionSelect");

// ── Upload ─────────────────────────────────────────────
uploadZone.addEventListener("click", () => fileInput.click());
uploadBtn.addEventListener("click", (e) => { e.stopPropagation(); fileInput.click(); });

uploadZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  uploadZone.classList.add("drag-over");
});
uploadZone.addEventListener("dragleave", () => uploadZone.classList.remove("drag-over"));
uploadZone.addEventListener("drop", (e) => {
  e.preventDefault();
  uploadZone.classList.remove("drag-over");
  handleFiles(Array.from(e.dataTransfer.files));
});

fileInput.addEventListener("change", () => handleFiles(Array.from(fileInput.files)));

function handleFiles(files) {
  const imageFiles = files.filter(f => f.type.startsWith("image/"));
  imageFiles.forEach(file => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const garment = {
        id: Date.now() + Math.random(),
        file,
        dataUrl: e.target.result,
        name: cleanName(file.name),
      };
      state.garments.push(garment);
      renderGarment(garment);
      updateGenerateBar();
    };
    reader.readAsDataURL(file);
  });
  fileInput.value = "";
}

function cleanName(filename) {
  return filename.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ");
}

function renderGarment(garment) {
  const card = document.createElement("div");
  card.className = "garment-card";
  card.dataset.id = garment.id;
  card.innerHTML = `
    <img src="${garment.dataUrl}" alt="${garment.name}" />
    <div class="garment-label">${garment.name}</div>
    <button class="garment-remove" onclick="removeGarment(${garment.id})">✕</button>
  `;
  garmentsGrid.appendChild(card);
}

function removeGarment(id) {
  state.garments = state.garments.filter(g => g.id !== id);
  const card = garmentsGrid.querySelector(`[data-id="${id}"]`);
  if (card) card.remove();
  updateGenerateBar();
}

function updateGenerateBar() {
  garmentCount.textContent = state.garments.length;
  generateBar.style.display = state.garments.length > 0 ? "flex" : "none";
}

// ── Prefs ──────────────────────────────────────────────
generateBtn.addEventListener("click", () => {
  prefsSection.style.display = "block";
  prefsSection.scrollIntoView({ behavior: "smooth", block: "start" });
});

function togglePref(card) {
  card.classList.toggle("active");
  const style = card.dataset.style;
  if (state.selectedStyles.includes(style)) {
    state.selectedStyles = state.selectedStyles.filter(s => s !== style);
  } else {
    state.selectedStyles.push(style);
  }
}

analyzeBtn.addEventListener("click", createOutfits);
regenerateBtn.addEventListener("click", createOutfits);

// ── Main AI Function ───────────────────────────────────
async function createOutfits() {
  if (state.garments.length === 0) {
    alert("Por favor sube al menos una prenda antes de continuar.");
    return;
  }

  showLoading("Analizando tus prendas…");

  const styles = state.selectedStyles.length > 0
    ? state.selectedStyles.join(", ")
    : "variado";
  const occasion = occasionSelect.value;

  // Build image content blocks
  const imageBlocks = state.garments.map((g, i) => {
    const base64 = g.dataUrl.split(",")[1];
    const mediaType = g.file.type || "image/jpeg";
    return [
      {
        type: "text",
        text: `Prenda ${i + 1}: "${g.name}"`
      },
      {
        type: "image",
        source: { type: "base64", media_type: mediaType, data: base64 }
      }
    ];
  }).flat();

  const prompt = `Eres un estilista de moda profesional con amplio conocimiento en tendencias y combinaciones de outfits.

El usuario tiene las siguientes prendas en su armario (${state.garments.length} prendas en total):

${imageBlocks.filter(b => b.type === "text").map(b => b.text).join("\n")}

Estilos preferidos: ${styles}
Ocasión principal: ${occasion}

Analiza VISUALMENTE cada prenda en las imágenes y crea exactamente 3 conjuntos/outfits completos utilizando estas prendas. 

Responde ÚNICAMENTE con un JSON válido, sin markdown ni explicaciones adicionales, con esta estructura exacta:
{
  "outfits": [
    {
      "name": "nombre creativo del conjunto en español",
      "garmentIndices": [0, 1, 2],
      "description": "descripción del conjunto de 2-3 oraciones, explicando por qué las prendas combinan bien y qué sensación transmite",
      "occasion": "para qué ocasión específica es ideal",
      "styleNotes": "consejo de estilo breve",
      "tags": ["tag1", "tag2", "tag3"]
    }
  ]
}

IMPORTANTE:
- garmentIndices son los índices (0-based) de las prendas que formas parte del conjunto
- Usa entre 2 y 4 prendas por conjunto
- Los nombres deben ser creativos y evocadores en español
- Asegúrate que los conjuntos tengan coherencia visual y de estilo
- Solo devuelve el JSON, nada más`;

  try {
    setLoadingMsg("Creando combinaciones únicas para ti…");

    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        messages: [
          {
            role: "user",
            content: [
              ...imageBlocks,
              { type: "text", text: prompt }
            ]
          }
        ]
      })
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || `HTTP ${response.status}`);
    }

    const data = await response.json();
    const raw = data.content.map(b => b.text || "").join("");

    // Parse JSON
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No se pudo parsear la respuesta de la IA.");

    const parsed = JSON.parse(jsonMatch[0]);
    state.outfits = parsed.outfits || [];

    renderOutfits();
    hideLoading();

    outfitsSection.style.display = "block";
    regenerateBtn.style.display = "block";
    outfitsSection.scrollIntoView({ behavior: "smooth", block: "start" });

  } catch (err) {
    hideLoading();
    console.error(err);
    renderError(err.message);
    outfitsSection.style.display = "block";
    outfitsSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

// ── Render Outfits ─────────────────────────────────────
function renderOutfits() {
  outfitsContainer.innerHTML = "";

  if (state.outfits.length === 0) {
    outfitsContainer.innerHTML = `<div class="error-card">No se pudieron generar conjuntos. Intenta con más prendas.</div>`;
    return;
  }

  state.outfits.forEach((outfit, idx) => {
    const card = document.createElement("div");
    card.className = "outfit-card";
    card.style.animationDelay = `${idx * 0.15}s`;

    const garmentImgs = (outfit.garmentIndices || [])
      .filter(i => i < state.garments.length)
      .map(i => `
        <div class="outfit-img-wrap">
          <img src="${state.garments[i].dataUrl}" alt="${state.garments[i].name}" />
        </div>
      `).join("");

    const tags = (outfit.tags || []).map(t =>
      `<span class="outfit-tag">${t}</span>`
    ).join("");

    card.innerHTML = `
      <div class="outfit-number">Conjunto 0${idx + 1}</div>
      <div class="outfit-name">${outfit.name || "Conjunto sin nombre"}</div>
      <div class="outfit-images">${garmentImgs}</div>
      <div class="outfit-desc">${outfit.description || ""}</div>
      ${outfit.styleNotes ? `<div class="outfit-desc" style="color:var(--warm); border-top:none; padding-top:0">✦ ${outfit.styleNotes}</div>` : ""}
      <div class="outfit-occasion">📍 ${outfit.occasion || ""}</div>
      <div class="outfit-tags">${tags}</div>
    `;

    outfitsContainer.appendChild(card);
  });
}

function renderError(msg) {
  outfitsContainer.innerHTML = `
    <div class="error-card">
      <strong>Error al generar los conjuntos:</strong><br/>
      ${msg}<br/><br/>
      Asegúrate de que la API key de Anthropic esté configurada correctamente en <code>app.js</code>.
    </div>
  `;
}

// ── Loading ────────────────────────────────────────────
function showLoading(msg) {
  loadingMsg.textContent = msg || "Procesando…";
  loadingOverlay.style.display = "flex";
  analyzeBtn.disabled = true;
  regenerateBtn.disabled = true;
}
function setLoadingMsg(msg) { loadingMsg.textContent = msg; }
function hideLoading() {
  loadingOverlay.style.display = "none";
  analyzeBtn.disabled = false;
  regenerateBtn.disabled = false;
}
