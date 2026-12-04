

export function scoreLabel(score, par) {
  if (score === null) return { text: "", cls: "" };
  const d = score - par;
  if (d <= -2) return { text: "Eagle", cls: "eagle" };
  if (d === -1) return { text: "Birdie", cls: "birdie" };
  if (d === 0)  return { text: "Par", cls: "" };
  if (d === 1)  return { text: "Bogey", cls: "bogey" };
  if (d === 2)  return { text: "Double", cls: "double" };
  if (d === 3)  return { text: "Triple", cls: "double" };
  if (d === 4)  return { text: "Quad", cls: "double" };
  return { text: "+" + d, cls: "double" };
}

export function computeGIR(holeData, holeMeta) {
  if (holeData.score === null || holeData.putts === null) return null;
  return (holeData.score - holeData.putts) <= (holeMeta.par - 2);
}

export function pipClass(state, holes, i, cur) {
  if (i === cur) return "sc-pip active";
  if (state[i].score === null) return "sc-pip";
  const d = state[i].score - holes[i].par;
  if (d <= -2) return "sc-pip done-eagle";
  if (d === -1) return "sc-pip done-birdie";
  if (d === 0)  return "sc-pip done-par";
  if (d === 1)  return "sc-pip done-bogey";
  return "sc-pip done-double";
}
