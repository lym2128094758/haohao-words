/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        background: "#fdfdfd",
        foreground: "#101113",
        muted: "#f4f4f5",
        "muted-foreground": "#696a6d",
        border: "#e5e5e6",
        primary: "#1d1d1f",
        "primary-foreground": "#ffffff",
        destructive: "#dc2626",
      },
    },
  },
  plugins: [],
};
