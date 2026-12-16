// art.js — every picture in Twin Pictures is drawn here, on canvas, from
// simple shapes. One drawer per kind of thing; a scene is a list of things.
// Coordinates live in a 560x420 picture; the caller scales the context.

export const W = 560, H = 420;

function circle(g, x, y, r, fill) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
}
function rect(g, x, y, w, h, fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
function tri(g, x1, y1, x2, y2, x3, y3, fill) {
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath();
  g.fillStyle = fill; g.fill();
}
function line(g, x1, y1, x2, y2, stroke, w) {
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
  g.strokeStyle = stroke; g.lineWidth = w || 3; g.lineCap = 'round'; g.stroke();
}
function ellipse(g, x, y, rx, ry, fill) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = fill; g.fill();
}

// Backdrops: sky gradient, far shapes, ground band. One per scene mood.
export function drawBackdrop(g, scene) {
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, scene.sky[0]); grad.addColorStop(1, scene.sky[1]);
  rect(g, 0, 0, W, H, grad);
  const gy = scene.groundY;
  if (scene.back === 'hills') {
    ellipse(g, 90, gy + 30, 230, 90, scene.far);
    ellipse(g, 470, gy + 40, 260, 105, scene.far);
    ellipse(g, 280, gy + 70, 340, 110, scene.mid);
  } else if (scene.back === 'sea') {
    rect(g, 0, gy - 70, W, 70, scene.far);
    g.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < 26; i++) {
      const x = (i * 83) % W, y = gy - 62 + (i * 29) % 54;
      g.fillRect(x, y, 22, 3);
    }
    ellipse(g, 280, gy + 90, 380, 95, scene.mid);
  } else if (scene.back === 'city') {
    const hs = [150, 210, 120, 240, 170, 200, 135, 225, 160, 190];
    hs.forEach((h, i) => {
      rect(g, i * 58 - 6, gy - h, 52, h, i % 2 ? scene.far : scene.mid);
      g.fillStyle = 'rgba(255,236,170,.85)';
      for (let r = 0; r < Math.floor(h / 34); r++)
        for (let c = 0; c < 3; c++)
          if ((i * 7 + r * 3 + c) % 3) g.fillRect(i * 58 + 4 + c * 15, gy - h + 12 + r * 32, 8, 11);
    });
  } else if (scene.back === 'desert') {
    ellipse(g, 60, gy + 46, 300, 95, scene.far);
    ellipse(g, 520, gy + 60, 320, 110, scene.mid);
  } else if (scene.back === 'snow') {
    tri(g, -40, gy, 150, gy - 190, 340, gy, scene.far);
    tri(g, 210, gy, 410, gy - 230, 610, gy, scene.mid);
    tri(g, 118, gy - 152, 150, gy - 190, 184, gy - 150, '#ffffff');
    tri(g, 372, gy - 184, 410, gy - 230, 450, gy - 182, '#ffffff');
    g.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 60; i++) circle(g, (i * 97) % W, (i * 61) % (gy - 40), 2.2, 'rgba(255,255,255,.9)');
  } else if (scene.back === 'space') {
    for (let i = 0; i < 90; i++)
      circle(g, (i * 137) % W, (i * 89) % H, (i % 3) * 0.8 + 0.8, 'rgba(255,255,255,.9)');
    ellipse(g, 280, gy + 120, 420, 130, scene.mid);
    ellipse(g, 120, gy + 40, 60, 14, scene.far);
    ellipse(g, 450, gy + 66, 44, 11, scene.far);
  } else if (scene.back === 'under') {
    g.fillStyle = 'rgba(255,255,255,.13)';
    for (let i = 0; i < 7; i++) tri(g, 30 + i * 80, 0, 70 + i * 80, 0, 20 + i * 80, 300, 'rgba(255,255,255,.10)');
    ellipse(g, 280, gy + 80, 400, 90, scene.mid);
    for (let i = 0; i < 40; i++)
      circle(g, (i * 113) % W, (i * 71) % gy, 2 + (i % 3), 'rgba(220,245,255,.55)');
  } else if (scene.back === 'forest') {
    for (let i = 0; i < 9; i++) {
      const x = 20 + i * 66;
      tri(g, x - 34, gy, x, gy - 170 - (i % 3) * 36, x + 34, gy, i % 2 ? scene.far : scene.mid);
    }
    ellipse(g, 280, gy + 80, 400, 100, scene.mid);
  }
  rect(g, 0, gy, W, H - gy, scene.ground);
  if (scene.path) {
    tri(g, 238, H, 322, H, 296, gy, scene.path);
    tri(g, 238, H, 296, gy, 264, gy, scene.path);
  }
}

