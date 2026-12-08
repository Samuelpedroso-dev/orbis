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
D possibility|possibilidade = can / poder ; may / poder ser ; must / dever ; should / deveria ; would / seria ; could / poderia ; will / vontade ; able / apto ; allowed / permitido ; need to / ter que ; have to / precisar ; ought / convém ; real / existente ; true / efetivo ; exist / haver ; there is / há

# person|pessoa
D pronoun|pronome = i / eu ; you / tu, você, voce ; he / ele ; she / ela ; we / nós, nos ; they / eles, elas ; it / isso, isto ; someone / alguém, alguem ; everyone / todos ; nothing / nada ; something / algo ; everything / tudo
D human|humano = person / pessoa ; man / homem ; woman / mulher ; child / criança, crianca, filho ; boy / menino ; girl / menina ; stranger / estrangeiro, desconhecido ; people / gente, povo
D role|papel = king / rei ; teacher / professor, mestre ; student / aluno ; priest / padre, sacerdote ; soldier / soldado ; poet / poeta ; traveler / viajante ; guest / convidado

D age and sex|idade e sexo = baby / bebê, bebe ; child / criança ; kid / garoto ; teenager / adolescente ; adult / adulto ; old man / velho ; young man / rapaz, jovem ; women / mulheres ; men / homens ; guy / cara ; lady / senhora ; gentleman / cavalheiro
D virtue|virtude = good / bom ; bad / mau, ruim ; kind / gentil ; cruel / cruel ; brave / corajoso ; coward / covarde ; honest / honesto ; liar / mentiroso ; wise / sábio, sabio ; fool / tolo ; proud / orgulhoso ; humble / humilde ; patient / paciente ; generous / generoso
D mood|humor = happy / feliz ; sad / triste ; angry / bravo, zangado ; afraid / assustado ; tired / cansado ; calm / calmo ; nervous / nervoso ; lonely / solitário ; surprised / surpreso ; ashamed / envergonhado ; jealous / ciumento ; excited / animado ; bored / entediado ; worried / preocupado
D character|índole = smart / inteligente ; stupid / burro ; funny / engraçado ; serious / sério, serio ; shy / tímido ; strange / estranho ; famous / famoso ; popular / popular ; busy / ocupado ; lazy / preguiçoso ; careful / cuidadoso ; clever / esperto
D relation of people|relações = meet / conhecer, encontrar ; invite / convidar ; join / juntar ; leave / deixar ; follow / seguir ; lead / liderar ; help / ajudar ; hurt / ferir ; trust / confiar ; betray / trair ; protect / proteger ; support / apoiar, apoio

# kin and bond|família e laço
D family|família = mother / mãe, mae ; father / pai ; brother / irmão, irmao ; sister / irmã, irma ; son / filho ; daughter / filha ; family / família, familia ; home / lar
D bond|laço = friend / amigo, amiga ; enemy / inimigo ; neighbor / vizinho ; lover / amante ; love / amar, amor ; marry / casar ; companion / companheiro ; orphan / órfão
D close ones|próximos = mom / mamãe ; dad / papai ; wife / esposa ; husband / marido ; parent / pais ; baby / filhinho ; grandmother / avó ; grandfather / avô ; uncle / tio ; aunt / tia ; cousin / primo ; girlfriend / namorada ; boyfriend / namorado ; twin / gêmeo ; guest / hóspede ; host / anfitrião

# body|corpo
D head|cabeça = head / cabeça, cabeca ; eye / olho ; ear / orelha ; mouth / boca ; face / rosto ; hair / cabelo ; tongue / língua, lingua ; tooth / dente
D limb|membro = hand / mão, mao ; foot / pé, pe ; arm / braço, braco ; leg / perna ; finger / dedo ; wing / asa ; back / costas ; skin / pele
D inner|interior = heart / coração, coracao ; blood / sangue ; bone / osso ; breath / respiração, fôlego ; voice / voz ; body / corpo ; soul / alma ; mind / mente
D head and face|cabeça = head / cabeça ; face / rosto ; eye / olho ; ear / orelha ; nose / nariz ; mouth / boca ; tooth / dente ; tongue / língua ; hair / cabelo ; neck / pescoço ; lip / lábio ; beard / barba ; skin / pele ; brain / cérebro ; voice / voz
D limbs|membros = hand / mão ; arm / braço ; finger / dedo ; leg / perna ; foot / pé ; knee / joelho ; shoulder / ombro ; back / costas ; chest / peito ; belly / barriga ; bone / osso ; muscle / músculo ; heart / coração ; blood / sangue ; body / corpo
D health|saúde = health / saúde ; sick / doente ; ill / enfermo ; medicine / remédio ; doctor / médico ; hospital / hospital ; hurt / machucar ; wound / ferida ; cure / curar ; heal / sarar ; breathe / respirar ; healthy / saudável ; tired / cansado ; weak / fraco ; strong / forte ; pregnant / grávida
D acts of the body|atos do corpo = eat / comer ; drink / beber ; sleep / dormir ; breathe / respirar ; cry / chorar ; laugh / rir ; smile / sorrir ; kiss / beijar ; dance / dançar ; run / correr ; jump / pular ; walk / andar, caminhar ; wash / lavar ; dress / vestir

# animal|animal
D beast|fera = dog / cachorro, cão, cao ; cat / gato ; horse / cavalo ; wolf / lobo ; lion / leão, leao ; bear / urso ; cow / vaca ; sheep / ovelha
D bird|ave = bird / pássaro, passaro, ave ; eagle / águia, aguia ; dove / pomba ; owl / coruja ; crow / corvo ; swan / cisne ; hawk / falcão ; sparrow / pardal
D small creature|bicho = fish / peixe ; snake / cobra, serpente ; insect / inseto ; bee / abelha ; spider / aranha ; frog / sapo ; ant / formiga ; worm / verme
D beasts|feras = dog / cachorro, cão ; cat / gato ; horse / cavalo ; cow / vaca ; pig / porco ; sheep / ovelha ; goat / cabra ; lion / leão ; wolf / lobo ; bear / urso ; fox / raposa ; deer / veado ; mouse / rato ; monkey / macaco ; elephant / elefante ; tiger / tigre
D birds and fish|aves e peixes = bird / pássaro, ave ; fish / peixe ; eagle / águia ; dove / pomba ; chicken / galinha ; duck / pato ; owl / coruja ; whale / baleia ; shark / tubarão ; snake / cobra ; frog / sapo ; insect / inseto ; bee / abelha ; ant / formiga ; spider / aranha ; butterfly / borboleta
D animal acts|ações = fly / voar ; swim / nadar ; bite / morder ; hunt / caçar ; nest / ninho ; wing / asa ; tail / cauda ; egg / ovo ; feather / pena ; herd / rebanho ; pet / animal de estimação ; wild / selvagem ; tame / manso

