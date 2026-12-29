export async function renderSocialArt({ name, font, logo, texture, layout }) {
  const face = await new FontFace("Onest", "url(data:font/woff2;base64," + font + ")", { weight: "100 900" }).load();
  document.fonts.add(face);
  async function image(url) {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  }
  const icon = await image("data:image/svg+xml;base64," + logo);
  function shade(g, x, y, rx, ry) {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [stop, color] of layout.fade) gradient.addColorStop(stop, color);
    g.fillStyle = gradient;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  function avatar(g, x, y) {
    const { width, height, mask } = layout.marks[name];
    shade(g, x, y, ...layout.avatarRadius);
    g.save();
    g.translate(x, y);
    g.scale(width / 512, height / 512);
    g.fillStyle = "#000";
    g.fill(new Path2D(mask));
    g.drawImage(icon, -256, -256, 512, 512);
    g.restore();
  }
  function cover(g, w, h) {
    g.scale(w / 1500, w / 1500);
    const cy = ((h / 2) * 1500) / w;
    shade(g, 750, cy, ...layout.coverRadius);
    const size = 146;
    g.font = "700 " + size + "px Onest";
    g.letterSpacing = -0.047 * size + "px";
    const m = g.measureText(name),
      sq = size * 0.345;
    const left = 750 - (m.width + sq + size * 0.08) / 2;
    const baseline = cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    g.fillStyle = "#f5f5f8";
    g.fillText(name, left, baseline);
    g.fillStyle = "#7258fa";
    g.fillRect(left + m.width + size * 0.08, baseline - sq, sq, sq);
  }
  async function paint(w, h, profile) {
    const bg = await image(window.paint({ ...texture, width: w }));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext("2d");
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    g.globalAlpha = profile ? layout.avatarOpacity : 1;
    g.drawImage(bg, 0, (h - bg.height) / 2);
    g.globalAlpha = 1;
    if (profile) avatar(g, w / 2, h / 2);
    else cover(g, w, h);
    return canvas.toDataURL();
  }
  return {
    "avatar.png": await paint(1024, 1024, true),
    "twitter-cover.png": await paint(1500, 500, false),
    "facebook-cover.png": await paint(1640, 720, false),
  };
}
