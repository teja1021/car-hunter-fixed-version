import { GoogleGenerativeAI } from "@google/generative-ai";

/**
 * Try to get a generative model from the GoogleGenerativeAI client using
 * a list of candidate model names. The first one that initializes without
 * throwing is returned. If none work an Error is thrown with details.
 */
export function selectGenerativeModel(apiKey) {
  if (!apiKey) throw new Error("Generative API key is missing");

  const genAI = new GoogleGenerativeAI(apiKey);

  // Allow overriding the preferred model via env var; default to gemini-2.5-flash
  const preferred = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const candidates = [preferred, "gemini-2.5-flash", "gemini-1.5-flash", "gemini-1.5", "gemini-1.0"].filter(Boolean);

  const errors = [];
  for (const modelName of candidates) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      console.info(`Using generative model: ${modelName}`);
      return model;
    } catch (err) {
      console.warn(`Model ${modelName} unavailable:`, err?.message || err);
      errors.push({ model: modelName, error: err?.message || String(err) });
    }
  }

  const tried = candidates.join(", ");
  throw new Error(
    `No supported generative model found. Tried: ${tried}. Errors: ${JSON.stringify(errors)}`
  );
}

/**
 * Fallback extractor that uses the uploaded filename to guess make/bodyType/color.
 * This helps when the external generative API is unavailable — it returns a low-confidence
 * result so the UI can still redirect to search results or pre-fill admin forms.
 */
export function fallbackExtractFromFilename(filename = "") {
  const { carMakes, bodyTypes } = require("./data");

  const lower = (filename || "").toLowerCase();

  // Try to detect make from the filename using carMakes list
  let make = "";
  for (const m of carMakes) {
    if (!m || !m.name) continue;
    const nameLower = m.name.toLowerCase();
    if (lower.includes(nameLower.replace(/\s+/g, "-") ) || lower.includes(nameLower)) {
      make = m.name;
      break;
    }
  }

  // Try to detect bodyType from filename
  let bodyType = "";
  for (const b of bodyTypes) {
    if (!b || !b.name) continue;
    const nameLower = b.name.toLowerCase();
    if (lower.includes(nameLower)) {
      bodyType = b.name;
      break;
    }
  }

  // Basic color detection from common color words
  const colors = ["black","white","red","blue","silver","grey","gray","green","yellow","orange","brown","gold","beige","maroon","purple","pink"];
  let color = "";
  for (const c of colors) {
    if (lower.includes(c)) {
      color = c;
      break;
    }
  }

  const confidence = (make ? 0.4 : 0.15) + (bodyType ? 0.1 : 0) + (color ? 0.05 : 0);

  return {
    make,
    bodyType,
    color,
    confidence: Math.min(1, parseFloat(confidence.toFixed(2))) || 0.2,
  };
}