# plant|planta
D tree|árvore = tree / árvore, arvore ; forest / floresta ; root / raiz ; branch / galho ; leaf / folha ; seed / semente ; wood / madeira ; bark / casca
D flower and grain|flor e grão = flower / flor ; rose / rosa ; grass / grama, capim ; wheat / trigo ; fruit / fruta, fruto ; garden / jardim ; field / campo ; harvest / colheita
D trees and flowers|árvores e flores = tree / árvore ; flower / flor ; grass / grama ; leaf / folha ; root / raiz ; branch / galho ; forest / floresta ; garden / jardim ; rose / rosa ; seed / semente ; fruit / fruta ; wood / madeira ; bush / arbusto ; field / campo ; farm / fazenda ; harvest / colheita
D growing|cultivo = plant / plantar ; grow / crescer ; bloom / florescer ; water / regar ; cut / cortar ; pick / colher ; crop / safra ; farmer / fazendeiro, agricultor ; soil / solo ; fertile / fértil ; ripe / maduro ; green / verde

# earth and water|terra e água
D earth|terra = earth / terra ; stone / pedra ; mountain / montanha ; hill / colina ; sand / areia ; dust / pó ; cave / caverna ; valley / vale
D water|água = water / água, agua ; river / rio ; sea / mar ; lake / lago ; rain / chuva ; ice / gelo ; wave / onda ; spring / fonte
D fire and air|fogo e ar = fire / fogo ; air / ar ; wind / vento ; smoke / fumaça ; flame / chama ; storm / tempestade ; ash / cinza ; spark / faísca
D sea and river|mar e rio = sea / mar ; ocean / oceano ; river / rio ; lake / lago ; beach / praia ; wave / onda ; island / ilha ; port / porto ; ship / navio ; boat / barco ; bridge / ponte ; stream / riacho ; shore / costa ; flood / enchente ; water / água
D land|terra = earth / terra ; world / mundo ; land / chão ; mountain / montanha ; hill / colina ; valley / vale ; desert / deserto ; cave / caverna ; rock / rocha ; stone / pedra ; sand / areia ; mud / lama ; dust / poeira ; ground / solo ; road / estrada ; path / caminho
D materials of the earth|materiais = gold / ouro ; silver / prata ; iron / ferro ; copper / cobre ; salt / sal ; coal / carvão ; oil / petróleo ; metal / metal ; glass / vidro ; clay / argila ; diamond / diamante ; steel / aço

# sky|céu
D heaven|firmamento = sky / céu, ceu ; sun / sol ; moon / lua ; star / estrela ; cloud / nuvem ; light / luz ; darkness / escuridão, escuridao, treva ; dawn / aurora
D sky event|fenômeno = lightning / relâmpago ; thunder / trovão ; rainbow / arco-íris ; eclipse / eclipse ; comet / cometa ; shine / brilhar ; rise / nascer, subir ; set / pôr
D weather|clima = rain / chuva ; snow / neve ; wind / vento ; storm / tempestade ; cloud / nuvem ; fog / névoa ; thunder / trovão ; lightning / relâmpago ; ice / gelo ; weather / tempo ; sunny / ensolarado ; cloudy / nublado ; hot / calor ; cold / frio ; climate / clima
D heavens|astros = sun / sol ; moon / lua ; star / estrela ; sky / céu ; planet / planeta ; space / espaço ; universe / universo ; light / luz ; dark / escuridão ; shadow / sombra ; fire / fogo ; air / ar ; flame / chama ; smoke / fumaça ; spark / faísca

# place and building|lugar e construção
D settlement|povoado = city / cidade ; village / vila, aldeia ; house / casa ; room / quarto, sala ; wall / muro, parede ; tower / torre ; temple / templo ; market / mercado
D opening|abertura = door / porta ; window / janela ; gate / portão ; bridge / ponte ; road / estrada, caminho ; path / trilha ; border / fronteira ; corner / canto
D world|mundo = world / mundo ; country / país, pais ; land / chão, chao ; island / ilha ; place / lugar ; kingdom / reino ; horizon / horizonte ; edge / margem, borda
D building|construção = building / prédio ; church / igreja ; temple / templo ; castle / castelo ; tower / torre ; school / escola ; hospital / hospital ; hotel / hotel ; library / biblioteca ; museum / museu ; theater / teatro ; station / estação ; airport / aeroporto ; palace / palácio ; prison / cadeia ; market / feira
D settlement|povoado = village / aldeia ; home / lar ; world / mundo ; place / lugar ; site / local ; park / parque ; square / praça ; shop / loja ; restaurant / restaurante ; bar / bar ; farm / sítio ; camp / acampamento ; ruin / ruína ; wall / muralha
D journey|viagem = trip / viagem ; travel / viajar ; arrive / chegar ; depart / partir ; return / voltar ; enter / entrar ; exit / sair ; map / mapa ; guide / guia ; ticket / bilhete ; passport / passaporte ; luggage / bagagem ; tourist / turista ; destination / destino ; lost / perdido ; find / achar

