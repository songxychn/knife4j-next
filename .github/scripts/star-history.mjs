#!/usr/bin/env bun

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const DAY = 24 * 60 * 60 * 1000;
const HANDLEE_FONT_URL = new URL("./assets/handlee-latin.woff2", import.meta.url);
let cachedFontBase64;

function getHandleeFontBase64() {
  if (!cachedFontBase64) {
    cachedFontBase64 = readFileSync(HANDLEE_FONT_URL).toString("base64");
  }
  return cachedFontBase64;
}

function mergePoint(points, point) {
  return [...new Map([...points, point].map((item) => [item.date, item])).values()].sort(
    (left, right) => left.date.localeCompare(right.date),
  );
}

function pointsFromStargazers(stargazers) {
  const perDay = new Map();
  for (const stargazer of stargazers) {
    const date = stargazer.starred_at?.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) {
      throw new Error("GitHub returned a stargazer without starred_at");
    }
    perDay.set(date, (perDay.get(date) ?? 0) + 1);
  }

  let stars = 0;
  return [...perDay.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, count]) => ({ date, stars: (stars += count) }));
}

function niceAxis(maxStars, targetTicks = 5) {
  if (maxStars <= 0) return { step: 1, max: 5 };
  if (maxStars <= 5) return { step: 1, max: Math.max(1, maxStars) };
  const raw = maxStars / targetTicks;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const normalized = raw / magnitude;
  const candidates = magnitude >= 10 ? [1, 2, 2.5, 5, 10] : [1, 2, 5, 10];
  const factor = candidates.find((candidate) => candidate >= normalized) ?? 10;
  const step = Math.max(1, Math.round(factor * magnitude));
  const max = Math.max(step, Math.ceil(maxStars / step) * step);
  return { step, max };
}

function formatCompact(value) {
  if (value >= 1000) {
    const scaled = value / 1000;
    return Number.isInteger(scaled) ? `${scaled}K` : `${Number(scaled.toFixed(1))}K`;
  }
  return String(value);
}

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;",
  })[character]);
}

/**
 * Fritsch-Carlson monotone cubic Hermite interpolation (equivalent to D3 curveMonotoneX).
 * Guarantees strict X monotonicity (never loops backward across uneven date gaps)
 * and prevents Y overshoot between adjacent observations.
 */
