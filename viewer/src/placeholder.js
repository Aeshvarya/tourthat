// placeholder.js
// ─────────────────────────────────────────────────────────────────────────────
// Generates a fake 360° "room" so the tour runs before you've shot any footage.
//
// A real 360 panorama is an EQUIRECTANGULAR image: a 2:1 photo where the X axis
// wraps a full 360° around you and the Y axis goes from straight-up to straight-
// down. We fake one on a <canvas>: a ceiling→floor gradient, a horizon line, and
// faint vertical lines every 30° so you can tell you're actually turning. Then we
// hand back a data URL the 360 viewer treats exactly like a real .jpg.
//
// YOU OWN: nothing here — this whole file disappears from real tours. The moment
// a room in tour.json has a real "panorama" path, the placeholder is never used.
// ─────────────────────────────────────────────────────────────────────────────

// 2:1 is mandatory for equirectangular. 2048×1024 is light but looks fine.
const WIDTH = 2048;
const HEIGHT = 1024;

// A stable hue per room name so the same room is always the same colour.
function hueFromName(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}

export function generatePlaceholderPanorama(roomName) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');

  const hue = hueFromName(roomName);

  // Ceiling (light) → floor (dark) vertical gradient.
  const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  grad.addColorStop(0.0, `hsl(${hue}, 18%, 82%)`); // ceiling
  grad.addColorStop(0.5, `hsl(${hue}, 22%, 58%)`); // eye level
  grad.addColorStop(1.0, `hsl(${hue}, 24%, 28%)`); // floor
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Horizon line (the middle row = looking straight ahead).
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT / 2);
  ctx.lineTo(WIDTH, HEIGHT / 2);
  ctx.stroke();

  // Faint vertical lines every 30° so turning is visible.
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  for (let deg = 0; deg < 360; deg += 30) {
    const x = (deg / 360) * WIDTH;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }

  // Room name, repeated 4× around so it's readable from any facing direction.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 60px -apple-system, Segoe UI, sans-serif';
  for (let i = 0; i < 4; i++) {
    const x = (i / 4) * WIDTH + WIDTH / 8;
    ctx.fillText(roomName, x, HEIGHT / 2 - 80);
  }

  // A small "PLACEHOLDER" tag so it's obvious this isn't real footage.
  ctx.font = '500 28px -apple-system, Segoe UI, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 4; i++) {
    const x = (i / 4) * WIDTH + WIDTH / 8;
    ctx.fillText('PLACEHOLDER · swap in a real 360° photo', x, HEIGHT / 2 - 20);
  }

  return canvas.toDataURL('image/jpeg', 0.82);
}
