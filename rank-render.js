// Shared insignia rendering.
// Gold (O-1 bar, O-4 oak leaf) is a black shape with a white outline.
// Silver (O-2 bar, O-3 bars, O-5 oak leaf) is an outline only.
// Facet lines and leaf veins stay as inner outlines.
// A cloth patch or rating badge keeps a black field and light stripes, rockers,
// stars, and eagles. A one-color device stays a black silhouette.

function parseSvgColorToRgb(colorStr) {
  if (!colorStr) return null;
  const c = colorStr.trim().toLowerCase();
  if (!c || c === "none" || c === "transparent" || c === "inherit" || c === "currentcolor" || c.startsWith("url(")) {
    return null;
  }
  if (c === "black") return { r: 0, g: 0, b: 0, lum: 0 };
  if (c === "white") return { r: 255, g: 255, b: 255, lum: 255 };

  if (c.startsWith("#")) {
    let hex = c.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      hex = hex.slice(0, 3).split("").map(ch => ch + ch).join("");
    } else if (hex.length >= 6) {
      hex = hex.slice(0, 6);
    } else {
      return null;
    }
    const num = parseInt(hex, 16);
    if (Number.isNaN(num)) return null;
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return { r, g, b, lum: 0.2126 * r + 0.7152 * g + 0.0722 * b };
  }

  const rgbMatch = c.match(/^rgba?\(\s*([\d.]+)%?\s*,\s*([\d.]+)%?\s*,\s*([\d.]+)%?(?:\s*,\s*([\d.]+))?\s*\)$/);
  if (rgbMatch) {
    if (rgbMatch[4] !== undefined && parseFloat(rgbMatch[4]) === 0) return null;
    const r = Math.min(255, Math.max(0, parseFloat(rgbMatch[1])));
    const g = Math.min(255, Math.max(0, parseFloat(rgbMatch[2])));
    const b = Math.min(255, Math.max(0, parseFloat(rgbMatch[3])));
    return { r, g, b, lum: 0.2126 * r + 0.7152 * g + 0.0722 * b };
  }
  return null;
}

