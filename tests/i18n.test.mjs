import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const ctx = vm.createContext({});
for (const file of ["10-i18n.js", "20-util.js"]) {
  vm.runInContext(readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8"), ctx);
}

test("Norwegian Bokmål translates every card-owned UI string", () => {
  const keys = vm.runInContext("Object.keys(STRINGS.en)", ctx);
  const nbKeys = vm.runInContext("Object.keys(STRINGS.nb)", ctx);
  assert.deepEqual([...nbKeys].sort(), [...keys].sort());
  for (const key of keys) {
    assert.ok(ctx.t({ language: "nb" }, key, null), key);
  }
  assert.equal(ctx.t({ language: "nb" }, "entity_missing", { entity: "weather.home" }), "Fant ikke værentiteten: weather.home");
});

test("Bokmål language variants and Norwegian alias resolve without changing existing fallback", () => {
  for (const language of ["nb", "nb-NO", "nb_NO", "no", "no-NO"]) {
    assert.equal(ctx.langOf({ locale: { language }, language: "en" }), "nb");
    assert.equal(ctx.t({ language }, "polar_night"), "Mørketid");
    assert.equal(ctx.t({ language }, "midnight_sun"), "Midnattssol");
  }
  assert.equal(ctx.langOf({ language: "de-DE" }), "de");
  assert.equal(ctx.langOf({ language: "xx" }), "en");
});

test("Norwegian locale formats compass directions, dates, times and decimals", () => {
  const hass = { locale: { language: "nb-NO", time_zone: "server", time_format: "language", number_format: "language" }, config: { time_zone: "Europe/Oslo" } };
  assert.equal(ctx.cardinal(90, hass), "Ø");
  assert.equal(ctx.cardinal(270, hass), "V");
  assert.equal(ctx.cardinal(45, hass), "NØ");
  assert.equal(ctx.cardinal(315, hass), "NV");
  assert.equal(ctx.cardinal(270, { language: "en" }), "W");
  const time = Date.parse("2026-12-16T14:30:00Z");
  assert.equal(ctx.formatTime(time, hass), "15:30");
  assert.equal(ctx.formatWeekday(time, hass, "long"), "onsdag");
  assert.match(ctx.formatNumber(hass, -2.5, 1), /^[-−]2,5$/);
});
