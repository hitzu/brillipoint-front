// The standard PDF fonts only draw the characters of Windows-1252.
const DRAWABLE =
  /[\n\x20-\x7e -ÿ€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/;

const drawable = (char: string) => {
  if (DRAWABLE.test(char)) return char;
  const base = char.normalize("NFD")[0];
  return DRAWABLE.test(base) ? base : "";
};

/** Text the PDF can draw: no emoji, and unsupported accents lose the accent. */
export const toPdfText = (text: string) =>
  Array.from(text.normalize("NFC").replace(/−/g, "–"), drawable)
    .join("")
    .replace(/ {2,}/g, " ")
    .trim();
