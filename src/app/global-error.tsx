"use client";
/** Dernier recours : même la mise en page a échoué. Aucun composant ni style partagé. */
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="fr"><body style={{ margin: 0, minHeight: "100vh", display: "grid", placeContent: "center", gap: 12, padding: 24, textAlign: "center", background: "#050a18", color: "#f8fafc", fontFamily: "system-ui, sans-serif" }}>
      <h1 style={{ margin: 0 }}>Un problème est survenu</h1>
      <p style={{ margin: 0 }}>Ta transaction n&apos;a pas été modifiée. Réessaie dans un instant.</p>
      <button onClick={reset} style={{ minHeight: 52, border: 0, borderRadius: 16, background: "#2f62e6", color: "#fff", font: "600 1rem system-ui" }}>Réessayer</button>
    </body></html>
  );
}
