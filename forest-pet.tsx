import type { Coat } from "./game.ts";

export type ForestCoat = Exclude<Coat, "ginger" | "black-white" | "otter">;

export function isForestCoat(coat: Coat): coat is ForestCoat {
  return coat !== "ginger" && coat !== "black-white" && coat !== "otter";
}

function Eyes({ closed, happy, gap, size = 2 }: { closed: boolean; happy: boolean; gap: number; size?: number }) {
  return <>{[-gap, gap].map(x => <g key={x} transform={`translate(${x} 0)`}>
    {closed || happy ? <path d={closed ? "M-3 0q3 3 6 0" : "M-3 1q3-5 6 0"} stroke="#38273a" strokeWidth="1.7" fill="none" /> : <>
      <ellipse rx={size} ry={size + .6} fill="#302437" />
      <circle cx={size * .32} cy={-size * .45} r={size * .36} fill="white" />
    </>}
    <ellipse cy={size + 2.4} rx="3.3" ry="1.5" fill="#ed998a" />
  </g>)}</>;
}

type Pose = "walk" | "sit" | "sleep";

export function ForestAnimal({ coat, pose, happy = false }: { coat: ForestCoat; pose: Pose; happy?: boolean }) {
  const asleep = pose === "sleep";
  const front = pose === "sit";
  const shift = asleep ? "translate(0 13) scale(1 .76)" : undefined;
  if (coat === "owl") return <g transform={shift} strokeLinecap="round" strokeLinejoin="round">
    <path d="M37 49l-3 5m7-5-2 5m15-5 2 5m2-5 3 5" stroke="#bc6b36" strokeWidth="3" />
    <path d="M26 27Q17 5 25 6l12 5Q47 6 59 11L72 5Q76 8 71 27C81 61 15 61 26 27Z" fill="#796387" stroke="#473c5c" strokeWidth="1.5" />
    <ellipse cx="49" cy="38" rx="17" ry="13" fill="#f3d9bd" />
    <path d="M40 39l3 2 3-2m6 0 3 2 3-2m-12 5 3 2 3-2" stroke="#c39586" strokeWidth="1.6" fill="none" />
    <g className="kitten-owl-wings" fill="#564667" stroke="#473c5c" strokeWidth="1.2">
      <path d="M30 27Q15 28 20 48Q32 47 30 27Z" />
      <path d="M68 27Q83 28 78 48Q66 47 68 27Z" />
    </g>
    <g className="kitten-owl-face">
      <path d="M49 18C28 0 18 35 42 35L49 38L56 35C80 35 70 0 49 18Z" fill="#fff1d2" />
      <g transform="translate(49 24)"><Eyes gap={10} size={5} closed={asleep} happy={happy} /></g>
      <path d="M45 29Q49 26 53 29L49 35Z" fill="#e99339" stroke="#ac622b" />
    </g>
  </g>;
  if (coat === "hedgehog") return <g transform={shift} strokeLinecap="round" strokeLinejoin="round">
    <path className="kitten-leg" d="M31 48v5h5m21-5v5h5" stroke="#744634" strokeWidth="4" fill="none" />
    <path d="M20 49L9 43l6-4-8-8 9-2-4-9 10 1-1-11 11 4 3-10 9 8 7-9 6 10 10-5-1 11 10-1-5 12Q65 57 20 49Z" fill="#865044" stroke="#593438" strokeWidth="1.5" />
    <path d="M18 34l5 4m-1-12 5 4m2-11 4 5m5-9 3 5m8-7 1 4M27 42l4 2" stroke="#ca8b65" strokeWidth="2.4" />
    <g className="kitten-hedgehog-face">
      <path d="M30 43Q38 18 49 24C53 13 67 19 72 31L86 37Q81 51 51 51Q36 51 30 43Z" fill="#ffdfac" stroke="#744634" strokeWidth="1.2" />
      <circle cx="47" cy="25" r="5" fill="#ecaa83" stroke="#91533e" />
      <g transform="translate(62 33)"><Eyes gap={7} closed={asleep} happy={happy} /></g>
      <ellipse cx="84" cy="37" rx="4" ry="3.5" fill="#3c2730" />
      <path d="M64 41q4 4 8 0" stroke="#744634" fill="none" />
    </g>
  </g>;
  if (coat === "rabbit") return <g transform={shift} strokeLinecap="round" strokeLinejoin="round" stroke="#805862" strokeWidth="1.3" fill="#fff2e2">
    <circle cx="18" cy="40" r="8" />
    <ellipse cx="40" cy="37" rx="22" ry="15" fill="#eacdc1" />
    <path className="kitten-leg" d="M37 43q12 2 9 10H25q-8-7 1-15m31 6v9h12q4-4-5-6" />
    <g transform={front ? "translate(-10 0)" : undefined}>
      <g className="kitten-rabbit-ears">
        <path d="M49 26C17 8 35-13 55 21C51-7 72-5 64 24Z" />
        <path d="M49 20Q30 1 41 10ZM58 20Q60-3 62 10Z" fill="#eda39d" stroke="#eda39d" strokeWidth="2.6" />
      </g>
      <path d="M43 32C42 11 77 13 78 32Q88 49 60 49Q33 49 43 32Z" />
      <g transform="translate(61 33)" stroke="none"><Eyes gap={9} closed={asleep} happy={happy} /></g>
      <path d="M58 37h6l-3 3Z" fill="#e89088" stroke="none" />
      <path d="M57 41q2 3 4-1 2 4 4 1" fill="none" />
    </g>
  </g>;
  if (coat === "frog") return <g transform={shift} strokeLinejoin="round" strokeLinecap="round">
    <path d="M56 37c5-7 11-2 15 3l8 6q6 0 7 4l-3 3H65z" fill="#59793f" stroke="#3c5930" strokeWidth="1.2" />
    <path d="M14 45q0-12 15-16c11-4 18-3 27-4 10-1 16 6 16 15 0 8-11 13-21 13H31q-15 0-17-8Z"
      fill="#80a853" stroke="#466839" strokeWidth="1.2" />
    <path d="M38 43q22 0 31-9c2 14-8 19-24 19H31Z" fill="#d2df8d" />
    <path d="M13 44q1-12 14-13c12 0 17 10 5 16l9 1q4 5-4 5H20q-9-2-7-9Z" fill="#789c4b" stroke="#466839" strokeWidth="1.2" />
    <path d="M19 41q5-7 13-6" fill="none" stroke="#adc773" strokeWidth="1.3" />
    <g transform={front ? "translate(-9 -3)" : undefined}>
      <path d="M40 23q-1-11 7-12 7-1 10 6 8-7 14-1 4 3 3 10 10 5 8 12-4 11-21 10-20-2-25-13-3-7 4-12Z"
        fill="#93b866" stroke="#466839" strokeWidth="1.2" />
      <path d="M41 34q12 4 23 2 9-2 17 0-1 10-17 11-18 0-23-13Z" fill="#e1e9ab" />
      <ellipse cx="46" cy="21" rx="4.3" ry="5.6" fill="#f3e7ad" />
      <ellipse cx="66" cy="22" rx="4.3" ry="5.6" fill="#f3e7ad" />
      {asleep || happy ? <path d={asleep ? "M43 22q3 3 6 0m14 1q3 3 6 0" : "M43 22q3-4 6 0m14 1q3-4 6 0"} fill="none" stroke="#2b372a" strokeWidth="1.5" /> : <>
        <ellipse cx="47" cy="21" rx="2.1" ry="3" fill="#243627" />
        <ellipse cx="67" cy="22" rx="2.1" ry="3" fill="#243627" />
        <path d="M47.4 19.8h.1m20 1h.1" stroke="#fff9dc" strokeWidth="1.1" />
      </>}
      <path d="M52 34q12 6 25-2m-11-3h.1m4-1h.1" fill="none" stroke="#4c6037" strokeWidth="1.2" />
      <ellipse cx="49" cy="33.5" rx="3.1" ry="1.4" fill="#dfa68a" />
    </g>
    <path d="M56 46q-2 4 1 7h15m-4-3 4 3" fill="none" stroke="#678947" strokeWidth="2.6" />
  </g>;

  return <g transform={shift} strokeLinecap="round" strokeLinejoin="round">
    <g className="kitten-forest-tail" transform={asleep ? "translate(7 5)" : undefined}>
      <path d="M40 40C30 52 7 57 3 43q-2-5 3-10c6 4 13 5 20 1l8-5Z" fill="#b6603e" stroke="#774834" strokeWidth="1.2" />
      <path d="M10 37q-6 7 1 13m7-12q-4 8 4 12m3-15q-3 5 4 11" fill="none" stroke="#e09162" strokeWidth="4" />
      <path d="M7 36q-5 6-1 11" fill="none" stroke="#75412f" strokeWidth="3" />
    </g>
    <path d="M26 40q2-15 15-18c9-1 10 1 19 3 7 2 9 10 6 18-6 13-37 12-40-3Z" fill="#ae5838" stroke="#774834" strokeWidth="1.2" />
    <path d="M30 36q10-12 22-10" fill="none" stroke="#d18151" strokeWidth="2" />
    <path className="kitten-leg kitten-leg-alt" d="M38 44q-3 5 1 9h6m12-8q-2 5 2 8h6" fill="none" stroke="#633729" strokeWidth="5" />
    <path d="M43 44q10 3 23-5 3 10-5 13-12 4-18-8Z" fill="#763e2f" />
    <g transform={front ? "translate(-9 -6)" : undefined}>
      <path d="M53 29q-5-4-5-11 0-7 6-7 7-1 10 10l8-1q3-10 10-9 6 1 6 7 0 7-5 11 8 5 3 12-5 9-17 9-15-1-19-9-3-5 3-12Z"
        fill="#c9754e" stroke="#774834" strokeWidth="1.25" />
      <path d="M53 18q-1-4 3-3 3 0 4 7-4 1-7-4Zm25 3q1-6 4-5 3 0 2 4-2 4-6 1Z" fill="#ffe2b2" />
      <path d="M54 31q3-5 9-3c3 2 1 6-2 10-3 5 1 8 8 8-9 2-17-2-18-7-1-4 0-5 3-8Zm30 0q-4-4-7-1-2 3 2 7 3 4-1 7 7-2 8-7 1-3-2-6Z"
        fill="#ffe6bf" />
      <path d="M62 40q3-6 7-4 7-1 11 3-1 6-9 7-8 0-9-6Z" fill="#fff1d2" />
      {asleep || happy ? <path d={asleep ? "M58 31q2.5 3 5 0m12 0q2.5 3 5 0" : "M58 31q2.5-4 5 0m12 0q2.5-4 5 0"} fill="none" stroke="#493029" strokeWidth="1.6" /> : <>
        <ellipse cx="61" cy="31" rx="1.65" ry="2.1" fill="#382922" />
        <ellipse cx="78" cy="31" rx="1.65" ry="2.1" fill="#382922" />
        <path d="M61.4 30.2h.1m17 0h.1" stroke="#fff9df" />
      </>}
      <path d="M67 37q3.7-2 7 0 0 2-3.5 3-3.3-.4-3.5-3Z" fill="#493029" />
      <path d="M71 40v1m-4 .2q2 2 4-.2 2.5 2 4.5-.2" fill="none" stroke="#6b4537" />
    </g>
    {!asleep && <path className="kitten-leg" d="M30 43q-2 7 1 10h7m19-8q-1 5 2 8h8" fill="none" stroke="#724132" strokeWidth="5" />}
  </g>;
}