function monotoneCubicPath(points) {
  if (points.length === 0) return "";
  if (points.length === 1) {
    return `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  }
  if (points.length === 2) {
    return `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)} L ${points[1].x.toFixed(1)},${points[1].y.toFixed(1)}`;
  }

  const n = points.length;
  const dx = new Array(n - 1);
  const secants = new Array(n - 1);
  for (let i = 0; i < n - 1; i += 1) {
    dx[i] = points[i + 1].x - points[i].x;
    secants[i] = dx[i] > 0 ? (points[i + 1].y - points[i].y) / dx[i] : 0;
  }

  const tangents = new Array(n);
  tangents[0] = secants[0];
  tangents[n - 1] = secants[n - 2];
  for (let i = 1; i < n - 1; i += 1) {
    if (secants[i - 1] * secants[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (secants[i - 1] + secants[i]) / 2;
    }
  }

  for (let i = 0; i < n - 1; i += 1) {
    if (secants[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const alpha = tangents[i] / secants[i];
      const beta = tangents[i + 1] / secants[i];
      const hypot = Math.hypot(alpha, beta);
      if (hypot > 3) {
        const scale = 3 / hypot;
        tangents[i] = scale * alpha * secants[i];
        tangents[i + 1] = scale * beta * secants[i];
      }
    }
  }

  let pathData = `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const segDx = dx[i];
    if (segDx <= 0) {
      pathData += ` L ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
      continue;
    }
    const cp1x = p0.x + segDx / 3;
    const cp1y = p0.y + (tangents[i] * segDx) / 3;
    const cp2x = p1.x - segDx / 3;
    const cp2y = p1.y - (tangents[i + 1] * segDx) / 3;
    pathData += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
  }
  return pathData;
}

function selectDateTicks(points, timeSpan) {
  const useMonthLabels = timeSpan >= 45 * DAY;
  const formatter = new Intl.DateTimeFormat(
    "en-US",
    useMonthLabels
      ? { month: "short", year: "numeric", timeZone: "UTC" }
      : { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" },
  );
  const minSpacingPx = useMonthLabels ? 82 : 112;

  const candidates = [];
  if (useMonthLabels) {
    let previousMonth = "";
    for (const point of points) {
      const monthKey = point.date.slice(0, 7);
      if (monthKey !== previousMonth) {
        candidates.push(point);
        previousMonth = monthKey;
      }
    }
  } else {
    candidates.push(...points);
  }

  const visible = [];
  let lastX = -Infinity;
  for (const candidate of candidates) {
    if (candidate.x - lastX >= minSpacingPx) {
      visible.push(candidate);
      lastX = candidate.x;
    }
  }

  if (candidates.length > 0) {
    const finalCandidate = candidates.at(-1);
    if (!visible.length || visible.at(-1).x !== finalCandidate.x) {
      if (visible.length && finalCandidate.x - visible.at(-1).x < minSpacingPx) {
        visible[visible.length - 1] = finalCandidate;
      } else {
        visible.push(finalCandidate);
      }
    }
  }

  return visible.map((point) => ({
    x: point.x,
    label: formatter.format(point.time),
  }));
}

function renderSvg(history) {
  if (!Array.isArray(history.points) || history.points.length === 0) {
    throw new Error("Cannot render Star History SVG without data points");
  }

  const width = 800;
  const height = 500;
  const left = 86;
  const right = 36;
  const top = 74;
  const bottom = 68;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const lineColor = "#dd4528";
  const darkLineColor = "#f05a3e";

  const times = history.points.map(({ date }) => Date.parse(`${date}T00:00:00Z`));
  const minimumTime = Math.min(...times);
  const maximumTime = Math.max(...times);
  const timeSpan = Math.max(maximumTime - minimumTime, DAY);

  const latest = history.points.at(-1);
  const maxObservedStars = Math.max(...history.points.map(({ stars }) => stars));
  const { step: yStep, max: yMax } = niceAxis(maxObservedStars);

  const x = (time) =>
    history.points.length === 1
      ? left + plotWidth / 2
      : left + ((time - minimumTime) / timeSpan) * plotWidth;
  const y = (stars) => top + plotHeight - (stars / yMax) * plotHeight;

  const coordinates = history.points.map((point, index) => ({
    x: x(times[index]),
    y: y(point.stars),
    date: point.date,
    stars: point.stars,
    time: times[index],
  }));

  const hasCurve = coordinates.length > 1;
  const line = hasCurve ? monotoneCubicPath(coordinates) : "";
  const area = hasCurve
    ? `${line} L ${coordinates.at(-1).x.toFixed(1)},${(top + plotHeight).toFixed(1)} L ${coordinates[0].x.toFixed(1)},${(top + plotHeight).toFixed(1)} Z`
    : "";

  const yElements = [];
  for (let stars = 0; stars <= yMax; stars += yStep) {
    const py = y(stars).toFixed(1);
    if (stars > 0) {
      yElements.push(
        `<line class="xk-grid" x1="${left}" y1="${py}" x2="${width - right}" y2="${py}" filter="url(#xkcdify)"/>`,
      );
    }
    yElements.push(
      `<line class="xk-tick" x1="${left - 5}" y1="${py}" x2="${left}" y2="${py}" filter="url(#xkcdify)"/>`,
    );
    yElements.push(
      `<text class="xk-text" x="${left - 10}" y="${(Number(py) + 5).toFixed(1)}" font-size="15" text-anchor="end">${formatCompact(stars)}</text>`,
    );
  }

  const xElements = selectDateTicks(coordinates, maximumTime - minimumTime).map(({ x: px, label }) => {
    const formattedX = px.toFixed(1);
    return `<line class="xk-tick" x1="${formattedX}" y1="${top + plotHeight}" x2="${formattedX}" y2="${top + plotHeight + 6}" filter="url(#xkcdify)"/><text class="xk-text" x="${formattedX}" y="${top + plotHeight + 25}" font-size="15" text-anchor="middle">${escapeXml(label)}</text>`;
  });

  const rawRepo = String(history.repository);
  const displayRepo = rawRepo.length > 52 ? `${rawRepo.slice(0, 49)}...` : rawRepo;
  const escapedRepo = escapeXml(rawRepo);
  const escapedDisplayRepo = escapeXml(displayRepo);
  const escapedUpdated = escapeXml(history.updated);

  const legendX = left + 16;
  const legendY = top + 12;
  const legendWidth = Math.min(plotWidth - 32, Math.round(displayRepo.length * 7.1 + 42));
  const legendHeight = 34;

  const lastPoint = coordinates.at(-1);
  const badgeX = Math.max(lastPoint.x - 10, left + 20).toFixed(1);
  const badgeY = Math.max(lastPoint.y - 12, top - 6).toFixed(1);
  const fontBase64 = getHandleeFontBase64();

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title description">
  <title id="title">${escapedRepo} Star History</title>
  <desc id="description">GitHub stars by date, last updated ${escapedUpdated}</desc>
  <defs>
    <style>
      /* Handlee Regular (SIL Open Font License 1.1, see .github/scripts/assets/HANDLEE-LICENSE.txt) */
      @font-face {
        font-family: "Handlee";
        src: url("data:font/woff2;charset=utf-8;base64,${fontBase64}") format("woff2");
        font-weight: normal;
        font-style: normal;
      }
      :root {
        --xk-bg: #ffffff;
        --xk-fg: #111111;
        --xk-axis: #222222;
        --xk-grid: #ebebeb;
        --xk-legend-bg: rgba(255, 255, 255, 0.92);
        --xk-legend-border: #222222;
        --xk-line: ${lineColor};
      }
      @media (prefers-color-scheme: dark) {
        :root {
          --xk-bg: #0d1117;
          --xk-fg: #e6edf3;
          --xk-axis: #c9d1d9;
          --xk-grid: #21262d;
          --xk-legend-bg: rgba(22, 27, 34, 0.92);
          --xk-legend-border: #8b949e;
          --xk-line: ${darkLineColor};
        }
      }
      .xk-bg { fill: var(--xk-bg); }
      .xk-text {
        fill: var(--xk-fg);
        font-family: "Handlee", "Comic Sans MS", cursive, sans-serif;
        font-weight: 700;
      }
      .xk-axis, .xk-tick {
        stroke: var(--xk-axis);
        stroke-linecap: round;
      }
      .xk-axis { stroke-width: 2.4; }
      .xk-tick { stroke-width: 2; }
      .xk-grid { stroke: var(--xk-grid); stroke-width: 1.2; }
      .xk-legend-box {
        fill: var(--xk-legend-bg);
        stroke: var(--xk-legend-border);
        stroke-width: 1.8;
      }
      .xk-swatch { fill: var(--xk-line); }
      .xk-area { fill: url(#xk-area-grad); }
      .xk-line {
        fill: none;
        stroke: var(--xk-line);
        stroke-width: 3.2;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .xk-dot {
        fill: var(--xk-line);
        stroke: var(--xk-bg);
        stroke-width: 2.2;
      }
      .xk-count {
        fill: var(--xk-line);
        font-family: "Handlee", "Comic Sans MS", cursive, sans-serif;
        font-weight: 700;
      }
    </style>
    <filter id="xkcdify" x="-12" y="-12" width="${width + 24}" height="${height + 24}" filterUnits="userSpaceOnUse">
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="1" seed="3" result="noise"/>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="3.4" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <linearGradient id="xk-area-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${lineColor}" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="${lineColor}" stop-opacity="0.01"/>
    </linearGradient>
  </defs>
  <rect class="xk-bg" width="${width}" height="${height}" rx="10"/>
  <text class="xk-text" x="${width / 2}" y="38" font-size="23" text-anchor="middle">Star History</text>
  ${yElements.join("\n  ")}
  ${xElements.join("\n  ")}
  <text class="xk-text" x="32" y="${(top + plotHeight / 2).toFixed(1)}" font-size="17" text-anchor="middle" transform="rotate(-90, 32, ${(top + plotHeight / 2).toFixed(1)})">Stars</text>
  <text class="xk-text" x="${left + plotWidth / 2}" y="${height - 14}" font-size="17" text-anchor="middle">Date</text>
  ${hasCurve ? `<path class="xk-area" d="${area}"/>\n  <path class="xk-line" d="${line}" filter="url(#xkcdify)"/>` : ""}
  <line class="xk-axis" x1="${left}" y1="${top - 6}" x2="${left}" y2="${top + plotHeight}" filter="url(#xkcdify)"/>
  <line class="xk-axis" x1="${left}" y1="${top + plotHeight}" x2="${width - right + 4}" y2="${top + plotHeight}" filter="url(#xkcdify)"/>
  <circle class="xk-dot" cx="${lastPoint.x.toFixed(1)}" cy="${lastPoint.y.toFixed(1)}" r="5.2" filter="url(#xkcdify)"/>
  <text class="xk-count" x="${badgeX}" y="${badgeY}" font-size="18" text-anchor="end">${formatCompact(latest.stars)}</text>
  <g>
    <rect class="xk-legend-box" x="${legendX}" y="${legendY}" width="${legendWidth}" height="${legendHeight}" rx="5" ry="5" filter="url(#xkcdify)"/>
    <rect class="xk-swatch" x="${legendX + 12}" y="${legendY + 11}" width="11" height="11" rx="2.5" ry="2.5" filter="url(#xkcdify)"/>
    <text class="xk-text" x="${legendX + 31}" y="${legendY + 23}" font-size="16">${escapedDisplayRepo}</text>
  </g>
</svg>
`;
}

