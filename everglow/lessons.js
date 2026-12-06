// Original exercises written for Everglow. Existing dictionary-backed words retain their source links.
import {addExploration} from './question-batches/exploration.mjs';
import {addExtra} from './lesson-extra.js';
import english from './question-batches/english.mjs';
import french from './question-batches/french.mjs';
import spanish from './question-batches/spanish.mjs';
import arabic from './question-batches/arabic.mjs';
import knowledge from './question-batches/knowledge.mjs';
import {vocabulary} from './words.js';
export const topics={nature:'自然与植物',architecture:'建筑与器物',dialogue:'情景对话',grammar:'语法',reading:'分级阅读',listening:'听力与听写',writing:'写作与翻译',speech:'口语与跟读',words:'词汇与搭配',ielts:'IELTS 专项',culture:'综合知识与文化'};
const questions=[];
const add=(lang,level,topic,type,prompt,answers,explanation,extra={})=>{
  const id=lang+'-'+topic+'-'+questions.filter(q=>q.lang===lang&&q.topic===topic).length;
  questions.push({id,lang,level,topic,type,prompt,answers,explanation,source:'Everglow 原创',...extra});
};
const choice=(l,k,t,p,c,e,x)=>add(l,k,t,'choice',p,[c[0]],e,{options:c,...x});
const grammar={
 en:[
 ['A1','I saw ___ owl near the gate.',['an','a','the'],'owl 以元音音素开头，而且是第一次提到这只猫头鹰，用 an。'],
 ['A2','The lantern hangs ___ the doorway.',['above','during','among'],'above 表示在某物上方。during 用于时间；among 表示在一群事物之中。'],
 ['B1','I ___ the book before the library closed.',['had returned','have returned','will return'],'还书在关门之前，两者都在过去。过去完成时 had returned 明确标出先发生的动作。'],
 ['B1','The bridge ___ in 1890.',['was built','built','has built'],'桥是被建造的，用被动语态。1890 是明确的过去时间，用 was built。'],
 ['B2','The window, ___ faces east, catches the sunrise.',['which','that','where'],'逗号引出的部分是非限制性定语从句，which 指代 window 并作主语。'],
 ['B2','If I had checked the map, I ___ the wrong path.',['would not have taken','will not take','did not take'],'这是对过去的反事实假设，主句用 would have 加过去分词。'],
 ['C1','The council insisted that the plans ___ before launch.',['be revised','are revising','have revised'],'insist 表示要求时，that 从句可用动词原形。方案是被修订的，因此用 be revised。'],
 ['C1','___ the evidence, the team revised its forecast.',['Having reviewed','Having been reviewed','To be reviewed'],'主句主语 the team 主动完成审阅，且先审阅再修改，因此用完成式分词结构。'],
 ['C2','Not until the fourth trial ___ the source of the error.',['did we identify','we identified','we did identify'],'Not until 短语置于句首时，主句发生部分倒装，把 did 放在主语之前。']
 ],
 fr:[
 ['A1','___ bibliothèque ouvre à neuf heures.',['La','Le','Les'],'bibliothèque 是阴性单数，因此用 la。'],
 ['A1','Vous ___ un plan ?',['avez','avons','ont'],'avoir 对应 vous 的现在时变位是 avez。'],
 ['A2','Hier, elle ___ au musée.',['est allée','a allé','va'],'aller 的复合过去时用 être。主语 elle 是阴性单数，过去分词写 allée。'],
 ['B1','C’est le livre ___ je t’ai parlé.',['dont','que','où'],'parler de quelque chose 带介词 de，用 dont 来连接。']
 ],
 es:[
 ['A1','La biblioteca ___ al lado del puente.',['está','es','son'],'具体地点用 estar，主语是第三人称单数，所以用 está。'],
 ['A1','___ libros están en la mesa.',['Los','Las','El'],'libros 是阳性复数，定冠词用 los。'],
 ['A2','Ayer ___ una carta.',['escribí','escribo','escribiré'],'ayer 表示昨天，已完成的一次动作可用简单过去时 escribí。'],
 ['B1','Espero que ___ tiempo para leer.',['tengas','tienes','tendrá'],'esperar que 表达希望，从句使用虚拟式。tener 对应 tú 的现在虚拟式是 tengas。']
 ],
 ar:[
 ['A1','“这是一本书。”应怎么说？',['هَذَا كِتَابٌ.','هَذِهِ كِتَابٌ.','هَذَا مَكْتَبَةٌ.'],'كِتَاب 是阳性单数，近指用 هَذَا。'],
 ['A1','___ مَكْتَبَةٌ.（这是一座图书馆。）',['هَذِهِ','هَذَا','هُمْ'],'مَكْتَبَة 是阴性单数，近指用 هَذِهِ。'],
 ['A2','“我昨天写了一封信。”请选择过去时。',['كَتَبْتُ رِسَالَةً أَمْسِ.','أَكْتُبُ رِسَالَةً الآنَ.','سَأَكْتُبُ رِسَالَةً غَدًا.'],'كَتَبْتُ 是第一人称单数过去式，أَمْسِ 表示昨天。'],
 ['B1','لَنْ ___ غَدًا.（我明天不会去。）',['أَذْهَبَ','أَذْهَبُ','أَذْهَبْ'],'لَنْ 属于表示将来否定的虚词，后面的未完成体在此以 fatḥa 结尾。']
 ]};
