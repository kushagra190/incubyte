export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        night: {
          950: "#090D16",
          900: "#0F172A",
          800: "#111827",
        },
        velvet: {
          indigo: "#312E81",
          violet: "#581C87",
          purple: "#7C3AED",
        },
      },
      boxShadow: {
        velvet: "0 10px 40px -12px rgba(124, 58, 237, 0.45)",
      },
    },
  },
  plugins: [],
};