const DRAW = {
  sun(g, e) {
    g.strokeStyle = e.c; g.lineWidth = 5; g.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      line(g, e.x + Math.cos(a) * e.s * 0.72, e.y + Math.sin(a) * e.s * 0.72,
              e.x + Math.cos(a) * e.s, e.y + Math.sin(a) * e.s, e.c, 5);
    }
    circle(g, e.x, e.y, e.s * 0.62, e.c);
    circle(g, e.x, e.y, e.s * 0.48, '#ffe9a3');
  },
  moon(g, e) {
    circle(g, e.x, e.y, e.s * 0.6, e.c);
    circle(g, e.x + e.s * 0.34, e.y - e.s * 0.18, e.s * 0.5, e.sky || '#2b3a67');
  },
  cloud(g, e) {
    ellipse(g, e.x, e.y, e.s, e.s * 0.42, e.c);
    circle(g, e.x - e.s * 0.45, e.y + 2, e.s * 0.42, e.c);
    circle(g, e.x + e.s * 0.1, e.y - e.s * 0.3, e.s * 0.5, e.c);
    circle(g, e.x + e.s * 0.55, e.y + 2, e.s * 0.38, e.c);
  },
  bird(g, e) {
    g.strokeStyle = e.c; g.lineWidth = 3.4; g.lineCap = 'round';
    g.beginPath(); g.arc(e.x - e.s * 0.42, e.y, e.s * 0.42, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    g.beginPath(); g.arc(e.x + e.s * 0.42, e.y, e.s * 0.42, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
  },
  balloon(g, e) {
    ellipse(g, e.x, e.y, e.s * 0.62, e.s * 0.78, e.c);
    ellipse(g, e.x - e.s * 0.2, e.y - e.s * 0.28, e.s * 0.18, e.s * 0.3, 'rgba(255,255,255,.45)');
    tri(g, e.x - 5, e.y + e.s * 0.78, e.x + 5, e.y + e.s * 0.78, e.x, e.y + e.s * 0.95, e.c);
    g.beginPath(); g.moveTo(e.x, e.y + e.s * 0.95);
    g.quadraticCurveTo(e.x + 8, e.y + e.s * 1.25, e.x - 2, e.y + e.s * 1.55);
    g.strokeStyle = '#5b4a3f'; g.lineWidth = 2; g.stroke();
  },
  kite(g, e) {
    tri(g, e.x, e.y - e.s, e.x + e.s * 0.7, e.y, e.x, e.y + e.s * 0.4, e.c);
    tri(g, e.x, e.y - e.s, e.x - e.s * 0.7, e.y, e.x, e.y + e.s * 0.4, e.c2 || '#ffd166');
    tri(g, e.x - e.s * 0.7, e.y, e.x + e.s * 0.7, e.y, e.x, e.y + e.s, e.c2 || '#ffd166');
    g.beginPath(); g.moveTo(e.x, e.y + e.s);
    g.quadraticCurveTo(e.x - 16, e.y + e.s * 1.7, e.x + 6, e.y + e.s * 2.3);
    g.strokeStyle = '#5b4a3f'; g.lineWidth = 2; g.stroke();
    for (let i = 1; i <= 3; i++) circle(g, e.x - 8 + i * 5, e.y + e.s + i * e.s * 0.42, 4, e.c);
  },
  mountain(g, e) {
    tri(g, e.x - e.s, e.y, e.x, e.y - e.s * 1.5, e.x + e.s, e.y, e.c);
    tri(g, e.x - e.s * 0.24, e.y - e.s * 1.14, e.x, e.y - e.s * 1.5, e.x + e.s * 0.26, e.y - e.s * 1.12, '#ffffff');
  },
  pine(g, e) {
    rect(g, e.x - 4, e.y - e.s * 0.22, 8, e.s * 0.24, '#6b4632');
    tri(g, e.x - e.s * 0.55, e.y - e.s * 0.12, e.x, e.y - e.s * 0.78, e.x + e.s * 0.55, e.y - e.s * 0.12, e.c);
    tri(g, e.x - e.s * 0.44, e.y - e.s * 0.5, e.x, e.y - e.s * 1.14, e.x + e.s * 0.44, e.y - e.s * 0.5, e.c);
    tri(g, e.x - e.s * 0.32, e.y - e.s * 0.86, e.x, e.y - e.s * 1.45, e.x + e.s * 0.32, e.y - e.s * 0.86, e.c);
  },
  tree(g, e) {
    rect(g, e.x - 5, e.y - e.s * 0.55, 10, e.s * 0.57, '#7a4a2b');
    circle(g, e.x, e.y - e.s * 0.95, e.s * 0.52, e.c);
    circle(g, e.x - e.s * 0.42, e.y - e.s * 0.66, e.s * 0.36, e.c);
    circle(g, e.x + e.s * 0.42, e.y - e.s * 0.66, e.s * 0.36, e.c);
    if (e.fruit) for (let i = 0; i < 6; i++)
      circle(g, e.x + Math.cos(i * 2.4) * e.s * 0.38, e.y - e.s * 0.9 + Math.sin(i * 2.4) * e.s * 0.3, 4.5, e.fruit);
  },
  house(g, e) {
    rect(g, e.x - e.s * 0.62, e.y - e.s * 0.85, e.s * 1.24, e.s * 0.85, e.c);
    tri(g, e.x - e.s * 0.78, e.y - e.s * 0.85, e.x, e.y - e.s * 1.5, e.x + e.s * 0.78, e.y - e.s * 0.85, e.c2 || '#b5523c');
    rect(g, e.x - e.s * 0.16, e.y - e.s * 0.52, e.s * 0.32, e.s * 0.52, '#6b4632');
    circle(g, e.x + e.s * 0.09, e.y - e.s * 0.27, 3, '#ffd166');
    rect(g, e.x - e.s * 0.5, e.y - e.s * 0.72, e.s * 0.26, e.s * 0.26, '#bfe6f5');
    rect(g, e.x + e.s * 0.26, e.y - e.s * 0.72, e.s * 0.26, e.s * 0.26, '#bfe6f5');
    rect(g, e.x + e.s * 0.34, e.y - e.s * 1.42, e.s * 0.2, e.s * 0.42, '#8d8d99');
  },
  lighthouse(g, e) {
    for (let i = 0; i < 4; i++) {
      const w1 = e.s * (0.52 - i * 0.05), w2 = e.s * (0.47 - i * 0.05);
      const y1 = e.y - i * e.s * 0.52, y2 = e.y - (i + 1) * e.s * 0.52;
      g.beginPath(); g.moveTo(e.x - w1, y1); g.lineTo(e.x + w1, y1);
      g.lineTo(e.x + w2, y2); g.lineTo(e.x - w2, y2); g.closePath();
      g.fillStyle = i % 2 ? '#f4f1ea' : e.c; g.fill();
    }
    rect(g, e.x - e.s * 0.3, e.y - e.s * 2.36, e.s * 0.6, e.s * 0.3, '#333a45');
    circle(g, e.x, e.y - e.s * 2.21, e.s * 0.17, '#ffe9a3');
    tri(g, e.x - e.s * 0.4, e.y - e.s * 2.36, e.x, e.y - e.s * 2.72, e.x + e.s * 0.4, e.y - e.s * 2.36, e.c);
    rect(g, e.x - e.s * 0.13, e.y - e.s * 0.46, e.s * 0.26, e.s * 0.46, '#333a45');
  },
  boat(g, e) {
    const f = e.flip ? -1 : 1;
    g.beginPath();
    g.moveTo(e.x - e.s, e.y - e.s * 0.32); g.lineTo(e.x + e.s, e.y - e.s * 0.32);
    g.lineTo(e.x + e.s * 0.66, e.y + e.s * 0.22); g.lineTo(e.x - e.s * 0.66, e.y + e.s * 0.22);
    g.closePath(); g.fillStyle = e.c; g.fill();
    line(g, e.x, e.y - e.s * 0.32, e.x, e.y - e.s * 1.7, '#6b4632', 4);
    tri(g, e.x + 4 * f, e.y - e.s * 1.66, e.x + 4 * f, e.y - e.s * 0.44, e.x + e.s * 0.78 * f, e.y - e.s * 0.44, e.c2 || '#f4f1ea');
    tri(g, e.x - 4 * f, e.y - e.s * 1.5, e.x - 4 * f, e.y - e.s * 0.44, e.x - e.s * 0.55 * f, e.y - e.s * 0.44, '#ffd166');
    circle(g, e.x - e.s * 0.4, e.y - e.s * 0.08, e.s * 0.1, '#f4f1ea');
    circle(g, e.x + e.s * 0.35, e.y - e.s * 0.08, e.s * 0.1, '#f4f1ea');
  },
  flower(g, e) {
    line(g, e.x, e.y, e.x, e.y - e.s * 0.8, '#3e7d44', 3);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5 - Math.PI / 2;
      circle(g, e.x + Math.cos(a) * e.s * 0.3, e.y - e.s * 0.8 + Math.sin(a) * e.s * 0.3, e.s * 0.27, e.c);
    }
    circle(g, e.x, e.y - e.s * 0.8, e.s * 0.2, '#ffd166');
  },
  lamp(g, e) {
    line(g, e.x, e.y, e.x, e.y - e.s * 1.7, '#333a45', 5);
    circle(g, e.x, e.y - e.s * 1.86, e.s * 0.3, e.c);
    circle(g, e.x, e.y - e.s * 1.86, e.s * 0.46, 'rgba(255,233,163,.28)');
    rect(g, e.x - e.s * 0.2, e.y - 4, e.s * 0.4, 6, '#333a45');
  },
  bench(g, e) {
    rect(g, e.x - e.s * 0.8, e.y - e.s * 0.62, e.s * 1.6, e.s * 0.16, e.c);
    rect(g, e.x - e.s * 0.8, e.y - e.s * 0.34, e.s * 1.6, e.s * 0.16, e.c);
    rect(g, e.x - e.s * 0.85, e.y - e.s * 0.18, e.s * 1.7, e.s * 0.14, e.c2 || '#8a5a3b');
    rect(g, e.x - e.s * 0.72, e.y - e.s * 0.1, 6, e.s * 0.12 + 8, '#333a45');
    rect(g, e.x + e.s * 0.62, e.y - e.s * 0.1, 6, e.s * 0.12 + 8, '#333a45');
  },
  cat(g, e) {
    const f = e.flip ? -1 : 1;
    ellipse(g, e.x, e.y - e.s * 0.34, e.s * 0.62, e.s * 0.38, e.c);
    circle(g, e.x + e.s * 0.58 * f, e.y - e.s * 0.72, e.s * 0.36, e.c);
    tri(g, e.x + e.s * 0.32 * f, e.y - e.s * 0.98, e.x + e.s * 0.44 * f, e.y - e.s * 1.28, e.x + e.s * 0.6 * f, e.y - e.s * 1.0, e.c);
    tri(g, e.x + e.s * 0.62 * f, e.y - e.s * 1.0, e.x + e.s * 0.8 * f, e.y - e.s * 1.26, e.x + e.s * 0.88 * f, e.y - e.s * 0.94, e.c);
    circle(g, e.x + e.s * 0.48 * f, e.y - e.s * 0.74, 3, '#22252b');
    circle(g, e.x + e.s * 0.7 * f, e.y - e.s * 0.74, 3, '#22252b');
    g.beginPath(); g.moveTo(e.x - e.s * 0.58 * f, e.y - e.s * 0.4);
    g.quadraticCurveTo(e.x - e.s * 1.05 * f, e.y - e.s * 0.75, e.x - e.s * 0.92 * f, e.y - e.s * 1.15);
    g.strokeStyle = e.c; g.lineWidth = e.s * 0.18; g.lineCap = 'round'; g.stroke();
    rect(g, e.x - e.s * 0.42, e.y - e.s * 0.18, e.s * 0.2, e.s * 0.18, e.c);
    rect(g, e.x + e.s * 0.26, e.y - e.s * 0.18, e.s * 0.2, e.s * 0.18, e.c);
  },
  dog(g, e) {
    const f = e.flip ? -1 : 1;
    ellipse(g, e.x, e.y - e.s * 0.42, e.s * 0.72, e.s * 0.42, e.c);
    circle(g, e.x + e.s * 0.72 * f, e.y - e.s * 0.86, e.s * 0.38, e.c);
    ellipse(g, e.x + e.s * 0.56 * f, e.y - e.s * 1.02, e.s * 0.16, e.s * 0.34, e.c2 || '#6b4632');
    ellipse(g, e.x + e.s * 1.02 * f, e.y - e.s * 0.76, e.s * 0.24, e.s * 0.16, e.c);
    circle(g, e.x + e.s * 1.2 * f, e.y - e.s * 0.8, 4.5, '#22252b');
    circle(g, e.x + e.s * 0.78 * f, e.y - e.s * 0.92, 3.4, '#22252b');
    line(g, e.x - e.s * 0.7 * f, e.y - e.s * 0.6, e.x - e.s * 1.05 * f, e.y - e.s * 1.0, e.c, e.s * 0.16);
    rect(g, e.x - e.s * 0.55, e.y - e.s * 0.26, e.s * 0.18, e.s * 0.26, e.c);
    rect(g, e.x + e.s * 0.4, e.y - e.s * 0.26, e.s * 0.18, e.s * 0.26, e.c);
    circle(g, e.x - e.s * 0.1, e.y - e.s * 0.5, e.s * 0.2, e.c2 || '#6b4632');
  },
  car(g, e) {
    const f = e.flip ? -1 : 1;
    g.beginPath();
    g.moveTo(e.x - e.s, e.y - e.s * 0.28);
    g.quadraticCurveTo(e.x - e.s, e.y - e.s * 0.62, e.x - e.s * 0.6, e.y - e.s * 0.64);
    g.lineTo(e.x - e.s * 0.34, e.y - e.s * 1.02);
    g.quadraticCurveTo(e.x - e.s * 0.26, e.y - e.s * 1.16, e.x - e.s * 0.05, e.y - e.s * 1.16);
    g.lineTo(e.x + e.s * 0.42, e.y - e.s * 1.16);
    g.quadraticCurveTo(e.x + e.s * 0.62, e.y - e.s * 1.16, e.x + e.s * 0.78, e.y - e.s * 0.66);
    g.quadraticCurveTo(e.x + e.s, e.y - e.s * 0.6, e.x + e.s, e.y - e.s * 0.28);
    g.closePath(); g.fillStyle = e.c; g.fill();
    rect(g, e.x - e.s * 0.28, e.y - e.s * 1.08, e.s * 0.34, e.s * 0.36, '#bfe6f5');
    rect(g, e.x + e.s * 0.14, e.y - e.s * 1.08, e.s * 0.34, e.s * 0.36, '#bfe6f5');
    circle(g, e.x - e.s * 0.58, e.y - e.s * 0.24, e.s * 0.24, '#22252b');
    circle(g, e.x + e.s * 0.58, e.y - e.s * 0.24, e.s * 0.24, '#22252b');
    circle(g, e.x - e.s * 0.58, e.y - e.s * 0.24, e.s * 0.11, '#cfd6dd');
    circle(g, e.x + e.s * 0.58, e.y - e.s * 0.24, e.s * 0.11, '#cfd6dd');
    circle(g, e.x + e.s * 0.92 * f, e.y - e.s * 0.48, e.s * 0.09, '#ffe9a3');
  },
  tent(g, e) {
    tri(g, e.x - e.s, e.y, e.x, e.y - e.s * 1.25, e.x + e.s, e.y, e.c);
    tri(g, e.x - e.s * 0.34, e.y, e.x, e.y - e.s * 0.78, e.x + e.s * 0.34, e.y, '#3d2c22');
    line(g, e.x, e.y - e.s * 1.25, e.x, e.y - e.s * 1.52, '#6b4632', 3);
    tri(g, e.x, e.y - e.s * 1.52, e.x, e.y - e.s * 1.34, e.x + e.s * 0.34, e.y - e.s * 1.43, e.c2 || '#ffd166');
  },
  cactus(g, e) {
    g.fillStyle = e.c;
    const r = e.s * 0.2;
    g.beginPath(); g.roundRect(e.x - r, e.y - e.s * 1.6, r * 2, e.s * 1.6, r); g.fill();
    g.beginPath(); g.roundRect(e.x - e.s * 0.62, e.y - e.s * 1.15, r * 1.5, e.s * 0.62, r * 0.7); g.fill();
    g.beginPath(); g.roundRect(e.x + e.s * 0.34, e.y - e.s * 1.32, r * 1.5, e.s * 0.72, r * 0.7); g.fill();
    rect(g, e.x - e.s * 0.62, e.y - e.s * 0.72, e.s * 0.44, r * 1.4, e.c);
    rect(g, e.x + e.s * 0.18, e.y - e.s * 0.86, e.s * 0.44, r * 1.4, e.c);
    circle(g, e.x, e.y - e.s * 1.66, e.s * 0.14, '#ef6f9c');
  },
  rock(g, e) {
    g.beginPath();
    g.moveTo(e.x - e.s, e.y); g.lineTo(e.x - e.s * 0.7, e.y - e.s * 0.62);
    g.lineTo(e.x - e.s * 0.1, e.y - e.s * 0.9); g.lineTo(e.x + e.s * 0.62, e.y - e.s * 0.66);
    g.lineTo(e.x + e.s, e.y); g.closePath(); g.fillStyle = e.c; g.fill();
    tri(g, e.x - e.s * 0.1, e.y - e.s * 0.9, e.x + e.s * 0.62, e.y - e.s * 0.66, e.x + e.s * 0.1, e.y - e.s * 0.2, 'rgba(255,255,255,.22)');
  },
  star(g, e) {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? e.s * 0.45 : e.s;
      const px = e.x + Math.cos(a) * r, py = e.y + Math.sin(a) * r;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath(); g.fillStyle = e.c; g.fill();
  },
  planet(g, e) {
    circle(g, e.x, e.y, e.s * 0.62, e.c);
    circle(g, e.x - e.s * 0.22, e.y - e.s * 0.14, e.s * 0.16, 'rgba(0,0,0,.18)');
    circle(g, e.x + e.s * 0.24, e.y + e.s * 0.2, e.s * 0.12, 'rgba(0,0,0,.18)');
    g.beginPath(); g.ellipse(e.x, e.y + e.s * 0.08, e.s * 1.05, e.s * 0.3, -0.32, 0, Math.PI * 2);
    g.strokeStyle = e.c2 || '#ffd166'; g.lineWidth = e.s * 0.14; g.stroke();
  },
  rocket(g, e) {
    g.save(); g.translate(e.x, e.y); g.rotate(e.flip ? 0.5 : -0.5);
    ellipse(g, 0, -e.s * 0.5, e.s * 0.36, e.s * 0.85, e.c);
    tri(g, -e.s * 0.36, -e.s * 0.85, 0, -e.s * 1.5, e.s * 0.36, -e.s * 0.85, '#e4572e');
    circle(g, 0, -e.s * 0.72, e.s * 0.18, '#bfe6f5');
    tri(g, -e.s * 0.34, -e.s * 0.1, -e.s * 0.72, e.s * 0.34, -e.s * 0.3, e.s * 0.3, '#e4572e');
    tri(g, e.s * 0.34, -e.s * 0.1, e.s * 0.72, e.s * 0.34, e.s * 0.3, e.s * 0.3, '#e4572e');
    tri(g, -e.s * 0.18, e.s * 0.32, 0, e.s * 0.95, e.s * 0.18, e.s * 0.32, '#ffb703');
    tri(g, -e.s * 0.09, e.s * 0.32, 0, e.s * 0.66, e.s * 0.09, e.s * 0.32, '#ffe9a3');
    g.restore();
  },
  fish(g, e) {
    const f = e.flip ? -1 : 1;
    ellipse(g, e.x, e.y, e.s * 0.72, e.s * 0.42, e.c);
    tri(g, e.x - e.s * 0.62 * f, e.y, e.x - e.s * 1.12 * f, e.y - e.s * 0.44, e.x - e.s * 1.12 * f, e.y + e.s * 0.44, e.c2 || e.c);
    circle(g, e.x + e.s * 0.4 * f, e.y - e.s * 0.1, e.s * 0.09, '#12222e');
    g.beginPath(); g.arc(e.x + e.s * 0.16 * f, e.y, e.s * 0.34, -1.1, 1.1, f < 0);
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; g.stroke();
    tri(g, e.x - e.s * 0.1, e.y - e.s * 0.36, e.x + e.s * 0.16, e.y - e.s * 0.36, e.x, e.y - e.s * 0.66, e.c2 || e.c);
  },
  coral(g, e) {
    g.strokeStyle = e.c; g.lineCap = 'round';
    const branch = (x, y, a, len, w) => {
      if (len < e.s * 0.22) { circle(g, x, y, w * 0.8, e.c); return; }
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      line(g, x, y, x2, y2, e.c, w);
      branch(x2, y2, a - 0.5, len * 0.72, w * 0.75);
      branch(x2, y2, a + 0.42, len * 0.7, w * 0.75);
    };
    branch(e.x, e.y, -Math.PI / 2, e.s * 0.62, e.s * 0.2);
  },
  shell(g, e) {
    g.beginPath(); g.arc(e.x, e.y, e.s * 0.55, Math.PI, 0); g.closePath();
    g.fillStyle = e.c; g.fill();
    g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 2.4;
    for (let i = -2; i <= 2; i++) line(g, e.x, e.y, e.x + i * e.s * 0.24, e.y - e.s * 0.5, 'rgba(0,0,0,.2)', 2.4);
  },
  snowman(g, e) {
    circle(g, e.x, e.y - e.s * 0.42, e.s * 0.52, '#ffffff');
    circle(g, e.x, e.y - e.s * 1.18, e.s * 0.38, '#ffffff');
    circle(g, e.x, e.y - e.s * 1.78, e.s * 0.28, '#ffffff');
    tri(g, e.x, e.y - e.s * 1.78, e.x + e.s * 0.52, e.y - e.s * 1.7, e.x, e.y - e.s * 1.64, '#f4842c');
    circle(g, e.x - e.s * 0.1, e.y - e.s * 1.88, 3, '#22252b');
    circle(g, e.x + e.s * 0.08, e.y - e.s * 1.88, 3, '#22252b');
    rect(g, e.x - e.s * 0.3, e.y - e.s * 2.12, e.s * 0.6, e.s * 0.12, e.c);
    rect(g, e.x - e.s * 0.2, e.y - e.s * 2.44, e.s * 0.4, e.s * 0.34, e.c);
    circle(g, e.x, e.y - e.s * 1.24, 3.4, '#22252b');
    circle(g, e.x, e.y - e.s * 1.02, 3.4, '#22252b');
    line(g, e.x - e.s * 0.34, e.y - e.s * 1.3, e.x - e.s * 0.85, e.y - e.s * 1.62, '#6b4632', 4);
    line(g, e.x + e.s * 0.34, e.y - e.s * 1.3, e.x + e.s * 0.85, e.y - e.s * 1.5, '#6b4632', 4);
    rect(g, e.x - e.s * 0.26, e.y - e.s * 1.56, e.s * 0.52, e.s * 0.14, '#e4572e');
  },
  umbrella(g, e) {
    g.beginPath(); g.arc(e.x, e.y - e.s * 0.9, e.s, Math.PI, 0); g.closePath();
    g.fillStyle = e.c; g.fill();
    g.beginPath(); g.arc(e.x, e.y - e.s * 0.9, e.s * 0.55, Math.PI, 0); g.closePath();
    g.fillStyle = e.c2 || '#f4f1ea'; g.fill();
    line(g, e.x, e.y - e.s * 0.9, e.x, e.y, '#5b4a3f', 4);
    g.beginPath(); g.arc(e.x + e.s * 0.14, e.y, e.s * 0.14, 0, Math.PI);
    g.strokeStyle = '#5b4a3f'; g.lineWidth = 4; g.stroke();
  },
  windmill(g, e) {
    tri(g, e.x - e.s * 0.5, e.y, e.x - e.s * 0.2, e.y - e.s * 1.7, e.x + e.s * 0.2, e.y - e.s * 1.7, e.c);
    tri(g, e.x + e.s * 0.5, e.y, e.x + e.s * 0.2, e.y - e.s * 1.7, e.x - e.s * 0.2, e.y - e.s * 1.7, e.c);
    rect(g, e.x - e.s * 0.16, e.y - e.s * 0.55, e.s * 0.32, e.s * 0.55, '#6b4632');
    const bx = e.x, by = e.y - e.s * 1.78, a0 = e.spin || 0.4;
    for (let i = 0; i < 4; i++) {
      const a = a0 + i * Math.PI / 2;
      const tx = bx + Math.cos(a) * e.s * 0.95, ty = by + Math.sin(a) * e.s * 0.95;
      line(g, bx, by, tx, ty, '#6b4632', 4);
      tri(g, tx, ty, bx + Math.cos(a) * e.s * 0.4, by + Math.sin(a) * e.s * 0.4,
          tx + Math.cos(a + Math.PI / 2) * e.s * 0.3, ty + Math.sin(a + Math.PI / 2) * e.s * 0.3, e.c2 || '#f4f1ea');
    }
    circle(g, bx, by, 6, '#6b4632');
  },
  mushroom(g, e) {
    rect(g, e.x - e.s * 0.2, e.y - e.s * 0.62, e.s * 0.4, e.s * 0.62, '#f1e3cb');
    g.beginPath(); g.arc(e.x, e.y - e.s * 0.58, e.s * 0.72, Math.PI, 0); g.closePath();
    g.fillStyle = e.c; g.fill();
    circle(g, e.x - e.s * 0.34, e.y - e.s * 0.86, e.s * 0.13, '#ffffff');
    circle(g, e.x + e.s * 0.2, e.y - e.s * 1.05, e.s * 0.16, '#ffffff');
    circle(g, e.x + e.s * 0.46, e.y - e.s * 0.74, e.s * 0.1, '#ffffff');
  },
  pumpkin(g, e) {
    ellipse(g, e.x, e.y - e.s * 0.42, e.s * 0.72, e.s * 0.52, e.c);
    ellipse(g, e.x, e.y - e.s * 0.42, e.s * 0.4, e.s * 0.52, 'rgba(0,0,0,.10)');
    rect(g, e.x - 4, e.y - e.s * 1.08, 8, e.s * 0.24, '#3e7d44');
  },
  signpost(g, e) {
    line(g, e.x, e.y, e.x, e.y - e.s * 1.6, '#6b4632', 6);
    g.save(); g.translate(e.x, e.y - e.s * 1.42); g.rotate(-0.06);
    rect(g, -e.s * 0.1, -e.s * 0.17, e.s * 1.05, e.s * 0.34, e.c);
    tri(g, e.x * 0 + e.s * 0.95, -e.s * 0.17, e.s * 0.95, e.s * 0.17, e.s * 1.3, 0, e.c);
    g.restore();
    g.save(); g.translate(e.x, e.y - e.s * 0.98); g.rotate(0.05);
    rect(g, -e.s * 0.95, -e.s * 0.17, e.s * 1.05, e.s * 0.34, e.c2 || '#a9744f');
    tri(g, -e.s * 0.95, -e.s * 0.17, -e.s * 0.95, e.s * 0.17, -e.s * 1.3, 0, e.c2 || '#a9744f');
    g.restore();
  },
  fence(g, e) {
    for (let i = 0; i < 5; i++) {
      const x = e.x - e.s + i * e.s * 0.5;
      rect(g, x - 4, e.y - e.s * 0.72, 8, e.s * 0.72, e.c);
      tri(g, x - 4, e.y - e.s * 0.72, x, e.y - e.s * 0.9, x + 4, e.y - e.s * 0.72, e.c);
    }
    rect(g, e.x - e.s - 6, e.y - e.s * 0.56, e.s * 2 + 12, 6, e.c);
    rect(g, e.x - e.s - 6, e.y - e.s * 0.26, e.s * 2 + 12, 6, e.c);
  },
  stall(g, e) {
    rect(g, e.x - e.s * 0.85, e.y - e.s * 0.78, e.s * 1.7, e.s * 0.78, '#a9744f');
    for (let i = 0; i < 6; i++)
      rect(g, e.x - e.s + i * e.s * 0.34, e.y - e.s * 1.5, e.s * 0.34, e.s * 0.42, i % 2 ? '#f4f1ea' : e.c);
    tri(g, e.x - e.s, e.y - e.s * 1.5, e.x, e.y - e.s * 1.86, e.x + e.s, e.y - e.s * 1.5, e.c);
    for (let i = 0; i < 5; i++)
      circle(g, e.x - e.s * 0.6 + i * e.s * 0.3, e.y - e.s * 0.86, e.s * 0.15, ['#e4572e', '#ffb703', '#7fb069', '#ef6f9c', '#ffd166'][i]);
    rect(g, e.x - e.s * 0.92, e.y - e.s * 1.12, 6, e.s * 1.12, '#6b4632');
    rect(g, e.x + e.s * 0.86, e.y - e.s * 1.12, 6, e.s * 1.12, '#6b4632');
  },
  building(g, e) {
    rect(g, e.x - e.s * 0.62, e.y - e.s * 2.1, e.s * 1.24, e.s * 2.1, e.c);
    rect(g, e.x - e.s * 0.7, e.y - e.s * 2.24, e.s * 1.4, e.s * 0.16, e.c2 || '#333a45');
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++)
      rect(g, e.x - e.s * 0.44 + c * e.s * 0.36, e.y - e.s * 1.92 + r * e.s * 0.44, e.s * 0.22, e.s * 0.28,
           (r * 3 + c + (e.lit || 0)) % 3 ? '#ffe9a3' : '#5b7a99');
    rect(g, e.x - e.s * 0.17, e.y - e.s * 0.52, e.s * 0.34, e.s * 0.52, '#333a45');
  },
  alien(g, e) {
    ellipse(g, e.x, e.y - e.s * 0.95, e.s * 0.52, e.s * 0.62, e.c);
    ellipse(g, e.x - e.s * 0.2, e.y - e.s * 0.98, e.s * 0.13, e.s * 0.2, '#12222e');
    ellipse(g, e.x + e.s * 0.2, e.y - e.s * 0.98, e.s * 0.13, e.s * 0.2, '#12222e');
    ellipse(g, e.x, e.y - e.s * 0.34, e.s * 0.4, e.s * 0.42, e.c);
    line(g, e.x - e.s * 0.36, e.y - e.s * 0.5, e.x - e.s * 0.78, e.y - e.s * 0.86, e.c, e.s * 0.16);
    line(g, e.x + e.s * 0.36, e.y - e.s * 0.5, e.x + e.s * 0.78, e.y - e.s * 0.86, e.c, e.s * 0.16);
    line(g, e.x, e.y - e.s * 1.55, e.x, e.y - e.s * 1.86, e.c, 4);
    circle(g, e.x, e.y - e.s * 1.94, e.s * 0.14, '#ffd166');
  },
  ufo(g, e) {
    ellipse(g, e.x, e.y, e.s, e.s * 0.34, e.c);
    g.beginPath(); g.arc(e.x, e.y - e.s * 0.1, e.s * 0.46, Math.PI, 0); g.closePath();
    g.fillStyle = '#bfe6f5'; g.fill();
    for (let i = -2; i <= 2; i++) circle(g, e.x + i * e.s * 0.36, e.y + e.s * 0.14, e.s * 0.09, '#ffd166');
    tri(g, e.x - e.s * 0.4, e.y + e.s * 0.3, e.x + e.s * 0.4, e.y + e.s * 0.3, e.x, e.y + e.s * 1.5, 'rgba(255,233,163,.30)');
  },
};

export function drawElement(g, e) {
  const fn = DRAW[e.k];
  if (fn) fn(g, e);
}

// Draw one whole picture: backdrop, then the scene's things in order,
// with `mutate` applied to a copy of each element (the twin's differences).
export function drawScene(g, scene, mutate) {
  drawBackdrop(g, scene);
  scene.els.forEach((el, i) => {
    let e = el;
    if (mutate) { e = mutate({ ...el }, i); if (!e) return; }
    drawElement(g, e);
  });
}