# object and tool|objeto e ferramenta
D tool|ferramenta = tool / ferramenta ; knife / faca ; key / chave ; rope / corda ; hammer / martelo ; needle / agulha ; net / rede ; wheel / roda
D vessel|vaso = cup / copo, xícara ; bowl / tigela ; jar / jarro ; box / caixa ; bag / bolsa ; basket / cesta ; bottle / garrafa ; lamp / lâmpada, lampada
D thing made|obra = book / livro ; letter / carta ; map / mapa ; mirror / espelho ; ring / anel ; crown / coroa ; ship / navio, barco ; gift / presente
D home and furniture|casa e móveis = house / casa ; room / quarto, sala ; kitchen / cozinha ; bed / cama ; table / mesa ; chair / cadeira ; door / porta ; window / janela ; wall / parede ; floor / chão ; roof / telhado ; key / chave ; box / caixa ; lamp / lâmpada ; mirror / espelho ; bag / bolsa
D clothing|roupa = shirt / camisa ; dress / vestido ; shoe / sapato ; hat / chapéu ; coat / casaco ; pants / calça ; ring / anel ; crown / coroa ; cloth / pano ; wear / usar ; belt / cinto ; glasses / óculos ; uniform / uniforme ; gift / presente
D tools and vehicles|ferramentas e veículos = car / carro ; train / trem ; plane / avião ; bus / ônibus ; bike / bicicleta ; wheel / roda ; hammer / martelo ; knife / faca ; rope / corda ; needle / agulha ; tool / ferramenta ; cup / copo, xícara ; plate / prato ; bottle / garrafa ; pen / caneta ; clock / relógio

# matter|matéria
D metal|metal = gold / ouro ; silver / prata ; iron / ferro ; copper / cobre ; metal / metal ; steel / aço ; coin / moeda ; sword / espada
D stuff|substância = ink / tinta ; paper / papel ; glass / vidro ; salt / sal ; cloth / pano, tecido ; clay / argila ; stone dust / cinzas ; oil / óleo
D substance|substância = water / líquido ; air / gás ; fire / combustão ; stone / mineral ; wood / lenha ; paper / folha de papel ; plastic / plástico ; cotton / algodão ; leather / couro ; oil / óleo ; wax / cera ; powder / pó ; liquid / líquido ; solid / sólido ; gas / vapor ; material / material

# time|tempo
D moment|momento = time / tempo ; now / agora ; moment / instante, momento ; today / hoje ; yesterday / ontem ; tomorrow / amanhã, amanha ; soon / logo ; once / outrora
D span|duração = day / dia ; night / noite ; morning / manhã ; evening / tarde ; year / ano ; season / estação ; hour / hora ; age / era
D frequency|frequência = always / sempre ; never / nunca ; again / de novo, novamente ; often / frequentemente ; still / ainda ; already / já ; late / tarde ; early / cedo
D day and night|dia e noite = day / dia ; night / noite ; morning / manhã ; afternoon / tarde ; evening / entardecer ; noon / meio-dia ; midnight / meia-noite ; today / hoje ; tomorrow / amanhã ; yesterday / ontem ; tonight / esta noite ; dawn / alvorada ; sunset / pôr do sol
D calendar|calendário = week / semana ; month / mês, mes ; year / ano ; season / estação ; spring / primavera ; summer / verão ; autumn, fall / outono ; winter / inverno ; monday / segunda ; friday / sexta ; sunday / domingo ; weekend / fim de semana ; january / janeiro ; december / dezembro
D when|quando = now / agora ; then / então ; soon / logo ; already / já ; still / ainda ; yet / ainda não ; never / nunca ; always / sempre ; often / frequentemente ; sometimes / às vezes ; before / antes ; after / depois ; during / durante ; until / até ; since / desde ; while / enquanto
D duration|duração = moment / momento ; minute / minuto ; hour / hora ; second / segundo ; period / período ; age / era ; past / passado ; present / presente ; future / futuro ; time / tempo ; late / atrasado ; early / cedo ; ago / atrás

# space and position|espaço e posição
D region|região = up / cima, alto ; down / baixo ; inside / dentro ; outside / fora ; near / perto ; far / longe ; here / aqui ; there / ali, lá
D axis|eixo = center / centro ; edge / lado ; front / frente ; behind / atrás ; left / esquerda ; right / direita ; above / sobre ; below / sob
D direction|direção = up / cima ; down / baixo ; left / esquerda ; right / direita ; front / frente ; back / trás ; forward / adiante ; backward / para trás ; across / através ; along / ao longo ; toward / em direção ; away / longe
D where|onde = here / aqui ; there / ali, lá ; where / onde ; everywhere / em todo lugar ; nowhere / lugar nenhum ; inside / dentro ; outside / fora ; above / acima ; below / abaixo ; behind / atrás de ; between / entre ; around / ao redor ; near / perto ; far / longe ; over / sobre ; under / sob
D shape|forma = round / redondo ; square / quadrado ; line / linha ; circle / círculo ; point / ponto ; edge / borda ; corner / canto ; top / topo ; bottom / fundo ; middle / meio ; center / centro ; surface / superfície ; side / lado ; end / ponta ; shape / forma ; level / nível

# quantity|quantidade
D number|número = one / um ; two / dois ; three / três ; many / muito, muitos ; few / pouco ; all / todo ; none / nenhum ; half / metade
D measure|medida = more / mais ; less / menos ; enough / bastante ; whole / inteiro ; part / parte ; count / contar ; measure / medir ; weigh / pesar
D number|número = one / um, uma ; two / dois, duas ; three / três, tres ; four / quatro ; five / cinco ; six / seis ; seven / sete ; eight / oito ; nine / nove ; ten / dez ; hundred / cem, cento ; thousand / mil ; million / milhão, milhao ; zero / zero ; half / metade, meio ; double / dobro
D order of number|ordem = first / primeiro ; second / segundo ; third / terceiro ; last / último, ultimo ; next / próximo, proximo ; single / único, unico ; both / ambos ; pair / par ; once / uma vez ; twice / duas vezes ; many times / muitas vezes ; each / cada ; every / todo ; other / outro
D amount|quantia = all / tudo ; many / muito, muitos ; few / pouco ; some / algum, alguns ; more / mais ; less / menos ; most / maioria ; enough / bastante, suficiente ; total / total ; part / parte ; average / média ; rate / taxa ; percent / por cento ; extra / extra
D size|tamanho = big, large / grande ; small / pequeno ; huge / enorme ; tiny / minúsculo ; long / comprido, longo ; short / curto ; wide / largo ; narrow / estreito ; thick / grosso ; thin / fino ; tall / alto ; size / tamanho

