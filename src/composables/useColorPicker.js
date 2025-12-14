// composables/useColorPicker.js
import { ref } from 'vue';

const hue = ref(200);
const saturation = ref(50);
const lightness = ref(50);
const hexColor = ref('#FFFFFF');

export function useColorPicker() {
    
    function hslToHex(h, s, l) {
        l /= 100;
        const a = s * Math.min(l, 1 - l) / 100;
        const f = n => {
            const k = (n + h / 30) % 12;
            const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
            return Math.round(255 * color).toString(16).padStart(2, '0');
        };
        return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
    }

    function hexToHsl(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        if (!result) return { h: 0, s: 0, l: 50 };

        let r = parseInt(result[1], 16) / 255;
        let g = parseInt(result[2], 16) / 255;
        let b = parseInt(result[3], 16) / 255;

        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;

        if (max === min) {
            h = s = 0;
        } else {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
                case g: h = ((b - r) / d + 2) / 6; break;
                case b: h = ((r - g) / d + 4) / 6; break;
            }
        }

        return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
    }

    function updateHex() {
        hexColor.value = hslToHex(hue.value, saturation.value, lightness.value);
    }

    function setFromHex(hex) {
        const hsl = hexToHsl(hex);
        hue.value = hsl.h;
        saturation.value = hsl.s;
        lightness.value = hsl.l;
        hexColor.value = hex.toUpperCase();
    }

    function handleColorSquareDrag(e, colorSquareEl) {
        const updateColor = (event) => {
            const rect = colorSquareEl.getBoundingClientRect();
            const x = Math.max(0, Math.min(event.clientX - rect.left, rect.width));
            const y = Math.max(0, Math.min(event.clientY - rect.top, rect.height));

            saturation.value = (x / rect.width) * 100;
            lightness.value = 100 - (y / rect.height) * 100;
            updateHex();
        };

        updateColor(e);

        const onMouseMove = (event) => updateColor(event);
        const onMouseUp = () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
        };

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    }

    function handleHueDrag(e, hueSliderEl) {
        const updateHueValue = (event) => {
            const rect = hueSliderEl.getBoundingClientRect();
            const x = Math.max(0, Math.min(event.clientX - rect.left, rect.width));
            hue.value = (x / rect.width) * 360;
            updateHex();
        };

        updateHueValue(e);

        const onMouseMove = (event) => updateHueValue(event);
        const onMouseUp = () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
        };

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    }

    return {
        hue,
        saturation,
        lightness,
        hexColor,
        setFromHex,
        updateHex,
        handleColorSquareDrag,
        handleHueDrag
    };
}