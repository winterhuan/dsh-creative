import assert from "node:assert/strict";
import test from "node:test";
import { theoPrompts } from "../src/theo-prompts.ts";
import { fillVariables, filterPrompts, isPrompt } from "../src/library.ts";

test("Theo collection has one complete guide and ten independently usable steps", () => {
  assert.equal(theoPrompts.length, 11);
  const [master, ...steps] = theoPrompts;
  assert.equal(master.id, "code-theo-master");
  for (const step of steps) {
    assert.ok(
      master.text.includes(step.text.split("\n\n").slice(2).join("\n\n")),
    );
    assert.match(step.text, /{{仓库路径}}/);
    assert.match(step.text, /等待我批准/);
    assert.ok(
      !fillVariables(step.text, { 仓库路径: "C:/projects/demo" }).includes(
        "{{仓库路径}}",
      ),
    );
  }
  assert.equal(filterPrompts(theoPrompts, "Theo", "coding", []).length, 11);
  assert.match(master.text, /COMPUTE WINS/);
  assert.match(master.text, /TOOL CALL WINS/);
  assert.match(master.text, /10WH/);
  assert.match(master.text, /CI Win/);
  assert.match(master.text, /连续两轮/);
  assert.match(master.text, /最近 7 天/);
  assert.match(master.text, /10 次/);
  assert.match(master.text, /最近 30 天/);
});

test("source notes survive validation and reject malformed imported metadata", () => {
  const prompt = theoPrompts[0];
  assert.ok(isPrompt(prompt));
  assert.ok(!isPrompt({ ...prompt, sourceNote: { text: "invalid" } }));
  assert.ok(!isPrompt({ ...prompt, sourceAttribution: 42 }));
});