# quality|qualidade
D size|tamanho = big / grande ; small / pequeno ; long / comprido ; short / curto ; wide / largo ; narrow / estreito ; deep / profundo ; high / alto
D feel|sensação = hot / quente ; cold / frio ; soft / macio ; hard / duro ; heavy / pesado ; light weight / leve ; wet / molhado ; dry / seco
D state|estado = new / novo ; old / velho, antigo ; good / bom ; bad / mau, ruim ; beautiful / belo, bonito ; true / verdadeiro ; free / livre ; empty / vazio
D colour|cor = red / vermelho ; white / branco ; black / preto ; blue / azul ; green / verde ; golden / dourado ; gray / cinza ; bright / claro
D worth|mérito = best / melhor ; better / superior ; worse / pior ; great / ótimo ; excellent / excelente ; perfect / perfeito ; terrible / terrível ; nice / agradável ; cool / legal ; amazing / incrível ; awesome / fantástico ; important / importante ; special / especial ; main / principal ; major / maior ; common / comum
D likeness|semelhança = same / mesmo ; different / diferente ; similar / semelhante ; equal / igual ; opposite / oposto ; other / demais ; own / próprio ; private / privado ; personal / pessoal ; general / geral ; natural / natural ; normal / normal ; usual / usual ; ordinary / ordinário ; unique / exclusivo ; rare / raro

# word and speech|palavra e fala
D speak|falar = speak, talk / falar ; say / dizer ; tell / contar ; ask / perguntar, pedir ; answer / responder ; call / chamar ; whisper / sussurrar ; shout / gritar
D language|língua = word / palavra ; language / língua, idioma, linguagem ; name / nome ; sentence / frase ; voice sound / som ; silence / silêncio ; song / canção, cancao ; story / história, historia
D writing|escrita = write / escrever ; read / ler ; translate / traduzir ; encode / codificar ; decode / decodificar ; letter sign / letra ; page / página ; message / mensagem
D grammar|gramática = word / vocábulo ; sentence / frase ; phrase / expressão ; language / linguagem ; letter / letra ; speech / discurso ; voice / vozes ; accent / sotaque ; translate / traduzir ; english / inglês ; portuguese / português ; spanish / espanhol ; french / francês ; mean / querer dizer ; spell / soletrar ; pronounce / pronunciar

# thought and knowledge|pensamento e saber
D mind act|ato mental = think / pensar ; know / saber, conhecer ; understand / entender, compreender ; remember / lembrar ; forget / esquecer ; learn / aprender ; teach / ensinar ; imagine / imaginar
D idea|ideia = idea / ideia ; truth / verdade ; secret / segredo ; meaning / sentido ; reason / razão, razao ; question / pergunta ; answer reply / resposta ; wisdom / sabedoria
D dream|sonho = dream / sonhar, sonho ; sleep / dormir ; hope / esperar, esperança ; wish / desejar, desejo ; believe / acreditar ; doubt / duvidar ; decide / decidir ; choose / escolher
D thinking|pensar = think / pensar ; understand / entender ; know / conhecer ; learn / aprender ; wonder / perguntar-se ; imagine / imaginar ; realize / perceber ; recognize / reconhecer ; compare / comparar ; judge / julgar ; reflect / refletir ; mind / mente ; thought / pensamento ; sense / senso ; meaning / significado ; truth / verdade
D knowledge|saber = knowledge / conhecimento ; wisdom / sabedoria ; skill / perícia ; answer / solução ; lesson / ensinamento ; secret / segredo ; clue / pista ; sure / certeza ; true / verdadeiro ; false / falso ; real / real ; fake / falso ; correct / correto ; mistake / engano ; clear / evidente ; plain / óbvio

# feeling|sentimento
D joy|alegria = joy / alegria ; laugh / rir ; smile / sorrir ; delight / prazer ; peace feeling / paz ; thanks / agradecer ; praise / louvar ; bless / abençoar
D sorrow|tristeza = sorrow / tristeza ; cry / chorar ; pain / dor ; grief / luto ; lonely / sozinho ; miss / saudade ; mourn / lamentar ; regret / arrepender
D drive|impulso = fear / medo, temer ; anger / raiva ; hate / odiar ; want, desire / querer ; need / precisar ; like / gostar ; courage / coragem ; shame / vergonha
D love and hate|amor e ódio = love / amor ; like / gostar ; hate / ódio ; desire / desejo ; care / cuidar ; miss / sentir falta ; enjoy / aproveitar ; adore / adorar ; fear / temer ; trust / confiança ; hope / esperança ; joy / alegria ; sorrow / tristeza ; anger / ira ; pity / pena ; passion / paixão
D wellbeing|bem-estar = pleasure / prazer ; comfort / conforto ; suffer / sofrer ; suffering / sofrimento ; cry / lágrima ; tear / lágrima ; surprise / surpresa ; worry / preocupação ; stress / estresse ; calm / calma ; courage / coragem ; pride / orgulho ; envy / inveja ; mood / ânimo ; lonely / solidão ; dream / sonhar

