/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17211f",
        leaf: "#1f7a5c",
        coral: "#e66b4f",
        sun: "#f3b544",
        mist: "#f4f7f5",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 16px 45px rgba(23, 33, 31, 0.08)",
      },
    },
  },
  plugins: [],
};
