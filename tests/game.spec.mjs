import { test, expect } from "@playwright/test";
import { cases } from "../src/incidents.ts";
const btn = (page, name) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
async function fit(p) {
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
}
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-22T23:59:30Z"));
  await page.goto("/");
});
test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
  expect(
    (await page.consoleMessages()).filter((m) => m.type() === "error"),
  ).toEqual([]);
});
async function submit(p, cause, fix) {
  await btn(p, "Diagnose").click();
  const dialog = p.getByRole("dialog");
  await dialog.locator("input[name=cause]").nth(cause).check();
  await dialog.locator("input[name=fix]").nth(fix).check();
  await btn(p, "Review").click();
  await btn(p, "Submit response").click();
  await expect(p.locator(".results")).toBeVisible();
  await fit(p);
}
test("narrow console preserves query costs, keyboard access and reduced motion", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 640 });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await btn(p, "Investigate").click();
  const map = p.locator(".map");
  await expect(map.locator("path").first()).toHaveCSS("animation-name", "none");
  await expect(
    p.getByRole("heading", { level: 2, name: /Select a service/ }),
  ).toBeVisible();
  await fit(p);
  const query = p.locator(".query > button").first();
  await expect(query).toHaveAccessibleName(/Reveal.*1 credit/);
  await query.press("Enter");
  await expect(query).toHaveAttribute("aria-expanded", "true");
  await expect(p.locator(".budget")).toContainText("5/6");
  await expect(p.locator(".bar")).toBeInViewport();
  await p.keyboard.press("d");
  await expect(p.getByRole("dialog")).toBeVisible();
  await p.keyboard.press("Escape");
  await expect(query).toBeFocused();
  await fit(p);
});
for (const width of [1440, 375]) {
  test(
    "Daily success, journal, persisted score and practice isolation " + width,
    async ({ page: p, context }) => {
      await p.setViewportSize({ width, height: 800 });
      await fit(p);
      await btn(p, "How to Play").click();
      await p.keyboard.press("Escape");
      await expect(p.getByRole("dialog")).toHaveCount(0);
      await btn(p, "Investigate").press("Enter");
      await fit(p);
      await btn(p, "Logs").click();
      await p.locator(".query > button:first-child").last().click();
      await btn(p, "All").click();
      await p.locator(".query > button:first-child").nth(3).click();
      await p.locator(".query > button:first-child").nth(5).click();
      await btn(p, "Journal (3)").click();
      await p.locator(".query > button:first-child").first().click();
      await expect(p.locator("pre")).toContainText("PoolAcquireTimeout");
      await expect(p.locator(".budget")).toContainText("3/6");
      await btn(p, "Diagnose").click();
      await expect(btn(p, "Review")).toBeDisabled();
      await p.locator("input[name=cause]").first().check();
      for (const item of (await p.locator("input[type=checkbox]").all()).slice(
        0,
        2,
      ))
        await item.check();
      await p.keyboard.press("Escape");
      await p.reload();
      await btn(p, "Resume").click();
      await expect(p.locator(".budget")).toContainText("3/6");
      await submit(p, 1, 2);
      await expect(p.locator(".score strong")).toHaveText("100/100");
      await p.screenshot({
        path: test.info().outputPath("result.png"),
        fullPage: true,
      });
      await context.grantPermissions(["clipboard-write", "clipboard-read"]);
      await btn(p, "Copy result").click();
      expect(await p.evaluate(() => navigator.clipboard.readText())).toContain(
        "RESOLVED — 100/100",
      );
      const download = p.waitForEvent("download");
      await btn(p, "Save scorecard").click();
      const png = await download;
      expect(png.suggestedFilename()).toBe("OnCall-Daily-001.png");
      await png.saveAs(test.info().outputPath("scorecard.png"));
      await btn(p, "Practice incidents").click();
      await expect(p.getByText("The Phantom Timeout")).toHaveCount(0);
      for (const [index, cause, fix] of [
        [0, 0, 1],
        [1, 4, 3],
        [2, 1, 2],
      ]) {
        await p.locator(".incident button").nth(index).click();
        await fit(p);
        await p.locator(".query > button:first-child").first().click();
        await submit(p, cause, fix);
        await expect(p.locator("h1")).toHaveText("Resolved");
        await btn(p, "Replay").click();
        await btn(p, "Reset practice").click();
        await expect(p.locator(".budget")).toContainText("6/6");
        await btn(p, "Back").click();
      }
      await p.reload();
      await btn(p, "View result").click();
      await expect(p.locator(".score strong")).toHaveText("100/100");
      await expect(p.locator("aside p")).toContainText("1 day streak");
    },
  );
}
test("failure after exhaustion, revisions and clipboard fallback", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 375, height: 667 });
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await btn(p, "Investigate").click();
  for (let i = 0; i < 6; i++)
    await p.locator(".query > button:first-child").nth(i).click();
  await expect(p.locator(".query > button:first-child:disabled")).toHaveCount(
    2,
  );
  await btn(p, "Diagnose").click();
  await p.locator("input[name=cause]").nth(1).check();
  await p.locator("input[name=fix]").first().check();
  await btn(p, "Review").click();
  await btn(p, "Edit choices").click();
  await p.locator("input[name=cause]").first().check();
  for (const item of (await p.locator("input[type=checkbox]").all()).slice(
    0,
    2,
  ))
    await item.check();
  await btn(p, "Review").click();
  await btn(p, "Submit response").click();
  await expect(p.locator("h1")).toHaveText("Incident unresolved");
  await expect(p.locator(".score strong")).toHaveText("0/100");
  await btn(p, "Copy result").click();
  await expect(p.getByRole("status")).toContainText("manually");
  await expect(p.locator("aside pre").first()).toContainText("6/6");
  await fit(p);
});
test("overnight attempt is bound to the old day", async ({ page: p }) => {
  await btn(p, "Investigate").click();
  await p.clock.setFixedTime(new Date("2026-12-23T00:01:00Z"));
  await submit(p, 1, 2);
  await btn(p, "Daily").click();
  await expect(p.locator(".incident h2")).toHaveText(cases[1].title);
  await expect(p.locator("footer")).toContainText("1 day streak");
});
test("storage unavailable still allows a session and warns on reload risk", async ({
  page: p,
}) => {
  await p.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Denied", "SecurityError");
      },
    }),
  );
  await p.reload();
  await expect(p.getByRole("alert")).toContainText("until reload");
  await btn(p, "Investigate").click();
  await p.locator(".query > button:first-child").first().click();
  await btn(p, "Back").click();
  await btn(p, "Resume").click();
  await submit(p, 1, 1);
  await expect(p.locator("h1")).toHaveText("Root cause found");
  await expect(p.locator(".score strong")).toHaveText("60/100");
});
test("two tabs share reveals and final result", async ({
  page: p,
  context,
}) => {
  await btn(p, "Investigate").click();
  const other = await context.newPage();
  await other.goto("/");
  await btn(other, "Resume").click();
  await p.locator(".query > button:first-child").first().click();
  await expect(other.locator(".budget")).toContainText("5/6");
  await submit(other, 0, 2);
  await expect(p.locator("h1")).toHaveText("Mitigation only");
  await expect(p.locator(".score strong")).toHaveText("20/100");
  await other.close();
});
test("sound is opt-in and shortcuts cannot spend credits or bypass review", async ({
  page: p,
}) => {
  await btn(p, "How to Play").click();
  await btn(p, "Sound cues: Off").click();
  await p.keyboard.press("Escape");
  await btn(p, "Investigate").click();
  await expect(btn(p, "Journal (0)")).toBeVisible();
  await p.keyboard.press("j");
  await expect(btn(p, "All queries")).toBeVisible();
  await p.keyboard.press("j");
  await p.keyboard.press("d");
  await expect(btn(p, "Review")).toBeDisabled();
  await p.keyboard.press("Escape");
  await expect(p.locator(".budget")).toContainText("6/6");
  await p.locator(".query > button:first-child").first().click();
  await submit(p, 1, 2);
  await expect(p.locator("h1")).toHaveText("Resolved");
});
test("inspect nodes, pin evidence, revisit timeline and complete tutorial", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 375, height: 740 });
  await btn(p, "Play a quick tutorial").click();
  for (const query of [
    /Read dispatch/,
    /Payments are down/,
    /Dispatch is paused/,
    /Cite dispatch/,
    /Resume dispatch/,
    /Back to daily/,
  ])
    await btn(p, query).click();
  await btn(p, "Investigate").click();
  await p.locator(".node").filter({ hasText: "Checkout" }).click();
  await expect(p.locator(".budget")).toContainText("6/6");
  await expect(p.locator(".query")).toHaveCount(5);
  await btn(p, /Follow a slow checkout/).click();
  await btn(p, "Pin evidence").click();
  await p.reload();
  await btn(p, "Resume").click();
  await p.locator(".trail button").click();
  await expect(btn(p, "Unpin")).toBeVisible();
  await expect(p.locator(".budget")).toContainText("5/6");
  await fit(p);
});
test("challenge links reject future cases, archive and profile isolate history", async ({
  page: p,
  context,
}) => {
  await p.clock.setFixedTime(new Date("2027-01-03T11:00:00Z"));
  await p.goto("/?challenge=2027-01-04");
  await expect(p.getByRole("status")).toContainText("unavailable");
  await p.goto("/?challenge=2027-01-03");
  await submit(p, 0, 0);
  await context.grantPermissions(["clipboard-write", "clipboard-read"]);
  await btn(p, "Copy challenge link").click();
  expect(await p.evaluate(() => navigator.clipboard.readText())).toMatch(
    /challenge=2027-01-03$/,
  );
  await btn(p, "Profile").click();
  await expect(p.locator(".statGrid strong").nth(2)).toHaveText("1");
  await expect(p.locator(".recent b")).toHaveCount(1);
  await btn(p, "Previous month").click();
  await btn(p, /2026-12-22/).click();
  await expect(p.locator("h1")).toHaveText("The Phantom Timeout");
  await submit(p, 1, 2);
  await btn(p, "Copy challenge link").click();
  const url = await p.evaluate(() => navigator.clipboard.readText());
  expect(url).toMatch(/challenge=2026-12-22$/);
  await p.goto(url);
  await expect(p.locator(".results h1")).toHaveText("Resolved");
  await btn(p, "Profile").click();
  await expect(p.locator(".statGrid strong").nth(2)).toHaveText("1");
  await btn(p, "Archive").click();
  await expect(p.locator(".incident")).toHaveCount(12);
  await btn(p, "Daily").click();
  await expect(btn(p, "View result")).toBeVisible();
});
test("shift can resume, spend, finish and retain best without daily progress", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 375, height: 740 });
  await btn(p, "Shift").click();
  await btn(p, "Start shift").click();
  await fit(p);
  await p.locator(".incident button").first().click();
  await p.locator(".query button").first().click();
  await p.reload();
  await btn(p, "Shift").click();
  await expect(p.locator(".statGrid strong").first()).toHaveText("9/10");
  for (let i = 0; i < 3; i++) {
    await p.locator(".incident button").nth(i).click();
    await submit(p, 0, 0);
    if (i < 2) await btn(p, "Back to shift").click();
  }
  await expect(p.locator("h1")).toHaveText("End of shift");
  const best = await p.locator(".statGrid strong").last().innerText();
  const card = p.waitForEvent("download");
  await btn(p, "Save shift scorecard").click();
  const file = await card;
  expect(file.suggestedFilename()).toBe("OnCall-Shift.png");
  await file.saveAs(test.info().outputPath("shift.png"));
  await btn(p, "New shift").click();
  await expect(p.locator(".statGrid strong").last()).toHaveText(best);
  await btn(p, "Back to daily").click();
  await expect(btn(p, "Investigate")).toBeVisible();
});
test("all scheduled cases support mobile inspection, citations and a full solve", async ({
  page: p,
}) => {
  test.setTimeout(240000);
  await p.setViewportSize({ width: 375, height: 720 });
  await p.emulateMedia({ reducedMotion: "reduce" });
  for (const [i, c] of cases.entries()) {
    const day = new Date(Date.UTC(2026, 11, 22 + i, 12));
    await p.clock.setFixedTime(day);
    await p.goto("/");
    await expect(p.locator(".incident h2")).toHaveText(c.title);
    await btn(p, "Investigate").click();
    await fit(p);
    await expect(p.locator(".node")).toHaveCount(c.nodes.length);
    for (const node of await p.locator(".node").all()) {
      await node.click();
      expect(await p.locator(".query").count(), c.id).toBeGreaterThan(0);
    }
    await btn(p, "All").click();
    const metric =
      c.queries.find((q) => q[0] === "impact") ||
      c.queries.find((q) => q[1] === "Metrics");
    await p
      .locator("#query-" + metric[0] + " > button")
      .first()
      .click();
    await fit(p);
    for (const id of c.key.slice(0, 2))
      await p
        .locator("#query-" + id + " > button")
        .first()
        .click();
    await btn(p, "Diagnose").click();
    for (const field of ["cause", "fix"]) {
      const options = field === "cause" ? c.causes : c.fixes;
      await p
        .locator("input[name=" + field + "]")
        .nth(options.findIndex((o) => o[0] === c[field]))
        .check();
    }
    const boxes = p.getByRole("checkbox");
    const count = await boxes.count();
    await boxes.nth(count - 1).check();
    await boxes.nth(count - 2).check();
    await btn(p, "Review").click();
    await btn(p, "Submit response").click();
    await expect(p.locator(".score strong")).toHaveText("100/100");
    await fit(p);
  }
});
test("training packs and timed drill preserve the deadline across reloads", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 375, height: 760 });
  await p.goto("/?editor");
  await expect(p.getByRole("textbox")).toHaveCount(0);
  await btn(p, "Practice").click();
  for (const name of ["Data", "Releases", "Capacity"]) {
    await btn(p, name).click();
    await expect(p.locator(".incident")).toHaveCount(3);
    await fit(p);
  }
  await btn(p, "10-minute drill").click();
  await btn(p, "Start timer").click();
  await expect(p.locator(".bar strong")).toHaveText("10:00");
  await p.locator(".query button").first().click();
  await p.clock.setFixedTime(new Date("2026-12-23T00:04:30Z"));
  await p.reload();
  await btn(p, "Practice").click();
  await btn(p, "10-minute drill").click();
  await expect(p.locator(".bar strong")).toHaveText("05:00");
  await expect(p.locator(".budget")).toContainText("5/6");
  await btn(p, "Diagnose").click();
  await p.clock.setFixedTime(new Date("2026-12-23T00:09:30Z"));
  await expect(p.locator("h1")).toHaveText("Time’s up");
  await btn(p, "Try another drill").click();
  await submit(p, 0, 0);
  await btn(p, "Back to practice").click();
  await btn(p, "Profile").click();
  await expect(p.locator(".statGrid strong").nth(2)).toHaveText("0");
});
test("an original completion stays final and an unfinished legacy attempt upgrades", async ({
  page: p,
}) => {
  await p.evaluate(() => {
    const old = {
      version: 1,
      date: "2026-12-22",
      practice: false,
      id: "phantom",
      opened: ["pool", "errors", "release"],
      cause: "pool",
      fix: "restore",
      result: {
        cause: true,
        fix: true,
        bonus: 5,
        points: 95,
        outcome: "Resolved",
      },
      completed: "2026-12-22T21:00:00.000Z",
    };
    localStorage.setItem("oncall.v1.daily.2026-12-22", JSON.stringify(old));
    localStorage.setItem(
      "oncall.v1.daily.2026-12-23",
      JSON.stringify({
        version: 1,
        date: "2026-12-23",
        practice: false,
        id: "echo",
        opened: ["retry"],
        cause: "storm",
        fix: "",
      }),
    );
  });
  await p.reload();
  await btn(p, "View result").click();
  await expect(p.locator(".score strong")).toHaveText("95/100");
  await expect(p.locator(".score")).toContainText("v1");
  await p.clock.setFixedTime(new Date("2026-12-23T12:00:00Z"));
  await btn(p, "Daily").click();
  await btn(p, "Resume").click();
  await expect(p.locator(".budget")).toContainText("5/6");
  await btn(p, "Diagnose").click();
  await expect(p.locator("input[name=cause]").first()).toBeChecked();
  await p.getByRole("checkbox").check();
  await p.locator("input[name=fix]").last().check();
  await btn(p, "Review").click();
  await btn(p, "Submit response").click();
  await expect(p.locator(".score strong")).toHaveText("90/100");
  await expect(p.locator(".score")).toContainText("v2");
  await expect(p.locator("aside p")).toContainText("2 day streak");
});
