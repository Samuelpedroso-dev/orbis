/**
 * The concept tree. Every concept is a path of three numbers, genus, difference and species,
 * the same three level structure John Wilkins used in 1668. A word of English or Portuguese
 * points to one concept, and a concept can be written in any language that has a word for it.
 * The glyph draws the path, so related concepts get related strokes.
 *
 * Format of SOURCE. A line "# en|pt" opens a genus. A line "D en|pt = ..." opens a difference
 * and lists its species separated by ";". A species is "english words / portuguese words",
 * each side with comma separated lemmas. The first lemma of a side is its canonical name.
 * At most 8 differences per genus and 16 species per difference, so a path is small and stable.
 */
import { strip } from "./lexicon";
import type { Lang } from "./semantic";

export const ONTOLOGY_VERSION = 1;

const SOURCE = `
# existence|existência
D being|ser = be / ser, estar ; exist / existir ; become / tornar, ficar ; remain / permanecer ; appear / aparecer ; happen / acontecer ; seem / parecer ; mean / significar
D start and end|começo e fim = begin, start / começar, iniciar, comecar ; end, finish / acabar, terminar ; beginning, start / começo, início, inicio ; stop / parar ; continue / continuar ; endless / infinito, eterno
D life and death|vida e morte = live / viver ; life / vida ; die / morrer ; death / morte ; be born / nascer ; kill / matar ; grow / crescer ; wake / acordar

# person|pessoa
D pronoun|pronome = i / eu ; you / tu, você, voce ; he / ele ; she / ela ; we / nós, nos ; they / eles, elas ; it / isso, isto ; someone / alguém, alguem ; everyone / todos ; nothing / nada ; something / algo ; everything / tudo
D human|humano = person / pessoa ; man / homem ; woman / mulher ; child / criança, crianca, filho ; boy / menino ; girl / menina ; stranger / estrangeiro, desconhecido ; people / gente, povo
D role|papel = king / rei ; teacher / professor, mestre ; student / aluno ; priest / padre, sacerdote ; soldier / soldado ; poet / poeta ; traveler / viajante ; guest / convidado

# kin and bond|família e laço
D family|família = mother / mãe, mae ; father / pai ; brother / irmão, irmao ; sister / irmã, irma ; son / filho ; daughter / filha ; family / família, familia ; home / lar
D bond|laço = friend / amigo, amiga ; enemy / inimigo ; neighbor / vizinho ; lover / amante ; love / amar, amor ; marry / casar ; companion / companheiro ; orphan / órfão

# body|corpo
D head|cabeça = head / cabeça, cabeca ; eye / olho ; ear / orelha ; mouth / boca ; face / rosto ; hair / cabelo ; tongue / língua, lingua ; tooth / dente
D limb|membro = hand / mão, mao ; foot / pé, pe ; arm / braço, braco ; leg / perna ; finger / dedo ; wing / asa ; back / costas ; skin / pele
D inner|interior = heart / coração, coracao ; blood / sangue ; bone / osso ; breath / respiração, fôlego ; voice / voz ; body / corpo ; soul / alma ; mind / mente

# animal|animal
D beast|fera = dog / cachorro, cão, cao ; cat / gato ; horse / cavalo ; wolf / lobo ; lion / leão, leao ; bear / urso ; cow / vaca ; sheep / ovelha
D bird|ave = bird / pássaro, passaro, ave ; eagle / águia, aguia ; dove / pomba ; owl / coruja ; crow / corvo ; swan / cisne ; hawk / falcão ; sparrow / pardal
D small creature|bicho = fish / peixe ; snake / cobra, serpente ; insect / inseto ; bee / abelha ; spider / aranha ; frog / sapo ; ant / formiga ; worm / verme

# plant|planta
D tree|árvore = tree / árvore, arvore ; forest / floresta ; root / raiz ; branch / galho ; leaf / folha ; seed / semente ; wood / madeira ; bark / casca
D flower and grain|flor e grão = flower / flor ; rose / rosa ; grass / grama, capim ; wheat / trigo ; fruit / fruta, fruto ; garden / jardim ; field / campo ; harvest / colheita

# earth and water|terra e água
D earth|terra = earth / terra ; stone / pedra ; mountain / montanha ; hill / colina ; sand / areia ; dust / pó ; cave / caverna ; valley / vale
D water|água = water / água, agua ; river / rio ; sea / mar ; lake / lago ; rain / chuva ; ice / gelo ; wave / onda ; spring / fonte
D fire and air|fogo e ar = fire / fogo ; air / ar ; wind / vento ; smoke / fumaça ; flame / chama ; storm / tempestade ; ash / cinza ; spark / faísca

# sky|céu
D heaven|firmamento = sky / céu, ceu ; sun / sol ; moon / lua ; star / estrela ; cloud / nuvem ; light / luz ; darkness / escuridão, escuridao, treva ; dawn / aurora
D sky event|fenômeno = lightning / relâmpago ; thunder / trovão ; rainbow / arco-íris ; eclipse / eclipse ; comet / cometa ; shine / brilhar ; rise / nascer, subir ; set / pôr

# place and building|lugar e construção
D settlement|povoado = city / cidade ; village / vila, aldeia ; house / casa ; room / quarto, sala ; wall / muro, parede ; tower / torre ; temple / templo ; market / mercado
D opening|abertura = door / porta ; window / janela ; gate / portão ; bridge / ponte ; road / estrada, caminho ; path / trilha ; border / fronteira ; corner / canto
D world|mundo = world / mundo ; country / país, pais ; land / chão, chao ; island / ilha ; place / lugar ; kingdom / reino ; horizon / horizonte ; edge / margem, borda

# object and tool|objeto e ferramenta
D tool|ferramenta = tool / ferramenta ; knife / faca ; key / chave ; rope / corda ; hammer / martelo ; needle / agulha ; net / rede ; wheel / roda
D vessel|vaso = cup / copo, xícara ; bowl / tigela ; jar / jarro ; box / caixa ; bag / bolsa ; basket / cesta ; bottle / garrafa ; lamp / lâmpada, lampada
D thing made|obra = book / livro ; letter / carta ; map / mapa ; mirror / espelho ; ring / anel ; crown / coroa ; ship / navio, barco ; gift / presente

# matter|matéria
D metal|metal = gold / ouro ; silver / prata ; iron / ferro ; copper / cobre ; metal / metal ; steel / aço ; coin / moeda ; sword / espada
D stuff|substância = ink / tinta ; paper / papel ; glass / vidro ; salt / sal ; cloth / pano, tecido ; clay / argila ; stone dust / cinzas ; oil / óleo

# time|tempo
D moment|momento = time / tempo ; now / agora ; moment / instante, momento ; today / hoje ; yesterday / ontem ; tomorrow / amanhã, amanha ; soon / logo ; once / outrora
D span|duração = day / dia ; night / noite ; morning / manhã ; evening / tarde ; year / ano ; season / estação ; hour / hora ; age / era
D frequency|frequência = always / sempre ; never / nunca ; again / de novo, novamente ; often / frequentemente ; still / ainda ; already / já ; late / tarde ; early / cedo

# space and position|espaço e posição
D region|região = up / cima, alto ; down / baixo ; inside / dentro ; outside / fora ; near / perto ; far / longe ; here / aqui ; there / ali, lá
D axis|eixo = center / centro ; edge / lado ; front / frente ; behind / atrás ; left / esquerda ; right / direita ; above / sobre ; below / sob

# quantity|quantidade
D number|número = one / um ; two / dois ; three / três ; many / muito, muitos ; few / pouco ; all / todo ; none / nenhum ; half / metade
D measure|medida = more / mais ; less / menos ; enough / bastante ; whole / inteiro ; part / parte ; count / contar ; measure / medir ; weigh / pesar

# quality|qualidade
D size|tamanho = big / grande ; small / pequeno ; long / comprido ; short / curto ; wide / largo ; narrow / estreito ; deep / profundo ; high / alto
D feel|sensação = hot / quente ; cold / frio ; soft / macio ; hard / duro ; heavy / pesado ; light weight / leve ; wet / molhado ; dry / seco
D state|estado = new / novo ; old / velho, antigo ; good / bom ; bad / mau, ruim ; beautiful / belo, bonito ; true / verdadeiro ; free / livre ; empty / vazio
D colour|cor = red / vermelho ; white / branco ; black / preto ; blue / azul ; green / verde ; golden / dourado ; gray / cinza ; bright / claro

# word and speech|palavra e fala
D speak|falar = speak, talk / falar ; say / dizer ; tell / contar ; ask / perguntar, pedir ; answer / responder ; call / chamar ; whisper / sussurrar ; shout / gritar
D language|língua = word / palavra ; language / língua, idioma, linguagem ; name / nome ; sentence / frase ; voice sound / som ; silence / silêncio ; song / canção, cancao ; story / história, historia
D writing|escrita = write / escrever ; read / ler ; translate / traduzir ; encode / codificar ; decode / decodificar ; letter sign / letra ; page / página ; message / mensagem

# thought and knowledge|pensamento e saber
D mind act|ato mental = think / pensar ; know / saber, conhecer ; understand / entender, compreender ; remember / lembrar ; forget / esquecer ; learn / aprender ; teach / ensinar ; imagine / imaginar
D idea|ideia = idea / ideia ; truth / verdade ; secret / segredo ; meaning / sentido ; reason / razão, razao ; question / pergunta ; answer reply / resposta ; wisdom / sabedoria
D dream|sonho = dream / sonhar, sonho ; sleep / dormir ; hope / esperar, esperança ; wish / desejar, desejo ; believe / acreditar ; doubt / duvidar ; decide / decidir ; choose / escolher

# feeling|sentimento
D joy|alegria = joy / alegria ; laugh / rir ; smile / sorrir ; delight / prazer ; peace feeling / paz ; thanks / agradecer ; praise / louvar ; bless / abençoar
D sorrow|tristeza = sorrow / tristeza ; cry / chorar ; pain / dor ; grief / luto ; lonely / sozinho ; miss / saudade ; mourn / lamentar ; regret / arrepender
D drive|impulso = fear / medo, temer ; anger / raiva ; hate / odiar ; want, desire / querer ; need / precisar ; like / gostar ; courage / coragem ; shame / vergonha

# sense|percepção
D sight|visão = see / ver ; look / olhar ; watch / observar, assistir ; show / mostrar ; hide / esconder ; find / achar, encontrar ; seek / procurar ; discover / descobrir
D other senses|sentidos = hear / ouvir ; listen / escutar ; touch / tocar ; feel / sentir ; smell / cheirar ; taste / provar ; notice / perceber ; sense / sentido físico

# motion|movimento
D travel|viagem = go / ir ; come / vir ; walk / andar, caminhar ; run / correr ; fly / voar ; travel / viajar ; arrive / chegar ; leave / partir, sair
D passage|passagem = enter / entrar ; return / voltar, retornar ; cross / cruzar, atravessar ; follow / seguir ; lead / guiar, liderar ; escape / fugir ; wander / vagar ; climb / escalar
D change of place|mudança = move / mover, mudar ; fall / cair ; carry / carregar, levar ; bring / trazer ; send / enviar, mandar ; throw / jogar, lançar ; pull / puxar ; push / empurrar

# act on things|ação sobre coisas
D make|fazer = make / fazer ; build / construir ; create / criar ; form / formar ; draw / desenhar ; paint / pintar ; weave / tecer ; cook / cozinhar
D change thing|alterar = break / quebrar ; cut / cortar ; open / abrir ; close / fechar ; burn / queimar ; mix / misturar ; clean / limpar ; repair / consertar
D handle|manejo = take / pegar, tomar ; give / dar ; put / colocar, pôr ; hold / segurar ; keep / guardar, manter ; use / usar ; lose / perder ; save / salvar

# exchange and having|troca e posse
D have|ter = have / ter ; own / possuir ; belong / pertencer ; receive / receber ; lack / faltar ; contain / conter ; include / incluir ; carry on / continuar
D trade|comércio = buy / comprar ; sell / vender ; pay / pagar ; offer / oferecer ; share / compartilhar, dividir ; owe / dever ; borrow / emprestar ; win / ganhar

# society|sociedade
D together|convívio = meet / encontrar-se ; help / ajudar ; protect / proteger, defender ; welcome / acolher ; agree / concordar ; join / unir ; gather / reunir ; serve / servir
D group|grupo = nation / nação ; tribe / tribo ; council / conselho ; crowd / multidão ; team / time ; congregation / igreja ; school / escola ; guild / ofício
D rule|norma = law / lei ; rule / regra ; justice / justiça ; allow / permitir ; forbid / proibir ; promise / prometer ; oath / juramento ; judge / julgar

# conflict and peace|conflito e paz
D war|guerra = fight / lutar ; war / guerra ; attack / atacar ; defend shield / escudo ; flee / escapar ; surrender / render-se ; enemy army / exército ; weapon / arma
D peace|paz = peace / paz ; forgive / perdoar ; heal / curar ; rest / descansar ; reconcile / reconciliar ; save life / salvação ; rescue / resgatar ; truce / trégua

# sacred|sagrado
D divine|divino = god / deus ; spirit / espírito ; angel / anjo ; heaven realm / paraíso ; holy / santo ; prophet / profeta ; faith / fé ; miracle / milagre
D rite|rito = pray / orar, rezar ; worship / adorar ; sacrifice / sacrifício ; bless rite / benção ; sin / pecado ; grace / graça ; prayer / oração ; temple rite / culto

# art and play|arte e jogo
D music|música = sing / cantar ; dance / dançar, dancar ; play / tocar música ; music / música ; drum / tambor ; flute / flauta ; rhythm / ritmo ; echo / eco
D image|imagem = picture / imagem, quadro ; shadow / sombra ; color art / pigmento ; shape / forma ; pattern / padrão ; symbol / símbolo, simbolo ; sign / sinal ; mask / máscara

# work and craft|trabalho e ofício
D labor|labor = work / trabalhar, trabalho ; study / estudar ; practice / praticar ; try / tentar ; plan / planejar ; finish work / concluir ; wait / esperar tempo ; prepare / preparar
D craft|ofício = farmer / fazendeiro ; smith / ferreiro ; builder / construtor ; writer / escritor ; merchant / mercador ; sailor / marinheiro ; healer / curandeiro ; scribe / escriba

# food and rest|comida e descanso
D food|comida = bread / pão, pao ; food / comida ; meat / carne ; milk / leite ; wine / vinho ; honey / mel ; egg / ovo ; rice / arroz
D intake|ingestão = eat / comer ; drink / beber ; hunger / fome ; thirst / sede ; feast / banquete ; taste flavor / sabor ; cook meal / refeição ; sleep rest / sono

# causal relation|relação causal
D cause|causa = cause / causar ; because / porque ; therefore / portanto ; so / então ; reason why / motivo ; purpose / propósito ; result / resultado ; origin / origem
D logic|lógica = if / se ; but / mas ; and / e ; or / ou ; same / mesmo ; different / diferente ; opposite / oposto ; as / como

# manner|modo
D manner|maneira = slowly / devagar ; quickly / rápido, rapidamente ; well / bem ; badly / mal ; quietly / quietamente ; together manner / juntos ; alone / só ; carefully / cuidadosamente
D intensity|intensidade = very / muito ; barely / quase ; fully / totalmente ; only / apenas ; even / até ; almost / quase todo ; truly / realmente ; strongly / fortemente

# stance|posição do falante
D affirm|afirmar = yes / sim ; no / não ; maybe / talvez ; certainly / certamente ; can / poder ; must / dever moral ; may / ser permitido ; will / querer futuro
D ask and order|pedir = who / quem ; what / o que ; where / onde ; when / quando ; why / por quê ; how / como ; please / por favor ; let / deixar

# sign and code|sinal e código
D glyph|glifo = circle / círculo, circulo ; line / linha ; point / ponto ; glyph / glifo ; ring ink / anel ; code / código ; sign mark / marca ; pattern code / cifra
D meaning chain|cadeia de sentido = translate meaning / traduzir sentido ; symbol meaning / simbolizar ; represent / representar ; express / expressar ; communicate / comunicar ; interpret / interpretar ; encode mean / cifrar ; read sign / decifrar

# memory and history|memória e história
D past|passado = past / passado ; history / história antiga ; memory / memória ; legend / lenda ; ancestor / antepassado ; tradition / tradição ; ruin / ruína ; relic / relíquia
D future|futuro = future / futuro ; prophecy / profecia ; destiny / destino ; omen / presságio ; promise ahead / porvir ; expect / esperar futuro ; plan ahead / projeto ; fate / sina

# whole and part|todo e parte
D whole|todo = whole thing / totalidade ; everything whole / universo ; circle whole / ciclo ; one whole / unidade ; world whole / cosmos ; sum / soma ; fullness / plenitude ; limit / limite
D piece|pedaço = piece / pedaço ; half part / fatia ; fragment / fragmento ; drop / gota ; grain / grão ; thread / fio ; knot / nó ; link / elo

# posture and travel|postura e viagem
D posture|postura = sit / sentar ; stand / levantar ; lie, lie down / deitar ; kneel / ajoelhar ; bow / curvar
D passage|passagem = swim / nadar ; drive / dirigir ; ride / cavalgar ; visit / visitar ; turn / virar ; change / mudar, trocar
D handling|manuseio = catch / pegar, apanhar ; hit / bater ; wash / lavar ; wipe / limpar ; fold / dobrar ; tie / amarrar

# measure of being|medida do ser
D strength|força = strong / forte ; weak / fraco ; hard / duro ; soft / macio ; heavy / pesado ; light weight / leve
D pace|ritmo = fast, quick / rápido, rapido ; slow / lento ; early / cedo ; late / tarde ; suddenly / de repente
D fullness|plenitude = full / cheio ; low / raso ; deep / fundo ; together / juntos, junto ; wealth, money / dinheiro, riqueza ; heaven / paraíso, paraiso
D age and shade|idade e tom = young / jovem ; dark / escuro ; false / falso ; win / vencer ; which / qual
`;

