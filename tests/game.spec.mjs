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
      await p.locator(".query button").last().click();
      await btn(p, "All").click();
      await p.locator(".query button").nth(3).click();
      await p.locator(".query button").nth(5).click();
      await btn(p, "Journal (3)").click();
      await p.locator(".query button").first().click();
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
        [0, 0, 3],
        [1, 3, 0],
        [2, 2, 1],
        [3, 4, 2],
        [4, 1, 0],
        [5, 2, 1],
      ]) {
        await p.locator(".incident button").nth(index).click();
        await fit(p);
        await p.locator(".query button").first().click();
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
  for (let i = 0; i < 6; i++) await p.locator(".query button").nth(i).click();
  await expect(p.locator(".query button:disabled")).toHaveCount(2);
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
  await expect(p.locator("pre")).toContainText("6/6");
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
  await p.locator(".query button").first().click();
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
  await p.locator(".query button").first().click();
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
  await p.keyboard.press("j");
  await expect(btn(p, "All queries")).toBeVisible();
  await p.keyboard.press("j");
  await p.keyboard.press("d");
  await expect(btn(p, "Review")).toBeDisabled();
  await p.keyboard.press("Escape");
  await expect(p.locator(".budget")).toContainText("6/6");
  await p.locator(".query button").first().click();
  await submit(p, 1, 2);
  await expect(p.locator("h1")).toHaveText("Resolved");
});