# sense|percepção
D sight|visão = see / ver ; look / olhar ; watch / observar, assistir ; show / mostrar ; hide / esconder ; find / achar, encontrar ; seek / procurar ; discover / descobrir
D other senses|sentidos = hear / ouvir ; listen / escutar ; touch / tocar ; feel / sentir ; smell / cheirar ; taste / provar ; notice / perceber ; sense / sentido físico
D sight|visão = see / ver ; look / olhar ; watch / assistir ; show / mostrar ; appear / aparecer ; hide / esconder ; notice / notar ; stare / encarar ; blind / cego ; bright / brilhante ; clear / claro ; colour / cor ; red / vermelho ; blue / azul ; green / verde ; yellow / amarelo
D colour|cor = white / branco ; black / preto ; brown / marrom ; pink / rosa ; orange / laranja ; purple / roxo ; gray / cinza ; golden / dourado
D hearing and taste|audição e gosto = hear / ouvir ; listen / escutar ; sound / som ; noise / barulho ; silence / silêncio ; loud / alto ; quiet / quieto ; taste / sabor ; sweet / doce ; bitter / amargo ; sour / azedo ; salty / salgado ; smell / cheiro ; touch / tocar
D feel and sensation|sensação = feel / sentir ; pain / dor ; cold / frio ; hot / quente ; warm / morno ; wet / molhado ; dry / seco ; soft / macio ; rough / áspero ; heavy / pesado ; sharp / afiado ; clean / limpo ; dirty / sujo ; comfortable / confortável

# motion|movimento
D travel|viagem = go / ir ; come / vir ; walk / andar, caminhar ; run / correr ; fly / voar ; travel / viajar ; arrive / chegar ; leave / partir, sair
D passage|passagem = enter / entrar ; return / voltar, retornar ; cross / cruzar, atravessar ; follow / seguir ; lead / guiar, liderar ; escape / fugir ; wander / vagar ; climb / escalar
D change of place|mudança = move / mover, mudar ; fall / cair ; carry / carregar, levar ; bring / trazer ; send / enviar, mandar ; throw / jogar, lançar ; pull / puxar ; push / empurrar
D moving|mover = go / ir ; come / vir ; move / mover ; run / correr ; walk / caminhar ; fall / cair ; rise / levantar-se ; climb / escalar ; jump / saltar ; turn / girar ; stop / cessar ; follow / perseguir ; pass / passar ; cross / atravessar ; reach / alcançar ; arrive / chegar
D flow|fluxo = flow / fluir ; float / flutuar ; sink / afundar ; drop / largar ; throw / jogar ; pull / puxar ; push / empurrar ; lift / erguer ; shake / sacudir ; roll / rolar ; spin / rodar ; slide / escorregar ; bounce / quicar ; swing / balançar ; speed / velocidade ; step / pisar

# act on things|ação sobre coisas
D make|fazer = make / fazer ; build / construir ; create / criar ; form / formar ; draw / desenhar ; paint / pintar ; weave / tecer ; cook / cozinhar
D change thing|alterar = break / quebrar ; cut / cortar ; open / abrir ; close / fechar ; burn / queimar ; mix / misturar ; clean / limpar ; repair / consertar
D handle|manejo = take / pegar, tomar ; give / dar ; put / colocar, pôr ; hold / segurar ; keep / guardar, manter ; use / usar ; lose / perder ; save / salvar
D handling|manejo = take / apanhar ; put / colocar ; hold / agarrar ; cut / talhar ; open / destrancar ; close / trancar ; break / partir ; fix / consertar ; hit / golpear ; touch / encostar ; press / apertar ; pull out / arrancar ; shut / fechar ; set / ajustar ; use / empregar ; turn on / ligar
D change of things|mudança = change / alterar ; make / produzir ; become / virar ; grow / aumentar ; increase / elevar ; decrease / diminuir ; reduce / reduzir ; improve / aprimorar ; destroy / arruinar ; clean / limpar ; fill / preencher ; mark / marcar ; check / verificar ; control / controlar ; create / gerar ; replace / substituir

# exchange and having|troca e posse
D have|ter = have / ter ; own / possuir ; belong / pertencer ; receive / receber ; lack / faltar ; contain / conter ; include / incluir ; carry on / continuar
D trade|comércio = buy / comprar ; sell / vender ; pay / pagar ; offer / oferecer ; share / compartilhar, dividir ; owe / dever ; borrow / emprestar ; win / ganhar
D give and take|dar e tomar = give / dar ; take / tomar, pegar ; bring / trazer ; send / enviar ; receive / receber ; keep / manter ; hold / segurar ; get / obter ; put / pôr ; leave / largar ; share / compartilhar ; borrow / emprestar ; lend / emprestar a ; offer / oferecer ; deliver / entregar ; carry / carregar
D owning|posse = have / ter ; own / possuir ; belong / pertencer ; mine / meu ; yours / seu ; ours / nosso ; property / propriedade ; gift / dádiva ; wealth / riqueza ; lack / faltar ; need / necessidade ; include / incluir ; contain / conter ; add / adicionar ; remove / remover ; collect / coletar

# society|sociedade
D together|convívio = meet / encontrar-se ; help / ajudar ; protect / proteger, defender ; welcome / acolher ; agree / concordar ; join / unir ; gather / reunir ; serve / servir
D group|grupo = nation / nação ; tribe / tribo ; council / conselho ; crowd / multidão ; team / time ; congregation / igreja ; school / escola ; guild / ofício
D rule|norma = law / lei ; rule / regra ; justice / justiça ; allow / permitir ; forbid / proibir ; promise / prometer ; oath / juramento ; judge / julgar

# conflict and peace|conflito e paz
D war|guerra = fight / lutar ; war / guerra ; attack / atacar ; defend shield / escudo ; flee / escapar ; surrender / render-se ; enemy army / exército ; weapon / arma
D peace|paz = peace / paz ; forgive / perdoar ; heal / curar ; rest / descansar ; reconcile / reconciliar ; save life / salvação ; rescue / resgatar ; truce / trégua
D war|guerra = war / guerra ; army / exército ; soldier / soldado ; weapon / arma ; sword / espada ; gun / pistola ; battle / batalha ; enemy / inimigo ; attack / atacar ; defend / defender ; fight / lutar ; kill / matar ; victory / vitória ; defeat / derrota ; fear / medo ; danger / perigo
D peace and harm|paz e dano = peace / paz ; safe / seguro ; security / segurança ; protect / proteger ; rescue / resgatar ; death / morte ; dead / morto ; blood / sangue ; destroy / destruir ; break / quebrar ; burn / queimar ; steal / roubar ; thief / ladrão ; risk / risco ; threat / ameaça ; escape / fugir
D quarrel|disputa = argue / brigar ; quarrel / briga ; anger / raiva ; hate / odiar ; blame / culpar ; guilty / culpado ; innocent / inocente ; punish / punir ; mistake / erro ; wrong / errado ; fault / culpa ; shame / vergonha ; cheat / enganar ; challenge / desafio

