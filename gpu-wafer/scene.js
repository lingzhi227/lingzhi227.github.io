/* The picture of one request on two machines: the GPU reads, its state moves, the wafer writes.  Handoff.scene(canvas, {onStep, loop, from}) -> play, pause, restart, finish
   Needs Wafer from ../csl-llm-sdk/wafer.js. Times are for the eye only. */
(() => {
  const W = 1000, H = 400, READ = 2600, SEND = 2400, WRITE = 3600, HOLD = 2600, END = READ + SEND + WRITE, KV = '#5aa9ff';
  const clamp = v => Math.min(1, Math.max(0, v)), ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
  function scene(canvas, { onStep = () => {}, loop = true, from = 0 } = {}) {
    const g = canvas.getContext('2d'), off = document.createElement('canvas'); off.width = 660; off.height = 426; const o = off.getContext('2d');
    let t = from, last = 0, playing = false, frame = 0, w = 1.2;
    const rect = (x, y, a, b, r, fill, stroke) => { g.beginPath(); g.roundRect(x, y, a, b, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); } };
    function draw() {
      const c = canvas.clientWidth || 400, d = Math.min(2, devicePixelRatio || 1), px = Math.round(c * d); if (canvas.width !== px) { canvas.width = px; canvas.height = Math.round(px * H / W); }
      g.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0); g.fillStyle = '#0d161e'; g.fillRect(0, 0, W, H);
      const read = clamp(t / READ), send = clamp((t - READ) / SEND), write = clamp((t - READ - SEND) / WRITE), reading = read < 1, sending = read >= 1 && send < 1;
      /* the GPU: a die between stacks of memory that fill with the state of the text */
      rect(36, 62, 290, 276, 14, '#15222c', reading ? '#6f8ea2' : '#2c3f4c'); rect(118, 100, 126, 200, 6, '#1d3242');
      for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) { const on = reading && Math.sin(t / 70 + i * 2.1 + j * 3.7) > .1; g.fillStyle = on ? '#ffb040' : '#2b4354'; g.fillRect(126 + i * 22.4, 109 + j * 23, 18, 18); }
      for (let k = 0; k < 6; k++) {
        const x = k < 3 ? 52 : 260, y = 100 + (k % 3) * 70, fill = clamp(ease(read) * 6 - k) * (1 - 0); rect(x, y, 50, 60, 5, '#1b2c38');
        g.fillStyle = KV; g.globalAlpha = .9; g.fillRect(x + 5, y + 5 + 50 * (1 - fill), 40, 50 * fill); g.globalAlpha = 1;
      }
      /* the way between the machines */
      g.strokeStyle = sending ? '#6f8ea2' : '#2c3f4c'; g.lineWidth = 3; g.beginPath(); g.moveTo(326, 200); g.lineTo(610, 200); g.stroke();
      if (sending) for (let k = 0; k < 9; k++) { const u = send * 1.9 - k * .105; if (u > 0 && u < 1) { rect(326 + u * 270, 190, 20, 20, 4, KV); } }
      /* the wafer: its cache columns fill from the top, then it writes */
      if (write > 0 || t === 0) Wafer.draw(o, off.width, off.height, w); else Wafer.draw(o, off.width, off.height, 0);
      const x = 618, y = 82, a = 352, b = a * 426 / 660; if (!(write > 0 && write < 1)) g.globalAlpha = .55; g.drawImage(off, x, y, a, b); g.globalAlpha = 1;
      const got = clamp((send * 1.9 - .1) / 1.8); g.fillStyle = KV; g.globalAlpha = .55; g.fillRect(x, y, a * .19, b * got); g.fillRect(x + a * .81, y, a * .19, b * got); g.globalAlpha = 1;
      rect(x - 8, y - 8, a + 16, b + 16, 8, null, write > 0 && write < 1 ? '#ffb040' : '#2c3f4c');
      onStep(reading ? 0 : sending ? 1 : write < 1 ? 2 : 3, reading ? read : sending ? send : write);
    }
    function tick(now) {
      if (!playing) return; const dt = Math.min(60, now - (last || now)); last = now; t += dt; if (t > READ + SEND && t < END) w += dt / 1000;
      if (t > END + HOLD) { if (!loop) { playing = false; t = END; draw(); return; } t = 0; }
      draw(); frame = requestAnimationFrame(tick);
    }
    addEventListener('resize', draw); draw();
    return { play() { if (!playing) { playing = true; last = 0; frame = requestAnimationFrame(tick); } }, pause() { playing = false; cancelAnimationFrame(frame); }, restart() { t = 0; draw(); }, finish() { this.pause(); t = END; draw(); }, get playing() { return playing; } };
  }
  window.Handoff = { scene };
})();
