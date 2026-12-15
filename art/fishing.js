function fishingLine(ctx, x, y, t) {
  const cast = Math.min(1, t * 2, (4 - t) * 2);
  const angle = 1.32 - 0.93 * cast + 0.04 * Math.sin(5 * t);
  const tipX = x + 8 + 47 * Math.cos(angle),
    tipY = y - 24 - 47 * Math.sin(angle);
  const floatX = x + 57 + 27 * cast,
    floatY = y - 9 + 2 * Math.sin(t * 6) - 32 * (1 - cast);
  ctx.save();
  ctx.strokeStyle = "#654222";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 7, y - 24);
  ctx.quadraticCurveTo(tipX - 19, tipY - 7, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = "#fff3c5";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo(floatX - 2, tipY + 6, floatX, floatY);
  ctx.stroke();
  if (cast === 1) {
    const r = (t * 1.1) % 1;
    ctx.globalAlpha = 1 - r;
    ctx.beginPath();
    ctx.ellipse(floatX, floatY, 4 + 14 * r, 2 + 6 * r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#d33e22";
  ctx.beginPath();
  ctx.arc(floatX, floatY, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