# sacred|sagrado
D divine|divino = god / deus ; spirit / espírito ; angel / anjo ; heaven realm / paraíso ; holy / santo ; prophet / profeta ; faith / fé ; miracle / milagre
D rite|rito = pray / orar, rezar ; worship / adorar ; sacrifice / sacrifício ; bless rite / benção ; sin / pecado ; grace / graça ; prayer / oração ; temple rite / culto
D divine|divino = god / deus ; lord / senhor ; heaven / céu ; hell / inferno ; angel / anjo ; devil / diabo ; spirit / espírito ; soul / alma ; holy / santo ; saint / santo ; sin / pecado ; grace / graça ; faith / fé ; prayer / oração ; pray / orar ; bless / abençoar
D worship|culto = church / igreja ; bible / bíblia ; priest / pastor ; religion / religião ; ritual / ritual ; sacrifice / sacrifício ; miracle / milagre ; sacred / sagrado ; temple / santuário ; believe / crer ; truth / verdade ; eternal / eterno ; resurrection / ressurreição ; cross / cruz ; salvation / salvação ; mercy / misericórdia
D fate|destino = fate / destino ; luck / sorte ; magic / magia ; ghost / fantasma ; dream / sonho ; prophet / profeta ; curse / maldição ; wonder / maravilha ; mystery / mistério ; secret / segredo ; sign / presságio ; legend / lenda ; myth / mito ; hero / herói

# art and play|arte e jogo
D music|música = sing / cantar ; dance / dançar, dancar ; play / tocar música ; music / música ; drum / tambor ; flute / flauta ; rhythm / ritmo ; echo / eco
D image|imagem = picture / imagem, quadro ; shadow / sombra ; color art / pigmento ; shape / forma ; pattern / padrão ; symbol / símbolo, simbolo ; sign / sinal ; mask / máscara
D arts|artes = art / arte ; music / música ; song / canção ; sing / cantar ; dance / dança ; paint / pintar ; painting / pintura ; draw / desenhar ; poem / poesia ; story / conto ; theater / palco ; film / película ; beauty / beleza ; beautiful / belo ; style / estilo ; design / projetar
D games|jogos = game / jogo ; play / brincar, jogar ; win / ganhar ; lose / perder ; sport / esporte ; football / futebol ; ball / bola ; match / partida ; race / corrida ; champion / campeão ; toy / brinquedo ; player / jogador ; fun / diversão ; joke / piada ; card / carta ; chess / xadrez
D instruments|instrumentos = piano / piano ; guitar / violão ; drum / tambor ; violin / violino ; bell / sino ; flute / flauta ; trumpet / trombeta ; harp / harpa ; band / banda ; concert / concerto ; rhythm / ritmo ; melody / melodia ; chorus / coro ; note / nota

# work and craft|trabalho e ofício
D labor|labor = work / trabalhar, trabalho ; study / estudar ; practice / praticar ; try / tentar ; plan / planejar ; finish work / concluir ; wait / esperar tempo ; prepare / preparar
D craft|ofício = farmer / fazendeiro ; smith / ferreiro ; builder / construtor ; writer / escritor ; merchant / mercador ; sailor / marinheiro ; healer / curandeiro ; scribe / escriba
D crafts|ofícios = build / construir ; make / fazer ; create / criar ; repair / consertar ; fix / arrumar ; sew / costurar ; weave / tecer ; forge / forjar ; carve / esculpir ; carpenter / carpinteiro ; farmer / lavrador ; baker / padeiro ; smith / ferreiro ; builder / pedreiro ; cook / cozinheiro ; artist / artista
D effort|esforço = try / tentar ; effort / esforço ; use / usar ; need / precisar ; prepare / preparar ; start / iniciar ; finish / concluir ; practice / praticar ; train / treinar ; improve / melhorar ; develop / desenvolver ; achieve / alcançar ; complete / completo ; ready / pronto ; ability / habilidade ; able / capaz

# food and rest|comida e descanso
D food|comida = bread / pão, pao ; food / comida ; meat / carne ; milk / leite ; wine / vinho ; honey / mel ; egg / ovo ; rice / arroz
D intake|ingestão = eat / comer ; drink / beber ; hunger / fome ; thirst / sede ; feast / banquete ; taste flavor / sabor ; cook meal / refeição ; sleep rest / sono
D food|alimento = food / comida ; bread / pão ; meat / carne ; fruit / fruta ; milk / leite ; wine / vinho ; beer / cerveja ; coffee / café ; tea / chá ; egg / ovo ; rice / arroz ; cheese / queijo ; sugar / açúcar ; soup / sopa ; apple / maçã ; honey / mel
D meal|refeição = meal / refeição ; breakfast / café da manhã ; lunch / almoço ; dinner / jantar ; cook / cozinhar ; bake / assar ; hungry / faminto ; thirsty / sedento ; feast / banquete ; recipe / receita ; taste / provar ; fresh / fresco
D rest|repouso = rest / descansar ; sleep / sono ; dream / sonho ; bed / leito ; relax / relaxar ; holiday / feriado ; vacation / férias ; wake up / despertar ; lazy / preguiça ; peace / sossego ; nap / soneca ; party / festa

# causal relation|relação causal
D cause|causa = cause / causar ; because / porque ; therefore / portanto ; so / então ; reason why / motivo ; purpose / propósito ; result / resultado ; origin / origem
D logic|lógica = if / se ; but / mas ; and / e ; or / ou ; same / mesmo ; different / diferente ; opposite / oposto ; as / como
D because|porque = because / porque ; so / então ; therefore / portanto ; if / se ; unless / a menos que ; although / embora ; but / mas ; however / porém ; and / e ; or / ou ; also / também ; instead / em vez de ; despite / apesar de ; why / por quê ; whether / se
D by means|por meio = with / com ; without / sem ; by / por ; through / através de ; for / para ; from / de ; of / de ; about / sobre ; against / contra ; like / como ; than / do que ; as / como ; per / por ; according / segundo ; via / via

