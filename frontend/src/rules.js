// Rome IV rules (thesis Appendix B). Keep free of UI code.
export const RULES_VERSION = "1.0";
export function evaluate(a) {
  const alarms = a.safety.filter((x) => x !== "none");
  if (alarms.length) return { result: "urgent", alarms };
  if (a.pain === "<1") return { result: "negative", reason: "pain" };
  const features = a.features.filter((x) => x !== "none").length;
  if (features < 2) return { result: "negative", reason: "features" };
  if (!(a.recent === "yes" && a.onset === "yes"))
    return { result: "negative", reason: "duration" };
  const h = a.hard === "high",
    l = a.loose === "high";
  return {
    result: "positive",
    features,
    subtype: h && l ? "IBS-M" : h ? "IBS-C" : l ? "IBS-D" : "IBS-U",
  };
}
