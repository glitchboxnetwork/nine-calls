import { bird, fog, storm } from "./art.ts";
import { SITE_NAMES, title, type Result, type Round } from "./engine.ts";

const picture = (svg: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = `data:image/svg+xml,${encodeURIComponent(svg.replace("<svg ", '<svg width="480" height="440" '))}`;
  });

const sized = (svg: string) => svg.replace(' width="240" height="240"', "");

/** Draws the poster a player can photograph or save at the end. */
export async function drawCard(canvas: HTMLCanvasElement, rounds: Round[], results: Result[], code: string) {
  const c = canvas.getContext("2d")!;
  const [birds, cloud, bad] = await Promise.all([
    Promise.all([0, 1, 2, 3].map((i) => picture(sized(bird(i))))),
    picture(fog),
    picture(storm),
    document.fonts.load('100px "Bagel Fat One"'),
    document.fonts.load('600 40px "Outfit Variable"'),
  ]);
  const points = results.reduce((t, r) => t + r.points, 0);
  const hits = results.filter((r) => r.hit).length;
  const W = canvas.width;
  const H = canvas.height;
  const display = (px: number) => `${px}px "Bagel Fat One", sans-serif`;
  const text = (px: number) => `600 ${px}px "Outfit Variable", sans-serif`;

  c.fillStyle = "#ffc93c";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#ff5d5d";
  c.beginPath();
  c.arc(W * 0.78, 330, 300, 0, Math.PI * 2);
  c.fill();
  c.drawImage(cloud, 560, 330, 620, 284);
  c.drawImage(cloud, -220, 560, 560, 257);

  c.fillStyle = "#14234a";
  c.textAlign = "left";
  c.font = display(76);
  c.fillText("Nine Calls", 64, 124);
  let size = 250;
  do c.font = display(size -= 6);
  while (c.measureText(points.toLocaleString("en")).width > W - 128);
  c.fillText(points.toLocaleString("en"), 56, 400);
  c.font = display(84);
  c.fillText(title(hits), 64, 510);
  c.font = text(44);
  c.fillText(`${hits} of 9 calls right`, 64, 576);

  birds.forEach((b, i) => c.drawImage(b, 330 + i * 176, 590, 230, 230));

  // The nine calls: where the player sent the shield, and how it went.
  c.fillStyle = "#14234a";
  c.fillRect(0, 806, W, H - 806);
  const step = (W - 128) / 9;
  results.forEach((r, i) => {
    const x = 64 + step * (i + 0.5);
    c.fillStyle = r.hit ? "#1fb5a3" : "#3b4a80";
    c.beginPath();
    c.arc(x, 940, 43, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#fffaf0";
    c.textAlign = "center";
    c.font = display(46);
    c.fillText(SITE_NAMES[rounds[i]!.answer], x, 957);
    if (!r.hit) c.drawImage(bad, x - 38, 990, 76, 70);
    else {
      c.font = text(30);
      c.fillText(`${(r.ms / 1000).toFixed(1)}s`, x, 1034);
    }
  });
  c.textAlign = "left";
  c.fillStyle = "#ffc93c";
  c.font = display(64);
  c.fillText("Beat my calls", 64, 1200);
  c.fillStyle = "#fffaf0";
  c.font = text(40);
  c.fillText("Same nine storms, code", 64, 1264);
  c.textAlign = "right";
  c.font = display(130);
  c.fillText(code, W - 64, 1264);

  canvas.setAttribute("aria-label", `${points} points, ${hits} of 9 calls right. ${title(hits)}. Code ${code}.`);
}
