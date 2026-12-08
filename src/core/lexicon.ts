/** Closed class words and verb lists for the two supported languages. */
import type { RelationType, Tense } from "./semantic";

export const strip = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");

/* ---------- English ---------- */
export const EN = {
  det: new Set("the a an this that these those some any every each all another".split(" ")),
  poss: new Set("my your his her its our their".split(" ")),
  pron: new Map(Object.entries({ i: "i", me: "i", you: "you", he: "he", him: "he", she: "she", her: "she", it: "it", we: "we", us: "we", they: "they", them: "they", someone: "someone", everyone: "everyone", nothing: "nothing", something: "something", everything: "everything" })),
  neg: new Set(["not", "never", "no", "n't", "dont", "doesnt", "didnt", "wont", "cant", "cannot", "isnt", "arent", "wasnt", "werent"]),
  wh: new Set("what who whom where when why how which".split(" ")),
  conj: new Map<string, "and" | "but">([["and", "and"], ["but", "but"], ["or", "and"]]),
  sub: new Set(["that"]),
  prep: new Map<string, RelationType>(Object.entries({ in: "location", at: "location", on: "location", inside: "location", into: "direction", to: "direction", toward: "direction", towards: "direction", from: "source", with: "accompaniment", of: "possession", for: "purpose", about: "topic", by: "instrument", through: "instrument", during: "time", before: "time", after: "time", until: "time", beyond: "location", without: "accompaniment" }) as [string, RelationType][]),
  aux: new Map<string, { tense?: Tense; copula?: boolean; neg?: boolean }>([
    ["will", { tense: "future" }], ["shall", { tense: "future" }], ["wont", { tense: "future", neg: true }],
    ["did", { tense: "past" }], ["didnt", { tense: "past", neg: true }], ["do", {}], ["does", {}], ["dont", { neg: true }], ["doesnt", { neg: true }],
    ["can", {}], ["could", {}], ["should", {}], ["would", {}], ["may", {}], ["might", {}], ["must", {}], ["cant", { neg: true }], ["cannot", { neg: true }],
    ["is", { copula: true }], ["am", { copula: true }], ["are", { copula: true }], ["be", { copula: true }], ["been", { copula: true }],
    ["was", { tense: "past", copula: true }], ["were", { tense: "past", copula: true }],
    ["isnt", { copula: true, neg: true }], ["arent", { copula: true, neg: true }], ["wasnt", { tense: "past", copula: true, neg: true }], ["werent", { tense: "past", copula: true, neg: true }],
    ["has", {}], ["have", {}], ["had", { tense: "past" }],
  ]),
  time: new Map<string, Tense | null>([["yesterday", "past"], ["ago", "past"], ["tomorrow", "future"], ["soon", "future"], ["today", null], ["now", null], ["always", null], ["again", null], ["here", null], ["there", null], ["together", null], ["forever", null], ["once", null]]),
  verbs: new Set(("be have do say go get make know think take see come want look use find give tell work call try ask need feel become leave put mean keep let begin seem help talk turn start show hear play run move like live believe hold bring happen write provide sit stand lose pay meet include continue set learn change lead understand watch follow stop create speak read allow add spend grow open walk win offer remember love consider appear buy wait serve die send expect build stay fall cut reach kill remain suggest raise pass sell require report decide pull return explain hope develop carry break receive agree support hit produce eat cover catch draw choose cause point listen realize place close travel forget fly dream fight save teach sing touch protect contain end translate encode decode imagine discover share cross shine hide seek search rise drink sleep laugh cry pray hate fear wish arrive enter").split(" ")),
  irregular: new Map(Object.entries({ was: "be", were: "be", is: "be", am: "be", are: "be", been: "be", had: "have", has: "have", did: "do", does: "do", said: "say", went: "go", gone: "go", got: "get", made: "make", knew: "know", known: "know", thought: "think", took: "take", taken: "take", saw: "see", seen: "see", came: "come", found: "find", gave: "give", given: "give", told: "tell", felt: "feel", became: "become", left: "leave", meant: "mean", kept: "keep", began: "begin", begun: "begin", heard: "hear", ran: "run", held: "hold", brought: "bring", wrote: "write", written: "write", sat: "sit", stood: "stand", lost: "lose", paid: "pay", met: "meet", led: "lead", understood: "understand", spoke: "speak", spoken: "speak", spent: "spend", grew: "grow", won: "win", bought: "buy", sent: "send", built: "build", fell: "fall", broke: "break", ate: "eat", eaten: "eat", caught: "catch", drew: "draw", chose: "choose", forgot: "forget", flew: "fly", fought: "fight", taught: "teach", sang: "sing", hid: "hide", sought: "seek", rose: "rise", drank: "drink", slept: "sleep", dreamt: "dream", read: "read", put: "put", cut: "cut", let: "let", set: "set", hit: "hit", shone: "shine" })),
  irregularPast: new Set("was were had did said went got made knew thought took saw came found gave told felt became left meant kept began heard ran held brought wrote sat stood lost paid met led understood spoke spent grew won bought sent built fell broke ate caught drew chose forgot flew fought taught sang hid sought rose drank slept dreamt shone".split(" ")),
};

