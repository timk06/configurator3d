// composables/useColorPicker.js
import { onBeforeUnmount, ref } from 'vue';

const hue = ref(200);          // 0..360
const saturation = ref(50);    // 0..100 (x)
const value = ref(50);         // 0..100 (y)
const hexColor = ref('#FFFFFF');

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
let activeDragCleanup = null;

function stopActiveDrag() {
  if (activeDragCleanup) {
    activeDragCleanup();
    activeDragCleanup = null;
  }
}

function startDrag(event, onUpdate) {
  event.preventDefault();
  event.stopPropagation();
  stopActiveDrag();

  const handleMove = (moveEvent) => onUpdate(moveEvent);
  const handleStop = () => {
    document.removeEventListener('mousemove', handleMove);
    document.removeEventListener('mouseup', handleStop);
    document.removeEventListener('mouseleave', handleStop);
    window.removeEventListener('blur', handleStop);
    activeDragCleanup = null;
  };

  document.addEventListener('mousemove', handleMove);
  document.addEventListener('mouseup', handleStop);
  document.addEventListener('mouseleave', handleStop);
  window.addEventListener('blur', handleStop);
  activeDragCleanup = handleStop;

  onUpdate(event);
}

function hsvToRgb(h, s, v) {
  s /= 100; v /= 100;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;

  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  if (h < 0) h += 360;

  const s = max === 0 ? 0 : (d / max);
  const v = max;

  return { h, s: s * 100, v: v * 100 };
}

function hexToRgb(hex) {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r, g, b) {
  const to = (n) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${to(r)}${to(g)}${to(b)}`;
}

export function useColorPicker() {
  onBeforeUnmount(() => stopActiveDrag());

  function updateHex() {
    const { r, g, b } = hsvToRgb(hue.value, saturation.value, value.value);
    hexColor.value = rgbToHex(r, g, b);
  }

  function setFromHex(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return;
    const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
    hue.value = hsv.h;
    saturation.value = hsv.s;
    value.value = hsv.v;
    updateHex();
  }

  function handleColorSquareDrag(e, colorSquareEl) {
    if (!colorSquareEl) return;

    const updateFromPoint = (event) => {
      const rect = colorSquareEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const x = clamp(event.clientX - rect.left, 0, rect.width);
      const y = clamp(event.clientY - rect.top, 0, rect.height);

      saturation.value = (x / rect.width) * 100;
      value.value = 100 - (y / rect.height) * 100;
      updateHex();
    };

    startDrag(e, updateFromPoint);
  }

  function handleHueDrag(e, hueSliderEl) {
    if (!hueSliderEl) return;

    const updateHueValue = (event) => {
      const rect = hueSliderEl.getBoundingClientRect();
      if (!rect.width) return;

      const x = clamp(event.clientX - rect.left, 0, rect.width);
      hue.value = (x / rect.width) * 360;
      updateHex();
    };

    startDrag(e, updateHueValue);
  }

  return {
    hue,
    saturation,
    value,
    lightness: value, // alias for template usage
    hexColor,
    setFromHex,
    updateHex,
    handleColorSquareDrag,
    handleHueDrag,
  };
}