for(const [lang,rows] of Object.entries(grammar))for(const [level,p,opts,e] of rows)choice(lang,level,'grammar',p,opts,e);

const readings=[
 ['en','A1','The gate opens at nine. On Sundays the gate opens at ten.','When does the gate open on Sundays?',['At ten.','At nine.','At noon.'],'第二句单独说星期日，open at ten 表示十点开放。'],
 ['en','B1','Mira borrowed a guide to night birds. She returned it the next morning, but kept a sketch of an owl.','What did Mira keep?',['A sketch.','The guide.','An owl.'],'returned 的是 guide；but 后的 kept 引出她留下的 sketch。'],
 ['en','B2','The campus replaced its lamps with brighter LEDs. Electricity use fell, yet residents reported more glare because some fixtures pointed towards their windows.','What explains the complaints?',['The direction of some fixtures.','An increase in electricity use.','A reduction in brightness.'],'yet 标志转折，because 明确指出眩光投诉的原因是灯具朝向窗户。'],
 ['en','C1','The pilot programme cut waiting times in two clinics. Neither clinic, however, served a rural population. The researchers cautioned that the results could not yet justify a national rollout.','Which limitation matters most?',['The sample may not represent rural clinics.','Waiting times were never measured.','The programme ran in every clinic.'],'neither 表明两家诊所都没有农村服务对象；这限制结论的可推广性。'],
 ['en','C2','The archive’s silence is not evidence of indifference. What survives in a collection depends on what institutions decided to preserve, and that decision was itself shaped by power.','What assumption does the author challenge?',['That missing records prove people were unconcerned.','That institutions decide what to preserve.','That surviving records can reveal power relations.'],'第一句否定的是从记录缺失推断公众冷漠。后一句说明记录保存本身受制度权力影响。'],
 ['fr','A1','La bibliothèque est fermée le lundi. Elle ouvre à neuf heures le mardi.','Quand ouvre-t-elle le mardi ?',['À neuf heures.','À midi.','À dix heures.'],'le mardi 后的 à neuf heures 就是周二的开门时间。'],
 ['fr','B1','Le musée devait fermer à dix-huit heures. Comme il y avait beaucoup de visiteurs, il est resté ouvert une heure de plus.','Pourquoi le musée est-il resté ouvert ?',['Il y avait beaucoup de visiteurs.','Il n’y avait personne.','Il faisait trop froid.'],'Comme 在句首引出原因，说明因为游客很多才延长开放。'],
 ['es','A1','Ana tiene un mapa. Su amigo lleva los billetes. Se encuentran en la estación.','¿Qué lleva el amigo?',['Los billetes.','Un mapa.','Una maleta.'],'第二句描述朋友，lleva los billetes 表示携带车票。'],
 ['es','B1','El puente estaba cerrado por obras. Por eso tomamos el autobús, aunque normalmente vamos a pie.','¿Por qué tomaron el autobús?',['El puente estaba cerrado.','Preferían viajar en autobús.','No sabían caminar.'],'por eso 表示结果，原因是桥因施工关闭。aunque 引出平时步行的对照。'],
 ['ar','A1','تَفْتَحُ الْمَكْتَبَةُ فِي السَّاعَةِ التَّاسِعَةِ.','什么时候开门？',['九点','十点','五点'],'السَّاعَةِ التَّاسِعَةِ 表示九点。'],
 ['ar','B1','أَرَادَتْ لَيْلَى أَنْ تَذْهَبَ إِلَى الْمَتْحَفِ، لَكِنَّهُ كَانَ مُغْلَقًا، فَذَهَبَتْ إِلَى الْحَدِيقَةِ.','莱拉最后去哪儿？',['花园','博物馆','图书馆'],'最后一小句 فَذَهَبَتْ إِلَى الْحَدِيقَةِ 表示因此去了花园。']
];
for(const [l,k,text,p,c,e] of readings)choice(l,k,'reading',p,c,e,{passage:text});