function colorFacts(colorStr) {
  const rgb = parseSvgColorToRgb(colorStr);
  if (!rgb) return null;
  const max = Math.max(rgb.r, rgb.g, rgb.b);
  const min = Math.min(rgb.r, rgb.g, rgb.b);
  const sat = max === 0 ? 0 : (max - min) / max;
  let hue = 0;
  if (max !== min) {
    const d = max - min;
    if (max === rgb.r) hue = ((rgb.g - rgb.b) / d) % 6;
    else if (max === rgb.g) hue = (rgb.b - rgb.r) / d + 2;
    else hue = (rgb.r - rgb.g) / d + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  return { ...rgb, sat, hue };
}

function classifyPaint(colorStr) {
  const info = colorFacts(colorStr);
  if (!info) return "none";
  if (info.sat < 0.18 && info.lum >= 206) return "paper";
  if (info.sat >= 0.28 && info.hue >= 28 && info.hue <= 64) return "gold";
  if (info.sat < 0.16 && info.lum >= 55 && info.lum < 206) return "silver";
  if (info.sat < 0.18 && info.lum < 55) return "ink";
  return "ink";
}

function readPaint(el) {
  const styleMap = {};
  (el.getAttribute("style") || "").split(";").forEach(pair => {
    const idx = pair.indexOf(":");
    if (idx > -1) {
      const k = pair.slice(0, idx).trim().toLowerCase();
      const v = pair.slice(idx + 1).trim();
      if (k) styleMap[k] = v;
    }
  });
  const fill = styleMap.fill !== undefined ? styleMap.fill : el.getAttribute("fill");
  const stroke = styleMap.stroke !== undefined ? styleMap.stroke : el.getAttribute("stroke");
  return { fill, stroke, styleMap };
}

function writePaint(el, fill, stroke, strokeWidth) {
  const { styleMap } = readPaint(el);
  delete styleMap.fill;
  delete styleMap.stroke;
  delete styleMap["stroke-width"];
  const remaining = Object.entries(styleMap).map(([k, v]) => `${k}:${v}`).join(";");
  if (remaining) el.setAttribute("style", remaining);
  else el.removeAttribute("style");
  if (fill) el.setAttribute("fill", fill);
  if (stroke) el.setAttribute("stroke", stroke);
  if (strokeWidth) el.setAttribute("stroke-width", strokeWidth);
}

function measureHost() {
  let host = document.getElementById("svg-measure-host");
  if (!host) {
    host = document.createElement("div");
    host.id = "svg-measure-host";
    host.style.cssText = "position:absolute;left:-10000px;top:0;width:900px;height:900px;overflow:hidden;pointer-events:none;";
    document.body.appendChild(host);
  }
  return host;
}

function shapeArea(el) {
  try {
    const box = el.getBBox();
    return Math.abs(box.width * box.height);
  } catch (err) {
    return (el.getAttribute("d") || "").length;
  }
}

function neutralizeGroups(svgEl) {
  svgEl.querySelectorAll("g").forEach(g => {
    const paint = readPaint(g);
    delete paint.styleMap.stroke;
    delete paint.styleMap.fill;
    delete paint.styleMap["stroke-width"];
    const remaining = Object.entries(paint.styleMap).map(([k, v]) => `${k}:${v}`).join(";");
    if (remaining) g.setAttribute("style", remaining);
    else g.removeAttribute("style");
    g.removeAttribute("stroke");
    g.removeAttribute("fill");
  });
}

function viewBoxBox(svgEl) {
  const vb = svgEl.viewBox && svgEl.viewBox.baseVal;
  const w = (vb && vb.width) || parseFloat(svgEl.getAttribute("width")) || 120;
  const h = (vb && vb.height) || parseFloat(svgEl.getAttribute("height")) || 120;
  return { w, h, area: Math.max(1, w * h) };
}

function paintSolidDevice(shapes) {
  shapes.forEach(el => {
    const paint = readPaint(el);
    const fillKind = classifyPaint(paint.fill);
    const strokeKind = classifyPaint(paint.stroke);
    const fill = !paint.fill || paint.fill.toLowerCase() === "none" ? null : (fillKind === "paper" ? "#ffffff" : "#000000");
    const stroke = !paint.stroke || paint.stroke.toLowerCase() === "none" ? null : (strokeKind === "paper" ? "none" : "#000000");
    writePaint(el, fill, stroke);
  });
}

// Copy class rules and parent fills onto each shape, then drop the stylesheet.
// Class rules would otherwise paint over the monochrome attributes.
function bakePaint(svgEl) {
  const rules = new Map();
  svgEl.querySelectorAll("style").forEach(styleEl => {
    const css = styleEl.textContent || "";
    const blocks = css.matchAll(/([^{}]+)\{([^}]*)\}/g);
    for (const block of blocks) {
      const props = {};
      block[2].split(";").forEach(pair => {
        const idx = pair.indexOf(":");
        if (idx < 0) return;
        const key = pair.slice(0, idx).trim().toLowerCase();
        const value = pair.slice(idx + 1).trim();
        if (key && value) props[key] = value;
      });
      block[1].split(",").forEach(selector => {
        const name = selector.trim().match(/^\.([A-Za-z0-9_-]+)$/);
        if (name) rules.set(name[1], { ...(rules.get(name[1]) || {}), ...props });
      });
    }
    styleEl.remove();
  });

  svgEl.querySelectorAll("path, rect, circle, ellipse, polygon, polyline, line").forEach(el => {
    if (el.closest("defs, clipPath, mask, marker, pattern")) return;
    const own = readPaint(el);
    const fromClass = {};
    (el.getAttribute("class") || "").split(/\s+/).filter(Boolean).forEach(name => {
      Object.assign(fromClass, rules.get(name) || {});
    });
    let inheritedFill = null;
    let inheritedStroke = null;
    let inheritedWidth = null;
    let node = el.parentElement;
    while (node && node !== svgEl.parentElement) {
      const parent = readPaint(node);
      if (inheritedFill == null && parent.fill) inheritedFill = parent.fill;
      if (inheritedStroke == null && parent.stroke) inheritedStroke = parent.stroke;
      if (inheritedWidth == null) inheritedWidth = parent.styleMap["stroke-width"] || node.getAttribute("stroke-width");
      node = node.parentElement;
    }
    const fill = own.fill || fromClass.fill || inheritedFill;
    const stroke = own.stroke || fromClass.stroke || inheritedStroke;
    const width = own.styleMap["stroke-width"] || el.getAttribute("stroke-width") || fromClass["stroke-width"] || inheritedWidth;
    if (fill) el.setAttribute("fill", fill);
    if (stroke) el.setAttribute("stroke", stroke);
    if (width) el.setAttribute("stroke-width", width);
    delete own.styleMap.fill;
    delete own.styleMap.stroke;
    delete own.styleMap["stroke-width"];
    const remaining = Object.entries(own.styleMap).map(([k, v]) => `${k}:${v}`).join(";");
    if (remaining) el.setAttribute("style", remaining);
    else el.removeAttribute("style");
    el.removeAttribute("class");
  });
  neutralizeGroups(svgEl);
}

