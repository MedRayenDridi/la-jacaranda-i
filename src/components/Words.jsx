// Splits a line into words wrapped for a masked rise animation: <span class="w"><i style="--i:n">word</i></span>.
// Children that are elements (e.g. <em>, <span>) are kept and animated as one word.
import { Children, isValidElement, cloneElement } from "react";

export default function Words({ children, start = 0 }) {
  let n = start;
  const out = [];
  Children.toArray(children).forEach((c, k) => {
    if (typeof c === "string") {
      c.split(/(\s+)/).forEach((part, j) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { out.push(" "); return; }
        out.push(<span className="wd" key={k + "-" + j}><i style={{ "--i": n++ }}>{part}</i></span>);
      });
    } else if (isValidElement(c)) {
      out.push(<span className="wd" key={k}><i style={{ "--i": n++ }}>{cloneElement(c)}</i></span>);
    }
  });
  return <>{out}</>;
}