const scenes=[
 ['en','A1','Excuse me, where is the library?',['It is next to the bridge.','Yes, I am.','It is Wednesday.'],'where 询问地点，next to the bridge 给出具体位置。'],
 ['en','A2','Could I have the bill, please?',['Of course. I’ll bring it now.','I’m arriving tomorrow.','Turn left at the gate.'],'Could I have the bill? 是点餐场景中礼貌地请求账单。'],
 ['en','B2','A colleague asks why the report is late. Give a polite, specific update.',['I’m checking two figures. I’ll send it before four.','It’s late, so it’s late.','You should forget about it.'],'专业回复可以简述原因，并给出可执行的下一次更新时间。'],
 ['fr','A1','Bonjour, je voudrais un thé, s’il vous plaît.',['Bien sûr. Avec du lait ?','À gauche, au feu rouge.','Il est neuf heures.'],'je voudrais un thé 是礼貌点单，Avec du lait? 询问是否加奶。'],
 ['es','A1','Perdona, ¿dónde está la estación?',['Sigue recto y gira a la derecha.','Son las tres.','Me llamo Ana.'],'¿dónde está…? 询问位置，sigue recto 是直走。'],
 ['ar','A1','أَيْنَ الْمَكْتَبَةُ؟',['بِجَانِبِ الْحَدِيقَةِ.','السَّاعَةُ خَمْسَةٌ.','أَنَا بِخَيْرٍ.'],'أَيْنَ 问地点，بِجَانِبِ الْحَدِيقَةِ 表示在花园旁。']
];
for(const [l,k,p,c,e] of scenes)choice(l,k,'dialogue',p,c,e);