# manner|modo
D manner|maneira = slowly / devagar ; quickly / rápido, rapidamente ; well / bem ; badly / mal ; quietly / quietamente ; together manner / juntos ; alone / só ; carefully / cuidadosamente
D intensity|intensidade = very / muito ; barely / quase ; fully / totalmente ; only / apenas ; even / até ; almost / quase todo ; truly / realmente ; strongly / fortemente
D how|como = how / como ; well / bem ; badly / mal ; quickly / rapidamente ; slowly / lentamente ; carefully / cuidadosamente ; easily / facilmente ; hard / difícil ; easy / fácil ; simple / simples ; difficult / complicado ; together / em conjunto ; alone / sozinho ; only / apenas ; just / somente
D degree|grau = very / muito ; too / demais ; quite / bastante ; almost / quase ; really / realmente ; actually / na verdade ; even / até ; rather / antes ; such / tal ; so much / tanto ; exactly / exatamente ; perhaps / talvez ; maybe / quem sabe ; probably / provavelmente ; certainly / certamente ; truly / de fato

# stance|posição do falante
D affirm|afirmar = yes / sim ; no / não ; maybe / talvez ; certainly / certamente ; can / poder ; must / dever moral ; may / ser permitido ; will / querer futuro
D ask and order|pedir = who / quem ; what / o que ; where / onde ; when / quando ; why / por quê ; how / como ; please / por favor ; let / deixar
D opinion|opinião = think / achar ; believe / acreditar ; know / saber ; guess / supor ; doubt / duvidar ; hope / esperar ; wish / desejar ; want / querer ; prefer / preferir ; expect / esperar por ; suppose / imaginar ; consider / considerar ; decide / decidir ; choose / escolher ; choice / escolha ; opinion / opinião
D yes and no|sim e não = yes / sim ; no / não ; not / não ; okay / certo ; please / por favor ; sorry / desculpa ; hello / olá ; goodbye / adeus ; thanks / obrigado ; welcome / bem-vindo ; maybe / talvez ; sure / claro ; of course / com certeza ; possible / possível ; impossible / impossível ; necessary / necessário

# sign and code|sinal e código
D glyph|glifo = circle / círculo, circulo ; line / linha ; point / ponto ; glyph / glifo ; ring ink / anel ; code / código ; sign mark / marca ; pattern code / cifra
D meaning chain|cadeia de sentido = translate meaning / traduzir sentido ; symbol meaning / simbolizar ; represent / representar ; express / expressar ; communicate / comunicar ; interpret / interpretar ; encode mean / cifrar ; read sign / decifrar
D marks|marcas = brand / marca registrada ; logo / logotipo ; icon / ícone ; number / numeral ; color / tonalidade ; code / cifra ; secret code / segredo cifrado ; password / senha ; link / hiperlink ; file / arquivo ; button / botão ; screen / tela ; line / traço ; figure / figura ; picture / retrato ; image / imagem

# memory and history|memória e história
D past|passado = past / passado ; history / história antiga ; memory / memória ; legend / lenda ; ancestor / antepassado ; tradition / tradição ; ruin / ruína ; relic / relíquia
D future|futuro = future / futuro ; prophecy / profecia ; destiny / destino ; omen / presságio ; promise ahead / porvir ; expect / esperar futuro ; plan ahead / projeto ; fate / sina
D remembering|lembrar = remember / lembrar ; forget / esquecer ; memory / memória ; remind / recordar ; past / antigo ; ancient / antiquado ; tradition / tradição ; history / histórico ; record / registro ; archive / arquivo ; museum / acervo ; old / velho ; new / novo ; modern / moderno ; recent / recente ; former / antigo
D events|eventos = event / evento ; happen / ocorrer ; occur / suceder ; change / mudança ; birth / nascimento ; marriage / casamento ; funeral / funeral ; meeting / reunião ; celebration / celebração ; accident / acidente ; discovery / descoberta ; revolution / revolução ; century / século ; empire / império ; era / época ; origin / origem

# whole and part|todo e parte
D whole|todo = whole thing / totalidade ; everything whole / universo ; circle whole / ciclo ; one whole / unidade ; world whole / cosmos ; sum / soma ; fullness / plenitude ; limit / limite
D piece|pedaço = piece / pedaço ; half part / fatia ; fragment / fragmento ; drop / gota ; grain / grão ; thread / fio ; knot / nó ; link / elo
D parts|partes = part / pedaço ; piece / peça ; half / meia ; whole / inteiro ; section / seção ; edge / margem ; step / passo ; chapter / capítulo ; slice / fatia ; member / integrante ; item / item ; element / elemento ; detail / detalhe ; form / formulário ; type / tipo ; kind / espécie
D making whole|compor = join / unir ; connect / conectar ; link / ligar ; combine / combinar ; mix / misturar ; separate / separar ; divide / dividir ; cut / recortar ; open / abrir ; close / fechar ; fill / encher ; empty / esvaziar ; cover / cobrir ; build up / montar ; gather / reunir ; spread / espalhar

# posture and travel|postura e viagem
D posture|postura = sit / sentar ; stand / levantar ; lie, lie down / deitar ; kneel / ajoelhar ; bow / curvar
D passage|passagem = swim / nadar ; drive / dirigir ; ride / cavalgar ; visit / visitar ; turn / virar ; change / mudar, trocar
D handling|manuseio = catch / pegar, apanhar ; hit / bater ; wash / lavar ; wipe / limpar ; fold / dobrar ; tie / amarrar