export interface Species { g: number; d: number; s: number; en: string[]; pt: string[] }
export interface Concept extends Species { path: string }

export interface Genus { id: number; en: string; pt: string; differences: { id: number; en: string; pt: string; species: Species[] }[] }

function build(): Genus[] {
  const out: Genus[] = [];
  let G: Genus | null = null;
  for (const raw of SOURCE.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line[0] === "#") {
      const [en, pt] = line.slice(1).trim().split("|");
      G = { id: out.length, en: en.trim(), pt: pt.trim(), differences: [] };
      out.push(G);
    } else if (line[0] === "D" && G) {
      const [head, rest] = line.slice(1).split("=");
      const [en, pt] = head.trim().split("|");
      const D = { id: G.differences.length, en: en.trim(), pt: pt.trim(), species: [] as Species[] };
      rest.split(";").forEach((sp, s) => {
        const [a, b] = sp.split("/");
        D.species.push({ g: G!.id, d: D.id, s, en: a.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean), pt: b.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean) });
      });
      G.differences.push(D);
    }
  }
  return out;
}

export const GENERA: Genus[] = build();
export const pathOf = (c: { g: number; d: number; s: number }) => `${c.g}.${c.d}.${c.s}`;

const IDX: Record<Lang, Map<string, Concept>> = { en: new Map(), pt: new Map() };
const BY_PATH = new Map<string, Concept>();
for (const g of GENERA) for (const d of g.differences) for (const sp of d.species) {
  const c: Concept = { ...sp, path: pathOf(sp) };
  BY_PATH.set(c.path, c);
  for (const w of sp.en) if (!IDX.en.has(strip(w))) IDX.en.set(strip(w), c);
  for (const w of sp.pt) if (!IDX.pt.has(strip(w))) IDX.pt.set(strip(w), c);
}