for(const [l,k,a,b,e] of [
 ['en','A1','The gate is open.','The bridge is open.','gate 是门，bridge 是桥。注意 The gate is open 的主语。'],
 ['en','B2','The lecture was postponed until Thursday.','The lecture was cancelled on Thursday.','postponed 是推迟；until Thursday 表示改到周四。'],
 ['en','C1','The committee will review the evidence before it votes.','The committee has already voted.','will review 指将来，before 确定先审查证据、后投票。'],
 ['fr','A1','Le livre est sur la table.','Le livre est sous la table.','sur 是在上面，sous 是在下面。'],
 ['fr','A2','Nous partons demain matin.','Nous partons demain soir.','matin 是上午，soir 是晚上。'],
 ['es','A1','La tienda abre a las nueve.','La tienda cierra a las nueve.','abre 是开门，cierra 是关门。'],
 ['es','A2','El tren llega mañana.','El tren sale mañana.','llega 是到达，sale 是出发。'],
 ['ar','A1','الْكِتَابُ عَلَى الطَّاوِلَةِ.','الْكِتَابُ تَحْتَ الطَّاوِلَةِ.','عَلَى 是在……上，تَحْتَ 是在……下。'],
 ['ar','A2','سَأَذْهَبُ إِلَى الْمَكْتَبَةِ غَدًا.','ذَهَبْتُ إِلَى الْمَكْتَبَةِ أَمْسِ.','سَأَذْهَبُ 表示将去，غَدًا 是明天。'],
]){
 choice(l,k,'listening','播放录音，选择听到的句子。',[a,b],e,{audio:a});
 add(l,k,'listening','text','听句子并写下来。',[a],e,{audio:a});
}
const writing=[
 ['en','A1','把「图书馆在桥旁边」译成英语。',['The library is next to the bridge.','The library is beside the bridge.'],'next to 和 beside 都可以表示紧挨着。点明地点的图书馆和桥时用 the。'],
 ['en','B1','写一封短邮件，告诉同学学习小组从周二改到周四，并请他确认。',['Hi Sam, our study group has moved from Tuesday to Thursday. Could you confirm that you can make it? Thanks!'],'自评：交代旧时间和新时间；礼貌提出确认要求；保持称呼和结束语清楚。'],
 ['en','B2','写一段 IELTS Task 1 风格概述。周一至周五图书馆访客数为 40、55、50、75、90。指出整体趋势和一个例外。',['Overall, visitor numbers rose from 40 to 90, despite a small decline on Wednesday.'],'概述先写主要趋势，再指出周三短暂下降；不必逐一列出所有数字。'],
 ['en','C1','写一段 IELTS Task 2 风格论证：大学是否应该要求学生使用公共交通？提出观点、理由和限制。',['Universities should encourage public transport rather than make it compulsory. Lower fares can reduce car use, but students in poorly connected areas need alternatives.'],'自评：立场明确，有因果理由，也考虑了交通不便群体。题目为原创练习，不是官方原题。'],
 ['fr','A1','译成法语：我想要一杯茶。',['Je voudrais un thé.'],'voudrais 常用于礼貌表达请求；茶是阳性，搭配 un thé。'],
 ['fr','B1','写两句邀请朋友周五去图书馆的话，并询问时间。',['Tu veux aller à la bibliothèque vendredi ? À quelle heure es-tu libre ?'],'自评：给出日期与目的地；用问句让对方能回答时间。'],
 ['es','A1','译成西班牙语：图书馆在哪里？',['¿Dónde está la biblioteca?'],'dónde 有重音，询问具体地点用 estar。'],
 ['es','B1','发一条简信，解释你为什么来晚，并提出新的见面时间。',['Perdona el retraso. Perdí el autobús. ¿Podemos vernos a las cuatro?'],'自评：包含致歉、具体原因和新时间。'],
 ['ar','A1','译成标准阿拉伯语：这是一座图书馆。',['هَذِهِ مَكْتَبَةٌ.'],'مَكْتَبَةٌ 是阴性单数，搭配 هَذِهِ。输入可省略元音标记。'],
 ['ar','B1','写简短留言，邀请同学明天在图书馆见面。',['هَلْ نَلْتَقِي غَدًا فِي الْمَكْتَبَةِ؟'],'自评：表达邀请，并明确日期和地点。']
];
for(const [l,k,p,a,e] of writing)add(l,k,'writing',k==='A1'?'text':'open',p,a,e);
for(const [l,k,p,a,e] of [
 ['en','A1','用两句话介绍你是谁、想学什么。','I’m Jia. I want to improve my French pronunciation.','先说姓名，再用 want to + 动词说明目标。'],
 ['en','B2','IELTS Part 2 风格：说一说你喜欢学习的地点。包括在哪里、环境如何以及它为什么有效。','I usually study at the public library. The quiet helps me focus, and the walk there gives me time to plan.','可用地点 → 细节 → 原因的顺序，再加一个具体经历。'],
 ['en','C1','IELTS Part 3 风格：有声环境是否一定会妨碍学习？','It depends on the task. Music may help with routine work, whereas difficult reading usually demands fewer distractions.','先给出条件，再对比不同任务。用 whereas 形成逻辑转折。'],
 ['fr','A1','跟读，再替换人名介绍自己。','Je m’appelle Lina. Je viens de Chine.','注意 m’appelle 的省音。介绍来自中国可用 de Chine。'],
 ['es','A1','跟读，再替换国家和目的地。','Soy de China y voy a la biblioteca.','soy de 表示来自，voy a 表示去。'],
 ['ar','A1','跟读，再替换名字。','اِسْمِي مَرْيَمُ. أَتَعَلَّمُ الْعَرَبِيَّةَ.','اِسْمِي 是我的名字，أَتَعَلَّمُ 是我正在学。']
])add(l,k,'speech','open',p,[a],e,{modelAudio:a});