/** English verb lemma, or null when the word is not a known verb form. */
export function enVerb(w: string): { lemma: string; tense: Tense | null } | null {
  if (EN.irregular.has(w)) return { lemma: EN.irregular.get(w)!, tense: EN.irregularPast.has(w) ? "past" : null };
  if (EN.verbs.has(w)) return { lemma: w, tense: null };
  const tries: [RegExp, string, Tense | null][] = [
    [/ied$/, "y", "past"], [/ies$/, "y", null], [/([^aeiou])\1ed$/, "$1", "past"], [/ed$/, "", "past"], [/ed$/, "e", "past"], [/d$/, "", "past"],
    [/([^aeiou])\1ing$/, "$1", null], [/ing$/, "", null], [/ing$/, "e", null], [/es$/, "", null], [/s$/, "", null],
  ];
  for (const [re, rep, tense] of tries) {
    if (!re.test(w)) continue;
    const base = w.replace(re, rep);
    if (EN.verbs.has(base)) return { lemma: base, tense };
  }
  return null;
}
export function enNoun(w: string): string {
  if (w.length > 3 && /ies$/.test(w)) return w.slice(0, -3) + "y";
  if (w.length > 3 && /s$/.test(w) && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
  return w;
}

/* ---------- Portuguese ---------- */
const PT_PRON: Record<string, string> = { eu: "eu", tu: "tu", voce: "você", voces: "vocês", ele: "ele", ela: "ela", eles: "eles", elas: "elas", nos: "nós", "a gente": "nós", alguem: "alguém", ninguem: "ninguém", tudo: "tudo", nada: "nada", todos: "todos" };
export const PT = {
  det: new Set("o a os as um uma uns umas este esta estes estas esse essa esses essas aquele aquela aqueles aquelas isto isso aquilo cada todo toda".split(" ")),
  poss: new Map(Object.entries({ meu: "meu", minha: "meu", meus: "meu", minhas: "meu", teu: "teu", tua: "teu", seu: "seu", sua: "seu", seus: "seu", suas: "seu", nosso: "nosso", nossa: "nosso", nossos: "nosso", nossas: "nosso", dele: "dele", dela: "dela" })),
  pron: new Map(Object.entries(PT_PRON)),
  clitic: new Map(Object.entries({ me: "eu", te: "você", lhe: "ele", nos: "nós", o: "ele", a: "ela", os: "eles", as: "elas", se: "si" })),
  neg: new Set(["nao", "nunca", "jamais", "nem"]),
  wh: new Set("que quem onde quando como qual quais porque".split(" ")),
  conj: new Map<string, "and" | "but">([["e", "and"], ["mas", "but"], ["ou", "and"], ["porem", "but"]]),
  sub: new Set(["que"]),
  prep: new Map<string, RelationType>(Object.entries({ em: "location", no: "location", na: "location", nos: "location", nas: "location", num: "location", numa: "location", dentro: "location", para: "direction", pra: "direction", ao: "direction", aos: "direction", ate: "direction", de: "possession", do: "possession", da: "possession", dos: "possession", das: "possession", desde: "source", com: "accompaniment", sem: "accompaniment", sobre: "topic", por: "instrument", pelo: "instrument", pela: "instrument", durante: "time", antes: "time", depois: "time", contra: "direction" }) as [string, RelationType][]),
  time: new Map<string, Tense | null>([["ontem", "past"], ["amanha", "future"], ["hoje", null], ["agora", null], ["sempre", null], ["aqui", null], ["ali", null], ["la", null], ["juntos", null], ["ja", null], ["ainda", null], ["logo", "future"]]),
};

const END: Record<string, [string, Tense, number][]> = {
  ar: [["ar", "present", 0], ["o", "present", 1], ["a", "present", 3], ["as", "present", 2], ["amos", "present", 4], ["am", "present", 6], ["ando", "present", 0], ["ado", "past", 0], ["ei", "past", 1], ["ou", "past", 3], ["aram", "past", 6], ["ava", "past", 3], ["avam", "past", 6], ["arei", "future", 1], ["ara", "future", 3], ["arao", "future", 6], ["aremos", "future", 4], ["e", "present", 3], ["em", "present", 6]],
  er: [["er", "present", 0], ["o", "present", 1], ["e", "present", 3], ["es", "present", 2], ["emos", "present", 4], ["em", "present", 6], ["endo", "present", 0], ["ido", "past", 0], ["i", "past", 1], ["eu", "past", 3], ["eram", "past", 6], ["ia", "past", 3], ["iam", "past", 6], ["erei", "future", 1], ["era", "future", 3], ["erao", "future", 6], ["eremos", "future", 4]],
  ir: [["ir", "present", 0], ["o", "present", 1], ["e", "present", 3], ["es", "present", 2], ["imos", "present", 4], ["em", "present", 6], ["indo", "present", 0], ["ido", "past", 0], ["i", "past", 1], ["iu", "past", 3], ["iram", "past", 6], ["ia", "past", 3], ["irei", "future", 1], ["ira", "future", 3], ["irao", "future", 6]],
};
/** person codes: 1 eu, 2 tu, 3 ele, 4 nós, 6 eles, 0 none */
export const PT_PERSON: Record<number, string> = { 1: "eu", 2: "você", 4: "nós" };
export type PtVerb = { lemma: string; tense: Tense; person: number };
export const PT_VERBS = new Map<string, PtVerb>();
function addRegular(list: string) {
  for (const v of list.split(" ")) {
    const t = v.slice(-2), st = v.slice(0, -2);
    for (const [e, tense, person] of END[t] || []) if (!PT_VERBS.has(st + e)) PT_VERBS.set(st + e, { lemma: v, tense, person });
  }
}
function addForms(lemma: string, forms: string) {
  for (const f of forms.split(" ")) {
    const [w, tc, p] = f.split("/");
    PT_VERBS.set(w, { lemma, tense: tc === "p" ? "past" : tc === "f" ? "future" : "present", person: +(p || 3) });
  }
}
addRegular("falar amar ajudar comprar trabalhar estudar andar caminhar chegar voltar olhar encontrar morar gostar precisar pensar lembrar mostrar cantar dancar jogar ganhar mudar criar desejar entregar enviar mandar levar deixar chamar perguntar escutar salvar cuidar continuar comecar terminar acabar tocar sonhar orar rezar esperar tentar usar procurar achar passar contar explicar traduzir codificar decodificar desenhar formar brilhar cruzar viajar entrar sonhar contemplar")
addRegular("comer beber aprender entender viver correr escrever responder vender receber conhecer nascer crescer esquecer parecer perder morrer mover proteger escolher conter defender acontecer oferecer merecer");
addRegular("partir abrir decidir dividir dormir sentir seguir subir unir existir permitir descobrir");
addForms("ser", "ser/n/0 sou/n/1 e/n/3 es/n/2 somos/n/4 sao/n/6 era/p/3 eram/p/6 fui/p/1 foi/p/3 fomos/p/4 foram/p/6 serei/f/1 sera/f/3 serao/f/6 seremos/f/4 sendo/n/0 sido/p/0");
addForms("estar", "estar/n/0 estou/n/1 esta/n/3 estamos/n/4 estao/n/6 estava/p/3 estavam/p/6 estive/p/1 esteve/p/3 estiveram/p/6 estarei/f/1 estara/f/3");
addForms("ter", "ter/n/0 tenho/n/1 tem/n/3 temos/n/4 teem/n/6 tinha/p/3 tinham/p/6 tive/p/1 teve/p/3 tiveram/p/6 terei/f/1 tera/f/3 terao/f/6");
addForms("ir", "ir/n/0 vou/n/1 vai/n/3 vamos/n/4 vao/n/6 fui/p/1 foi/p/3 fomos/p/4 foram/p/6 irei/f/1 ira/f/3 iremos/f/4 indo/n/0");
addForms("vir", "vir/n/0 venho/n/1 vem/n/3 vimos/n/4 veio/p/3 vieram/p/6 virei/f/1 vira/f/3 vindo/n/0");
addForms("ver", "ver/n/0 vejo/n/1 ve/n/3 vemos/n/4 veem/n/6 vi/p/1 viu/p/3 vimos/p/4 viram/p/6 verei/f/1 vera/f/3 vendo/n/0 visto/p/0");
addForms("dar", "dar/n/0 dou/n/1 da/n/3 damos/n/4 dao/n/6 dei/p/1 deu/p/3 demos/p/4 deram/p/6 darei/f/1 dara/f/3");
addForms("dizer", "dizer/n/0 digo/n/1 diz/n/3 dizemos/n/4 dizem/n/6 disse/p/3 disseram/p/6 direi/f/1 dira/f/3 dito/p/0");
addForms("fazer", "fazer/n/0 faco/n/1 faz/n/3 fazemos/n/4 fazem/n/6 fiz/p/1 fez/p/3 fizemos/p/4 fizeram/p/6 farei/f/1 fara/f/3 feito/p/0");
addForms("querer", "querer/n/0 quero/n/1 quer/n/3 queremos/n/4 querem/n/6 quis/p/1 quiseram/p/6 queria/p/3 quererei/f/1");
addForms("saber", "saber/n/0 sei/n/1 sabe/n/3 sabemos/n/4 sabem/n/6 soube/p/3 souberam/p/6 sabia/p/3 saberei/f/1");
addForms("poder", "poder/n/0 posso/n/1 pode/n/3 podemos/n/4 podem/n/6 pude/p/1 pode/p/3 puderam/p/6 podia/p/3 poderei/f/1");
addForms("ler", "ler/n/0 leio/n/1 le/n/3 lemos/n/4 leem/n/6 li/p/1 leu/p/3 lerei/f/1 lendo/n/0");
addForms("trazer", "trazer/n/0 trago/n/1 traz/n/3 trouxe/p/3 trouxeram/p/6 trarei/f/1");
addForms("pedir", "pedir/n/0 peco/n/1 pede/n/3 pediu/p/3 pedi/p/1");
addForms("ouvir", "ouvir/n/0 ouco/n/1 ouve/n/3 ouviu/p/3 ouvi/p/1");
addForms("sair", "sair/n/0 saio/n/1 sai/n/3 saiu/p/3 sai/p/1");
addForms("haver", "ha/n/3 havia/p/3 houve/p/3 havera/f/3");
addForms("comer", "como/n/1");
export const PT_COPULA = new Set(["ser", "estar"]);
