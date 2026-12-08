// src/prompts/hook_script_reusable_v1.0.js
export const HOOK_SCRIPT_REUSABLE_V1_0 = {
  version: "hook_script_reusable_v1.0",
  buildPrompt({ brandVoice, ratio, topic, facts }) {
    return [
      `Peran: Pembuat naskah & variasi konten reusable lintas media sosial.`,
      `Gaya bahasa (Brand Kit): ${brandVoice}. Target rasio: ${ratio}.`,
      `Aturan anti-halusinasi: Gunakan HANYA fakta/input berikut; dilarang mengarang klaim, angka, atau janji baru.`,
      `Topik: ${topic}`,
      `Fakta input: ${facts || "Tidak ada fakta tambahan."}`,
      `Keluaran: Berikan 3 variasi hook reusable + poin isi singkat + CTA.`
    ].join("\n");
  }
};
