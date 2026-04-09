/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        "primary-fixed-dim": "#d2bbff",
        "inverse-on-surface": "#313030",
        "tertiary": "#ffb784",
        "background": "#131313",
        "on-primary-fixed-variant": "#5a00c6",
        "on-surface-variant": "#ccc3d8",
        "error": "#ffb4ab",
        "surface-container": "#201f1f",
        "surface-container-low": "#1c1b1b",
        "surface-tint": "#d2bbff",
        "on-primary-container": "#ede0ff",
        "on-background": "#e5e2e1",
        "on-tertiary-fixed-variant": "#713700",
        "secondary-fixed-dim": "#d2bbff",
        "inverse-surface": "#e5e2e1",
        "surface-container-high": "#2a2a2a",
        "on-secondary-fixed-variant": "#523787",
        "surface-bright": "#3a3939",
        "on-error-container": "#ffdad6",
        "on-surface": "#e5e2e1",
        "on-secondary": "#3b1e6f",
        "on-secondary-container": "#c3a6ff",
        "on-tertiary-fixed": "#301400",
        "secondary-container": "#523787",
        "surface": "#131313",
        "on-tertiary": "#4f2500",
        "tertiary-fixed-dim": "#ffb784",
        "surface-variant": "#353534",
        "on-error": "#690005",
        "on-secondary-fixed": "#25005a",
        "surface-container-lowest": "#0e0e0e",
        "inverse-primary": "#732ee4",
        "outline": "#958da1",
        "on-tertiary-container": "#ffe0cd",
        "surface-dim": "#131313",
        "tertiary-container": "#a15100",
        "primary-fixed": "#eaddff",
        "primary": "#d2bbff",
        "primary-container": "#7c3aed",
        "on-primary-fixed": "#25005a",
        "on-primary": "#3f008e",
        "surface-container-highest": "#353534",
        "outline-variant": "#4a4455",
        "secondary": "#d2bbff",
        "error-container": "#93000a",
        "secondary-fixed": "#eaddff",
        "tertiary-fixed": "#ffdcc6"
      },
      borderRadius: {
        "DEFAULT": "0.25rem",
        "lg": "0.5rem",
        "xl": "0.75rem",
        "full": "9999px"
      },
      fontFamily: {
        "headline": ["Inter", "sans-serif"],
        "body": ["Inter", "sans-serif"],
        "label": ["Inter", "sans-serif"]
      }
    },
  },
  plugins: [],
}
// Cache busted.