# measure of being|medida do ser
D strength|força = strong / forte ; weak / fraco ; hard / duro ; soft / macio ; heavy / pesado ; light weight / leve
D pace|ritmo = fast, quick / rápido, rapido ; slow / lento ; early / cedo ; late / tarde ; suddenly / de repente
D fullness|plenitude = full / cheio ; low / raso ; deep / fundo ; together / juntos, junto ; wealth, money / dinheiro, riqueza ; heaven / paraíso, paraiso
D age and shade|idade e tom = young / jovem ; dark / escuro ; false / falso ; win / vencer ; which / qual

# state and nation|estado e nação
D government|governo = government / governo ; state / estado ; nation / nação, nacao ; country / país, pais ; president / presidente ; minister / ministro ; leader / líder, lider ; party / partido ; election / eleição, eleicao ; vote / votar, voto ; power / poder ; policy / política, politica ; public / público, publico ; national / nacional ; international / internacional ; federal / federal
D law and court|lei e tribunal = law / lei, direito ; court / tribunal ; judge / juiz ; crime / crime ; rule / regra ; right / direito ; justice / justiça, justica ; prison / prisão, prisao ; police / polícia, policia ; case / caso ; legal / legal ; illegal / ilegal
D place of the people|território = city / cidade ; town / vila ; county / condado ; region / região, regiao ; area / área, area ; street / rua ; community / comunidade ; local / local ; north / norte ; south / sul ; east / leste ; west / oeste ; capital / capital ; border / fronteira ; district / bairro ; population / população, populacao
D organization|organização = group / grupo ; team / equipe, time ; company / empresa ; organization / organização ; member / membro ; club / clube ; department / departamento ; office / escritório, escritorio ; service / serviço, servico ; system / sistema ; program / programa ; institution / instituição ; union / união, uniao ; committee / comitê, comite
D rank|posição social = chief / chefe ; director / diretor ; owner / dono, proprietário ; citizen / cidadão, cidadao ; worker / trabalhador, operário ; customer / cliente ; partner / sócio, socio ; boss / patrão, patrao ; servant / servo ; master / senhor

# money and trade|dinheiro e comércio
D money|dinheiro = money / dinheiro ; price / preço, preco ; cost / custo, custar ; pay / pagar ; payment / pagamento ; bank / banco ; account / conta ; tax / imposto ; debt / dívida, divida ; rich / rico ; poor / pobre ; cheap / barato ; expensive / caro ; free / grátis, gratis
D business|negócio = business / negócio, negocio ; market / mercado ; sell / vender ; buy / comprar ; sale / venda ; store / loja ; shop / loja ; trade / comércio, comercio ; product / produto ; deal / acordo ; offer / oferta ; order / pedido ; profit / lucro ; sign / assinar
D work|labor = job / emprego, trabalho ; work / trabalhar ; employ / empregar ; hire / contratar ; career / carreira ; salary / salário, salario ; task / tarefa ; project / projeto ; industry / indústria, industria ; production / produção, producao ; produce / produzir ; factory / fábrica, fabrica ; manage / gerenciar ; plan / plano, planejar
D value|valor = value / valor ; worth / valer ; result / resultado ; success / sucesso ; fail / falhar ; failure / fracasso ; gain / ganhar ; lose / perder ; save / poupar ; spend / gastar ; invest / investir ; economy / economia

# education and science|educação e ciência
D school|escola = school / escola ; university / universidade ; college / faculdade ; class / aula, classe ; lesson / lição, licao ; education / educação, educacao ; training / treinamento ; course / curso ; exam / prova, exame ; degree / diploma ; study / estudar ; teach / ensinar ; learn / aprender ; student / estudante
D research|pesquisa = research / pesquisa ; science / ciência, ciencia ; experiment / experimento ; test / teste, testar ; theory / teoria ; method / método, metodo ; data / dados ; report / relatório, relatorio ; information / informação, informacao ; fact / fato ; evidence / prova, evidência ; discover / descobrir ; measure / medir ; analysis / análise, analise
D technology|tecnologia = technology / tecnologia ; computer / computador ; machine / máquina, maquina ; internet / internet ; phone / telefone, celular ; software / programa ; network / rede ; digital / digital ; electric / elétrico, eletrico ; energy / energia ; engine / motor ; code / código, codigo ; site / site ; online / online
D reasoning|raciocínio = reason / razão, razao ; logic / lógica, logica ; question / pergunta, questão ; problem / problema ; solution / solução, solucao ; answer / resposta ; cause / causa ; effect / efeito ; example / exemplo ; proof / prova ; argument / argumento ; idea / ideia
D subjects|matérias = math / matemática ; history / história ; language / língua, idioma ; philosophy / filosofia ; medicine / medicina ; art / arte ; music / música, musica ; geography / geografia ; physics / física ; nature / natureza

# communication|comunicação
D media|mídia = news / notícia, noticia ; media / mídia ; video / vídeo ; photo / foto ; picture / imagem ; film / filme ; movie / cinema ; radio / rádio ; television / televisão ; newspaper / jornal ; message / mensagem ; post / publicar ; page / página ; magazine / revista
D talk|conversa = talk / conversar ; speak / falar ; say / dizer ; tell / contar ; ask / perguntar ; answer / responder ; call / chamar, ligar ; shout / gritar ; whisper / sussurrar ; discuss / discutir ; explain / explicar ; mention / mencionar ; announce / anunciar ; declare / declarar ; thank / agradecer ; greet / cumprimentar
D writing|escrita = write / escrever ; read / ler ; letter / carta ; book / livro ; paper / papel ; note / nota ; text / texto ; story / história ; poem / poema ; title / título ; author / autor ; list / lista ; copy / copiar ; print / imprimir
D agreement|acordo = agree / concordar ; promise / prometer ; refuse / recusar ; accept / aceitar ; allow / permitir ; forbid / proibir ; invite / convidar ; request / pedir ; demand / exigir ; suggest / sugerir ; advise / aconselhar ; warn / avisar ; apologize / desculpar ; forgive / perdoar
D signal|aviso = sign / sinal ; mark / marca ; symbol / símbolo, simbolo ; name / nome ; number / número, numero ; word / palavra ; term / termo ; label / rótulo ; flag / bandeira ; call / chamada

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
