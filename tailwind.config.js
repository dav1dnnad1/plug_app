/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{ts,tsx,js,jsx}",
    "./components/**/*.{ts,tsx,js,jsx}",
    "./sections/**/*.{ts,tsx,js,jsx}",
    "./pages/**/*.{ts,tsx,js,jsx}"
  ],
  theme: {
    extend: {
      colors: {
        accent: "#007bff",   // electric blue (rare)
        muted: "#6b7280",
        skin: "#f7f7f7"
      },
      fontFamily: {
        display: ["'Clash Display'", "ui-sans-serif", "system-ui"],
        base: ["'General Sans'", "ui-sans-serif", "system-ui"],
      },
    },
  },
  plugins: [],
}