async function github(pathname, token, accept = "application/vnd.github+json") {
  const headers = {
    Accept: accept,
    "User-Agent": "knife4j-next-star-history",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`https://api.github.com${pathname}`, { headers });
  if (!response.ok) {
    throw new Error(`GitHub API ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
  return response.json();
}

async function fetchStargazers(repository, token) {
  const stargazers = [];
  for (let page = 1; ; page += 1) {
    const batch = await github(
      `/repos/${repository}/stargazers?per_page=100&page=${page}`,
      token,
      "application/vnd.github.star+json",
    );
    stargazers.push(...batch);
    if (batch.length < 100) return stargazers;
  }
}

async function readHistory(file, repository) {
  try {
    const history = JSON.parse(await readFile(file, "utf8"));
    if (history.repository !== repository || !Array.isArray(history.points)) {
      throw new Error(`${file} does not contain history for ${repository}`);
    }
    for (const point of history.points) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(point.date) || !Number.isInteger(point.stars) || point.stars < 0) {
        throw new Error(`${file} contains an invalid data point`);
      }
    }
    return history;
  } catch (error) {
    if (error.code === "ENOENT") return { repository, points: [] };
    throw error;
  }
}

function selfTest() {
  assert.deepEqual(
    mergePoint([{ date: "2026-07-17", stars: 10 }], { date: "2026-07-17", stars: 11 }),
    [{ date: "2026-07-17", stars: 11 }],
  );
  assert.deepEqual(pointsFromStargazers([
    { starred_at: "2026-07-17T01:00:00Z" },
    { starred_at: "2026-07-18T01:00:00Z" },
    { starred_at: "2026-07-18T02:00:00Z" },
  ]), [
    { date: "2026-07-17", stars: 1 },
    { date: "2026-07-18", stars: 3 },
  ]);

  const singlePointSvg = renderSvg({
    repository: "owner/repo",
    updated: "2026-07-18",
    points: [{ date: "2026-07-18", stars: 3 }],
  });
  assert.match(singlePointSvg, /owner\/repo Star History/);
  assert.match(singlePointSvg, /@font-face/);
  assert.match(singlePointSvg, /id="xkcdify"/);
  assert.match(singlePointSvg, /prefers-color-scheme: dark/);
  assert.match(singlePointSvg, />3<\/text>/);
  assert.doesNotMatch(singlePointSvg, /NaN|Infinity/);

  const zeroStarSvg = renderSvg({
    repository: "owner/zero&<repo>",
    updated: "2026-07-18",
    points: [{ date: "2026-07-18", stars: 0 }],
  });
  assert.match(zeroStarSvg, /owner\/zero&amp;&lt;repo&gt; Star History/);
  assert.doesNotMatch(zeroStarSvg, /NaN|Infinity/);

  // Irregular date gap: 90 days followed by 1 day jump must keep strictly increasing X control points
  const unevenPath = monotoneCubicPath([
    { x: 86, y: 400 },
    { x: 740, y: 390 },
    { x: 747, y: 120 },
    { x: 764, y: 110 },
  ]);
  const xCoords = [...unevenPath.matchAll(/([\d.]+),[\d.]+/g)].map((m) => Number(m[1]));
  for (let i = 1; i < xCoords.length; i += 1) {
    assert(xCoords[i] >= xCoords[i - 1], `non-monotone X coordinate at index ${i}: ${unevenPath}`);
  }

  const multiMonthSvg = renderSvg({
    repository: "songxychn/knife4j-next",
    updated: "2026-12-12",
    points: [
      { date: "2026-04-23", stars: 1 },
      { date: "2026-07-18", stars: 43 },
      { date: "2026-10-01", stars: 85 },
      { date: "2026-12-12", stars: 114 },
    ],
  });
  assert.match(multiMonthSvg, /Apr 2026/);
  assert.match(multiMonthSvg, /Dec 2026/);
  assert.match(multiMonthSvg, />114<\/text>/);
  assert.doesNotMatch(multiMonthSvg, /NaN|Infinity/);

  console.log("star history self-test passed");
}

async function main() {
  const [command = "snapshot", outputDirectory = "."] = process.argv.slice(2);
  if (command === "self-test") return selfTest();
  if (!new Set(["snapshot", "bootstrap"]).has(command)) {
    throw new Error("usage: star-history.mjs [snapshot|bootstrap|self-test] [output-directory]");
  }

  const repository = process.env.GITHUB_REPOSITORY;
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository ?? "")) {
    throw new Error("GITHUB_REPOSITORY must be in owner/repository form");
  }
  const token = process.env.STAR_HISTORY_TOKEN ?? process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
  if (command === "bootstrap" && !token) {
    throw new Error("bootstrap requires STAR_HISTORY_TOKEN, GITHUB_TOKEN, or GH_TOKEN");
  }

  const file = path.join(outputDirectory, "history.json");
  const history = await readHistory(file, repository);
  const repositoryData = await github(`/repos/${repository}`, token);
  let points = command === "bootstrap"
    ? pointsFromStargazers(await fetchStargazers(repository, token))
    : history.points;
  const today = new Date().toISOString().slice(0, 10);
  points = mergePoint(points, { date: today, stars: repositoryData.stargazers_count });
  const updated = { repository, updated: today, points };

  await mkdir(outputDirectory, { recursive: true });
  await Promise.all([
    writeFile(file, `${JSON.stringify(updated, null, 2)}\n`),
    writeFile(path.join(outputDirectory, "star-history.svg"), renderSvg(updated)),
  ]);
  console.log(`${command}: wrote ${points.length} points for ${repository}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
