import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parse } from "csv-parse/sync";

const root = resolve(import.meta.dirname, "..");
const revisions = {
  prompts: "0b5fb18b0302d9d49e22eb5b7c9ab071885bf468",
  fabric: "18865a00049b641bf13d9f40152fb84cc83524ef",
};
const acts = [
  "English Translator and Improver",
  "Job Interviewer",
  "Travel Guide",
  "Advertiser",
  "AI Writing Tutor",
  "Debater",
  "Career Counselor",
  "Socratic Method",
  "UX/UI Developer",
  "Fullstack Software Developer",
  "Prompt Generator",
  "Academician",
  "Essay Writer",
  "Poet",
  "Personal Trainer",
  "Chef",
  "Stand-up Comedian",
  "Personal Chef",
  "Social Media Manager",
  "Proofreader",
  "Product Manager",
  "Code Reviewer",
];
const patterns = [
  "summarize",
  "improve_writing",
  "extract_wisdom",
  "explain_code",
];

async function text(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(90_000) });
  if (!response.ok) throw new Error(`${response.status}: ${url}`);
  return response.text();
}

const csv = await text(
  `https://raw.githubusercontent.com/f/prompts.chat/${revisions.prompts}/prompts.csv`,
);
const records = parse(csv, {
  columns: true,
  skip_empty_lines: true,
  bom: true,
});
const originals = {};
for (const act of acts) {
  const record = records.find((row) => row.act === act);
  if (!record) throw new Error(`Source prompt not found: ${act}`);
  originals[act] = {
    text: record.prompt,
    contributor: record.contributor || "f/prompts.chat",
  };
}
for (const pattern of patterns) {
  originals[pattern] = {
    text: await text(
      `https://raw.githubusercontent.com/danielmiessler/fabric/${revisions.fabric}/data/patterns/${pattern}/system.md`,
    ),
    contributor: "danielmiessler/fabric contributors",
  };
}
await mkdir(resolve(root, "src/data"), { recursive: true });
await writeFile(
  resolve(root, "src/data/originals.json"),
  `${JSON.stringify({ revisions, originals }, null, 2)}\n`,
);
await writeFile(
  resolve(root, "public/THIRD-PARTY-NOTICES.txt"),
  [
    "Prompt content from f/prompts.chat (CC0 1.0 Universal).",
    `Source revision: ${revisions.prompts}`,
    await text(
      `https://raw.githubusercontent.com/f/prompts.chat/${revisions.prompts}/LICENSE`,
    ),
    await text(
      `https://raw.githubusercontent.com/f/prompts.chat/${revisions.prompts}/LICENSE-CC0`,
    ),
    "\nFabric prompt patterns (MIT).",
    `Source revision: ${revisions.fabric}`,
    await text(
      `https://raw.githubusercontent.com/danielmiessler/fabric/${revisions.fabric}/LICENSE`,
    ),
  ].join("\n\n"),
);
console.log(
  `Saved ${Object.keys(originals).length} pinned originals and license notices.`,
);
