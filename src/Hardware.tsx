// Service sprites share a 16px grid and a status lamp with the pager.
const sprites = {
  terminal: "M1 1h14v10H9v2h3v1H4v-1h3v-2H1z M3 3v6h10V3z",
  disk: "M4 1h8v1h2v11h-2v1H4v-1H2V2h2z M4 5v2h8V5z M4 9v2h8V9z",
  stack:
    "M6 1h4v1h2v1h2v1h2v1h-2v1h-2v1h-2v1H6V7H4V6H2V5H0V4h2V3h2V2h2z M1 7h2v1h2v1h6V8h2V7h2v2h-2v1h-2v1H5v-1H3V9H1z M1 11h2v1h2v1h6v-1h2v-1h2v2h-2v1h-2v1H5v-1H3v-1H1z",
  rack: "M1 1h14v6H1z M3 3v2h6V3z M1 9h14v6H1z M3 11v2h6v-2z",
};
export function Service({
  kind,
  healthy,
}: {
  kind: keyof typeof sprites;
  healthy: boolean;
}) {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 16 16"
      aria-hidden
      shapeRendering="crispEdges"
    >
      <path fill="#94a6bc" fillRule="evenodd" d={sprites[kind]} />
      <path
        fill={healthy ? "var(--mint)" : "var(--red)"}
        d={
          {
            terminal: "M4 4h1v1h1v2H5v1H4V7h1V5H4z M7 7h4v1H7z",
            disk: "M4 2h8v2H4z",
            stack: "M6 3h4v1h2v1h-2v1H6V5H4V4h2z",
            rack: "M11 3h2v2h-2z M11 11h2v2h-2z",
          }[kind]
        }
      />
    </svg>
  );
}

export function Pager() {
  return (
    <svg
      className="pager"
      viewBox="0 0 52 38"
      aria-hidden
      shapeRendering="crispEdges"
    >
      <path fill="#080b10" d="M4 7h44v2h2v24h-2v2H4v-2H2V9h2z" />
      <path fill="#707c91" d="M6 6h40v2h2v21h-2v2H6v-2H4V8h2z" />
      <path fill="#333d50" d="M6 9h40v2h2v20h-2v2H6v-2H4V11h2z" />
      <path fill="#1a2131" d="M7 12h38v13H7z M8 27h18v4H8z M32 27h12v4H32z" />
      <path fill="#ffc16b" d="M9 14h34v9H9z M35 4h8v3h-8z M39 27h5v2h-5z" />
      <path
        fill="#573e2b"
        d="M11 18h6v-2h1v-1h1v3h1v2h1v-2h2v-1h1v1h5v1h-7v3h-2v-1h-1v-2h-1v-1h-1v1h-6z M32 16h9v1h-9z M32 18h9v1h-9z M32 20h6v1h-6z"
      />
      <path
        fill="#94a6bc"
        d="M9 27h4v2H9z M15 27h4v2h-4z M21 27h4v2h-4z M32 27h5v2h-5z"
      />
      <path
        fill="#ff8479"
        d="M8 7h5v2H8z M10 1h1v4h-1z M4 2h2v2H4z M6 4h2v1H6z M15 2h2v2h-2z M13 4h2v1h-2z"
      />
    </svg>
  );
}
