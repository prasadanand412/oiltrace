import { useEffect, useRef } from "react";
import offshoreStudy from "./offshore-study.svg";

const WIDTH = 680;
const HEIGHT = 520;
const GLYPHS = ["█", "▓", "▒", "░", " "];
const TONES = ["#203b34", "#416259", "#789286", "#bbc6ab", "#eee7ce"];
const TILE_WIDTH = 20;
const TILE_HEIGHT = 32;
const FRAME_INTERVAL = 50;

function createGlyphAtlas() {
  const atlas = document.createElement("canvas");
  atlas.width = GLYPHS.length * TILE_WIDTH;
  atlas.height = TILE_HEIGHT;
  const context = atlas.getContext("2d");
  if (!context) return null;

  context.fillStyle = "#132b27";
  context.font = "32px Consolas, 'Courier New', monospace";
  context.textAlign = "center";
  context.textBaseline = "middle";
  GLYPHS.forEach((glyph, index) => {
    context.fillText(glyph, (index + 0.5) * TILE_WIDTH, TILE_HEIGHT / 2);
  });
  return atlas;
}

function printTone(luma) {
  return Math.max(0, Math.min(GLYPHS.length - 1, Math.floor(luma * GLYPHS.length)));
}

function paintCell(context, atlas, cell) {
  const { tone, left, top, width, height } = cell;
  context.fillStyle = TONES[tone];
  context.fillRect(left, top, width, height);
  context.globalAlpha = 0.55;
  context.drawImage(
    atlas, tone * TILE_WIDTH, 0, TILE_WIDTH, TILE_HEIGHT,
    left, top, width, height,
  );
  context.globalAlpha = 1;
}

function wakeAt(x, y) {
  // Follow the two foam ribbons in offshore-study.svg, widening aft of the stern.
  const distance = y - 311;
  if (distance <= 0) return null;

  const left = x - (316 - 1.5 * distance + 0.001 * distance ** 2);
  const right = x - (339 - 0.3 * distance - 0.0011 * distance ** 2);
  const leftStrength = 1 - (left / (10 + 0.09 * distance)) ** 2;
  const rightStrength = 1 - (right / (8 + 0.07 * distance)) ** 2;
  const strength = Math.max(leftStrength, rightStrength) * Math.min(1, distance / 28);
  if (strength <= 0.08) return null;

  const crossWake = leftStrength > rightStrength ? left : -right;
  return { strength, phase: distance * 0.23 + crossWake * 0.14 };
}

function preparePrint(image, canvas, sampler, atlas) {
  const width = canvas.parentElement.clientWidth;
  const height = canvas.parentElement.clientHeight;
  if (!width || !height) return;

  const context = canvas.getContext("2d");
  if (!context) return;

  // Sample one color per printed cell, then overprint each tone with its shade glyph.
  const cell = Math.max(5, Math.round(width / 275));
  const columns = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  sampler.canvas.width = columns;
  sampler.canvas.height = rows;
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const cropWidth = width / scale;
  const cropHeight = height / scale;
  const cropX = (image.naturalWidth - cropWidth) / 2;
  const cropY = (image.naturalHeight - cropHeight) / 2;
  sampler.drawImage(
    image,
    cropX,
    cropY,
    cropWidth,
    cropHeight,
    0,
    0,
    columns,
    rows,
  );

  let pixels;
  try {
    pixels = sampler.getImageData(0, 0, columns, rows).data;
  } catch {
    return;
  }

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  context.imageSmoothingEnabled = false;

  const wakeCells = [];
  for (let row = 0; row < rows; row++) {
    const top = Math.round((row * canvas.height) / rows);
    const tileHeight = Math.round(((row + 1) * canvas.height) / rows) - top;
    const sourceY = cropY + ((row + 0.5) / rows) * cropHeight;
    for (let column = 0; column < columns; column++) {
      const offset = (row * columns + column) * 4;
      const luma = (pixels[offset] * 0.299 + pixels[offset + 1] * 0.587 + pixels[offset + 2] * 0.114) / 255;
      const left = Math.round((column * canvas.width) / columns);
      const tileWidth = Math.round(((column + 1) * canvas.width) / columns) - left;
      const cell = { tone: printTone(luma), left, top, width: tileWidth, height: tileHeight };
      paintCell(context, atlas, cell);

      const sourceX = cropX + ((column + 0.5) / columns) * cropWidth;
      const flow = wakeAt(sourceX, sourceY);
      if (flow) wakeCells.push({ ...cell, ...flow, luma });
    }
  }
  canvas.hidden = false;

  // Leave the ship and open water untouched; only reprint wake cells that change tone.
  return (time) => {
    for (const cell of wakeCells) {
      const wave = Math.sin(cell.phase - time * 7.2);
      const crest = Math.max(0, wave) ** 2;
      const trough = Math.max(0, -wave);
      const tone = printTone(cell.luma + cell.strength * (0.25 * crest - 0.10 * trough));
      if (tone === cell.tone) continue;
      cell.tone = tone;
      paintCell(context, atlas, cell);
    }
  };
}

export function BlockPrint({ paused }) {
  const imageRef = useRef(null);
  const canvasRef = useRef(null);
  const setPlaybackPaused = useRef(null);

  useEffect(() => {
    const image = imageRef.current;
    const canvas = canvasRef.current;
    const sampler = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const atlas = createGlyphAtlas();
    if (!sampler || !atlas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let paintWake;
    let frameId = 0;
    let lastFrame = null;
    let elapsed = 0;
    let manuallyPaused = false;

    const tick = (now) => {
      lastFrame ??= now;
      const delta = now - lastFrame;
      if (delta >= FRAME_INTERVAL) {
        elapsed += Math.min(delta, 100) / 1000;
        paintWake(elapsed);
        lastFrame = now;
      }
      frameId = requestAnimationFrame(tick);
    };

    const syncPlayback = () => {
      if (manuallyPaused || reducedMotion.matches || document.hidden || !paintWake) {
        cancelAnimationFrame(frameId);
        frameId = 0;
        lastFrame = null;
      } else if (!frameId) {
        frameId = requestAnimationFrame(tick);
      }
    };

    setPlaybackPaused.current = (value) => {
      manuallyPaused = value;
      syncPlayback();
    };

    const draw = () => {
      if (!image.complete || !image.naturalWidth) return;
      paintWake = preparePrint(image, canvas, sampler, atlas);
      if (elapsed) paintWake?.(elapsed);
      syncPlayback();
    };
    const observer = new ResizeObserver(draw);
    observer.observe(image);
    image.addEventListener("load", draw);
    reducedMotion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    draw();

    return () => {
      cancelAnimationFrame(frameId);
      setPlaybackPaused.current = null;
      observer.disconnect();
      image.removeEventListener("load", draw);
      reducedMotion.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      canvas.hidden = true;
    };
  }, []);

  useEffect(() => {
    setPlaybackPaused.current?.(paused);
  }, [paused]);

  return (
    <div className="field-backdrop" aria-hidden="true">
      <div className="field-print" data-paused={paused}>
        <img ref={imageRef} src={offshoreStudy} width={WIDTH} height={HEIGHT} alt="" fetchPriority="high" />
        <canvas ref={canvasRef} hidden />
      </div>
    </div>
  );
}