function screenBox(el) {
  const rect = el.getBoundingClientRect();
  return {
    x: rect.x,
    y: rect.y,
    w: rect.width,
    h: rect.height,
    cx: rect.x + rect.width / 2,
    cy: rect.y + rect.height / 2,
    area: Math.abs(rect.width * rect.height)
  };
}

function holdsLightMark(el, markBoxes) {
  const host = screenBox(el);
  if (host.w < 1 || host.h < 1) return false;
  return markBoxes.some(mark => (
    mark.cx >= host.x && mark.cx <= host.x + host.w
    && mark.cy >= host.y && mark.cy <= host.y + host.h
    && host.area > mark.area * 0.45
    && mark.area < host.area * 1.2
  ));
}

function roleOf(el, kind) {
  const fill = (readPaint(el).fill || "").trim().toLowerCase();
  if (!fill) return "ink";
  if (fill === "none" || fill === "transparent") return "none";
  return kind;
}

// Green, red, blue, or black cloth behind a gold or silver device.
// The field stays black and the device is painted white so the stripes survive.
function paintLayeredDevice(svgEl, counted) {
  const box = viewBoxBox(svgEl);
  const items = counted.map(item => ({ ...item, role: roleOf(item.el, item.kind) }));
  const ink = items.filter(item => item.role === "ink");
  const marks = items.filter(item => item.role === "gold" || item.role === "silver" || item.role === "paper");
  if (!ink.length || !marks.length) return false;
  const maxInk = ink.reduce((max, item) => Math.max(max, item.area), 0);
  const maxMark = marks.reduce((max, item) => Math.max(max, item.area), 0);
  const fields = ink.filter(item => (
    item.area >= box.area * 0.22
    || (maxInk >= maxMark * 1.15 && item.area >= maxInk * 0.55 && item.area >= box.area * 0.08)
  ));
  if (!fields.length) return false;

  const fieldSet = new Set(fields.map(item => item.el));
  // A blue disc under a white star is smaller than the whole patch, so the
  // size test misses it. Keep any dark shape that actually holds a light mark.
  const markBoxes = marks.map(item => screenBox(item.el)).filter(box => box.area > 0);
  ink.forEach(item => {
    if (fieldSet.has(item.el)) return;
    if (holdsLightMark(item.el, markBoxes)) fieldSet.add(item.el);
  });
  fieldSet.forEach(el => {
    writePaint(el, "#000000", "none");
    el.removeAttribute("display");
  });
  items.forEach(item => {
    if (fieldSet.has(item.el)) return;
    if (item.role === "none") {
      const paint = readPaint(item.el);
      const strokeKind = classifyPaint(paint.stroke);
      const stroke = !paint.stroke || paint.stroke.toLowerCase() === "none"
        ? null
        : (strokeKind === "paper" || strokeKind === "silver" || strokeKind === "gold" ? "#ffffff" : "#000000");
      writePaint(item.el, "none", stroke);
      return;
    }
    if (item.role === "ink" && item.area < box.area * 0.015) {
      writePaint(item.el, "#000000", "none");
      return;
    }
    writePaint(item.el, "#ffffff", "none");
    item.el.removeAttribute("display");
  });
  return true;
}

