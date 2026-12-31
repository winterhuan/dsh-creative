import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  defaultSourceText,
  revisions,
  sourceRecords,
  starterPrompts,
} from "../src/prompts.ts";
import { isPrompt, getVariables } from "../src/library.ts";

test("every curated entry has a unique ID, valid source metadata and variables", () => {
  assert.equal(starterPrompts.length, 38);
  assert.equal(
    new Set(starterPrompts.map((prompt) => prompt.id)).size,
    starterPrompts.length,
  );
  const openSource = starterPrompts.filter(
    (prompt) => prompt.sourceHref !== null,
  );
  const userProvided = starterPrompts.filter(
    (prompt) => prompt.sourceName === "用户提供",
  );
  assert.equal(openSource.length, 26);
  assert.equal(userProvided.length, 1);

  for (const prompt of starterPrompts) {
    assert.ok(isPrompt(prompt), prompt.id);
    assert.ok(getVariables(prompt.text).length > 0, prompt.id);
    if (prompt.sourceHref !== null) {
      assert.ok(
        sourceRecords[prompt.sourceKey]?.text.trim(),
        `${prompt.id} original missing`,
      );
      const revision =
        prompt.sourceName === "Fabric" ? revisions.fabric : revisions.prompts;
      assert.ok(prompt.sourceHref.includes(`/blob/${revision}/`));
    } else if (prompt.sourceName === "用户提供") {
      assert.equal(prompt.sourceName, "用户提供");
      assert.notEqual(prompt.category, "custom");
      assert.ok(prompt.sourceKey.trim(), `${prompt.id} sourceKey missing`);
      assert.equal(defaultSourceText(prompt), prompt.text);
    } else {
      assert.equal(prompt.sourceName, "图片整理");
      assert.equal(prompt.license, "图片未注明许可");
      assert.match(prompt.sourceAttribution ?? "", /Theo.*@0xJackk/);
      assert.match(prompt.sourceNote ?? "", /未提供原帖链接/);
      assert.equal(defaultSourceText(prompt), prompt.text);
    }
  }
});

test("redistributed Fabric patterns retain the MIT license and CC0 data has its notice", async () => {
  const notices = await readFile(
    new URL("../public/THIRD-PARTY-NOTICES.txt", import.meta.url),
    "utf8",
  );
  assert.match(notices, /Permission is hereby granted/);
  assert.match(notices, /Copyright \(c\) 2012-2024 Scott Chacon/);
  assert.match(notices, /CC0/);
  assert.ok(notices.includes(revisions.fabric));
  assert.ok(notices.includes(revisions.prompts));
});
