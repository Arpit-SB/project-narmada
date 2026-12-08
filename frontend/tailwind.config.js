/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        narmada: {
          50: "#eff8ff",
          100: "#dbeafe",
          500: "#0284c7",
          600: "#0369a1",
          700: "#0f4c81",
          900: "#0b2545",
        },
      },
    },
  },
  plugins: [],
};
