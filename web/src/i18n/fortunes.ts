import type { Locale } from "./messages";

// The "sorte do dia" of the original Orkut, for people who write code. Both
// lists have the same length, so a person gets the same fortune in either
// language.
const FORTUNES: Record<Locale, string[]> = {
  en: [
    "Your next pull request will be approved without changes.",
    "A bug you gave up on will fix itself after lunch.",
    "Someone will star the repo you almost deleted.",
    "Today the tests pass on the first run. Do not ask why.",
    "An old friend will remember your username.",
    "The documentation you need exists, and it is up to date.",
    "You will name a variable well on the first try.",
    "A merge conflict will resolve in your favor.",
    "The build will be green before your coffee gets cold.",
    "A stranger will thank you for an issue you answered years ago.",
    "Today is a good day to delete code.",
    "Your side project will get one step closer to shipping.",
    "The error message will tell you exactly what is wrong.",
    "Someone will read your README to the end.",
    "A small refactor will make tomorrow easier.",
    "You will close more tabs than you open.",
    "The fix will be one line, and you will find it quickly.",
    "A good scrap is on its way to you.",
    "Your commit message will make someone smile.",
    "It will work on your machine, and on theirs too.",
  ],
  "pt-BR": [
    "Seu próximo pull request vai ser aprovado sem pedidos de mudança.",
    "Um bug que você tinha abandonado vai se resolver depois do almoço.",
    "Alguém vai dar estrela no repositório que você quase apagou.",
    "Hoje os testes passam de primeira. Não pergunte por quê.",
    "Uma amizade antiga vai lembrar do seu username.",
    "A documentação que você precisa existe, e está atualizada.",
    "Você vai acertar o nome de uma variável na primeira tentativa.",
    "Um conflito de merge vai se resolver a seu favor.",
    "O build vai ficar verde antes do café esfriar.",
    "Alguém vai agradecer por uma issue que você respondeu anos atrás.",
    "Hoje é um bom dia para apagar código.",
    "Seu projeto paralelo vai chegar um passo mais perto de sair.",
    "A mensagem de erro vai dizer exatamente o que está errado.",
    "Alguém vai ler o seu README até o fim.",
    "Uma refatoração pequena vai facilitar o dia de amanhã.",
    "Você vai fechar mais abas do que abrir.",
    "A correção vai ser de uma linha, e você vai achar rápido.",
    "Um recado bom está a caminho.",
    "Sua mensagem de commit vai fazer alguém sorrir.",
    "Vai funcionar na sua máquina, e na dos outros também.",
  ],
};

/**
 * The fortune of one person for one day. The same person sees the same one
 * all day, and a different one tomorrow.
 */
export function pickFortune(locale: Locale, username: string, day: string): string {
  const fortunes = FORTUNES[locale];

  return fortunes[hash(`${username.toLowerCase()}:${day}`) % fortunes.length] ?? "";
}

export function fortuneCount(locale: Locale): number {
  return FORTUNES[locale].length;
}

// FNV-1a: small, stable across server and browser, and spreads short strings.
function hash(value: string): number {
  let result = 0x811c9dc5;

  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 0x01000193);
  }

  return result >>> 0;
}
