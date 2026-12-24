/** Design tokens mirror the CSS variables declared in src/styles.css */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        panel: "var(--panel)",
        head: "var(--head)",
        line: "var(--line)",
        line2: "var(--line2)",
        fg: "var(--fg)",
        dim: "var(--dim)",
        mute: "var(--mute)",
        amber: "var(--amber)",
        up: "var(--up)",
        down: "var(--down)",
        warn: "var(--warn)",
        info: "var(--info)",
        cyan: "var(--cyan)",
        violet: "var(--violet)",
      },
      fontFamily: {
        mono: ['"IBM Plex Mono"', "ui-monospace", "Menlo", "monospace"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      // 12px is the floor: nothing smaller is readable on a Full HD screen
      fontSize: { "2xs": ["12px", "16px"], xs: ["13px", "18px"], sm: ["14px", "20px"] },
    },
  },
  plugins: [],
};