export const conceptCount = () => BY_PATH.size;
export const conceptByPath = (p: string) => BY_PATH.get(p) ?? null;

/** Finds the concept for a lemma, trying a few regular plural forms. Null when the word is not in the tree. */
export function resolve(lemma: string, lang: Lang): Concept | null {
  const w = strip(lemma.toLowerCase().trim());
  const m = IDX[lang];
  if (m.has(w)) return m.get(w)!;
  const alts = lang === "en" ? [w.replace(/ies$/, "y"), w.replace(/es$/, ""), w.replace(/s$/, "")] : [w.replace(/oes$/, "ao"), w.replace(/ns$/, "m"), w.replace(/es$/, ""), w.replace(/s$/, "")];
  for (const a of alts) if (a !== w && m.has(a)) return m.get(a)!;
  return null;
}

/** The canonical word for a concept in a language, or its English word when that language has none. */
export function wordFor(c: Concept, lang: Lang): string {
  return (lang === "pt" ? c.pt[0] : c.en[0]) || c.en[0] || c.pt[0] || c.path;
}
export const genusName = (g: number, lang: Lang) => (lang === "pt" ? GENERA[g].pt : GENERA[g].en);
export const differenceName = (g: number, d: number, lang: Lang) => (lang === "pt" ? GENERA[g].differences[d].pt : GENERA[g].differences[d].en);

/** Visual parameters for the three levels. Genus picks the family of the stroke, difference the spurs, species the length. */
export interface StrokeCode { family: number; tip: number; tendrils: number; curl: 1 | -1; spurs: number; spurSide: 1 | -1; length: number; nucleus: number }
export function strokeCode(g: number, d: number, s: number): StrokeCode {
  const family = g % 8, tip = Math.floor(g / 8) % 5;
  return { family, tip, tendrils: 2 + (family % 4), curl: family < 4 ? 1 : -1, spurs: d % 4, spurSide: d < 4 ? 1 : -1, length: 0.7 + 0.1 * (s % 4), nucleus: Math.floor(s / 4) };
}
