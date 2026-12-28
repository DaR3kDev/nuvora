/** Without I, L, O or U, which are easy to mistake for others when copied by hand. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LENGTH = 16;

/** As it is compared: whoever types it can skip the hyphens or confuse an O with a zero. */
export const foldCode = (code: string) =>
  code.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');

export const isCode = (code: string) => {
  const folded = foldCode(code);
  return folded.length === LENGTH && [...folded].every((letter) => ALPHABET.includes(letter));
};

/** Eighty random bits, in groups of four: "7KQ2-M9XA-…". */
export function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(LENGTH));
  // 32 letters fit exactly in a byte, so all of them are equally likely.
  const letters = Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join('');
  return (letters.match(/.{4}/g) as string[]).join('-');
}
