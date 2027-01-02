export const FRESH_DAYS = 30, COPIED_WORDS = 8;
const LITTLE = new Set(`a about after an and are at be being best by do does during for from good how i if in is it its me mean meaning my near of on or our s say says so that the this to us was we were what when where which who why with you your
al como con cual de del dela dice donde el en es esta este la las lo los mi para pero por que quien se segun si sin sobre son su sus tu un una uno y significa significado
ao aos as com da das do dos e em na nas no nos o os ou pelo pela qual quem sua seu um uma
am auf aus bei das dem den der die ein eine einen einer fur im ist mit sich und uber von was welche wer wie zu zum zur bedeutet bedeutung
au aux avec ce ces chez comment dans des du et est le les leur ou par pour quel quelle qui sur une veut dire signification
che chi ci come da dal dalla dei del della delle di e gli i il nel nella per piu quale questo sono significa significato
co czy do i jak jest kto na nie o od po sie w z za znaczy znaczenie
att av den det ett for fran hur i ar med och om pa som till vad varfor vem betyder betydelse
nuestro nuestra nuestros nuestras nosso nossa nossos nossas unser unsere notre nos nostro nostra nostri nostre inspire inspiring actionable awesome powerful
bible bibles biblical bibel biblia biblico biblicos bibbia biblici biblique bibeln bibelns biblii kjv verse verses scripture scriptures versiculo versiculos versetto versetti verset versets bibelvers bibelverse bibelord werset wersety wersetow`.split(/\s+/));
const QUESTION = /\?$|^(?:how|what|why|who|when|where|which|como|que|por que|quien|cuando|cual|o que|quem|qual|wie|was|warum|wer|comment|pourquoi|qui|quel|come|che cosa|cosa|perche|chi|jak|co|dlaczego|kto|hur|vad|varfor|vem) /;

export const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/g, "l").replace(/ß/g, "ss").replace(/['’]s\b/g, "").replace(/[^\p{L}\p{N}?:]+/gu, " ").trim();
export const words = (text: string): string[] => [...new Set(fold(text).split(/[ ?:]+/).filter((word) => word && !LITTLE.has(word) && !/^20\d\d$/.test(word)))];
export const same = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 4 && a.slice(0, 5).slice(0, Math.min(a.length, b.length)) === b.slice(0, 5).slice(0, Math.min(a.length, b.length)));
export const shared = (a: string[], b: string[]) => a.filter((one) => b.some((two) => same(one, two))).length;

export const isQuestion = (text: string) => QUESTION.test(fold(text));

export const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const isDay = (value = "") => DAY.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
export const pastDay = (value?: string) => isDay(value) && Date.parse(value!) <= Date.now() + 86400000;
export const isDate = (value = "") => /^\d{4}(?:-\d{2}){0,2}$/.test(value) && isDay(value + "-01-01".slice(value.length - 4));

export const daysOld = (day: string, today: string) => (Date.parse(today) - Date.parse(day)) / 86400000;

export function sharedRun(text: string, other: string, most = COPIED_WORDS): string {
  const list = (one: string) => fold(one).split(/[ ?:]+/).filter(Boolean);
  const own = ` ${list(text.replace(/\]\([^)]*\)/g, "]")).join(" ")} `, said = list(other), size = Math.min(most, said.length);
  return said.slice(0, said.length - size + 1).map((_, i) => said.slice(i, i + size).join(" ")).find((run) => run && own.includes(` ${run} `)) ?? "";
}