const contextWords={
 en:[['nature','oak','橡树','An oak grows beside the path.','oak tree'],['nature','greenhouse','温室','The seedlings stay in the greenhouse.','a heated greenhouse'],['nature','owl','猫头鹰','An owl hunts after sunset.','a barn owl'],['architecture','arch','拱门','We passed under the stone arch.','a pointed arch'],['architecture','stained glass','彩色玻璃','Sunlight passed through the stained glass.','a stained-glass window'],['architecture','armillary sphere','浑天仪；环形星象仪','An armillary sphere models circles in the sky.','a brass armillary sphere']],
 fr:[['nature','le chêne','橡树','Le chêne pousse près du pont.','un vieux chêne'],['nature','la serre','温室','Les roses poussent dans la serre.','une serre chauffée'],['architecture','une arche','拱门','Nous passons sous une arche.','une arche en pierre'],['architecture','le vitrail','彩色玻璃窗','La lumière traverse le vitrail.','un vitrail ancien']],
 es:[['nature','el roble','橡树','El roble crece junto al puente.','un roble viejo'],['nature','el invernadero','温室','Las rosas crecen en el invernadero.','un invernadero pequeño'],['architecture','el arco','拱门','Pasamos bajo el arco.','un arco de piedra'],['architecture','la vidriera','彩色玻璃窗','La luz atraviesa la vidriera.','una vidriera de colores']],
 ar:[['nature','بَلُّوطَة','橡树','تَنْمُو بَلُّوطَةٌ قُرْبَ الطَّرِيقِ.','شَجَرَةُ بَلُّوطٍ'],['nature','بُومَة','猫头鹰','تَطِيرُ بُومَةٌ فِي اللَّيْلِ.','بُومَةٌ صَغِيرَةٌ'],['architecture','قَوْس','拱门','مَرَرْنَا تَحْتَ قَوْسٍ حَجَرِيٍّ.','قَوْسٌ حَجَرِيٌّ'],['architecture','جِسْر','桥','نَمْشِي فَوْقَ الْجِسْرِ.','جِسْرٌ قَدِيمٌ']]
};
for(const [l,items] of Object.entries(contextWords))for(const [topic,term,meaning,example,phrase] of items){
 const choices=[meaning,...items.filter(t=>t[2]!==meaning).map(t=>t[2]).slice(0,2)];
 choice(l,'A2',topic,term+' 是什么意思？',choices,term+' 表示「'+meaning+'」。搭配：'+phrase+'。',{passage:example,modelAudio:term});
}

for(const [l,rows] of Object.entries(vocabulary))rows.forEach(([term,ipa,meaning,example,collocation,level,source],i)=>{
 const choices=[meaning,...rows.filter((r,j)=>j!==i&&r[2]!==meaning).slice(i%4).map(r=>r[2]).filter((v,j,a)=>a.indexOf(v)===j).slice(0,2)];
 const meta={wordId:l+':'+i,id:l+'-v-'+i,passage:example,modelAudio:term,source:source||'Everglow 自编词卡'};
 choice(l,level||'A2','words',term+' 的意思是什么？',choices,'中文：'+meaning+'。发音：'+ipa+'。搭配：'+collocation+'。',meta);
 add(l,level||'A2','words','text','写出「'+meaning+'」对应的词。',[term],'参考拼写：'+term+'。例句：'+example+' 搭配：'+collocation+'。',{...meta,id:l+'-s-'+i,passage:undefined,modelAudio:undefined});
});
for(const [p,c,e] of [
 ['Which is closest in meaning to “coherent”?',['logically connected','deliberately vague','extremely expensive'],'coherent 强调整体有逻辑、连贯，logical 是最贴近的词。'],
 ['Which is the opposite of “beneficial”?',['harmful','helpful','effective'],'beneficial 表示有益，harmful 表示有害。'],
 ['The council plans to ___ resources for evening classes.',['allocate','attain','anticipate'],'allocate resources 是分配资源；attain a goal 是达成目标；anticipate demand 是预估需求。'],
 ['What does the prefix “inter-” add to “interdisciplinary”?',['between or among','before','without'],'inter- 表示在……之间，interdisciplinary 指跨学科的。'],
 ['What does the suffix “-able” indicate in “readable”?',['capable of being read','having read before','reading very slowly'],'-able 常表示能被……的，readable 表示可读的。']
])choice('en','B2','words',p,c,e);
addExtra(add,choice);
for(const [lang,batch] of Object.entries({en:english,fr:french,es:spanish,ar:arabic,zh:knowledge})){
  for(const [level,topic,skill,prompt,answers,explanation,extra] of batch){
    const open=topic==='speech'||topic==='dialogue'||topic==='ielts'&&['writing','speech'].includes(skill);
    add(lang,level,topic,open?'open':'text',prompt,answers,explanation,{skill,batch:'practice-228',...extra});
  }
}
addExploration(add,choice);
export const lessons=Object.freeze(questions);
