import { paintSky } from "./Sky";
import { daily, type Attempt } from "./engine";

// Draw only public result fields. No screenshot of the incident or report.
export function downloadCard(a: Attempt) {
  render(a);
}
export function downloadShift(attempts: Attempt[]) {
  if (attempts.length === 3 && attempts.every((a) => a.result))
    render(attempts[0], attempts);
}
function render(a: Attempt, shift?: Attempt[]) {
  const result = a.result!;
  const wins = shift?.filter((x) => x.result!.cause && x.result!.fix).length;
  const score = shift
    ? shift.reduce((sum, x) => sum + x.result!.points, 0)
    : result.points;
  const image = document.createElement("canvas"),
    sky = document.createElement("canvas");
  image.width = 1200;
  image.height = 630;
  paintSky(sky, 600, 220);
  const ctx = image.getContext("2d")!;
  ctx.fillStyle = "#101316";
  ctx.fillRect(0, 0, 1200, 630);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sky, 0, 0, 1200, 440);
  const amber = "#ffc16b",
    white = "#f2f1e9",
    muted = "#a9b0ba",
    mint = "#76d6b1",
    red = "#ff8479";
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    color = white,
    bold = false,
  ) {
    ctx.font = bold
      ? `750 ${size}px "Inter Variable", sans-serif`
      : `${size}px "IBM Plex Mono",monospace`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }
  ctx.strokeStyle = amber;
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.stroke(new Path2D("M64 74h13l6 -18 13 34 8 -16h14"));
  text("ONCALL", 130, 85, 32, white, true);
  const name = shift
    ? "Shift"
    : a.archive
      ? "Archive #" + daily(a.archive).number
      : a.practice
        ? "Practice"
        : "Daily #" + daily(a.date).number;
  text(name.toUpperCase(), 64, 176, 26, amber);
  text(
    shift ? wins + " / 3 resolved" : result.outcome,
    60,
    254,
    58,
    shift
      ? wins === 3
        ? mint
        : amber
      : result.cause && result.fix
        ? mint
        : result.points
          ? amber
          : red,
    true,
  );
  text(String(score), 60, 372, 104, white, true);
  text(
    shift ? "/300" : "/100",
    ctx.measureText(String(score)).width + 70,
    372,
    42,
    muted,
  );
  ctx.fillStyle = "#343941";
  ctx.fillRect(64, 458, 1072, 2);
  if (shift) {
    shift.forEach((attempt, i) => {
      const x = 64 + 380 * i;
      text("CASE 0" + (i + 1), x, 518, 23, muted);
      text(attempt.result!.points + " pts", x, 572, 32, white, true);
      text(attempt.opened.length + " spent", x + 160, 572, 23, amber);
    });
    text(
      "CREDITS USED   " +
        shift.reduce((sum, x) => sum + x.opened.length, 0) +
        " / 10",
      64,
      425,
      22,
      amber,
    );
  } else {
    text("INVESTIGATIONS", 64, 518, 23, muted);
    text(a.opened.length + " / 6", 64, 572, 32, white, true);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i < a.opened.length ? amber : "#373d45";
      ctx.fillRect(168 + i * 23, 548, 15, 26);
    }
    for (const [x, title, ok] of [
      [455, "DIAGNOSIS", result.cause],
      [831, "MITIGATION", result.fix],
    ] as const) {
      text(title, x, 518, 23, muted);
      text(ok ? "Correct" : "Incorrect", x, 572, 32, ok ? mint : red, true);
    }
    text(
      a.version === 2 ? "EVIDENCE  +" + result.bonus + " / 20" : "CLASSIC  V1",
      64,
      425,
      22,
      amber,
    );
  }
  text(a.archive || a.date, 900, 425, 22, white);
  const link = document.createElement("a");
  link.download = "OnCall-" + name.replace(" #", "-") + ".png";
  link.href = image.toDataURL("image/png");
  link.click();
}