function normalizeSvgMarkup(rawSvg, _unusedStrokeWidth = null, monochrome = false, gradeId = "") {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawSvg, "image/svg+xml");
  const svgEl = doc.querySelector("svg");
  if (!svgEl || doc.querySelector("parsererror")) return rawSvg;

  if (!svgEl.getAttribute("xmlns")) svgEl.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  if (!svgEl.getAttribute("viewBox")) {
    const w = parseFloat(svgEl.getAttribute("width")) || 120;
    const h = parseFloat(svgEl.getAttribute("height")) || 120;
    svgEl.setAttribute("viewBox", `0 0 ${w} ${h}`);
  }
  svgEl.classList.add("rank-svg");
  if (!monochrome) return new XMLSerializer().serializeToString(svgEl);

  bakePaint(svgEl);
  const host = measureHost();
  host.appendChild(svgEl);
  const shapes = Array.from(svgEl.querySelectorAll("path, rect, circle, ellipse, polygon, polyline, line")).filter(
    el => !el.closest("defs, clipPath, mask, marker, pattern")
  );

  const counted = shapes.map(el => {
    const paint = readPaint(el);
    return { el, kind: classifyPaint(paint.fill), area: shapeArea(el) };
  });
  const counts = { gold: 0, silver: 0, ink: 0, paper: 0 };
  counted.forEach(item => {
    if (counts[item.kind] !== undefined) counts[item.kind] += 1;
  });

  const grade = String(gradeId || "").toLowerCase();
  const metalN = counts.gold + counts.silver;
  // Black fill means gold. Silver grades stay an outline, including O-3.
  let metal = "";
  if (counts.ink === 0 && metalN > 0) {
    if (grade === "o-1" || grade === "o-4") metal = "gold";
    if (grade === "o-2" || grade === "o-3" || grade === "o-5") metal = "silver";
  }

  if (metal) {
    neutralizeGroups(svgEl);
    const wanted = metal === "gold" ? "gold" : "silver";
    const bodies = counted.filter(item => item.kind === wanted && item.area > 0);
    const maxArea = bodies.reduce((max, item) => Math.max(max, item.area), 0);
    const vb = svgEl.viewBox && svgEl.viewBox.baseVal;
    const minDim = Math.min((vb && vb.width) || 120, (vb && vb.height) || 120);
    const bodyWidth = String(Math.max(2.5, minDim * 0.03));
    const lineWidth = String(Math.max(2.75, minDim * 0.03));
    const stroke = metal === "gold" ? "#ffffff" : "#000000";
    const fill = metal === "gold" ? "#000000" : "none";
    const bodyItems = counted.filter(item => item.kind === wanted && maxArea > 0 && item.area >= maxArea * 0.28);
    const bodyBoxes = bodyItems.map(item => screenBox(item.el)).filter(box => box.area > 0);
    const insideBody = (el) => {
      const box = screenBox(el);
      if (box.area <= 0) return false;
      return bodyBoxes.some(host => (
        box.cx >= host.x && box.cx <= host.x + host.w
        && box.cy >= host.y && box.cy <= host.y + host.h
        && box.area < host.area * 0.85
      ));
    };
    counted.forEach(item => {
      const isBody = bodyItems.includes(item);
      // Full-size construction copies sit under the body. Veins and bevels are smaller.
      const isDuplicateShell = !isBody && maxArea > 0 && item.area >= maxArea * 0.7;
      if (isDuplicateShell || item.area <= 0) {
        item.el.setAttribute("display", "none");
        return;
      }
      // A gold bevel sits outside the black face, so it has to be black too or it
      // disappears on a light page. Veins sit on the face and stay an outline.
      const detailFill = metal === "gold" && !insideBody(item.el) ? "#000000" : "none";
      writePaint(item.el, isBody ? fill : detailFill, stroke, isBody ? bodyWidth : lineWidth);
      item.el.setAttribute("stroke-linejoin", "round");
      item.el.setAttribute("stroke-linecap", "round");
      item.el.removeAttribute("display");
    });
  } else if (!paintLayeredDevice(svgEl, counted)) {
    paintSolidDevice(shapes);
  }

  const markup = new XMLSerializer().serializeToString(svgEl);
  svgEl.remove();
  return markup;
}