export function RestingForestAnimal({ coat }: { coat: ForestCoat }) {
  return <svg className="kitten-rest" viewBox="0 0 96 114" fill="none">
    <g className="kitten-rest-sit">
      <g className="kitten-rest-face"><ForestAnimal coat={coat} pose="sit" /></g>
    </g>
    <g className="kitten-rest-doze">
      <g className="kitten-rest-breath">
        <g className="kitten-forest-sleep-face"><ForestAnimal coat={coat} pose="sleep" /></g>
        <g className="kitten-forest-tickle-face"><ForestAnimal coat={coat} pose="sit" happy /></g>
      </g>
      <path className="kitten-sleep-sign" d="M75 17h4l-4 4h4m2-13h6l-6 6h6" stroke="#718485" strokeWidth="1.8" strokeLinecap="round" />
    </g>
    <g className="kitten-rest-hang">
      <g className="kitten-rest-swing">
        <g transform="translate(48 77) rotate(72) scale(.8) translate(-48 -34)"><ForestAnimal coat={coat} pose="sit" /></g>
      </g>
      <path d="M44 54q2-4 4 0m3 0q2-4 4 0" fill="none" stroke={coat === "frog" ? "#57783c" : "#774834"} strokeWidth="4" strokeLinecap="round" />
    </g>
  </svg>;
}
