export const AIRLINE_NAMES: Record<string, string> = {
  AA: "American Airlines",
  AC: "Air Canada",
  AF: "Air France",
  AI: "Air India",
  AZ: "ITA Airways",
  BA: "British Airways",
  DL: "Delta Air Lines",
  EK: "Emirates",
  EY: "Etihad Airways",
  FI: "Icelandair",
  LH: "Lufthansa",
  NH: "All Nippon Airways",
  QF: "Qantas",
  QR: "Qatar Airways",
  SQ: "Singapore Airlines",
  TK: "Turkish Airlines",
  TP: "TAP Air Portugal",
  UA: "United Airlines",
  VS: "Virgin Atlantic",
};

export const AIRLINE_COLORS: Record<string, string> = {
  AA: "#C7D2FE",
  AC: "#FECACA",
  AF: "#BFDBFE",
  BA: "#DDD6FE",
  DL: "#FECDD3",
  EK: "#FDE68A",
  LH: "#FEF08A",
  QR: "#FECACA",
  SQ: "#FDE68A",
  UA: "#BFDBFE",
};

export function getAirlineName(code: string): string {
  return AIRLINE_NAMES[code.toUpperCase()] ?? code.toUpperCase();
}

export function titleCaseName(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .replace(/\bA\/W\b/g, "A/W");
}
