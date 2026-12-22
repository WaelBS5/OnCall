import { useEffect, useRef } from "react";

// Pixel skyline. Work on a small integer grid so cables, lights and steel
// trusses share the same pixel scale across displays.
export default function Sky() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!;
    function draw() {
      const scale = canvas.clientWidth < 710 ? 1.25 : 2;
      const w = (canvas.width = Math.round(canvas.clientWidth / scale)),
        h = (canvas.height = Math.round(canvas.clientHeight / scale));
      const mobile = scale < 2;
      let seed = 762;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const rand = (n: number) => Math.floor(random() * n);
      function rect(
        x: number,
        y: number,
        width: number,
        height: number,
        color: string,
      ) {
        ctx.fillStyle = color;
        ctx.fillRect(
          Math.round(x),
          Math.round(y),
          Math.round(width),
          Math.round(height),
        );
      }
      function line(x: number, y: number, u: number, v: number, color: string) {
        const n = Math.max(Math.abs(x - u), Math.abs(y - v), 1);
        for (let i = 0; i <= n; i++)
          rect(x + ((u - x) * i) / n, y + ((v - y) * i) / n, 1, 1, color);
      }
      const ink = "#101316",
        roof = "#131720",
        steel = "#191b27";
      const horizon = h - 24;
      const tower = Math.round(w * (mobile ? 0.69 : 0.772));
      // Hazy dusk in the east
      for (let y = 0; y < h; y++) {
        const t = Math.max(
          0,
          Math.min(
            1,
            (y - (mobile ? h - 185 : 0)) / (horizon - (mobile ? h - 185 : 0)),
          ),
        );
        const color = [
          17 + 40 * t + 147 * t ** 5,
          21 + 31 * t + 49 * t ** 5,
          29 + 51 * t + 6 * t ** 5,
        ].map(Math.round);
        rect(0, y, w, 1, "rgb(" + color.join(",") + ")");
      }
      for (let i = 0; i < w * 0.42; i++) {
        const x = rand(w),
          y = rand(h * 0.7);
        const s = rand(20);
        rect(x, y, 1, 1, s < 16 ? "#ffffff44" : "#fff3caaa");
        if (s === 19) {
          rect(x - 1, y, 3, 1, "#ffecb388");
          rect(x, y - 1, 1, 3, "#ffecb388");
        }
      }
      const mx = Math.round(w * (mobile ? 0.39 : 0.644)),
        my = mobile ? h - 110 : Math.round(h * 0.235);
      for (let y = -10; y <= 10; y++)
        for (let x = -10; x <= 10; x++)
          if (x * x + y * y <= 98 && (x - 5) ** 2 + (y + 4) ** 2 > 84)
            rect(mx + x, my + y, 1, 1, "#ffe4ae");
      for (let i = 0; i < 32; i++) {
        const x = rand(w),
          y = horizon - 17 - rand(mobile ? 54 : 96);
        for (let j = 0; j < 13; j++)
          rect(x + rand(60), y + rand(6), rand(37), 1 + rand(3), "#eda8940c");
      }
      function beacon(x: number, y: number) {
        for (const r of [6, 3, 2])
          rect(x - r, y - r, 2 * r + 1, 2 * r + 1, "#ff50351a");
        rect(x - 1, y, 3, 2, "#ff5144");
        rect(x, y, 1, 1, "#ffdb98");
      }
      for (let layer = 0; layer < 3; layer++) {
        const base = ["#584655", "#373244", "#202331"][layer];
        for (let x = -3; x < w;) {
          const width = 7 + rand(12 + layer * 11);
          const y =
            horizon +
            10 +
            layer * 11 -
            rand(31) -
            (rand(4) ? 0 : rand(mobile ? 12 : 34) + 18);
          rect(x, y, width, h - y, base);
          rect(x + 2, y - 3, width * 0.56, 4, base);
          rect(x, y, width, 1, "#ffc29933");
          if (rand(3) === 0) {
            rect(x + 4, y - 15, 1, 15, base);
            if (layer) beacon(x + 4, y - 15);
          }
          rect(x + width * 0.7, y, width * 0.3, h - y, "#10142745");
          const step = layer === 2 ? 4 : 3;
          for (let u = x + 2; u < x + width - 2; u += step)
            for (let v = y + 3; v < h; v += step + 1) {
              const n = rand(12);
              if (n < 7)
                rect(
                  u,
                  v,
                  step - 2,
                  layer + 1,
                  n < 2 ? "#ffbf72bb" : n < 4 ? "#eca57455" : "#9cb9de38",
                );
            }
          x += width + rand(5);
        }
      }
      // Radio mast and dish arrays
      const floor = h - 41,
        top = mobile ? h - 122 : Math.round(h * 0.19);
      const height = floor - top;
      for (let side of [-1, 1]) {
        const X = (n: number) => tower + side * n;
        line(X(16), floor, tower, top, steel);
        line(X(15), floor, tower, top, steel);
        for (let j = 1; j <= 9; j++) {
          const y = top + (j * height) / 10,
            r = j * 1.6;
          line(X(r), y, X(-r - 1.6), y + height / 10, steel);
          rect(X(-r), y, side * r * 2, 1, steel);
          if ([2, 4, 7].includes(j)) {
            rect(tower - r - 4, y, 2 * r + 9, 2, ink);
            rect(X(r + 3), y - 9, 2, 10, ink);
            rect(X(r + 5), y - 8, 2, 7, "#343042");
            if (j === 4) beacon(X(r + 3), y - 10);
          }
        }
        line(tower, top + height * 0.31, X(56), floor, steel);
      }
      rect(tower - 1, top - 12, 3, 25, ink);
      rect(tower, top - 21, 1, 22, ink);
      beacon(tower, top - 21);
      rect(tower - 43, floor, 89, 50, roof);
      rect(tower - 45, floor, 94, 3, ink);
      for (let i = 0; i < 10; i++)
        rect(
          tower - 36 + i * 8,
          floor + 9,
          5,
          7,
          rand(3) ? "#2a2a33" : "#ce8752",
        );
      for (let i = 0; i < 4; i++) {
        rect(tower + 23 + i * 4, floor - 11, 3, 11, ink);
      }
      const pole = w - 28;
      rect(pole, h - 102, 4, 105, ink);
      for (let i = 0; i < 3; i++) {
        const y = h - 96 + i * 7;
        rect(pole - 10, y, 24, 2, ink);
        for (let j = -9; j < 14; j += 7) rect(pole + j, y - 3, 2, 4, ink);
        for (let x = 0; x < w; x++) {
          const d = (pole - x) / (w * 0.47);
          rect(x, y + d * 53 + Math.sin(d * Math.PI) * (30 + i * 4), 1, 1, ink);
        }
      }
      for (let x = 0; x < w;) {
        const y = h - rand(18) - 4,
          b = rand(60) + 26;
        rect(x, y, b, 30, ink);
        rect(x + 7, y - 5, 13, 6, ink);
        x += b;
      }
      // Keep the text area quiet
      for (let x = 0; x < w; x++) {
        const a = mobile ? 0.1 : Math.min(1, Math.max(0, (0.69 - x / w) * 3.1));
        rect(x, 0, 1, h, "rgba(16,19,22," + a + ")");
      }
      if (mobile)
        for (let y = 0; y < h - 108; y++)
          rect(
            0,
            y,
            w,
            1,
            "rgba(16,19,22," + Math.min(1, (h - 108 - y) / 51) + ")",
          );
      rect(0, h - 4, w, 4, ink);
    }
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  return <canvas aria-hidden ref={ref} />;
}
