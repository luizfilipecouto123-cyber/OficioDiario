// Office composition from the Ordinary of DW:DO (NAE), filled by the engine's plan
(function (G) {
'use strict';
const E = G.DWEngine, D = E.D, OPT = E.OPT;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let LANG = 'en', ORDPT = null, NOPP = false, ORD = null, GPOK = true, GPPASS = true, NOALL = false, OCTAVE = false, EASTER = false, INV = false;
const PAR_RX = /\s*<span class="r">(?:<b>)?\((?:<\/b>)?([^<]*)<\/span>((?:(?!<span class="r">).){0,120}?)<span class="r">(?:<b>)?\)\s*(?:<\/b>)?<\/span>(<b>\.<\/b>|\.)?/g;
function alleluias(h) {
  const out = h.replace(PAR_RX, (m, label, inner, dot, off, all) => {
    const txt = inner.replace(/<[^>]+>/g, '');
    if (!/al+eluia/i.test(txt)) return m;
    const easterOnly = INV || /Eastertide|Tempo Pascal/i.test(label) || /al+eluia,\s*al+eluia/i.test(txt);
    const sep = !dot && /[A-Za-zÀ-ÿ]/.test(all[off + m.length] || '') ? ' ' : '';   // “(Alleluia.) The Word”: the space stood inside the bracket
    if (easterOnly) return EASTER ? ' ' + inner + (dot || '') + sep : (dot || '');
    return NOALL ? (dot || '') : ' ' + inner + (dot || '') + sep;
  });
  return out === h ? h : out.replace(/\.(\s*<\/b>)?\s*(?:<b>\.<\/b>|\.)(?!\.)/g, (m, b) => '.' + (b ? '</b>' : '')).replace(/\s+<\/b>(<b>\.<\/b>|\.)/g, '</b>$1'); // one full stop where the alleluia is left out
}
// the Portuguese layer: each block of the Ordinary may be replaced, and the fixed strings of this file are looked up in a dictionary
const TRMISS = new Set();
const LX = (en, pt) => LANG === 'pt' ? pt : en; // pick a literal by language
const tr = s => { if (LANG !== 'pt' || !s) return s; const d = D.pt && D.pt.ui; if (d && d[s] != null) return d[s]; TRMISS.add(s); return s; };
function ordFor(lang) {
  if (lang !== 'pt' || !D.pt || !D.pt.ord) return D.ord;
  if (ORDPT) return ORDPT;
  ORDPT = {};
  for (const k of Object.keys(D.ord)) { const P = D.pt.ord[k] || {}; ORDPT[k] = D.ord[k].map((b, i) => P[i + 1] != null ? { k: b.k, h: P[i + 1] } : b); }
  return ORDPT;
}
const GPEN = 'Glory be to the Father, and to the Son, and to the Holy Ghost: As it was in the beginning, is now, and ever shall be, world without end. Amen.';
const GPPT = 'Glória ao Pai e ao Filho e ao Espírito Santo. Como era no princípio, agora e sempre. Amém.';
const GPS = () => LANG === 'pt' ? GPPT : GPEN;
let GPTXT = '<span class="gp">' + GPEN + '</span>';
function expandGP(h) {
  return h.replace(/(<br>)?\s*<i>Glory ?\. ?<\/i>\s*(<span class="r">\((?:except during Passiontide|exceto no Tempo da Paixão)\)<\/span>)?/g, (m, br, pass) => {
    if (!GPOK || (pass && !GPPASS)) return '';
    return (br || '') + GPTXT;
  }).replace(/(<br>)?<b>• • •<\/b>$/, '');
}
function B(off, n) { return ORD[off][n - 1]; }
function blk(off, n, cls) {
  const b = B(off, n); if (!b) return '';
  if (b.k === 'h1' || b.k === 'h2') return `<h2 class="sec">${b.h}</h2>`;
  if (b.k === 'h3' || b.k === 'h4') return `<h3 class="sub">${b.h}</h3>`;
  if (b.k === 'rubric') return `<p class="rub">${b.h}</p>`;
  return `<p class="${cls || ''}">${alleluias(expandGP(b.h))}</p>`;
}
function rng(off, a, b, skip) { let o = ''; for (let i = a; i <= b; i++) if (!(skip && skip.includes(i))) o += blk(off, i); return o; }
const plain = h => h.replace(/<[^>]+>/g, '').trim();
const rub = t => `<p class="rub">${tr(t)}</p>`;
// Private devotions at Compline (asked by the user): preparation for death, abandonment to Providence, acceptance of death
const DEATHPREP = () => LANG === 'pt'
  ? `<h3 class="sub">Preparação para a morte</h3><p>Eu sei, ó meu Divino Redentor, eu sei, ó Maria Santíssima, minha Mãe, eu sei que posso vir a morrer esta noite e ser sepultado amanhã. Osculo em espírito a terra que há de ser minha sepultura, e peço que me ponhais em condições de que do seio dela seja ressuscitado para a glória eterna, quando vierdes, ó Jesus, a julgar os vivos e os mortos.</p>` +
    `<h3 class="sub">Ato de abandono à Divina Providência</h3><p>Ó meu Deus, eu não sei o que hoje me há de suceder, ignoro-o por completo; mas sei certamente que nada poderá acontecer-me que vós não tenhais previsto, regulado e ordenado de toda a eternidade, e isto me basta. Adoro os vossos desígnios impenetráveis e eternos e a eles me submeto de todo o coração. Quero tudo, aceito tudo e uno o meu sacrifício ao de Jesus Cristo, meu divino Salvador. Peço-vos, em seu nome e pelos seus merecimentos infinitos, paciência nas minhas penas e submissão perfeita e inteira a tudo o que me suceder segundo o vosso divino beneplácito. <b>Amém.</b></p>` +
    `<h3 class="sub">Ato de aceitação da morte</h3><p>Senhor, meu Deus, de todo o meu coração e de plena vontade, aceito desde já de vossa mão, com todas as suas angústias, penas e dores, o gênero de morte que vos fordes servido reservar-me.</p>`
  : `<h3 class="sub">Preparation for Death</h3><p>I know, O my divine Redeemer, I know, O most holy Mary, my Mother, that I may die this night and be buried tomorrow. In spirit I kiss the earth that shall be my grave, and I pray you so to dispose me that from its bosom I may be raised to everlasting glory, when thou shalt come, O Jesus, to judge the quick and the dead.</p>` +
    `<h3 class="sub">An Act of Abandonment to Divine Providence</h3><p>O my God, I know not what shall befall me this day; I am wholly ignorant of it; but I know for certain that nothing can happen to me which thou hast not foreseen, ordered and decreed from all eternity, and that is enough for me. I adore thine eternal and unsearchable designs, and submit myself to them with all my heart. I will all, I accept all, and I unite my sacrifice to that of Jesus Christ, my divine Saviour. I ask of thee, in his Name and by his infinite merits, patience in my sufferings and a perfect and entire submission to all that shall befall me according to thy good pleasure. <b>Amen.</b></p>` +
    `<h3 class="sub">An Act of Acceptance of Death</h3><p>O Lord my God, from this day I accept from thy hand, with all my heart and with full consent, whatever kind of death it shall please thee to send me, with all its anguish, pains and sorrows.</p>`;
// Devotions of the Hours from the wider tradition, offered after "Here private devotions may be inserted" and closed by default:
// the old Roman Prime, the Celtic and Scottish prayers, the troparia of the Byzantine Hours, the Ambrosian Lucernarium, the Mozarabic
// Attende Domine, the Portuguese custom of the souls at nightfall, and the night prayers of the Catholic and Eastern traditions.
// Translations are ours from the Latin, Greek and Gaelic, or from public-domain English versions (Hapgood 1906, Stokes 1887, Carmichael 1900).
const HD = (pt, en) => LANG === 'pt' ? pt : en;
const HDP = (src, body) => `<p class="rub">${src}</p>${body}`;
const HDEVS = {
  morning: [
    ['hd-prime', 'Prime: Dirigere (Roman)', 'Prima: Dirigere (romano)', () => HDP(HD('Do antigo ofício de Prima, que santificava o começo do trabalho.', 'From the old Office of Prime, which hallowed the beginning of the day’s work.'), HD(
      '<p>Dignai-vos, Senhor Deus, Rei do céu e da terra, dirigir e santificar, reger e governar neste dia os nossos corações e os nossos corpos, os nossos sentidos, palavras e obras, segundo a vossa lei e nas obras dos vossos mandamentos, para que aqui e por toda a eternidade, com o vosso auxílio, mereçamos ser salvos e livres, ó Salvador do mundo, que viveis e reinais pelos séculos dos séculos. <b>Amém.</b></p>',
      '<p>Vouchsafe, O Lord God, King of heaven and earth, this day to direct and sanctify, to rule and govern our hearts and bodies, our senses, words and works, in thy law and in the works of thy commandments; that here and for ever, by thy help, we may be saved and free, O Saviour of the world, who livest and reignest world without end. <b>Amen.</b></p>'))],
    ['hd-offering', 'Morning Offering', 'Oferecimento do dia', () => HDP(HD('Do Apostolado da Oração (1844).', 'From the Apostleship of Prayer (1844).'), HD(
      '<p>Ó Jesus, pelo Coração Imaculado de Maria, eu vos ofereço as orações, obras, alegrias e sofrimentos deste dia, em reparação dos nossos pecados e por todas as intenções do vosso Sagrado Coração, em união com o Santo Sacrifício da Missa oferecido em todo o mundo, e pelas intenções do Santo Padre. <b>Amém.</b></p>',
      '<p>O Jesus, through the Immaculate Heart of Mary, I offer thee my prayers, works, joys and sufferings of this day, in reparation for our sins and for all the intentions of thy Sacred Heart, in union with the Holy Sacrifice of the Mass throughout the world, and for the intentions of the Holy Father. <b>Amen.</b></p>'))],
    ['hd-patrick', 'The Breastplate of St Patrick (Irish)', 'A Couraça de São Patrício (irlandês)', () => HDP(HD('Da Lorica atribuída a São Patrício, em irlandês antigo; trecho.', 'From the Lorica ascribed to St Patrick, in Old Irish; an extract.'), HD(
      '<p>Cristo comigo, Cristo diante de mim, Cristo atrás de mim,<br>Cristo em mim, Cristo abaixo de mim, Cristo acima de mim,<br>Cristo à minha direita, Cristo à minha esquerda,<br>Cristo quando me deito, Cristo quando me sento, Cristo quando me levanto,<br>Cristo no coração de todo aquele que pensa em mim,<br>Cristo na boca de todo aquele que fala de mim,<br>Cristo em todo olho que me vê,<br>Cristo em todo ouvido que me escuta.</p><p>Levanto-me hoje por uma força poderosa, a invocação da Trindade, pela fé na Tríade, pela confissão da Unidade do Criador da criação.</p>',
      '<p>Christ with me, Christ before me, Christ behind me,<br>Christ in me, Christ beneath me, Christ above me,<br>Christ on my right, Christ on my left,<br>Christ when I lie down, Christ when I sit down, Christ when I arise,<br>Christ in the heart of every man who thinks of me,<br>Christ in the mouth of every one who speaks of me,<br>Christ in every eye that sees me,<br>Christ in every ear that hears me.</p><p>I arise today through a mighty strength, the invocation of the Trinity, through belief in the Threeness, through confession of the Oneness of the Creator of creation.</p>'))],
    ['hd-arisen', 'Having arisen from sleep (Byzantine)', 'Levantando-nos do sono (bizantino)', () => HDP(HD('Tropários das orações da manhã do rito bizantino.', 'Troparia of the morning prayers of the Byzantine Rite.'), HD(
      '<p>Levantando-nos do sono, prostramo-nos diante de vós, ó Bom, e cantamos-vos o hino dos anjos, ó Poderoso: Santo, santo, santo sois vós, ó Deus; pela Mãe de Deus, tende piedade de nós.</p><p>Do leito e do sono me levantastes, Senhor: iluminai o meu espírito e o meu coração, e abri os meus lábios para que vos louve, ó santa Trindade: Santo, santo, santo sois vós, ó Deus; pela Mãe de Deus, tende piedade de nós.</p>',
      '<p>Having arisen from sleep, we fall down before thee, O Good One, and sing to thee the hymn of the angels, O Mighty One: Holy, holy, holy art thou, O God; through the Theotokos have mercy on us.</p><p>From bed and sleep thou hast raised me, O Lord: enlighten my mind and my heart, and open my lips that I may praise thee, O Holy Trinity: Holy, holy, holy art thou, O God; through the Theotokos have mercy on us.</p>'))]
  ],
  terce: [['hd-terce', 'Troparion of the Third Hour (Byzantine)', 'Tropário da Hora Terça (bizantino)', () => HDP(HD('Das Horas do rito bizantino: à terceira hora desceu o Espírito Santo (At 2,15).', 'From the Hours of the Byzantine Rite: at the third hour the Holy Spirit came down (Acts 2:15).'), HD(
    '<p>Senhor, que à hora terceira enviastes o vosso Santíssimo Espírito sobre os vossos Apóstolos, não o tireis de nós, ó Bom, mas renovai-o em nós que vos suplicamos.</p><p>V. Criai em mim, ó Deus, um coração puro, e renovai em meu peito um espírito reto.<br>R. Não me repilais da vossa presença, nem retireis de mim o vosso Santo Espírito.</p>',
    '<p>O Lord, who at the third hour didst send down thy most Holy Spirit upon thine Apostles, take him not from us, O Good One, but renew him in us who pray unto thee.</p><p>V. Create in me a clean heart, O God, and renew a right spirit within me.<br>R. Cast me not away from thy presence, and take not thy Holy Spirit from me.</p>'))]],
  sext: [['hd-sext', 'Troparion of the Sixth Hour (Byzantine)', 'Tropário da Hora Sexta (bizantino)', () => HDP(HD('Das Horas do rito bizantino: à sexta hora o Senhor foi crucificado.', 'From the Hours of the Byzantine Rite: at the sixth hour the Lord was crucified.'), HD(
    '<p>Vós que no sexto dia e na hora sexta pregastes na cruz o pecado que Adão ousou cometer no Paraíso, rasgai também o título das nossas culpas, ó Cristo Deus, e salvai-nos.</p>',
    '<p>O thou who on the sixth day and at the sixth hour didst nail to the cross the sin which Adam presumptuously committed in Paradise, tear asunder also the handwriting of our transgressions, O Christ God, and save us.</p>'))]],
  none: [
    ['hd-none', 'Troparion of the Ninth Hour (Byzantine)', 'Tropário da Hora Nona (bizantino)', () => HDP(HD('Das Horas do rito bizantino: à hora nona o Senhor entregou o espírito.', 'From the Hours of the Byzantine Rite: at the ninth hour the Lord gave up the ghost.'), HD(
      '<p>Vós que à hora nona provastes a morte na carne por nós, mortificai o nosso pensar carnal, ó Cristo Deus, e salvai-nos.</p>',
      '<p>O thou who at the ninth hour didst taste death in the flesh for our sake, mortify our carnal mind, O Christ God, and save us.</p>'))],
    ['hd-trisagion', 'The Trisagion (Byzantine and Gallican)', 'O Triságio (bizantino e galicano)', () => HDP(HD('Cantado no Oriente em toda Liturgia; a antiga liturgia galicana o cantava em grego e latim, e o rito romano o guarda nos Impropérios da Sexta-feira Santa. Três vezes:', 'Sung in the East at every Liturgy; the old Gallican liturgy sang it in Greek and Latin, and the Roman Rite keeps it in the Reproaches of Good Friday. Three times:'),
      `<p><i>Hágios ho Theós, hágios ischyrós, hágios athánatos, eléison hemás.</i></p><p><i>Sanctus Deus, sanctus fortis, sanctus immortalis, miserere nobis.</i></p><p>${HD('Santo Deus, Santo Forte, Santo Imortal, tende piedade de nós.', 'Holy God, Holy Mighty, Holy Immortal, have mercy upon us.')}</p>`)]
  ],
  evening: [
    ['hd-lucernarium', 'The Lucernarium (Ambrosian)', 'O Lucernário (ambrosiano)', () => HDP(HD('Em Milão, as Vésperas começam ao acender das lâmpadas com o Lucernário, saudação a Cristo, luz que não se apaga.', 'At Milan, Vespers begins at the lighting of the lamps with the Lucernarium, a greeting to Christ, the light that never sets.'), HD(
      '<p>Vós acendeis a minha lâmpada, Senhor; meu Deus, iluminai as minhas trevas. (Sl 17,29)</p><p>A vossa palavra é lâmpada para os meus passos, Senhor, e luz para os meus caminhos. (Sl 118,105)</p>',
      '<p>Thou also shalt light my candle, O Lord; my God, enlighten my darkness. (Ps 18:28)</p><p>Thy word is a lantern unto my feet, O Lord, and a light unto my paths. (Ps 119:105)</p>'))],
    ['hd-attende', 'Attende Domine (Mozarabic)', 'Attende Domine (moçárabe)', () => HDP(HD('Prece do rito moçárabe, cantada sobretudo na Quaresma.', 'A prayer of the Mozarabic Rite, sung above all in Lent.'),
      `<p><i>Attende, Domine, et miserere, quia peccavimus tibi.</i></p><p>${HD('Olhai, Senhor, e tende piedade, porque pecamos contra vós.', 'Hearken, O Lord, and have mercy, for we have sinned against thee.')}</p><p>${HD('A vós, Rei supremo, Redentor de todos, levantamos em pranto os nossos olhos: ouvi, ó Cristo, as preces dos que vos suplicam.', 'To thee, highest King, Redeemer of all, we lift up our eyes in weeping: hear, O Christ, the prayers of thy suppliants.')}</p><p>${HD('Olhai, Senhor, e tende piedade, porque pecamos contra vós.', 'Hearken, O Lord, and have mercy, for we have sinned against thee.')}</p>`)],
    ['hd-souls', 'For the souls at nightfall (Portuguese custom)', 'Pelas almas ao anoitecer (costume português)', () => HDP(HD('Nas terras portuguesas e no Brasil, ao anoitecer tocava o sino das almas, e rezava-se pelos fiéis defuntos o salmo De profundis, como no Ofício dos Defuntos.', 'In the Portuguese lands and in Brazil the bell of the souls was rung at nightfall, and the De profundis was said for the faithful departed, as in the Office of the Dead.'),
      rng('dead', 84, 85) + PSI('dead', 86) + blk('dead', 100) + HD('<p>V. Descansem em paz.<br>R. <b>Amém.</b></p>', '<p>V. May they rest in peace.<br>R. <b>Amen.</b></p>'))]
  ],
  compline: [
    ['hd-contrition', 'Examination of conscience and Act of Contrition', 'Exame de consciência e ato de contrição', () => HDP(HD('Recorda-se brevemente o dia: o que se fez de bem, para agradecer; o que se fez de mal, para pedir perdão.', 'The day is briefly recalled: the good done, to give thanks; the evil done, to ask pardon.'), HD(
      '<p>Meu Deus, porque sois infinitamente bom e digno de ser amado sobre todas as coisas, pesa-me de todo o coração de vos ter ofendido, e proponho firmemente, com o auxílio da vossa graça, emendar-me e nunca mais pecar. <b>Amém.</b></p>',
      '<p>O my God, because thou art infinitely good and worthy to be loved above all things, I am heartily sorry for having offended thee, and I firmly resolve, with the help of thy grace, to amend my life and to sin no more. <b>Amen.</b></p>'))],
    ['hd-angel', 'To the Guardian Angel', 'Ao Anjo da Guarda', () => HD(
      '<p>Santo Anjo do Senhor, meu zeloso guardador, se a ti me confiou a piedade divina, sempre me rege, me guarda, me governa e me ilumina. <b>Amém.</b></p>',
      '<p>Angel of God, my guardian dear, to whom God’s love commits me here, ever this night be at my side, to light and guard, to rule and guide. <b>Amen.</b></p>')],
    ['hd-jmj', 'Jesus, Mary and Joseph', 'Jesus, Maria e José', () => HD(
      '<p>Jesus, Maria e José, eu vos dou o coração e a alma minha.<br>Jesus, Maria e José, assisti-me na última agonia.<br>Jesus, Maria e José, expire em paz convosco a alma minha.</p>',
      '<p>Jesus, Mary and Joseph, I give you my heart and my soul.<br>Jesus, Mary and Joseph, assist me in my last agony.<br>Jesus, Mary and Joseph, may I breathe forth my soul in peace with you.</p>')],
    ['hd-damascene', 'Before sleep: St John Damascene (Byzantine)', 'Antes de dormir: São João Damasceno (bizantino)', () => HDP(HD('Das orações antes do sono do rito bizantino; diz-se voltado para o leito.', 'From the prayers before sleep of the Byzantine Rite; said turned towards the bed.'), HD(
      '<p>Ó Senhor, amigo dos homens, será este leito o meu túmulo, ou iluminareis ainda a minha alma miserável com mais um dia? Eis que o túmulo está diante de mim, eis que a morte me espera. Temo o vosso juízo, Senhor, e os tormentos sem fim, e contudo não deixo de praticar o mal. Meu Senhor e meu Deus, ofendo-vos sem cessar, a vós, à vossa puríssima Mãe, a todas as potestades celestes e ao meu santo anjo da guarda. Sei, Senhor, que não sou digno do vosso amor pelos homens, mas digno de toda condenação e tormento. Mas, Senhor, quer eu queira quer não, salvai-me. Pois salvar o justo não é grande coisa, e ter piedade do puro não é maravilha, porque são dignos da vossa misericórdia; mas em mim, pecador, mostrai a maravilha da vossa misericórdia, e revelai nisto o vosso amor pelos homens, para que a minha maldade não vença a vossa inefável bondade e misericórdia; e disponde de mim como quiserdes.</p><p class="rub">Ao deitar-se:</p><p>Iluminai os meus olhos, ó Cristo Deus, para que eu não adormeça na morte, e o meu inimigo não diga: Prevaleci contra ele.</p>',
      '<p>O Master, lover of mankind, is this bed to be my grave, or wilt thou yet enlighten my wretched soul with another day? Behold, the grave lies before me; behold, death awaits me. I fear thy judgment, O Lord, and the endless torments, and yet I cease not to do evil. My Lord and my God, I anger thee without ceasing, and thy most pure Mother, and all the powers of heaven, and my holy guardian angel. I know, O Lord, that I am unworthy of thy love for mankind, and worthy of every condemnation and torment. But, O Lord, whether I will or no, save me. For to save a righteous man is no great thing, and to have mercy on the pure is no marvel, for they are worthy of thy mercy; but on me, a sinner, show the marvel of thy mercy, and reveal in this thy love for mankind, that my wickedness may not overcome thine ineffable goodness and mercy; and order my life as thou wilt.</p><p class="rub">On lying down:</p><p>Lighten mine eyes, O Christ God, lest I sleep in death, and lest mine enemy say: I have prevailed against him.</p>'))],
    ['hd-nerses', 'St Nerses the Gracious (Armenian)', 'São Nerses, o Gracioso (armênio)', () => HDP(HD('A décima quinta das vinte e quatro preces de “Com fé confesso”, de São Nerses Shnorhali (séc. XII), uma para cada hora do dia e da noite; no português da edição poliglota de Veneza (1882). Todas estão nas Orações do Oriente cristão.', 'The fifteenth of the twenty-four prayers of “I confess with faith” of St Nerses Shnorhali (12th century), one for each hour of the day and night; in the English of the Venice polyglot (1882). All of them are in the Prayers of the Christian East.'), HD(
      '<p>Jesus Cristo, vós que sois o conservador de todos, dignai-vos proteger-me sempre, de dia e de noite, em casa e fora dela, dormindo ou acordado que eu esteja, para que jamais me aparte de vós. <b>E tende compaixão, Senhor, de vossas criaturas e de mim, grande pecador.</b></p>',
      '<p>O Christ, who art the keeper of all, let thy right hand guard and shelter me day and night; when I sit in the house, and when I walk by the way; when I lie down, and when I rise up; that I may never fall. <b>Have mercy on thy creatures, and on me a grievous sinner.</b></p>'))],
    ['hd-gadelica', 'Bed Blessing (Scottish Gaelic)', 'Bênção do leito (gaélico escocês)', () => HDP(HD('Das orações recolhidas por Alexander Carmichael nas Highlands e Ilhas da Escócia (Carmina Gadelica, vol. I, 1900).', 'From the prayers gathered by Alexander Carmichael in the Highlands and Islands of Scotland (Carmina Gadelica, vol. I, 1900).'), HD(
      '<p>Deito-me esta noite, como convém,<br>na companhia de Cristo, Filho da Virgem dos cabelos anelados,<br>na companhia do Pai gracioso da glória,<br>na companhia do Espírito de poderoso auxílio.</p><p>Deito-me esta noite com Deus,<br>e Deus esta noite se deitará comigo;<br>não me deitarei esta noite com o pecado,<br>nem o pecado nem a sombra do pecado se deitarão comigo.</p><p>Deito-me esta noite com o Espírito Santo,<br>e o Espírito Santo esta noite se deitará comigo;<br>deitar-me-ei esta noite com os Três do meu amor,<br>e os Três do meu amor se deitarão comigo.</p>',
      '<p>I am lying down to-night as beseems<br>in the fellowship of Christ, son of the Virgin of ringlets,<br>in the fellowship of the gracious Father of glory,<br>in the fellowship of the Spirit of powerful aid.</p><p>I am lying down to-night with God,<br>and God to-night will lie down with me;<br>I will not lie down to-night with sin, nor shall<br>sin nor sin’s shadow lie down with me.</p><p>I am lying down to-night with the Holy Spirit,<br>and the Holy Spirit this night will lie down with me;<br>I will lie down this night with the Three of my love,<br>and the Three of my love will lie down with me.</p>'))]
  ]
};
// discreet links from one prayer to another, not part of the text (.xskip: left out of the export)
const ELOS = L => `<p class="elos xskip">${L.map(([h, en, pt]) => `<a data-volta href="${h}">${LX(en, pt)}</a>`).join('')}</p>`;
// the number of the Directory at the end of a rubric (or under the title of the Te Deum) that comes from it: opens the Directory at that paragraph and comes back to the
// line. Not part of the text (.xskip: left out of the PDF, the copied text and the Contents). Only where the paragraph says what the rubric says
const dirN = n => `<a class="dirn xskip" data-volta href="#/text/directory/${n}" aria-label="${LX('Directory, number', 'Diretório, número')} ${n}: ${LX('open the rule', 'abrir a norma')}"> ${LX('Directory, no.', 'Diretório, n.')} ${n}</a>`;
const comDir = (h, n, p) => p && p.form ? h : h.replace('</p>', dirN(n) + '</p>');   // at the end of the first paragraph of h; not in the shorter forms of an Hour, of which the Directory does not speak
// after the Act of Contrition at Compline: the night prayers and the Confession of the Method. Nothing of the examination is kept
const ELO = { 'hd-contrition': () => ELOS([['#/dev/metodo/2', 'More prayers for the night', 'Outras orações da noite'], ['#/dev/metodo/4', 'To prepare for Confession', 'Preparar-se para a Confissão']]) };
const HDEV = hour => (HDEVS[hour] || []).map(([k, en, pt, f]) => IO(k, 0, LX(en, pt), `<h3 class="sub">${LX(en, pt)}</h3>${f()}${ELO[k] ? ELO[k]() : ''}`)).join('');
// one devotion of the Hours by its key, for the Devocionário's page of them (devotions.json 'horas': ['HDEV', key])
const HDEV1 = k => {
  if (k === 'compline-death') return DEATHPREP();
  for (const h in HDEVS) for (const [kk, en, pt, f] of HDEVS[h]) if (kk === k) return `<h3 class="sub">${LX(en, pt)}</h3>${f()}`;
  return '';
};
// "The Hours of the Day" (devotion 'week', part 7) by the Hour: the prayers under its heading there, without the links to other pages.
// '' while the devotions have not come in: the place in the fold stays empty and ligacoes.js fills it
const HDIA = { morning: [1, 'Mattins', 'Matinas'], terce: [2, 'Terce', 'Terça'], sext: [3, 'Sext', 'Sexta'], none: [4, 'None', 'Noa'], evening: [5, 'Evensong', 'Vésperas'], compline: [6, 'Compline', 'Completas'] };
const HDIAN = hour => LX('The Hours of the Day: ', 'As horas do dia: ') + LX(HDIA[hour][1], HDIA[hour][2]);
function horasDia(hour) {
  const P = DVX('week'), b = HDIA[hour] && P && P[7] ? P[7].b : null; if (!b) return '';
  let n = -1; const L = b.filter(x => { if (x[0] === '##') { n++; return false; } return n === HDIA[hour][0] && x[0] !== 'LINK'; });
  return L.length ? `<h3 class="sub">${HDIAN(hour)}</h3>` + L.map(x => `<p${x[0] === '!' ? ' class="rub"' : ''}>${dtx(x)}</p>`).join('') : '';
}
// what is read from other files, ahead of the prayers written here: the Meditation of the day (Mattins, Compline) and the Hours of the Day
const HLIGA = hour => (hour === 'morning' || hour === 'compline' ? IO('hd-med-' + hour, 0, LX('Meditation of the day', 'Meditação do dia'), '<div data-liga="med"></div>') : '') +
  IO('hd-hora-' + hour, 0, HDIAN(hour), `<div data-liga="hora" data-h="${hour}">${horasDia(hour)}</div>`);
// The private devotions of an Hour, after the rubric that allows them: a fold to open, where each prayer has its switch.
// Closed, the fold shows only the prayers chosen, as part of the text (index.html: .pdv).
const PDV = (hour, pre) => `<div class="pdv">` + IO('pdv-' + hour, 0, LX('Private devotions', 'Devoções privadas'),
  `<p class="rub">${LX('Turn on the prayers you wish to say; when this is closed, only those you chose remain in the text of the Hour.', 'Ative as orações que deseja rezar; fechado, ficam no texto da Hora apenas as escolhidas.')}</p>`, false, true) + HLIGA(hour) + (pre || '') + HDEV(hour) + `</div>`;
const PRIV = () => `<p class="rub priv">${tr('Here private devotions may be inserted.')}</p>`;
const H = (t, id) => `<h3 class="sub"${id ? ` id="${id}"` : ''}>${tr(t)}</h3>`;
const SEC = (t, id) => `<h2 class="sec" id="${id}">${tr(t)}</h2>`;
function boldAmen(t) { return esc(t).replace(/\bAmen\.?$/, '<b>Amen.</b>').replace(/^([A-Z]{2,}[A-Z’']*)/, '<span class="cap">$1</span>'); }
function antHTML(a) { return a ? `<p class="ant"><span class="r">Ant.</span> ${esc(a).replace(/\*/g, '<span class="r">*</span>')}</p>` : ''; }
// Choices in the text (Directory: "may", "or", "one of the following"): every option is composed,
// and the reader picks one above it (vg) or includes/omits a part (iog). data-np: not remembered.
const VG = (k, def, opts, np) => `<div class="vg" data-k="${k}" data-def="${def}"${np ? ' data-np="1"' : ''}>${opts.filter(Boolean).map(([v, l, h]) => `<div class="vo" data-v="${v}" data-l="${esc(LANG === 'pt' && l === 'English' ? 'Português' : tr(l))}">${h}</div>`).join('')}</div>`;
const IO = (k, def, label, html, np, fold) => `<div class="iog${fold ? ' fold1' : ''}" data-k="${k}" data-def="${def ? 1 : 0}" data-l="${esc(tr(label))}"${np ? ' data-np="1"' : ''}>${html}</div>`;
const LA = n => { const b = D.ord.latin[n - 1]; return b ? `<p class="latin">${b.h}</p>` : ''; };
// the Latin is set like the English beside it: bold where the English is bold (said by all), red asterisks, the Gloria Patri in full
const GLORIA_LA = () => (D.ord.latin[6] ? D.ord.latin[6].h : '');
const LAT = (key, en, ...nums) => {
  let la = nums.map(LA).join('');
  let glo = false;
  la = la.replace(/(?:<br>\s*)?(?:<i>)?Gl[óo]ria\.?(?:<\/i>)?\s*(<\/p>)/g, (m, c) => { glo = true; return c; }).replace(/<i>Amen\.<\/i>/g, '<b>Amen.</b>');
  const tx = en.replace(/<[^>]+>/g, '').replace(/\s+/g, ''), bt = (en.match(/<b>[\s\S]*?<\/b>/g) || []).join('').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
  if (tx.length && bt.length > tx.length * 0.5) la = la.replace(/(<p[^>]*>)([\s\S]*?)(<\/p>)/g, (m, a, body, c) => a + body.split('<br>').map(x => x.trim() ? `<b>${x}</b>` : x).join('<br>') + c);
  la = la.replace(/\s\*\s/g, ' <span class="r">*</span> ');
  if (glo) la += `<p class="latin">${GLORIA_LA().replace(/^GLÓRIA/, 'Glória').replace(/<i>(Amen\.)<\/i>/, '$1')}</p>`;
  return VG('la-' + key, 'en', [['en', 'English', en], ['la', 'Latina', la]]);
};
// Prayers before and after Divine Service (traditional private devotions of the Roman Breviary; not printed in Divine Worship: Daily Office)
const PH = t => `<h3 class="sub">${t}</h3>`;
const PATER_EN = `<p>OUR Father, who art in heaven, hallowed be thy Name, thy kingdom come, thy will be done, on earth as it is in heaven. Give us this day our daily bread. And forgive us our trespasses, as we forgive those who trespass against us. And lead us not into temptation, but deliver us from evil. Amen.</p>`;
const AVE_EN = `<p>HAIL Mary, full of grace, the Lord is with thee. Blessed art thou among women, and blessed is the fruit of thy womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.</p>`;
const CREDO_EN = `<p>I BELIEVE in God the Father Almighty, Maker of heaven and earth; and in Jesus Christ, his only Son our Lord; Who was conceived by the Holy Ghost; Born of the Virgin Mary; Suffered under Pontius Pilate; Was crucified, dead, and buried; He descended into hell; The third day he rose again from the dead; He ascended into heaven, And sitteth on the right hand of God the Father Almighty; From thence he shall come to judge the quick and the dead. I believe in the Holy Ghost; The holy Catholic Church; The Communion of Saints; The Forgiveness of sins; The Resurrection of the body; <span class="r">✠</span> And the life everlasting. Amen.</p>`;
const PRE_EN = PH('Pater noster') + PATER_EN + PH('Ave Maria') + AVE_EN + PH('Credo') + CREDO_EN + PH('Aperi, Domine') +
  `<p>OPEN thou my mouth, O Lord, to bless thy holy Name; cleanse my heart from all vain, froward and wandering thoughts; enlighten my understanding, enkindle my affection, that I may say this Office <span class="r">(</span>these Offices<span class="r">)</span> worthily, attentively and devoutly, and may be counted worthy to be heard in the presence of thy divine majesty. Through Christ our Lord. Amen.</p>` +
  `<p>O LORD, in union with that divine intention wherewith thou thyself on earth didst render praises unto God, I offer these Hours unto thee.</p>`;
const PRE_LA = PH('Pater noster') + '__LA3__' + PH('Ave María') + '__LA5__' + PH('Credo') + '__LA9__' + PH('Aperi, Dómine') +
  `<p class="latin">APERI, Dómine, os meum ad benedicéndum nomen sanctum tuum: munda quoque cor meum ab ómnibus vanis, pervérsis et aliénis cogitatiónibus; intelléctum illúmina, afféctum inflámma, ut digne, atténte ac devóte hoc Offícium recitáre váleam, et exaudíri mérear ante conspéctum divínæ Maiestátis tuæ. Per Christum Dóminum nostrum. Amen.</p><p class="latin">DÓMINE, in unióne illíus divínæ intentiónis, qua ipse in terris laudes Deo persolvísti, has tibi Horas persólvo.</p>`;
const POST_EN = PH('Sacrosanctæ et Individuæ Trinitati') +
  `<p>TO the Most Holy and Undivided Trinity, to the Manhood of our crucified Lord, Jesus Christ, to the fruitful virginity of the most blessed and glorious ever-Virgin Mary, and to the whole company of the Saints, be everlasting praise, honour, might and glory from all things created, and unto us the remission of all our sins, for ever and ever. Amen.</p><p><span class="r">V. </span>Blessed is the womb of the Virgin Mary, which bare the Son of the eternal Father.<br><span class="r">R. </span><b>And blessed the breast that fed the Lord Christ.</b></p>` +
  PH('Pater noster') + PATER_EN + PH('Ave Maria') + AVE_EN + PH('O Clementissime Iesu') +
  `<p>O MOST gracious Jesu, I give thanks unto thee with my whole heart. Be merciful to me, a most wretched sinner. I offer this act of worship to thy divine Heart, that thou wouldest correct whatsoever is amiss, and supply whatever is lacking, to the praise and glory of thy most holy Name, and to that of thy most blessed Mother; for the salvation of my soul and for that of all thy Church. Amen.</p>`;
const POST_LA = PH('Sacrosánctæ et indivíduæ Trinitáti') +
  `<p class="latin">SACROSÁNCTÆ et indivíduæ Trinitáti, crucifíxi Dómini nostri Iesu Christi humanitáti, beatíssimæ et gloriosíssimæ semperque Vírginis Maríæ fecúndæ integritáti, et ómnium Sanctórum universitáti sit sempitérna laus, honor, virtus et glória ab omni creatúra, nobísque remíssio ómnium peccatórum, per infiníta sǽcula sæculórum. Amen.</p><p class="latin"><span class="r">V. </span>Beáta víscera Maríæ Vírginis, quæ portavérunt ætérni Patris Fílium.<br><span class="r">R. </span><b>Et beáta úbera, quæ lactavérunt Christum Dóminum.</b></p>` +
  PH('Pater noster') + '__LA3__' + PH('Ave María') + '__LA5__' + PH('O clementíssime Iesu') +
  `<p class="latin">O CLEMENTÍSSIME Iesu, grátias tibi ago ex toto corde meo. Propítius esto mihi vilíssimo peccatóri. Hanc actiónem offero divíno Cordi tuo emendándam et perficiéndam, ad laudem et glóriam sanctíssimi Nóminis tui et beatíssimæ Matris tuæ, ad salútem ánimæ meæ totiúsque Ecclésiæ tuæ. Amen.</p>`;
const PATER_PT = `<p>PAI nosso que estais nos céus, santificado seja o vosso nome; venha a nós o vosso reino; seja feita a vossa vontade, assim na terra como no céu. O pão nosso de cada dia nos dai hoje; perdoai-nos as nossas ofensas, assim como nós perdoamos a quem nos tem ofendido; e não nos deixeis cair em tentação, mas livrai-nos do mal. Amém.</p>`;
const AVE_PT = `<p>AVE, Maria, cheia de graça, o Senhor é convosco; bendita sois vós entre as mulheres, e bendito é o fruto do vosso ventre, Jesus. Santa Maria, Mãe de Deus, rogai por nós, pecadores, agora e na hora de nossa morte. Amém.</p>`;
const PRE_PT = PH('Pai-Nosso') + PATER_PT + PH('Ave-Maria') + AVE_PT + PH('Credo') + `<p>CREIO em Deus Pai todo-poderoso, criador do céu e da terra; e em Jesus Cristo, seu único Filho, nosso Senhor, que foi concebido pelo poder do Espírito Santo; nasceu da Virgem Maria; padeceu sob Pôncio Pilatos, foi crucificado, morto e sepultado; desceu à mansão dos mortos; ressuscitou ao terceiro dia; subiu aos céus; está sentado à direita de Deus Pai todo-poderoso, donde há de vir a julgar os vivos e os mortos. Creio no Espírito Santo, na santa Igreja católica, na comunhão dos santos, na remissão dos pecados, na ressurreição da carne, <span class="r">✠</span> na vida eterna. Amém.</p>` +
  PH('Aperi, Domine') + `<p>ABRI, Senhor, a minha boca para bendizer o vosso santo Nome; purificai o meu coração de todos os pensamentos vãos, perversos e dispersos; iluminai o meu entendimento, inflamai o meu afeto, para que eu reze este Ofício <span class="r">(</span>estes Ofícios<span class="r">)</span> digna, atenta e devotamente, e mereça ser ouvido na presença da vossa divina majestade. Por Cristo, nosso Senhor. Amém.</p><p>SENHOR, em união com aquela divina intenção com que na terra oferecestes louvor a Deus, eu vos ofereço estas Horas.</p>`;
const POST_PT = PH('Sacrosanctæ et Individuæ Trinitati') + `<p>À SANTÍSSIMA e indivisa Trindade, à humanidade de nosso Senhor Jesus Cristo crucificado, à fecunda virgindade da beatíssima e gloriosíssima sempre Virgem Maria e a todos os Santos, sejam dados eterno louvor, honra, poder e glória por todas as criaturas, e a nós a remissão de todos os pecados, pelos séculos dos séculos. Amém.</p><p><span class="r">V. </span>Bem-aventurado o seio da Virgem Maria, que trouxe o Filho do Pai eterno.<br><span class="r">R. </span><b>E bem-aventurados os peitos que amamentaram a Cristo Senhor.</b></p>` +
  PH('Pai-Nosso') + PATER_PT + PH('Ave-Maria') + AVE_PT + PH('O clementissime Iesu') + `<p>Ó JESUS clementíssimo, eu vos dou graças de todo o coração. Sede propício a mim, miserabilíssimo pecador. Ofereço este ato de culto ao vosso divino Coração, para que corrijais tudo o que nele houver de errado e supraís tudo o que lhe faltar, para louvor e glória do vosso santíssimo Nome e do de vossa bem-aventurada Mãe, pela salvação da minha alma e de toda a vossa Igreja. Amém.</p>`;
const laFill = h => h.replace(/__LA(\d+)__/g, (m, n) => LA(+n));
const PRE = () => NOPP ? '' : IO('pre', 0, 'Prayers before Divine Service', VG('la-pre', 'en', [['en', 'English', LANG === 'pt' ? PRE_PT : PRE_EN], ['la', 'Latina', laFill(PRE_LA)]]), true, true);
const POST = () => NOPP ? '' : IO('post', 0, 'Prayers after Divine Service', VG('la-post', 'en', [['en', 'English', LANG === 'pt' ? POST_PT : POST_EN], ['la', 'Latina', laFill(POST_LA)]]), true, true);
let GP = '<p class="gp">' + GPEN + '</p>';
// The Angelus before Mattins, Sext and Evensong ("daily before the Offices, at morning, noon, and evening": anthems 43; Directory 34 and
// daytime 55 for noon), in Eastertide through Whitsun Week the Regina Caeli: a closed fold, remembered for each Hour. The texts are those of
// the pages #/text/angelus and #/text/anthems. The book makes no exception for the Triduum (custom silences the bell, not the prayer:
// where the rattle takes its place on Good Friday and Holy Saturday, it calls to the Angelus at morning, noon and evening).
const ANGELUS = (hour, t) => {
  const a = t.easter ? `<h2 class="sec" id="angelus">${plain(B('anthems', 24).h)}</h2>` + anthemBody('easter')
    : `<h2 class="sec" id="angelus">${LX('The Angelus', 'O Ângelus')}</h2>` + (hour === 'sext' ? '' : rng('anthems', 43, 43)) + rng('anthems', 44, 50);
  const quiet = t.triduum ? `<p class="rub">${LX('In these days the bells are silent, and the Angelus is said without them, kneeling.', 'Nestes dias os sinos se calam, e o Ângelus reza-se sem eles, de joelhos.')}</p>` : '';
  return IO('angelus-' + hour, 0, t.easter ? 'Regina Caeli' : LX('The Angelus', 'O Ângelus'), quiet + a, false, true);
};


// Portuguese: references in the form of the CNBB Bible (Is 6,1-8; 1Cor 15) and Psalms in the double numbering (Sl 118(119))
const ABPT = { Gen: 'Gn', Ex: 'Ex', Exod: 'Ex', Lev: 'Lv', Num: 'Nm', Deut: 'Dt', Josh: 'Js', Judg: 'Jz', Ruth: 'Rt', Sam: 'Sm', Kings: 'Rs', Chron: 'Cr', Ezra: 'Esd', Neh: 'Ne', Tob: 'Tb', Jdt: 'Jt', Esth: 'Est', Mac: 'Mc', Macc: 'Mc', Job: 'Jó', Ps: 'Sl', Prov: 'Pr', Eccles: 'Ecl', Eccl: 'Ecl', Song: 'Ct', Wis: 'Sb', Sir: 'Eclo', Ecclus: 'Eclo', Is: 'Is', Isa: 'Is', Jer: 'Jr', Lam: 'Lm', Bar: 'Br', Ezek: 'Ez', Dan: 'Dn', Hos: 'Os', Joel: 'Jl', Amos: 'Am', Obad: 'Ab', Jon: 'Jn', Jonah: 'Jn', Mic: 'Mq', Nah: 'Na', Hab: 'Hab', Zeph: 'Sf', Hag: 'Ag', Zech: 'Zc', Mal: 'Ml', Mt: 'Mt', Matt: 'Mt', Mk: 'Mc', Mark: 'Mc', Lk: 'Lc', Luke: 'Lc', Jn: 'Jo', John: 'Jo', Acts: 'At', Rom: 'Rm', Cor: 'Cor', Gal: 'Gl', Eph: 'Ef', Phil: 'Fl', Col: 'Cl', Thes: 'Ts', Thess: 'Ts', Tim: 'Tm', Tit: 'Tt', Titus: 'Tt', Philem: 'Fm', Philm: 'Fm', Heb: 'Hb', Jas: 'Tg', Pet: 'Pd', Jude: 'Jd', Rev: 'Ap' };
function refPT(r) {
  if (LANG !== 'pt' || !r) return r;
  return String(r).replace(/\b([1-3]) ([A-Z][a-z]+)\b/g, (m, n, b) => ABPT[b] ? n + ABPT[b] : m)
    .replace(/\b([A-Z][a-z]+)\.?(?= \d)/g, (m, b) => ABPT[b] || m).replace(/^([A-Z][a-z]+)$/, (m, b) => ABPT[b] || m)
    .replace(/(\d):(\d)/g, '$1,$2').replace(/–/g, '-').replace(/:end\b|-end\b/g, m => m[0] === ':' ? ',fim' : '-fim').replace(/\bend\b/g, 'fim').replace(/ or /g, ' ou ').replace(/ & (?=\d)/g, ' e ')
    .replace(/\b([1-3]) (?=[A-Z][a-z])/g, '$1').replace(/(,\d+[a-z]?(?:-\d+[a-z]?)?(?:\.\d+[a-z]?(?:-\d+[a-z]?)?)*)[,;] (?=\d+[a-z]?(?:-\d+[a-z]?)?(?![\d,]*,\d))/g, '$1.').replace(/(\.\d+(?:-\d+)?), (?=\d+(?:-\d+)?$)/, '$1.');   // At 10,34.42-48
}
const VG_PS = n => { n = +n; if (n <= 8 || n >= 148) return String(n); if (n === 9) return '9A(9)'; if (n === 10) return '9B(10)'; if (n <= 113) return `${n - 1}(${n})`; if (n === 114) return '113A(114)'; if (n === 115) return '113B(115)'; if (n === 116) return '114-115(116)'; if (n <= 146) return `${n - 1}(${n})`; return '146-147(147)'; };
function psPT(s) { if (LANG !== 'pt' || !s) return s; if (/^\d+:\d+[–-]\d+, \d+[–-]\d+$/.test(s)) { const [n, v] = String(s).split(':'); return `${VG_PS(n)},${v.replace(/–/g, '-').replace(/, /g, '.')}`; } return String(s).replace(/\b(\d{1,3})(?=(:|,|\b))/g, (m, n, after, off, str) => (str[off - 1] === ':' || /:\d+[a-d]?[–-]$/.test(str.slice(0, off))) ? m : VG_PS(n)).replace(/(\))?:(\d)/g, '$1,$2').replace(/–/g, '-').replace(/ or /g, ' ou ').replace(/(\d+)\((\d+)\)-146-147\(147\)/g, '$1-147($2-147)'); }

// Bible book names for the announcement of the Lessons
const BOOKS = { Gen: 'Genesis', Ex: 'Exodus', Lev: 'Leviticus', Num: 'Numbers', Deut: 'Deuteronomy', Josh: 'Joshua', Judg: 'Judges', Ruth: 'Ruth', 'Sam': 'Samuel', Kings: 'Kings', Chron: 'Chronicles', Ezra: 'Ezra', Neh: 'Nehemiah', Tob: 'Tobit', Jdt: 'Judith', Esth: 'Esther', Mac: 'Maccabees', Job: 'Job', Ps: 'Psalms', Prov: 'Proverbs', Eccles: 'Ecclesiastes', Song: 'the Song of Songs', Wis: 'Wisdom', Sir: 'Ecclesiasticus', Is: 'Isaiah', Jer: 'Jeremiah', Lam: 'Lamentations', Bar: 'Baruch', Ezek: 'Ezekiel', Dan: 'Daniel', Hos: 'Hosea', Joel: 'Joel', Amos: 'Amos', Obad: 'Obadiah', Jon: 'Jonah', Mic: 'Micah', Nah: 'Nahum', Hab: 'Habakkuk', Zeph: 'Zephaniah', Hag: 'Haggai', Zech: 'Zechariah', Mal: 'Malachi', Mt: 'Matthew', Mk: 'Mark', Lk: 'Luke', Jn: 'John', Acts: 'the Acts of the Apostles', Rom: 'Romans', Cor: 'Corinthians', Gal: 'Galatians', Eph: 'Ephesians', Phil: 'Philippians', Col: 'Colossians', Thes: 'Thessalonians', Tim: 'Timothy', Tit: 'Titus', Philem: 'Philemon', Philm: 'Philemon', Heb: 'Hebrews', Jas: 'James', Pet: 'Peter', Jude: 'Jude', Rev: 'Revelation' };
const ORDB = { 1: 'First', 2: 'Second', 3: 'Third' };
function bookName(ref) {
  const m = String(ref).replace(/^\(/, '').match(/^(?:([1-3]) )?([A-Z][a-z]+)\.?/); if (!m) return '';
  const b = BOOKS[m[2]] || m[2];
  if (m[1]) return `the ${ORDB[m[1]]} Book of ${b}`.replace('Book of Corinthians', 'Epistle to the Corinthians').replace('Book of Thessalonians', 'Epistle to the Thessalonians').replace('Book of Timothy', 'Epistle to Timothy').replace('Book of Peter', 'Epistle of Peter').replace('Book of John', 'Epistle of John');
  return b;
}
const BKPT = { Gen: 'do Livro do Gênesis', Ex: 'do Livro do Êxodo', Exod: 'do Livro do Êxodo', Lev: 'do Livro do Levítico', Num: 'do Livro dos Números', Deut: 'do Livro do Deuteronômio', Josh: 'do Livro de Josué', Judg: 'do Livro dos Juízes', Ruth: 'do Livro de Rute', Sam: 'Livro de Samuel', Kings: 'Livro dos Reis', Chron: 'Livro das Crônicas', Ezra: 'do Livro de Esdras', Neh: 'do Livro de Neemias', Tob: 'do Livro de Tobias', Jdt: 'do Livro de Judite', Esth: 'do Livro de Ester', Mac: 'Livro dos Macabeus', Macc: 'Livro dos Macabeus', Job: 'do Livro de Jó', Ps: 'do Livro dos Salmos', Prov: 'do Livro dos Provérbios', Eccles: 'do Livro do Eclesiastes', Song: 'do Cântico dos Cânticos', Wis: 'do Livro da Sabedoria', Sir: 'do Livro do Eclesiástico', Is: 'do Livro do Profeta Isaías', Jer: 'do Livro do Profeta Jeremias', Lam: 'do Livro das Lamentações', Bar: 'do Livro do Profeta Baruc', Ezek: 'do Livro do Profeta Ezequiel', Dan: 'do Livro do Profeta Daniel', Hos: 'do Livro do Profeta Oseias', Joel: 'do Livro do Profeta Joel', Amos: 'do Livro do Profeta Amós', Obad: 'do Livro do Profeta Abdias', Jon: 'do Livro do Profeta Jonas', Mic: 'do Livro do Profeta Miqueias', Nah: 'do Livro do Profeta Naum', Hab: 'do Livro do Profeta Habacuc', Zeph: 'do Livro do Profeta Sofonias', Hag: 'do Livro do Profeta Ageu', Zech: 'do Livro do Profeta Zacarias', Mal: 'do Livro do Profeta Malaquias', Mt: 'do Evangelho de Jesus Cristo segundo Mateus', Mk: 'do Evangelho de Jesus Cristo segundo Marcos', Lk: 'do Evangelho de Jesus Cristo segundo Lucas', Jn: 'do Evangelho de Jesus Cristo segundo João', Acts: 'dos Atos dos Apóstolos', Rom: 'da Carta de São Paulo aos Romanos', Cor: 'Carta de São Paulo aos Coríntios', Gal: 'da Carta de São Paulo aos Gálatas', Eph: 'da Carta de São Paulo aos Efésios', Phil: 'da Carta de São Paulo aos Filipenses', Col: 'da Carta de São Paulo aos Colossenses', Thes: 'Carta de São Paulo aos Tessalonicenses', Tim: 'Carta de São Paulo a Timóteo', Tit: 'da Carta de São Paulo a Tito', Philem: 'da Carta de São Paulo a Filêmon', Philm: 'da Carta de São Paulo a Filêmon', Heb: 'da Carta aos Hebreus', Jas: 'da Carta de São Tiago', Pet: 'Carta de São Pedro', Jude: 'da Carta de São Judas', Rev: 'do Livro do Apocalipse de São João' };
function lessonPT(ref) {
  const m = String(ref).replace(/^\(/, '').match(/^(?:([1-3]) )?([A-Z][a-z]+)\.?/); if (!m) return 'Leitura';
  const b = BKPT[m[2]] || ('de ' + m[2]);
  if (m[1]) { const ord = ['', 'Primeira', 'Segunda', 'Terceira'][m[1]], ordm = ['', 'Primeiro', 'Segundo', 'Terceiro'][m[1]];
    if (/^Livro/.test(b)) return `Leitura do ${ordm} ${b}`;
    if (m[2] === 'Jn') return `Leitura da ${ord} Carta de São João`;
    return `Leitura da ${ord} ${b}`; }
  return 'Leitura ' + b;
}
const BIB = (k, r) => r ? `<div class="bib" data-k="${k}"${k === 'les' ? ' data-c="1"' : ''} data-r="${esc(r)}"></div>` : '';
// English text of an Ordinary heading 'Psalm 143:1-11. <i>..</i>' -> '143:1-11'
const ENPS = (off, n) => { const h = (D.ord[off][n - 1] || {}).h || ''; const m = String(h).replace(/Psalm (\d+) \((\d+[–-]\d+)\)/, 'Psalm $1:$2').match(/Psalm (\d[\d:–\-, ]*)/); return m ? m[1].replace(/[^\d]+$/, '') : ''; };
// the Gloria Patri after a Psalm or Canticle, in its two lines (the same helper serves the devotions)
const GPP = () => `<p class="gpps">${GPS().replace(/^(.*?(?:Holy Ghost|Espírito Santo)[.:])\s*/, '$1<br>')}</p>`;
// where the whole Psalm or chapter of a reference is read (#/bib/…): a Psalm without its verses; of a Lesson the chapter in which it begins
// (Jude, Obadiah… are one chapter). app.js keeps the place in the Hour for the return (data-volta)
const wholePs = r => String(r).replace(/[()]/g, '').replace(/:\d+[a-d]?(?:[–-]\d+[a-d]?)?/g, '');
function wholeCh(r) {
  const P = G.DWBible && G.DWBible.parse(r), m = String(r).match(/(?:[1-3] )?[A-Z][a-z]+/); if (!P || !m) return null;
  return m[0] + ' ' + ([36, 64, 70, 71, 72].includes(P.book) ? '1:1-end' : P.spans[0][0]);
}
const TOBIB = (ref, label, cls) => ref ? `<a class="${cls}" data-volta href="#/bib/${encodeURIComponent(ref)}" aria-label="${plain(label)}: ${LX('open the whole text', 'abrir o texto inteiro')}">${label}</a>` : label;
// "100 or 116–117": each alternative is its own link
const psl = (l, ref) => { const R = String(ref).split(' or '); return R.length < 2 ? TOBIB('Ps ' + wholePs(ref), l, 'ps') : R.map(r => TOBIB('Ps ' + wholePs(r), LX('Psalm ', 'Salmo ') + esc(psPT(r)), 'ps')).join(` <span class="r">${LX('or', 'ou')}</span> `); };
// a Psalm heading: the number in the red label, the Latin incipit under it
function PSH(label, inc, ref) {
  let l = String(label), i = inc || '';
  if (!i) { const m = l.match(/^(.*?\d[\d():,–\-]*)\.\s*(.+)$/); if (m) { l = m[1]; i = m[2]; } }
  i = i.replace(/<\/?i>/g, '').replace(/\.\s*$/, '');
  return `<ul class="pslist"><li>${ref ? psl(l, ref) : `<span class="ps">${l}</span>`}${i ? `<span class="inc">${i}</span>` : ''}</li></ul>`;
}
const PSI = (off, n, gp) => PSH(B(off, n).h, '', ENPS(off, n)) + BIB('ps', ENPS(off, n)) + (gp && GPOK ? GPP() : '');
function lessonHTML(off, n, ref, title, alt) {
  let o = H(title);
  if (!ref) return o + rub('No Lesson is appointed in the Table of Lessons for this Office.');
  const opts = String(ref).split(/\s+or\s+/);
  o += `<p class="ref">${opts.map(x => TOBIB(wholeCh(x), esc(refPT(x)), 'tobib')).join(` <span class="r">${LX('or', 'ou')}</span> `)}</p>`;
  if (LANG === 'pt') o += `<p><span class="spk">Leitor</span> ${esc(lessonPT(opts[0]))}.</p>`;
  else o += `<p><span class="spk">Lector</span> A Lesson from ${esc(bookName(opts[0]))}.</p>`;
  o += opts.length > 1 ? VG(`les-${off}-${n}`, '0', opts.map((x, i) => [String(i), refPT(x), BIB('les', x)]), true) : BIB('les', opts[0]);
  o += rub('The Lesson is read from the Bible. After each Lesson, the Lector says:');
  o += LANG === 'pt' ? `<p><span class="spk">Leitor</span> Aqui termina a Leitura.</p>` : `<p><span class="spk">Lector</span> Here endeth the Lesson.</p>`;
  return o;
}
function srcPT(s) { const m = String(s).match(/The ([\w-]+) Day: (Morning|Evening) Prayer/); if (m) { const n = E.ORDN.indexOf(m[1]); return `${n > 0 ? n : m[1]}.º dia: ${m[2] === 'Morning' ? 'Oração da Manhã' : 'Oração da Tarde'}`; } return /Table of Lessons/.test(s) ? 'Tabela de Leituras e Salmos' : s; }
// "78:1–8, 19–30": a second run of verses of the same Psalm, not a Psalm of its own
function psJoin(items, q) {
  const l = items[items.length - 1], m = /^(\d+):\d+[–-](\d+)$/.exec(l || ''), r = /^(\d+)[–-]\d+$/.exec(q);
  if (m && r && +r[1] > +m[2] && +r[1] < +m[1]) items[items.length - 1] = l + ', ' + q; else items.push(q);
}
function psalmsHTML(p, gpNote) {
  let o = '';
  if (!p.psalms.length) return rub('No Psalms are appointed.');
  if (!gpNote) o += rub('The Gloria Patri is omitted today.');
  // the Thursday the Table leaves without Psalms or Lessons when the Ascension is kept on the Sunday
  if (p.lectMoved && OPT.psalter !== '30day') o += rub(LANG === 'pt' ? 'Guardada a Ascensão no domingo, a Tabela não indica Salmos nem Leituras para esta quinta-feira. Tomam-se os do Sétimo Domingo da Páscoa, cujo lugar a solenidade ocupa.' : 'When the Ascension is kept on the Sunday, the Table gives no Psalms or Lessons for this Thursday. Those of the Seventh Sunday of Easter are taken, whose place the Solemnity takes.');
  const head = o, src = `<p class="srcp">${esc(LANG === 'pt' ? srcPT(p.psalmSource) : p.psalmSource.replace(/^The /, ''))}</p>`;
  const items = [];
  // “67, 96 or 41, 43”: two whole sets, not a choice inside the first
  const SER = p.psalms.length === 1 && / or /.test(p.psalms[0]) && /,/.test(p.psalms[0]) ? String(p.psalms[0]).split(' or ') : null;
  for (const x of SER ? [SER[0]] : p.psalms) for (const part of String(x).split(/,\s*(?=\d)/)) psJoin(items, part.trim());
  const one = x => PSH((LANG === 'pt' ? 'Salmo ' + esc(psPT(E.psalmRef(x))) : 'Psalm ' + esc(E.psalmRef(x))), /:[IVX]/.test(x) ? esc(LANG === 'pt' ? psPT(x).replace(/:/g, ',') : x) : '', E.psalmRef(x)) + BIB('ps', E.psalmRef(x)) + (gpNote ? GPP() : '');
  const short = list => (LANG === 'pt' ? 'Sl ' : 'Ps ') + list.map(x => LANG === 'pt' ? psPT(E.psalmRef(x)) : E.psalmRef(x)).join(', ');
  const a = p.lessonsRaw && p.lessonsRaw.alt && OPT.psalter !== '30day' ? (p.office === 'morning' ? p.lessonsRaw.alt.mp : p.lessonsRaw.alt.ep) || (SER && SER[1]) : SER && SER[1];
  // the other Psalter of the book (seven weeks or a month), where the day takes its Psalms from the course: a choice on the page, kept as in "Aa"
  const cyc = OPT.psalter === '30day' ? 'lectionary' : '30day', was = OPT.psalter; let q = null;
  try { OPT.psalter = cyc; q = E.plan(p.date, p.office); } catch (e) {} finally { OPT.psalter = was; }
  const other = q && q.psalms && q.psalms.length && String(q.psalms) !== String(p.psalms) ? q : null;
  const two = html => { if (!other) return html;
    const it = []; for (const s of other.psalms) for (const part of String(s).split(/,\s*(?=\d)/)) psJoin(it, part.trim());
    const oth = `<p class="srcp">${esc(LANG === 'pt' ? srcPT(other.psalmSource) : other.psalmSource.replace(/^The /, ''))}</p>` + it.map(one).join('');
    const L = { lectionary: ['lectionary', LX('Seven weeks', 'Sete semanas'), ''], '30day': ['30day', LX('The month', 'Do mês'), ''] }; L[was === '30day' ? '30day' : 'lectionary'][2] = html; L[cyc][2] = oth;
    return VG('psalter', OPT.psalter, [L.lectionary, L['30day']]); };
  if (!a) return head + two(src + items.map(one).join(''));
  // the Table gives another set of Psalms for the day: both are printed, as a choice above them
  const sat = /if on Sat/i.test(a), alt = String(a).replace(/\s*if on Sat\.?/i, '').split(/,\s*(?=\d)/).map(x => x.trim()).filter(Boolean);
  return head + two(src + VG(`ps-alt-${p.office}`, '0', [['0', short(items), items.map(one).join('')],
    ['1', (sat ? LX('If on Saturday', 'Se cair no sábado') + ': ' : '') + short(alt), alt.map(one).join('')]], true));
}
let HINT = null; // group of the Hymnody to prefer when one title names two hymns (season or month)
function hintFor(cel) {
  if (!cel) return null;
  if (cel.sanct && cel.sanct.date) return ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'][+cel.sanct.date.slice(0, 2) - 1];
  const t = cel.t || {}; if (t.passiontide || t.holyweek) return 'PASSION';
  return (t.season || '').toUpperCase().slice(0, 5);
}
// a hymn printed only as “Vide supra: St. Matthew, 21 September”: the text stands under that month
function findHymn(title) {
  if (!title) return null;
  if (HINT) { const K = Object.entries(D.hymns.hymns), n = E.norm(title.replace(/\(.*?\)/g, '').split(/\s+or:?\s+/)[0]).replace(/\s+\d+$/, ''); const r = K.find(([k, h]) => k.replace(/\s+\d+$/, '') === n && (h.group || '').toUpperCase().startsWith(HINT)); const m = r && /Vide supra: (?:<\/span>)?[^,]*, \d+ (September|de setembro)/.exec((r[1].html || []).join(' ')); if (m) { const x = K.find(([k, h]) => k.replace(/\s+\d+$/, '') === n && (h.group || '').toUpperCase() === 'SEPTEMBER' && (h.html || []).length > 2); if (x) return x[1]; } }
  const H = D.hymns.hymns, k = E.norm(title.replace(/\(.*?\)/g, '').split(/\s+or:?\s+/)[0]).replace(/\s+\d+$/, '');
  const K = Object.keys(H);
  const full = h => h ? h.html.filter(x => !/^<span class="r"><b>or/.test(x)).length : 0;
  const grp = h => (HINT && (h.group || '').toUpperCase().startsWith(HINT)) ? 1 : 0;
  const best = key => { const b = key.replace(/\s+\d+$/, ''); const c = K.filter(x => x === b || x.replace(/\s+\d+$/, '') === b); c.sort((a, z) => (full(H[z]) > 2) - (full(H[a]) > 2) || grp(H[z]) - grp(H[a]) || full(H[z]) - full(H[a])); return H[c[0]]; };
  if (H[k]) return best(k);
  const two = k.split(' ').slice(0, 2).join(' ');
  const key = K.find(x => x.startsWith(two)) || K.find(x => x.includes(k)) || K.find(x => x.includes(two)) || K.find(x => x.includes(k.split(' ')[0]) && x.includes(k.split(' ').slice(-1)[0]));
  return key ? best(key) : null;
}
// Labelled parts of a hymn (Directory and Hymnody rubrics): keep only those that belong to the day
function hymnLines(html, cel) {
  const LAB = /^<span class="r">([^<]*?):?<\/span><br>/;
  const lab = x => (x.match(LAB) || [])[1];
  if (!html.some(lab)) return html;
  const c = cel || {}, t = c.t || {}, d = c.date, f = t.f || {};
  const T = E.norm(c.name || c.title || '');
  const isVR = x => /^(<span class="r">[^<]*<\/span><br>)?<span class="r">V\. <\/span>/.test(x);
  const saint = l => /^(St|Ss|Sts)\. /.test(l);
  const sHit = l => l.split(/\s*(?:&|,)\s*/).map(n => n.replace(/^(St|Ss|Sts)\.\s*/, '')).some(n => n && T.includes(E.norm(n)));
  const feb2 = d ? new Date(Date.UTC(d.getUTCFullYear(), 1, 2)) : null;
  const md = d ? E.md(d) : '';
  const cond = l => {
    if (l === 'At Mattins') return HORA !== 'evening';
    if (l === 'At Evensong') return HORA !== 'morning';
    if (l === 'Ordinary Doxology') return true;
    if (l === 'Before Candlemas') return d && d < feb2;
    if (l === 'After Candlemas') return d && d >= feb2;
    if (l === 'Out of Eastertide') return !t.easter;
    if (l === 'In Eastertide') return !!t.easter;
    if (l === 'Before the Ascension') return d && f.asc && d < f.asc;
    if (l === 'After the Ascension') return d && f.asc && d >= f.asc;
    if (l === 'On 24 December') return md === '12-24';
    if (l === 'On the Annunciation') return /annunciation/.test(T);
    if (l === 'Normal Versicles') return !/annunciation/.test(T);
    if (l === 'For a Virgin Martyr') return /martyr/.test(T);
    if (saint(l)) return sHit(l);
    if (l === 'Otherwise') return null; // decided below
    return true;
  };
  const G = html.map(x => { const l = lab(x); return { x, l, ok: l ? cond(l) : true, vr: isVR(x.replace(LAB, '')) }; });
  // a condition reaches the unlabelled verses that follow it, up to the next label or versicle
  for (let i = 1; i < G.length; i++) if (!G[i].l && !G[i].vr && G[i - 1].l && !saint(G[i - 1].l) && G[i - 1].l !== 'Ordinary Doxology' && !G[i - 1].vr && /^\d+\. /.test(G[i].x)) { G[i].l = G[i - 1].l; G[i].inh = true; G[i].ok = G[i - 1].ok; }
  const saintVR = G.some(g => g.l && saint(g.l) && g.vr && g.ok);
  G.forEach(g => { if (g.l === 'Otherwise') g.ok = !saintVR; });
  // a special versicle for the day ("On 24 December", "On the Annunciation") replaces the ordinary one
  const special = G.some(g => g.l && /^On /.test(g.l) && g.ok && g.vr);
  if (special) G.forEach(g => { if (!g.l && g.vr) g.ok = false; });
  return G.filter(g => g.ok).map(g => (g.l === 'Ordinary Doxology' || g.inh) ? g.x : g.x.replace(LAB, ''));
}
// the title of a hymn opens its page in the Hymns (app.js hymnsPage), which goes by the key; the link is made only where that key has a text
let HKEYS = null;
function hymnLink(h, label) {
  const H = D.hymns.hymns; if (!HKEYS || HKEYS.of !== H) HKEYS = { of: H, m: new Map(Object.keys(H).map(k => [H[k], k])) };
  const k = HKEYS.m.get(h); return k && (h.html || []).length ? `<a class="hlk" data-volta href="#/hymns/${encodeURIComponent(k)}" aria-label="${label.replace(/"/g, '&quot;')}: ${LX('open the page of the hymn', 'abrir a página do hino')}">${label}</a>` : label;
}
// “(alleluia)” in the versicles of the hymns: silent from Septuagesima to the Vigil, as in the rest of the Office
const ALPAR = /\s*(?:<span class="r">)?(?:<b>)?\((?:<\/b>)?(?:<\/span>)?\s*al+eluia\s*(?:<span class="r">)?(?:<b>)?\)(?:<\/b>)?(?:<\/span>)?/gi;
let HORA = '';
function hymnHTML(title, rubric, cel) {
  if (!title) return '';
  HINT = hintFor(cel);
  const alts = title.split(/\s+or:?\s+/);
  let o = rubric ? rub(rubric) : '';
  const one = t => {
    const h = findHymn(t);
    if (!h) return H(esc(t)) + rub('(Text not found in the Hymnody.)');
    const lines = hymnLines(h.html, cel).map(x => NOALL ? x.replace(ALPAR, '') : x);
    const labT = x => LANG === 'pt' ? x.replace(/^<span class="r">([^<]*?)(:?)<\/span><br>/, (m, l, c) => `<span class="r">${tr(l)}${c}</span><br>`) : x;
    return `<div class="hymn"><h3 class="sub">${hymnLink(h, esc(LANG === 'pt' ? h.title.replace(/^Antiphon: /, 'Antífona: ') : h.title))}</h3>${lines.map(x => `<p class="verse">${labT(x)}</p>`).join('')}${h.meter ? `<p class="meter">${esc(h.meter)}</p>` : ''}</div>`;
  };
  o += alts.length > 1 ? VG('hymn-alt', 0, alts.map((t, i) => [i, t, one(t)]), true) : one(alts[0]);
  return o;
}
// the keys of the hymns the Office of a day appoints (those of an "or" among them), as hymnHTML finds them: for "when it is next sung" (app.js hinoNext)
function hymnKeys(p) {
  if (!p || !p.hymn) return []; HINT = hintFor(p.cel); const H = D.hymns.hymns;
  return p.hymn.split(/\s+or:?\s+/).map(findHymn).filter(Boolean).map(h => Object.keys(H).find(k => H[k] === h));
}
const NOTE_PT = {
  'When there are 25 or 26 Sundays after Trinity, these propers are used in place of the First Lessons in the week preceding Christ the King Sunday (p. 49, note 2).': 'Quando há 25 ou 26 domingos depois da Trindade, estes próprios substituem as primeiras leituras da semana anterior ao domingo de Cristo Rei (p. 49, nota 2).',
  'p. 37 prints “Mk 5:5:1–20”; the course of Mark (Mon Mk 4:21–end, Wed Mk 5:21–end) requires Mk 5:1–20.': 'A p. 37 traz “Mc 5,5,1-20”; a sequência de Marcos (segunda Mc 4,21-fim, quarta Mc 5,21-fim) exige Mc 5,1-20.',
  'p. 37 prints “Is.3:1–14:2”; the course of Isaiah (Fri E1 Is 11:10–12:end, Sat E1 Is 14:3–27) requires Is 13:1–14:2.': 'A p. 37 traz “Is 3,1-14,2”; a sequência de Isaías (sexta, 1ª leitura da tarde, Is 11,10-12,fim; sábado, Is 14,3-27) exige Is 13,1-14,2.'
};
function notesHTML(p) { return (p.lectNotes || []).map(n => `<p class="small">${LX('Note', 'Nota')}: ${esc(LANG === 'pt' ? (NOTE_PT[n] || n) : n)}</p>`).join(''); }
function collectHTML(c) {
  return `<p class="ctitle">${esc(c.title)}${c.optional ? ` <span class="small">(${LX('optional', 'facultativa')})</span>` : ''}</p>${c.note ? rub(esc(c.note)) : ''}${c.ou && c.ou.length ? VG('col-alt', '0', [c.text, ...c.ou].map((x, i) => [String(i), i + 1 + 'ª', `<p class="collect">${boldAmen(x)}</p>`]).map(([v, l, h]) => [v, LX(['First Collect', 'Second', 'Third', 'Fourth'][+v], ['Primeira Coleta', 'Segunda', 'Terceira', 'Quarta'][+v]), h]), true) : `<p class="collect">${boldAmen(c.text)}</p>`}`;
}
function invAntBlocks(p) {
  const t = p.cel.t, c = p.cel, f = t.f, d = p.date;
  if (c.sanct && !/JOSEPH, SPOUSE|JOACHIM|MAGDALENE/i.test(c.sanct.title) && /BLESSED VIRGIN|MARY|OUR LADY|ANNUNCIATION|PRESENTATION OF THE LORD|NATIVITY OF THE BLESSED|VISITATION/i.test(c.sanct.title) && c.sanct.prec <= 7) return [48, 49];
  if (c.sanct && /TRANSFIGURATION|HOLY CROSS/i.test(c.sanct.title)) return [24, 25];
  if (c.sanct && c.sanct.prec <= 7) return [50, 51];
  if (t.season === 'Advent') return t.week <= 2 ? [17, 18] : [19, 21];
  if (t.season === 'Christmas') return [22, 23];
  if (t.season === 'Epiphany') return (t.lect && (t.lect[0] === 'Epiphany' || t.lect[0] === 'Baptism of the Lord')) ? [24, 25] : [26, 27];
  if (t.season === 'Pre-Lent') return [28, 29];
  if (t.lent) return t.passiontide ? [32, 33] : [30, 31];
  if (t.season === 'Easter') { if (t.whitsun || /Pentecost/.test(t.name)) return [38, 39]; if (d >= E.add(f.asc, -1)) return [36, 37]; return [34, 35]; }
  if (/Trinity Sunday/.test(t.name)) return [40, 41];
  return [42, 43];
}
// where the day's proper material comes from (the Commons, when the book prints no complete Proper)
function sourceNote(p) {
  const S = p.pS; if (!S || !S.commonUsed) return '';
  const [g, sub] = S.commonUsed.split(': ');
  let name = g.replace(/^of (the )?/, '').replace(/\b(A|An|Its|And)\b/g, w => w.toLowerCase());
  if (LANG === 'pt') { name = E.commonPT(g).replace(/^(da|das|dos|do) /, '').replace(/^./, c => c.toUpperCase()); }
  const subL = sub && LANG === 'pt' ? E.commonPT(sub) : sub;
  return rub(S.notPrinted ? 'No Proper is printed for this day: its material is taken from the Common:' : 'Supplementary material is taken from the Common:') +
    `<p class="srcp"><span class="ps">${esc(name)}</span>${subL ? `<span class="small">${esc(subL.replace(/:$/, ''))}</span>` : ''}</p>`;
}
function opening(off, p) {
  const t = p.cel.t; let o = '';
  o += ANGELUS(off, t);
  o += PRE();
  o += sourceNote(p);
  o += rng(off, 2, 3);
  o += foreOffice(p);
  o += rng(off, 4, 7);
  if (!p.noGP) o += rng(off, 8, 9);
  if (t.easter) o += off === 'evening' ? rng(off, 13, 14) : rng(off, 13, 13);
  else o += rng(off, 10, 11);   // in the Triduum too: the Directory (8) and the Proper leave out the Gloria Patri only
  return o;
}
function foreOffice(p) {
  const t = p.cel.t, F = 'foreoffice'; let o = '';
  {
    // seasonal sentence groups: [label regex, block numbers]
    const groups = [[/Advent/, [6, 7, 8]], [/Christmas/, [9, 10]], [/Epiphany/, [11, 12, 13]], [/Pre-Lent|Lent/, [15, 17, 18, 19, 20, 21]], [/Passion/, [22, 23, 25]], [/Easter/, [26, 28, 29, 30]], [/Ascension/, [32, 33]], [/Whitsun/, [35, 37]], [/Trinity Sunday/, [38, 39]]];
    let g = null;
    if (t.rogation && !t.litMaior) g = [/R/, [31]]; else if (t.passiontide) g = groups[4]; else if (t.whitsun || /Pentecost/.test(t.name)) g = groups[7]; else if (t.season === 'Easter' && (p.date > t.f.asc || /Ascension of the Lord/.test(t.name))) g = groups[6]; else if (/Trinity Sunday/.test(t.name)) g = groups[8];
    else g = groups.find(x => x[0].test(t.season || '')) || null;
    if (p.cel.sanct && p.cel.sanct.prec <= 7) g = [/s/, /MARY|VIRGIN/i.test(p.cel.sanct.title) ? [41, 42, 43, 44] : /APOSTLE/i.test(p.cel.sanct.title) ? [48, 49, 50] : /MARTYR/i.test(p.cel.sanct.title) ? [52, 54, 55] : /ANGEL|MICHAEL/i.test(p.cel.sanct.title) ? [56, 58, 59] : [45, 46, 47]];
    if (!g) g = [/x/, p.office === 'morning' ? [62, 63, 64, 66, 67, 68, 69, 70] : [71, 72, 73, 74, 75, 77]];
    o += IO('fo-sentence', OPT.foreoffice === 'sentence' || OPT.foreoffice === 'both', 'Opening Sentence', rub('One of these Sentences of Scripture may be said:') + VG('fo-sent', 0, g[1].map((n, i) => [i, 'Sentence ' + (i + 1), blk(F, n, 'sentence')]), true));
  }
  o += IO('fo-penit', OPT.foreoffice === 'penitential' || OPT.foreoffice === 'both', 'The Penitential Rite', rng(F, 81, 89) + (OPT.lay ? rub('A lay Officiant omits the absolution and continues with the Office.') : rng(F, 90, 91)));
  return SEC('The Fore-Office', 'fore') + o;
}

// Directory 27–30: the Office joined to the Mass of the day, as a part to switch on after the Psalms. It holds the Directory's own words,
// the Collect of the Mass, the Liturgy of the Word (the readings of the day are put in by app.js, in the form chosen on the Mass page)
// and what the Office gives after Communion; when it is on, the rest of the Office is not said (CSS: the parts after it are hidden).
function withMass(off, p) {
  const dia = off === 'daytime', dir = B('directory', off === 'morning' ? 41 : dia ? 42 : 43); if (!dir || p.cel.t.triduum) return '';
  const txt = dir.h.replace(/^(\s*(?:<[^>]+>\s*)*)\d+\.\s*/, '$1');
  let h = `<p class="rub">${txt}${dirN(off === 'morning' ? 28 : dia ? 29 : 30)}</p>`;
  h += SEC('The Collect of the Mass', 'mass-collect') + p.collects.slice(0, 1).map(collectHTML).join('');
  h += SEC('The Liturgy of the Word', 'mass-word') + `<div class="massword" data-d="${E.iso(p.date)}"><p class="rub">${LX('The readings of the Mass of the day are being loaded…', 'Carregando as leituras da Missa do dia…')}</p></div>`;
  if (dia) return IO('with-mass', 0, 'With the Mass of the day', h + rub(LX('The Mass then goes on as usual.', 'A Missa prossegue como de costume.')), true);
  h += rub(LX('The Mass continues. The Suffrages are made in place of the Prayers of the People, and are followed by the Penitential Rite.', 'A Missa continua. Os Sufrágios fazem-se em lugar da Oração dos fiéis e são seguidos do Rito penitencial.'));
  if (off === 'morning') h += SEC('After Communion: Benedictus', 'mass-benedictus') + blk('morning', 112) + antHTML(p.antiphon) + rng('morning', 114, 114) + antHTML(p.antiphon);
  else h += SEC('After Communion: Magnificat', 'mass-magnificat') + blk('evening', 29) + antHTML(p.antiphon) + rng('evening', 31, 32) + antHTML(p.antiphon);
  h += rub(LX('The Postcommunion follows, and the Mass ends as usual.', 'Segue-se a Oração depois da Comunhão, e a Missa termina como de costume.'));
  if (off === 'evening') h += rub(LX('When Evening Prayer is celebrated with Mass, Compline is said as a separate office.', 'Quando as Vésperas se celebram com a Missa, as Completas dizem-se como Ofício separado.'));
  return IO('with-mass', 0, 'With the Mass of the day', h, true);
}
// Directory 18 and 19: where the Offices are shortened, one Lesson only, that of the New Testament, and without the Canticle that went with the other; the Benedictus and the Magnificat always stay
const soUma = p => OPT.licoes === '1' && !!p.lessons[1];
const UMA = (off, n, p) => SEC(LX('The Lesson', 'A Leitura'), 'lesson2') + `<p class="rub">${LX('One Lesson only, from the New Testament.', 'Uma só Leitura, a do Novo Testamento.')}${dirN(18)}</p>` + lessonHTML(off, n, p.lessons[1], LX('The Lesson', 'A Leitura')) + notesHTML(p);
function morning(p) {
  const M = 'morning', t = p.cel.t, w = t.w; let o = '';
  p.noGP = !GPOK; p.noGPresp = t.passiontide;
  o += SEC('Morning Prayer', 'top') + `<p class="occasion">${esc(p.c.label || p.c.name)}</p>`;
  o += opening(M, p);
  // Invitatory
  o += SEC('Invitatory', 'invitatory');
  if (p.anthem) {
        const an = esc(p.anthem).trim().split(/\n/).map(l => l.trim() === 'Glory.' ? (p.noGP ? '' : GPTXT) : l.replace(/\*/g, '<span class="r">*</span>')).filter(Boolean).join('<br>');
    o += rub('In place of the Invitatory Psalm, this Anthem from the Proper is said:') + `<p class="anthem">${an}</p>`;
  } else {
    const [a, b] = invAntBlocks(p);
    INV = true; const antInv = rng(M, a + 1, b); INV = false;
    o += comDir(rub('Invitatory Antiphon'), 13) + antInv;
    const jub = p.cel.rank === 'Solemnity' || p.cel.rank === 'Feast' || (t.easter && t.sunday); // Directory 13
    GPOK = !t.passiontide && !p.noGP; o += jub ? rng(M, 59, 63) : rng(M, 52, 57); GPOK = !p.noGP;
    o += antInv;
  }
  // Psalms
  o += SEC('The Psalms Appointed', 'psalms') + rng(M, 65, 65) + psalmsHTML(p, !p.noGP);
  o += withMass(M, p);
  // First Lesson
  const uma = soUma(p);
  if (uma) o += UMA(M, 108, p);
  else {
    o += SEC('The First Lesson', 'lesson1') + lessonHTML(M, 66, p.lessons[0], 'The First Lesson') + notesHTML(p);
    // Canticle after the first lesson
    o += SEC('Canticle', 'canticle1') + rng(M, 73, 73) + morningCanticle(p);
    // Second Lesson
    o += SEC('The Second Lesson', 'lesson2') + lessonHTML(M, 108, p.lessons[1], 'The Second Lesson');
  }
  HORA = 'morning'; if (p.hymn) o += hymnHTML(p.hymn, 'A hymn may be sung before the Benedictus:', p.cel);
  o += SEC('Benedictus', 'benedictus') + blk(M, 112) + antHTML(p.antiphon) + LAT('benedictus', rng(M, 114, 114), 17) + antHTML(p.antiphon);
  o += creed(M, 116, 118, p);
  o += prayers(M, p, { lord: [120, 122], lay: [124, 126], kyrie: [127, 130], suff: { A: [132, 138], B: [139, 146], C: [147, 152] }, collectRub: 153, fixed: [156, 158], opt: [159, 160], wk: { 5: 161, 6: 162, 0: 163 }, extra: [164, 166], thanks: [167, 172], concl: [173, 175] });
  return o + POST();
}
function morningCanticle(p) {
  const M = 'morning', t = p.cel.t, w = t.w, c = p.cel;
  const festal = (t.sunday && !t.prelent && !t.lent) || c.rank === 'Solemnity' || c.rank === 'Feast' || t.octave || t.whitsun || (t.season === 'Christmas' && p.date <= E.add(t.f.xmas, 7));
  let pick;
  if (festal) pick = [74, 78];
  else if (t.sunday && t.prelent) pick = [79, 86];
  else if (t.sunday && t.lent || (t.passiontide && !t.sunday)) pick = [87, 89];
  else {
    const pen = t.prelent || t.lent;
    pick = { 1: [90, 92], 2: [79, 86], 3: pen ? [96, 98] : [93, 95], 4: [99, 101], 5: pen ? [96, 98] : [102, 104], 6: [79, 86] }[w] || [105, 107];
  }
  const body = (a, b) => rng(M, a + (B(M, a).k === 'rubric' ? 1 : 0), b);
  const teDeum = () => blk(M, 75) + `<p class="dirp xskip">${dirN(41)}</p>` + LAT('tedeum', rng(M, 76, 78), 11, 12, 13, 14, 15);
  if (festal) {
    // Directory 41: in Advent the Surge, illuminare, in Pre-Lent the Benedicite, in Lent the Salvator mundi may replace the Te Deum
    const alt = t.season === 'Advent' ? ['surge', 'Surge, illuminare', body(93, 95)] : t.prelent ? ['benedicite', 'Benedicite', body(79, 86)] : (t.lent || t.passiontide) ? ['salvator', 'Salvator mundi', body(87, 89)] : null;
    return alt ? VG('cant1-' + alt[0], 'tedeum', [['tedeum', 'Te Deum', teDeum()], alt]) : teDeum();
  }
  const name = B(M, pick[0] + 1) ? B(M, pick[0] + 1).h.replace(/<[^>]+>/g, '').split('.')[0] : 'Canticle';
  return VG('cant1-weekday', 'day', [['day', name, body(pick[0], pick[1])], ['benes', 'Benedictus es, Domine', body(105, 107)]]);
}
function ATAN() {
  const L = ORD.litany, i = L.findIndex(x => /Quicumque/.test(x.h));
  return L.slice(i + 1, i + 40).filter(x => x.k !== 'h1' && x.k !== 'h2' && x.k !== 'h3').map(x => x.k === 'rubric' ? `<p class="rub">${x.h}</p>` : `<p>${expandGP(x.h)}</p>`).join('');
}
function creed(off, a, b, p) {
  const t = p.cel.t;
  if (/^Trinity Sunday/.test(t.name) && t.sunday && !p.cel.sanct) {
    const ath = ATAN();
    return SEC('The Creed', 'creed') + VG('creed-trinity', 'ath', [['ath', 'Athanasian Creed', comDir(ath, 22, p)], ['ap', 'Apostles’ Creed', comDir(rng(off, a, a), 22, p) + LAT('creed', rng(off, b, b), 9)]], true);
  }
  const ap = SEC('The Apostles’ Creed', 'creed') + comDir(rng(off, a, a), 22, p) + LAT('creed', rng(off, b, b), 9);
  if (p.form) return ap;
  // Directory 22: on weekdays the Creed may be left out at one of the two Offices; on other days the Athanasian may take its place
  if (!t.sunday && p.cel.prec > 7) return IO('creed-' + off, 1, 'The Apostles’ Creed', ap);
  return t.sunday ? SEC('The Creed', 'creed') + VG('creed-dom', 'ap', [['ap', 'Apostles’ Creed', comDir(rng(off, a, a), 22, p) + LAT('creed', rng(off, b, b), 9)], ['ath', 'Athanasian Creed', ATAN()]], true) : ap;
}
// "O Lord, save the State. [In Canada: O Lord, save the King (Queen).]": the petition of the country chosen
const ESTADO = h => LANG === 'pt' ? h : h.replace(/O Lord, save the State\.([\s\S]*?)(<br>\s*<span class="r">R\.)/, (m, a, b) => (OPT.region === 'CA' ? 'O Lord, save the King <span class="r">(</span>Queen<span class="r">)</span>.' : 'O Lord, save the State.') + b);
function prayers(off, p, X) {
  const t = p.cel.t; let o = '';
  o += OPT.lay ? rng(off, X.lay[0], X.lay[1]) : rng(off, X.lord[0], X.lord[1]);
  o += rng(off, X.kyrie[0], X.kyrie[1] - 1) + LAT('pater', rng(off, X.kyrie[1], X.kyrie[1]), 3);
  o += rng(off, X.kyrie[1] + 1, X.kyrie[1] + 1);
  o += VG('suffrages', OPT.suffrages, ['A', 'B', 'C'].map(k => [k, k, ESTADO(rng(off, X.suff[k][0] + 1, X.suff[k][1]))]));
  o += SEC('The Collects', 'collects') + rng(off, X.collectRub, X.collectRub);
  o += H('The Collect of the Day') + p.collects.map(collectHTML).join('');
  if (!p.collects.length) o += rub('(No Collect found for this day.)');
  o += rng(off, X.fixed[0], X.fixed[1]);
  o += rng(off, X.opt[0], X.opt[1]);
  const wk = X.wk[p.date.getUTCDay()]; if (wk) { o += blk(off, wk); const nx = B(off, wk + 1); if (nx && nx.k === 'text' && !/^(<b>)?(A Collect|Coleta)/.test(nx.h)) o += blk(off, wk + 1); } // by the day itself: on the eve of a feast too
  o += IO('other-collects', 0, 'Other Collects', rng(off, X.extra[0], X.extra[1]));
  o += PRIV();
  o += PDV(off);
  o += SEC('Thanksgiving & Conclusion', 'conclusion') + rng(off, X.thanks[0], X.thanks[1]);
  { const sv = EASTER; EASTER = OCTAVE || /Pentecost/.test(t.name); o += rng(off, X.concl[0], X.concl[1]); EASTER = sv; }
  // Directory 25 and the Litany's rubric: after the Creed the Litany may replace the Prayers, the General Thanksgiving, and the Conclusion,
  // especially in Advent and Lent and on Rogation Days (and, by Prayer Book custom, on Wednesdays and Fridays at Morning Prayer).
  // It is permitted, not ordered: on those days a rubric points to it, and the choice stands just below (the owner's decision, 25 December 2026)
  const lit = t.rogation && !(p.firstEvensong && t.litMaior) || (off === 'morning' && (t.season === 'Advent' || t.lent || t.passiontide) && (t.w === 3 || t.w === 5));
  const conv = lit ? `<p class="rub">${LX('By custom the Litany is fitting today. Said here, it takes the place of the Prayers, the General Thanksgiving and the Conclusion.', 'Hoje, por costume, convém a Ladainha. Dita aqui, ela substitui as Orações, a Ação de Graças Geral e a Conclusão.')}${dirN(25)}</p>` : '';
  return conv + VG('litany', 'prayers', [['prayers', 'The Prayers', SEC('The Prayers', 'prayers') + o], ['litany', 'The Litany', SEC('The Litany', 'litany') + litanyHTML(p, true)]], true);
}
function litanyHTML(p, inOffice) {
  const L = 'litany', t = p ? p.cel.t : {};
  let o = inOffice ? rng(L, 4, 9) : comDir(rng(L, 3, 9), 25); // the rubric that Directory 25 lies behind is printed only where the Litany stands by itself
  o += IO('lit-ember', !!t.ember, 'For Ember Days and before an Ordination', rng(L, 11, 11), true);
  o += rng(L, 12, 12) + (OPT.region === 'CA' ? rng(L, 14, 14) : rng(L, 16, 16)) + rng(L, 17, 20) + rng(L, 21, 21) + LAT('pater', rng(L, 22, 22), 3);
  if (inOffice) o += rng(L, 23, 23) + p.collects.slice(0, 1).map(collectHTML).join('');
  let sup = rng(L, 24, 38, GPOK ? [] : [28, 29]);
  if (t.season === 'Advent') sup += rng(L, 39, 39) + rng(L, 40, 44);
  else if (t.lent || t.passiontide) sup += rng(L, 39, 39) + rng(L, 45, 49);
  o += IO('lit-supplication', 1, 'The Supplication', sup);
  o += rng(L, 50, 50) + VG('lit-end', 'chrys', [['chrys', 'Saint Chrysostom', rng(L, 51, 52)], ['alt', 'Or this', rng(L, 54, 54)]]) + rng(L, 55, 56);
  // a section that the book opens with a word in capitals inside a paragraph ("FROM all evil") is set in small capitals
  return o.replace(/<br>([A-ZÁÉÍÓÚÂÊÔÃÕÇ]{2,})(?=[\s,;])/g, (m, w) => `<br><span class="cap">${w[0] + w.slice(1).toLowerCase()}</span>`);
}
function evening(p) {
  const V = 'evening', t = p.cel.t; let o = '';
  p.noGP = !GPOK;
  o += SEC(p.firstEvensong ? 'Evening Prayer (First Evensong)' : 'Evening Prayer', 'top') + `<p class="occasion">${esc(p.cel.label || p.cel.name)}${p.firstEvensong ? ' <span class="small">· ' + LX('First Evensong', 'Primeiras Vésperas') + '</span>' : ''}</p>`;
  if (t.triduum && t.w >= 4 && t.w <= 5) o += `<p class="rub">${t.w === 4 ? LX('Those who take part in the evening Mass of the Lord’s Supper do not say Evening Prayer today.', 'Quem participa da Missa vespertina da Ceia do Senhor não reza hoje as Vésperas.') : LX('Those who take part in the celebration of the Lord’s Passion do not say Evening Prayer today.', 'Quem participa da celebração da Paixão do Senhor não reza hoje as Vésperas.')}${dirN(31)}</p>`;
  o += opening(V, p);
  if (!t.triduum) { const ph = rng(V, 15, 16) + VG('phos', 'a', [['a', 'O Gracious Light', rng(V, 17, 17)], ['b', 'Hail, gladdening Light', rng(V, 19, 19)], ['la', 'Iucunda lux', LA(19)]]);
    o += p.hymn ? IO('phos-on', 1, 'Phos hilaron', ph + `<p class="dirp xskip">${dirN(20)}</p>`) : ph; } // Directory 20: it may be left out when a hymn comes before the Magnificat
  o += SEC('The Psalms Appointed', 'psalms') + rng(V, 21, 21) + psalmsHTML(p, !p.noGP);
  o += withMass(V, p);
  const uma = soUma(p);
  o += uma ? UMA(V, 34, p) : SEC('The First Lesson', 'lesson1') + lessonHTML(V, 22, p.lessons[0], 'The First Lesson') + notesHTML(p);
  HORA = 'evening'; if (p.hymn) o += hymnHTML(p.hymn, 'A hymn may be sung before the Magnificat:', p.cel);
  o += SEC('Magnificat', 'magnificat') + blk(V, 29) + antHTML(p.antiphon) + LAT('magnificat', rng(V, 31, 32), 21) + antHTML(p.antiphon);
  if (!uma) {
    o += SEC('The Second Lesson', 'lesson2') + lessonHTML(V, 34, p.lessons[1], 'The Second Lesson');
    o += SEC('Canticle', 'canticle2');
    const w = p.date.getUTCDay(), pen = t.prelent || t.lent;
    const pick = p.firstEvensong && w === 6 ? [114, 115] : w === 0 ? (pen ? [121, 122] : [117, 119]) : ({ 1: [124, 125], 5: [124, 125], 3: [127, 130], 2: [132, 133], 4: [132, 133], 6: [114, 115] })[w];
    const nm = B(V, pick[0]).h.replace(/<[^>]+>/g, '').split('.')[0];
    // Directory 45: when Compline is to be said later, a New Testament Canticle replaces the Nunc dimittis
    o += VG('compline-later', OPT.compline ? 'nt' : 'nunc', [['nunc', 'Nunc dimittis', blk(V, 37) + VG('nunc-ant', 'nao', [['nao', LX('Without Antiphon', 'Sem antífona'), LAT('nunc', rng(V, 38, 38), 23)], ['sim', LX('With the Antiphon of Compline', 'Com a antífona das Completas'), `<p class="rub">${LX('The Antiphon may be used when Evening Prayer is the final Office of the day.', 'A antífona pode usar-se quando as Vésperas são o último Ofício do dia.')}${dirN(21)}</p>` + blk('compline', 65) + LAT('nunc', rng(V, 38, 38), 23) + blk('compline', 69)]])], ['nt', nm + ' (Compline later)', comDir(rub('Compline is to be said later: in place of the Nunc dimittis, the following Canticle is said.'), 45) + rng(V, pick[0], pick[1])]]);
  }
  o += creed(V, 40, 42, p);
  o += prayers(V, p, { lord: [44, 46], lay: [48, 50], kyrie: [51, 54], suff: { A: [56, 62], B: [63, 70], C: [71, 72] }, collectRub: 73, fixed: [76, 80], opt: [81, 82], wk: { 5: 83, 6: 85, 0: 87 }, extra: [90, 97], thanks: [98, 104], concl: [105, 107] });
  // Directory 40: Compline may follow Evensong directly
  { const pc = E.plan(p.date, 'compline'); pc.office = 'compline';
    const st = [GPOK, GPPASS, NOALL, OCTAVE, EASTER];
    NOPP = true; let ch; try { ch = compline(pc); } finally { NOPP = false; }
    [GPOK, GPPASS, NOALL, OCTAVE, EASTER] = st;
    o += IO('compline-follow', 0, 'Compline', `<h2 class="sec">${tr('Compline')}</h2>` + ch, true); }
  o += marian(p, 'evening');
  return o + POST();
}
// The Psalmody of the Minor Hours and of the Diurnum: the three Psalms the book gives the Hour, or those of the day of the week (from the Order
// for Diurnum, with Antiphon and Psalm-prayer), any of the seven days. The choice between the two is kept; that of the day is not
const DAYPS = { terce: [15, 17, 19], sext: [67, 69, 71], none: [120, 122, 124] };
const DVX = k => D.dev && D.dev.dev && D.dev.dev[k] ? D.dev.dev[k].parts : null;
function weekSet(p) { const t = p.c.t || {}, w = p.date.getUTCDay(); return w === 0 ? (t.easter ? 2 : 1) : w === 6 ? (t.ember || t.lent ? 9 : 8) : w + 2; }
const dtx = b => ((LANG === 'pt' && b[2] ? b[2] : b[1]) || '').replace(/ \/ /g, '<br>'), dt = x => (LANG === 'pt' ? x.pt : x.en) || x.en;
function psalmody(p, hour, def) {
  const T = 'daytime', P = DVX('diurnum');
  const book = rub('The following Psalms are said:') + DAYPS[hour].map(n => PSI(T, n, true)).join('') + rub('These Psalms may be replaced by the Psalms of the Four-Week Psalter of the Liturgy of the Hours.');
  if (!P) return book;
  const set = B => B.map(b => b[0] === 'ANT' ? antHTML(dtx(b)) : b[0] === 'PS' ? PSH((LANG === 'pt' ? 'Salmo ' : 'Psalm ') + esc(psPT(b[1])), esc(b[2] || ''), b[1]) + BIB('ps', b[1]) + (GPOK ? GPP() : '') : b[0] === 'C' ? `<p>${dtx(b)}</p>` : b[0] === '!' ? `<p class="rub">${dtx(b)}</p>` : '').join('');
  const week = VG(`week-${E.iso(p.date)}-${hour}`, String(weekSet(p)), P.map((x, i) => i ? [String(i), dt(x.t).replace(/-feira/, ''), set(x.b)] : null).filter(Boolean), true);
  return VG((def === 'week' ? 'diups-' : 'dayps-') + hour, def, [['book', LX('Of the Hour', 'Da Hora'), book], ['week', LX('Of the weekday', 'Do dia da semana'), week]]);
}
function daytime(p, hour) {
  const T = 'daytime', t = p.c.t, w = t.w; let o = '';
  const R = { terce: { a: 2, open: [3, 12], ps: [15, 17, 19], ch: 24, lord: [39, 41], lay: [43, 45], hc: [47, 47], end: [48, 52] }, sext: { a: 53, open: [54, 64], ps: [67, 69, 71], ch: 76, lord: [91, 93], lay: [95, 97], hc: [99, 101], end: [102, 106] }, none: { a: 107, open: [108, 117], ps: [120, 122, 124], ch: 129, lord: [144, 146], lay: [148, 150], hc: [152, 152], end: [153, 157] } }[hour];
  const name = { terce: 'Terce', sext: 'Sext', none: 'None' }[hour];
  o += SEC('Daytime Prayer: ' + name, 'top') + `<p class="occasion">${esc(p.c.label || p.c.name)}</p>`;
  const gpBlocks = { terce: [6, 7], sext: [58, 59], none: [111, 112] }[hour];
  // at noon the Angelus comes first, after the rubric that allows it (daytime 55)
  if (hour === 'sext') o += rng(T, 54, 55) + ANGELUS('sext', t);
  o += PRE() + rng(T, hour === 'sext' ? 56 : R.open[0], R.open[1], GPOK ? [] : gpBlocks);
  o += SEC('Psalmody', 'psalms') + psalmody(p, hour, 'book') + withMass(T, p);
  o += SEC('Chapter', 'chapter') + `<p class="ref">${B(T, R.ch + 2 * w).h}</p>` + blk(T, R.ch + 2 * w + 1);
  o += SEC('Collect', 'collect') + (OPT.lay ? rng(T, R.lay[0], R.lay[1]) : rng(T, R.lord[0], R.lord[1]));
  o += VG('daytimeCollect', OPT.daytimeCollect, [['hour', 'Of the Hour', rng(T, R.hc[0], R.hc[1])], ['day', 'Of the Day', p.collects.slice(0, 1).map(collectHTML).join('')]]);
  o += PRIV();
  o += PDV(hour);
  o += rng(T, R.end[0], R.end[1]);
  return o + POST();
}
function compline(p) {
  const C = 'compline', t = p.c.t, w = t.w; let o = '';
  o += SEC('Compline', 'top') + `<p class="occasion">${esc(p.cel.label || p.cel.name)}${p.firstEvensong ? ' <span class="small">(' + tr('after First Evensong') + ')</span>' : ''}</p>`;
  if (t.triduum && w === 6) o += `<p class="rub">${LX('Today Compline is said only by those who are not present at the Easter Vigil.', 'Hoje só reza as Completas quem não participa da Vigília Pascal.')}${dirN(32)}</p>`;
  o += PRE() + rng(C, 2, 18, GPOK ? [] : [17, 18]);
  if (t.prelent || t.lent || NOALL && !t.triduum) o += rng(C, 19, 20);   // after the First Evensong of Septuagesima too
  o += SEC('Psalms', 'psalms') + blk(C, 21);
  const weekly = { 0: [23], 1: [26], 2: [29], 3: [32, 34], 4: [37], 5: [40], 6: [43, 45] };
  const inv = [43, 32, 23, 45];
  const psl = L => L.map(n => PSI(C, n, true)).join('');
  o += VG('complinePs', OPT.complinePs, [['weekly', 'Of the weekday', psl(weekly[w])], ['fixed', 'Invariable (4, 31, 91, 134)', psl(inv)]]);
  o += SEC('Short Lesson', 'lesson') + rng(C, 47, 47) + VG('compline-lesson', 'a', [['a', 'Jeremiah 14:9', rng(C, 48, 48)], ['b', 'Hebrews 13:20–21', rng(C, 50, 51)]], true);
  o += rng(C, 52, 52) + VG('compline-resp', 'a', [['a', 'Short form', rng(C, 53, 53)], ['b', 'In corporate recitation', rng(C, 55, 57, GPOK && GPPASS ? [] : [57])]]);
  o += SEC('Hymn', 'hymn') + rng(C, 58, 59) + LAT('telucis', rng(C, 60, 62), 25, 26, 27) + '<div class="xskip" data-canto="telucis"></div>' + rng(C, 63, 63);
  o += SEC('Nunc dimittis', 'nunc') + rng(C, 64, 66) + LAT('nunc', rng(C, 67, 67), 23) + rng(C, 68, 69);
  o += SEC('Prayers', 'prayers') + rng(C, 70, 71) + LAT('pater', rng(C, 72, 72), 3) + rng(C, 73, 75);
  const cols = [['visit', 'Visit, we beseech thee', blk(C, 76)], ['keep', 'Keep watch, dear Lord', blk(C, 78)], ['jesus', 'O Lord Jesus Christ', blk(C, 80)], ['support', 'O Lord, support us', blk(C, 82)]];
  if (w === 6) cols.push(['sat', 'On Saturday', blk(C, 84)]);
  o += VG('compline-collect', w === 6 ? 'sat' : 'visit', cols, true);
  o += PRIV();
  o += PDV('compline', IO('compline-death', 1, LX('Preparation for Death', 'Preparação para a morte'), DEATHPREP()));
  o += rng(C, 85, 87) + marian(p, 'compline');
  return o + POST();
}
// the Lessons of the Office of the Dead are cited, not printed, in the book: each reference is followed by its text and opens its passage
const DLES = L => L.map(([r, en]) => `<p class="ref">${TOBIB(r, LANG === 'pt' ? refPT(r) : en, 'tobib')}</p>` + BIB('les', r)).join('');
// The Office of the Dead (Mattins, Evensong): every choice of the book's rubrics as a choice in the text
// in place of the Office Hymn on 2 November (the Proper, p. 440)
const FINVR = () => `<p><span class="r">V. </span>${LX('I heard a voice from heaven, saying unto me:', 'Ouvi uma voz do céu que me dizia:')}<br><span class="r">R. </span><b>${LX('Blessed are the dead which died in the Lord.', 'Felizes os mortos que morreram no Senhor.')}</b></p>`;
// dia: the Office of All Souls' Day itself; it then opens with what the Table of Lessons gives the day (Psalms 27 and 90, 130 and 139, and their Lessons)
function deadOffice(p, hour, dia) {
  const X = 'dead', ev = hour === 'evening', D1 = dia ? 'b' : 'a', nm = dia ? '-2nov' : '';
  const ps = (a, t) => blk(X, a) + (dia && t === 24 ? PSI(X, t).replace(/data-r="90[^"]*"/, 'data-r="90:1–12"').replace(/(>(?:Psalm|Salmo) [\d()]+)(?=<)/, `$1${LANG === 'pt' ? ',1-12' : ':1–12'}`) : PSI(X, t));   // All Souls’ Day: the Table gives the first twelve verses
  const RIP = n => blk(X, n);
  let o = PRE();
  if (!ev) {
    o += SEC('Mattins for the Faithful Departed', 'top') + rng(X, 2, 2) + rng(X, 5, 5);
    o += SEC('Invitatory', 'invitatory') + blk(X, 6) + rng(X, 7, 16);
    o += SEC('The Psalms', 'psalms') + rng(X, 18, 18);
    [[19, 21, 'Psalm 27'], [22, 24, 'Psalm 90'], [25, 27, 'Psalm 23'], [28, 30, 'Psalm 6']].forEach(([a, b, l], i) => o += IO('dm-ps' + nm + i, !dia || i < 2, l, rng(X, a, a) + ps(a + 1, b) + RIP(32), true));
    o += SEC('The Lessons', 'lessons') + rng(X, 34, 35) + VG('dm-lessons' + nm, D1, [['a', 'Isaiah 25 · 1 Cor 15', DLES([['Is 25:6–9', 'Isaiah 25:6–9'], ['1 Cor 15:51–57', '1 Corinthians 15:51–57']])], ['b', 'Isaiah 43 · John 5', DLES([['Is 43:1–7', 'Isaiah 43:1–7'], ['Jn 5:24–29', 'John 5:24–29']])], ['c', 'Wisdom 3 · Rev 7', DLES([['Wis 3:1–9c', 'Wisdom 3:1–9c'], ['Rev 7:9–17', 'Revelation 7:9–17']])]], true) + rng(X, 39, 40);
    o += SEC('Canticle', 'canticle1') + rng(X, 41, 45);
    if (dia) o += FINVR();
    o += SEC('Benedictus', 'benedictus') + rng(X, 46, 49) + LAT('benedictus', rng(X, 50, 51), 17) + rng(X, 52, 54);
    o += SEC('The Apostles’ Creed', 'creed') + rng(X, 56, 56) + LAT('creed', rng(X, 57, 57), 9);
    o += SEC('The Prayers', 'prayers') + (OPT.lay ? rng(X, 63, 65) : rng(X, 59, 61));
    o += rng(X, 66, 68) + LAT('pater', rng(X, 69, 69), 3) + rng(X, 70, 72);
    o += SEC('The Collects', 'collects') + rng(X, 73, 73) + [74, 75, 76].map((n, i) => IO('dm-col' + i, i === 0, ['O God, the Creator and Redeemer', 'O God, whose nature and property', 'O Lord, the Maker and Redeemer'][i], blk(X, n), true)).join('');
    o += PRIV() + SEC('Conclusion', 'conclusion') + rng(X, 77, 79);
  } else {
    o += SEC('Evensong for the Faithful Departed', 'top') + rng(X, 2, 2) + rng(X, 82, 82);
    o += SEC('The Psalms', 'psalms') + rub('A selection of the following Psalms is said with their Antiphons:');
    [[84, 86, 'Psalm 130'], [87, 89, 'Psalm 139 (1–11)'], [90, 92, 'Psalm 116'], [93, 95, 'Psalm 121'], [96, 98, 'Psalm 25']].forEach(([a, b, l], i) => o += IO('de-ps' + nm + i, i < (dia ? 2 : 3), l, rng(X, a, a + 1) + PSI(X, b) + RIP(100), true));
    o += SEC('The Lessons', 'lessons') + rng(X, 102, 103) + VG('de-lessons' + nm, D1, [['a', 'Lam 3 · John 11', DLES([['Lam 3:17–26', 'Lamentations 3:17–26'], ['Jn 11:21–27', 'John 11:21–27']])], ['b', 'Job 19 · Rev 1', DLES([['Job 19:21–27a', 'Job 19:21–27a'], ['Rev 1:9–18', 'Revelation 1:9–18']])]], true) + rng(X, 106, 108);
    if (dia) o += FINVR();
    o += SEC('Magnificat', 'magnificat') + `<p class="rub">${B(X, 109).h.replace(/<[^>]+>/g, '')}</p>` + rng(X, 110, 112) + LAT('magnificat', rng(X, 113, 113), 21) + rng(X, 114, 116);
    o += SEC('Nunc dimittis', 'nunc') + `<p class="rub">${B(X, 117).h.replace(/<[^>]+>/g, '')}</p>` + rng(X, 118, 120) + LAT('nunc', rng(X, 121, 121), 23) + rng(X, 122, 124);
    o += SEC('The Apostles’ Creed', 'creed') + rng(X, 126, 126) + LAT('creed', rng(X, 127, 127), 9);
    o += SEC('The Prayers', 'prayers') + (OPT.lay ? rng(X, 133, 135) : rng(X, 129, 131));
    o += rng(X, 136, 138) + LAT('pater', rng(X, 139, 139), 3) + rng(X, 140, 142);
    o += SEC('The Collects', 'collects') + rng(X, 143, 143) + [144, 145, 146].map((n, i) => IO('de-col' + i, i === 0, ['O God, the Creator and Redeemer', 'O God, whose nature and property', 'O Lord, the Maker and Redeemer'][i], blk(X, n), true)).join('');
    o += PRIV() + SEC('Conclusion', 'conclusion') + rng(X, 147, 149);
    if (dia) o += marian(p, 'evening');
  }
  return o + POST();
}
// the one reckoning of the Anthem of Our Lady said at the close of the day d (null from Maundy Thursday to Holy Saturday). It is said after
// Evensong or Compline, so the eves of Advent Sunday and of Trinity Sunday already have the Anthem of the season their First Evensong opens
const MARIAN = { alma: 'Alma Redemptoris Mater', ave: 'Ave Regina caelorum', easter: 'Regina caeli', salve: 'Salve Regina' };
function marianOf(d) {
  const f = E.frame(d);
  if (d <= E.mk(f.start + 1, 2, 2) || d >= E.add(f.nextA1, -1)) return 'alma';
  if (d < E.add(f.palm, 4)) return 'ave';
  if (d < f.E) return null;
  return d < E.add(f.trin, -1) ? 'easter' : 'salve';
}
// one of the four Anthems with its Versicle and Prayer, in the language of the page or in Latin (xm: Alma Redemptoris from Christmas Eve on)
function anthemBody(r, xm, noOf) {
  const A = 'anthems';
  const X = {
    alma: { title: 4, la: [5], en: [6], vr: xm ? [11, 14] : [7, 10] },
    ave: { title: 16, la: [17], en: [18], vr: [19, 21] },
    easter: { title: 24, la: [25, 26], en: [27, 28], vr: [29, 30] },
    salve: { title: 33, la: [34], en: [35], en2: [37], vr: [38, 40] }
  }[r];
  const en = X.en.map(n => blk(A, n)).join('') + (X.en2 ? rub('Or:') + X.en2.map(n => blk(A, n)).join('') : '');
  const VRL = (v, r, c) => `<p class="latin"><span class="r">V. </span>${v}<br><span class="r">R. </span><b>${r}</b></p><p class="latin">Orémus.</p><p class="latin">${c} <b>Amen.</b></p>`;
  const LV = {
    alma: xm ? VRL('Post partum, Virgo, invioláta permansísti.', 'Dei Génetrix, intercéde pro nobis.', 'DEUS, qui salútis ætérnæ, beátæ Maríæ virginitáte fecúnda, humáno géneri prǽmia præstitísti: tríbue, quǽsumus; ut ipsam pro nobis intercédere sentiámus, per quam merúimus auctórem vitæ suscípere, Dóminum nostrum Iesum Christum Fílium tuum.')
      : VRL('Ángelus Dómini nuntiávit Maríæ.', 'Et concépit de Spíritu Sancto.', 'GRÁTIAM tuam, quǽsumus, Dómine, méntibus nostris infúnde; ut qui, Ángelo nuntiánte, Christi Fílii tui Incarnatiónem cognóvimus, per passiónem eius et crucem, ad resurrectiónis glóriam perducámur. Per eúndem Christum Dóminum nostrum.'),
    ave: VRL('Dignáre me laudáre te, Virgo sacráta.', 'Da mihi virtútem contra hostes tuos.', 'CONCÉDE, miséricors Deus, fragilitáti nostræ præsídium; ut, qui sanctæ Dei Genetrícis memóriam ágimus, intercessiónis eius auxílio, a nostris iniquitátibus resurgámus. Per eúndem Christum Dóminum nostrum.'),
    easter: VRL('Gaude et lætáre, Virgo María, allelúia.', 'Quia surréxit Dóminus vere, allelúia.', 'DEUS, qui per resurrectiónem Fílii tui, Dómini nostri Iesu Christi, mundum lætificáre dignátus es: præsta, quǽsumus; ut per eius Genetrícem Vírginem Maríam, perpétuæ capiámus gáudia vitæ. Per eúndem Christum Dóminum nostrum.'),
    salve: VRL('Ora pro nobis, sancta Dei Génetrix.', 'Ut digni efficiámur promissiónibus Christi.', 'OMNÍPOTENS sempitérne Deus, qui gloriósæ Vírginis Matris Maríæ corpus et ánimam, ut dignum Fílii tui habitáculum éffici mererétur, Spíritu Sancto cooperánte, præparásti: da, ut cuius commemoratióne lætámur, eius pia intercessióne, ab instántibus malis et a morte perpétua liberémur. Per eúndem Christum Dóminum nostrum.')
  }[r];
  // Directory 26: the Versicle with its Response and the Collect may be left out
  const vrc = h => noOf ? IO('marian-vr', 1, LX('Versicle and Collect', 'Versículo e Coleta'), h) : h;
  // the Latin Anthem is followed by its Latin Versicle and Prayer (Breviarium Romanum)
  return `<h3 class="sub">${B(A, X.title).h.replace(/<[^>]+>/g, '')}</h3><div class="xskip" data-canto="${r}"></div>` + VG('la-marian', 'en', [['en', 'English', en + vrc(rng(A, X.vr[0], X.vr[1]))], ['la', 'Latina', X.la.map(n => blk(A, n, 'latin')).join('') + vrc(LV)]]);
}
function marian(p, where) {
  const A = 'anthems', t = p.cel.t, d = p.date, f = t.f, r = marianOf(d);
  if (!r) return SEC('Anthem of the Blessed Virgin Mary', 'marian') + rub('From Maundy Thursday to Easter the Anthem is omitted.');
  const xm = d >= E.add(f.xmas, -1) || t.season === 'Christmas' || t.season === 'Epiphany' || t.season === 'Pre-Lent';
  const body = anthemBody(r, xm, true);
  // Directory 26 and 40: after the final Office of the day
  const def = where === 'compline' || !OPT.compline;
  return IO('marian-' + where, def, 'Anthem of the Blessed Virgin Mary', SEC('Anthem of the Blessed Virgin Mary', 'marian') + comDir(rng(A, 2, 2), 26, p) + body, where === 'evening');
}
// ---------- the shorter forms of an Hour, composed as the Hours themselves: Family Prayer and the Diurnum ----------
// Their texts are the devotions 'family' (parts 1 to 4) and 'diurnum' (part 0), read here by kind of block; from the day come the Antiphon of the
// Gospel Canticle, the Lessons, the first Psalm and the Collect
const FAMPART = { morning: 1, daytime: 2, evening: 3, compline: 4 };
const VSL = b => `<p>${dtx(b).replace(/\*/g, '<span class="r">*</span>')}</p>`;
const VR = L => `<p>${L.map(b => `<span class="r">${b[0]}. </span>${b[0] === 'R' ? `<b>${dtx(b)}</b>` : dtx(b)}`).join('<br>')}</p>`;
const HYM = L => `<div class="hymn">${L.map(b => `<p class="hy">${dtx(b)}</p>`).join('')}</div>`;
const dayLesson = r => { const x = String(r).split(/\s+or\s+/)[0]; return `<p class="ref">${TOBIB(wholeCh(x), esc(refPT(x)), 'tobib')}</p>` + BIB('les', x); };
const PSD = r => PSH((LANG === 'pt' ? 'Salmo ' : 'Psalm ') + esc(psPT(E.psalmRef(r))), '', E.psalmRef(r)) + BIB('ps', E.psalmRef(r)) + (GPOK ? GPP() : '');
const dayCollect = (p, on) => p.collects && p.collects.length ? IO('fam-colday', on, LX('Collect of the Day', 'Coleta do dia'), p.collects.slice(0, 1).map(collectHTML).join('')) : '';
const label1 = h => { const m = [...h.matchAll(/<i>([^<]+)<\/i>/g)].pop(); return m ? m[1] : ''; };
function family(p, hour) {
  const off = p.office, P = DVX('family'), t = p.cel.t; if (!P) return '';
  const B = P[FAMPART[off]].b; let i = 0, o = '';
  const at = k => B[i] && B[i][0] === k, skip = () => { const s = i; while (at('!')) i++; return B.slice(s, i).map(b => `<p class="rub">${dtx(b)}</p>`).join(''); };
  const vr = () => { const s = i; while (at('V') || at('R')) i++; return s < i ? VR(B.slice(s, i)) : ''; };
  // "or this": the options that follow one another, each introduced by its rubric
  const opts = (k, one) => { const R = []; while (true) { R.push(one()); if (at('!') && B[i + 1] && B[i + 1][0] === k) i++; else return R; } };
  if (off === 'daytime') { while (B[i][0] !== '##') i++; i++; }   // the Angelus of the text is the fold of every Hour
  o += SEC(LX('Family Prayer', 'Ofício Familiar'), 'top') + `<p class="occasion">${esc((off === 'evening' || off === 'compline' ? p.cel : p.c).label || (off === 'evening' || off === 'compline' ? p.cel : p.c).name)}</p>` + ELOS([['#/dev/family/0', 'How this form is said', 'Como se reza esta forma']]);
  if (off !== 'compline') o += ANGELUS(off === 'daytime' ? 'sext' : off, t);
  o += PRE() + SEC(LX('Opening', 'Abertura'), 'opening') + skip() + VSL(B[i++]) + skip() + `<p>${dtx(B[i++])}</p>` + vr();
  const id = off + (off === 'daytime' ? '-' + hour : '');
  // the Psalm (at evening the Phos hilaron): the short ones of this form, or the first Psalm the day gives the Hour
  const ps = opts('###', () => { const h = B[i++], m = /^Psalm ([\d:–-]+)/.exec(h[1]), [l, inc] = dtx(h).split(' · '); let x = m ? PSH(esc(l), esc(inc || ''), m[1]) : `<h3 class="sub">${esc(dtx(h))}</h3>`; while (at('VS') || at('GP')) { const b = B[i++]; x += b[0] === 'GP' ? (GPOK ? GPP() : '') : VSL(b); } return [dtx(h), x]; });
  const day1 = off === 'compline' ? null : off === 'daytime' ? null : p.psalms && p.psalms[0] && String(p.psalms[0]).split(/,\s*(?=\d)/)[0];
  if (off === 'evening') o += SEC(LX('Hymn', 'Hino'), 'hymn') + VG('phos', 'a', [['a', 'O Gracious Light', rng('evening', 17, 17)], ['b', 'Hail, gladdening Light', rng('evening', 19, 19)], ['la', 'Iucunda lux', LA(19)]]) + (day1 ? SEC(LX('Psalmody', 'Salmodia'), 'psalms') + IO('fam-ps-evening', 0, LX('A Psalm of the day', 'Um Salmo do dia'), PSD(day1)) : '');
  else o += SEC(LX('Psalmody', 'Salmodia'), 'psalms') + VG('fam-ps-' + off, '0', ps.map((x, j) => [String(j), x[0].split(/ · |, /)[0], x[1]]).concat(day1 ? [['day', LX('Of the day', 'Do dia'), PSD(day1)]] : off === 'daytime' ? [['day', LX('Of the Hour', 'Da Hora'), PSI('daytime', DAYPS[hour][0], true)]] : []));
  // the Reading: the short ones, or a Lesson of the day
  o += SEC(LX('Reading', 'Leitura'), 'lesson1') + skip();
  const rd = opts('P', () => { const h = dtx(B[i++]); return [label1(h), `<p>${h}</p>`]; });
  const ls = (off === 'compline' || off === 'daytime' ? [] : p.lessons || []).filter(Boolean);
  o += VG('fam-ls-' + id + E.iso(p.date), '0', rd.map((x, j) => [String(j), x[0] || LX('Reading ', 'Leitura ') + (j + 1), x[1]]).concat(ls.slice(0, 2).map((r, j) => ['d' + j, (j ? LX('2nd of the day', '2.ª do dia') : LX('1st of the day', '1.ª do dia')), dayLesson(r)])), true) + vr();
  const vari = h => h.replace(/, no fim(?=\.)|, at the end(?=\.)/g, ''), quiet = vari(skip());
  if (at('###')) {
    if (B[i + 1][0] === 'HY') { // Compline: the hymn of the season
      const hy = opts('###', () => { const h = B[i++], s = i; while (at('HY')) i++; return [dtx(h), `<h3 class="sub">${esc(dtx(h))}</h3>` + HYM(B.slice(s, i))]; });
      o += quiet + SEC(LX('Hymn', 'Hino'), 'hymn') + VG('fam-hy-' + (t.lent ? 'lent' : 'year'), t.lent ? '1' : '0', hy.map((x, j) => [String(j), x[0], x[1]]), true);
    } else { // the Gospel Canticle, with the Antiphon the Office gives it today
      const h = B[i++]; i++; if (at('GP')) i++; // its text is that of the great Hour
      o += quiet + SEC(dtx(h), off === 'morning' ? 'benedictus' : 'magnificat') + (off === 'morning' ? blk('morning', 112) + antHTML(p.antiphon) + LAT('benedictus', rng('morning', 114, 114), 17) : blk('evening', 29) + antHTML(p.antiphon) + LAT('magnificat', rng('evening', 31, 32), 21)) + antHTML(p.antiphon);
      const may = skip(); i++; o += IO('fam-creed', 1, 'The Apostles’ Creed', creed('morning', 116, 118, p).replace(/<p class="rub">.*?<\/p>/, () => may));
    }
  } else o += quiet;
  // the prayers for various occasions have their page: a link, not "at the end"
  const OCC = ELOS([['#/dev/family/6', 'Prayers for Various Occasions', 'Orações Diversas']]);
  o += SEC('The Prayers', 'prayers') + vari(skip());
  while (B[i] && B[i][0] !== 'PRIV') { o += `<p>${dtx(B[i++])}</p>` + vari(skip()); } i++; o += OCC;   // Compline: thanksgiving, examination, contrition
  o += PRIV() + PDV(off === 'daytime' ? hour : off, off === 'compline' ? IO('compline-death', 0, LX('Preparation for Death', 'Preparação para a morte'), DEATHPREP()) : '');
  const ave = /Ave|Hail/.test(dtx(B[i++])); o += LAT('pater', rng('morning', 130, 130), 3) + (ave ? (LANG === 'pt' ? AVE_PT : AVE_EN) : '');
  o += SEC('Collect', 'collect') + skip();
  const co = opts('P', () => { const h = dtx(B[i++]); return [h.replace(/<[^>]+>/g, '').split(/[,:;]/)[0].toLowerCase().replace(/^./, c => c.toUpperCase()).slice(0, 28), `<p>${h}</p>`]; }), sat = co.length > 2 && t.w === 6;
  o += VG('fam-co-' + id + (sat ? 'sat' : ''), sat ? '2' : '0', co.map((x, j) => [String(j), LX('Collect ', 'Coleta ') + (j + 1), x[1]]).filter((x, j) => j < 2 || sat), true);
  if (at('COLDAY')) i++; if (off !== 'compline') o += dayCollect(p, 1);
  if (off === 'compline') { // the Song of Simeon with its Antiphon
    skip(); const h = B[i + 1]; i += 3; if (at('GP')) i++; i++;
    o += SEC(dtx(h), 'nunc') + rng('compline', 64, 66) + LAT('nunc', rng('compline', 67, 67), 23) + rng('compline', 68, 69) + SEC('Conclusion', 'conclusion') + skip() + `<p>${dtx(B[i++])}</p>` + skip() + `<p>${dtx(B[i++])}</p>` + marian(p, 'compline'); i++; skip(); if (at('MARIAN')) i++; o += vr();
  } else o += SEC('Conclusion', 'conclusion') + skip() + `<p>${dtx(B[i++])}</p>`;
  return o + POST();
}
function diurnum(p, hour) {
  const P = DVX('diurnum'), t = p.cel.t; if (!P) return '';
  const B = P[0].b, key = E.iso(p.date) + hour, HK = ['terce', 'sext', 'none'], HN = { terce: LX('Terce', 'Terça'), sext: LX('Sext', 'Sexta'), none: LX('None', 'Noa') }; let i = 0;
  const upto = f => { const s = i; while (i < B.length && !f(B[i])) i++; return B.slice(s, i); };
  const R = L => { let h = ''; for (let j = 0; j < L.length; j++) { const b = L[j]; if (b[0] === 'V' || b[0] === 'R') { const s = j; while (L[j + 1] && /^[VR]$/.test(L[j + 1][0])) j++; h += VR(L.slice(s, j + 1)); } else if (b[0] === '!') h += `<p class="rub">${dtx(b)}</p>`; else if (b[0] === 'P') h += `<p>${dtx(b)}</p>`; } return h; };
  let o = SEC(LX('Diurnum', 'Diurno'), 'top') + `<p class="occasion">${esc(p.c.label || p.c.name)}</p>`;
  if (hour === 'sext') o += ANGELUS('sext', t);
  const op = upto(b => b[0] === '###').filter(b => b[0] === 'V' || b[0] === 'R'), low = t.prelent || t.lent || t.triduum;
  o += PRE() + VR(op.slice(0, 2)) + (GPOK ? `<p><i>${LX('Officiant and People:', 'Oficiante e povo:')}</i></p>` + (LANG === 'pt' ? `<p><b>${GPPT}${NOALL ? '' : ' Aleluia.'}</b></p>` : `<p><b>${GPEN}${NOALL ? '' : ' Alleluia.'}</b></p>`) : '') + (low && !t.triduum ? VR(op.slice(2)) : '');
  // the hymns are those the book gives the three Hours
  o += SEC('Hymn', 'hymn') + VG('diu-hy-' + key, hour, [[9, 12], [61, 64], [114, 117]].map(([a, b], j) => [HK[j], HN[HK[j]], rng('daytime', a, b)]), true);
  upto(b => b[0] === 'LINK'); while (B[i][0] === 'LINK') i++;
  o += SEC('Psalmody', 'psalms') + psalmody(p, hour, 'week');
  o += SEC(LX('Reading', 'Leitura'), 'lesson1') + R(upto(b => b[0] === 'P'));
  const rd = []; while (B[i][0] === 'P') rd.push(dtx(B[i++])); const ls = (p.lessons || []).filter(Boolean);
  o += VG('diu-rd-' + key, '0', rd.map((h, j) => [String(j), label1(h) || LX('Reading ', 'Leitura ') + (j + 1), `<p>${h}</p>`]).concat(ls.slice(0, 2).map((r, j) => ['d' + j, j ? LX('2nd of the day', '2.ª do dia') : LX('1st of the day', '1.ª do dia'), dayLesson(r)])), true);
  o += R(upto(b => b[0] === '##')); i++;
  o += SEC('The Prayers', 'prayers') + R(upto(b => b[0] === 'C'));
  const co = []; while (B[i][0] === 'C') co.push(dtx(B[i++]));
  // the Collect that fits the Hour: the Holy Ghost at Terce, the Cross at Sext, peace at None
  const fit = { terce: 3, sext: 0, none: 2 }[hour];
  o += SEC('Collect', 'collect') + VG('diu-co-' + key, String(co[fit] ? fit : 0), co.map((h, j) => [String(j), LX('Collect ', 'Coleta ') + (j + 1), `<p>${h}</p>`]).concat(p.collects && p.collects.length ? [['day', LX('Of the Day', 'Do dia'), p.collects.slice(0, 1).map(collectHTML).join('')]] : []), true);
  const end = upto(b => b[0] === '##'); i++; const pr = B.slice(i), PT = end.filter(b => b[0] !== '!');
  o += IO('diu-preces', 0, LX('Suffrages', 'Preces'), R(pr)) + PRIV() + PDV(hour);
  o += SEC('Conclusion', 'conclusion') + VR(PT.filter(b => b[0] !== 'P')) + `<p class="rub">${dtx(end.filter(b => b[0] === '!').pop())}</p>` + PT.filter(b => b[0] === 'P').map(b => `<p>${dtx(b)}</p>`).join('');
  return o + POST();
}
function setLang() { LANG = OPT.lang === 'pt' ? 'pt' : 'en'; ORD = ordFor(LANG); GPTXT = '<span class="gp">' + GPS() + '</span>'; GP = '<p class="gp">' + GPS() + '</p>'; }
// 2 November: the Offices of the day are Mattins and Evensong of the Office of the Dead (the Proper, 2 November)
const finados = p => (p.office === 'morning' || p.office === 'evening') && !!p.cel.sanct && /FAITHFUL DEPARTED/.test(p.cel.sanct.title);
// Directory 10: "Holy Spirit" may be said for "Holy Ghost". The hymns keep their words, for the metre and the rhyme
const SPIRIT = h => LANG === 'pt' || OPT.spirit !== 'spirit' ? h : h.split(/(<div class="hymn">[\s\S]*?<\/div>)/).map((x, i) => i % 2 ? x : x.replace(/Holy Ghost(?! and thee,)/g, 'Holy Spirit').replace(/HOLY GHOST/g, 'HOLY SPIRIT')).join('');
function render(p, hour) {
  setLang();
  const tt = (p.office === 'evening' || p.office === 'compline' ? p.cel : p.c).t;
  NOALL = !!(tt.prelent || tt.lent || tt.triduum); OCTAVE = !!tt.octave; EASTER = !!tt.easter;
  GPOK = !(tt.triduum && !(tt.w === 6 && (p.office === 'evening' || p.office === 'compline'))); GPPASS = !tt.passiontide;
  const html = p.form === 'familia' ? family(p, hour || 'sext') : p.form === 'diurno' ? diurnum(p, hour || 'sext') : finados(p) ? `<p class="occasion">${esc(p.cel.label || p.cel.name)}</p>` + deadOffice(p, p.office, true) : p.office === 'morning' ? morning(p) : p.office === 'evening' ? evening(p) : p.office === 'compline' ? compline(p) : daytime(p, hour || 'sext');
  // a sub-heading that only repeats its section heading is dropped
  return SPIRIT(html.replace(/(<h2 class="sec"[^>]*>([^<]+)<\/h2>)<h3 class="sub">\2<\/h3>/g, '$1'));
}
G.DWOffice = { psJoin, marianOf, MARIAN, gloria: () => { setLang(); return GPP(); }, psHead: (l, i) => PSH(l, i), ordLang() { setLang(); return ORD; }, refPT: r => { setLang(); return refPT(r); }, lessonPT: r => lessonPT(r), psPT: r => { setLang(); return psPT(r); }, render, hymnKeys, horasDia: h => { setLang(); return horasDia(h); }, findHymn, bookName, litanyHTML: p => { setLang(); return litanyHTML(p, false); }, dead: (p, hour) => { setLang(); return deadOffice(p, hour); }, elos: L => { setLang(); return ELOS(L); }, dirN: n => { setLang(); return dirN(n); }, tobib: (r, l, c) => { setLang(); return TOBIB(r, l, c); }, hdev: k => { setLang(); return HDEV1(k); }, latin: LA, tr, TRMISS, resetPT: () => { ORDPT = null; } };
})(typeof window !== 'undefined' ? window : globalThis);
