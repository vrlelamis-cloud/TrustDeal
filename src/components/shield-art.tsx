/**
 * Dessin du logo, partagé par la version fixe et la version animée.
 * Deux moitiés en S (acheteur, vendeur) s'enlacent en bouclier autour d'une pièce d'or.
 * La lumière vient d'en haut à gauche : tranche sombre, biseau clair, face, reflet.
 */
export const LEFT = "M50 5C40 13 27 17.500 12 19V48C12 71 27 87 50 96C62 78 64 63 50 50.500C36 38 38 22 50 5Z";
export const RIGHT = "M50 5C60 13 73 17.500 88 19V48C88 71 73 87 50 96C62 78 64 63 50 50.500C36 38 38 22 50 5Z";
const LEFT_IN = "M43.500 17C35.500 21.500 27 24.300 19 25.500V48C19 65.500 29.500 78.500 47 86.500C54 73 54.500 63 44.500 53.500C34 43.500 34.500 30 43.500 17Z";
const RIGHT_IN = "M54.500 17C62.500 21.700 71.500 24.500 80.500 25.700V48C80.500 62.500 74 73.500 63.500 80.500C67 67.500 63.500 57.500 54.500 48.500C45.500 39 46 29 54.500 17Z";

export const Defs = ({ id }: { id: string }) => {
  const g = (k: string, stops: [number, string][], x2 = 0.6) => <linearGradient id={id + k} x1="0" y1="0" x2={x2} y2="1">{stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>;
  return (
    <defs>
      {g("a", [[0, "#a9c8ff"], [0.45, "#4a86f7"], [1, "#12389c"]])}
      {g("b", [[0, "#3d7df5"], [1, "#0f3aa8"]])}
      {g("c", [[0, "#a6f3c5"], [0.45, "#2fbf6b"], [1, "#0b5a2e"]])}
      {g("d", [[0, "#26ad5d"], [1, "#0a6a34"]])}
      {g("e", [[0, "#fff3c4"], [0.5, "#f0b93a"], [1, "#9a6206"]])}
      {g("f", [[0, "#ffd86b"], [1, "#d6921a"]])}
      <linearGradient id={id + "s"} x1="0" y1="0" x2="0.250" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.420" /><stop offset="0.550" stopColor="#fff" stopOpacity="0" /></linearGradient>
    </defs>
  );
};
export const Half = ({ id, side }: { id: string; side: "left" | "right" }) => {
  const l = side === "left";
  return (
    <>
      <path d={l ? LEFT : RIGHT} transform="translate(0 3.500)" fill={l ? "#0a2263" : "#063b1d"} stroke={l ? "#0a2263" : "#063b1d"} strokeWidth="3" strokeLinejoin="round" />
      <path d={l ? LEFT : RIGHT} fill={`url(#${id}${l ? "a" : "c"})`} stroke={`url(#${id}${l ? "a" : "c"})`} strokeWidth="3" strokeLinejoin="round" />
      <path d={l ? LEFT_IN : RIGHT_IN} fill={`url(#${id}${l ? "b" : "d"})`} />
      <path d={l ? LEFT_IN : RIGHT_IN} fill={`url(#${id}s)`} />
    </>
  );
};
export const Coin = ({ id, mark = "check", drawn = false }: { id: string; mark?: "check" | "F"; drawn?: boolean }) => (
  <>
    <circle cx="50" cy="53" r="17" fill="#6d4503" />
    <circle cx="50" cy="50.500" r="17" fill={`url(#${id}e)`} />
    <circle cx="50" cy="50.500" r="13.200" fill={`url(#${id}f)`} />
    <path d="M38.500 46A12.800 12.800 0 0 1 56 39.400" fill="none" stroke="#fff" strokeOpacity="0.750" strokeWidth="1.800" strokeLinecap="round" />
    <path key={mark} className={drawn ? "draw" : undefined} pathLength={drawn ? 1 : undefined} d={mark === "check" ? "m43.300 51 4.800 4.800 9-10" : "M46.300 58.500V43.200h8.800M46.300 50.700h7.200"} fill="none" stroke="#4a2e02" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </>
);
