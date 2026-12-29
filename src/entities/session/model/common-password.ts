/** What is tried first against any account, here and in the rest of the world. Without accents. */
const words = new Set(
  `password passw0rd contrasena contrasenia clave claves secreto admin administrador
  qwerty qwertyui qwertyuiop asdfgh asdfghjk asdfghjkl zxcvbnm qazwsx qazwsxedc
  1q2w3e 1q2w3e4r 1q2w3e4r5t 1qaz2wsx q1w2e3r4 qwer asdf abc abcd abcde qweasd qweasdzxc a
  iloveyou teamo tequiero teamomucho amor amorcito mivida mimama princesa estrella corazon
  welcome bienvenido hola holamundo letmein login usuario user test prueba master monkey dragon
  football futbol baseball superman batman pokemon naruto sunshine shadow princess computer
  internet samsung google facebook
  colombia bogota medellin cali barranquilla cartagena nacional atleticonacional millonarios
  americadecali deportivocali juniorbarranquilla santafe barcelona realmadrid
  jesus jesucristo jesusteama dios diosesamor diosmio
  nuvora nuvoraapp finanzas dinero ahorro`.split(/\s+/),
);

/** What is usually added to a word so that it is accepted. */
const ENDING = /(1{1,6}|0{1,4}|12|123|1234|12345|123456|1234567|12345678|(19|20)\d\d)?[!.*@#$]?$/;

const inARow = (text: string) => {
  const steps = new Set(
    [...text].slice(1).map((letter, index) => letter.charCodeAt(0) - text.charCodeAt(index)),
  );
  return steps.size === 1 && [0, 1, -1].includes([...steps][0]);
};

/** Whether it is one of the passwords that whoever wants to get in tries first. */
export function isCommonPassword(password: string) {
  const text = password.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  // "abababab" and "12341234".
  if (/^(.{1,4})\1+$/su.test(text)) return true;
  // The zero goes after the nine, as on the keyboard.
  if (inARow(text) || inARow(text.replace(/0$/, ':')) || text === '0987654321') return true;
  return words.has(text) || words.has(text.replace(ENDING, ''));
}
