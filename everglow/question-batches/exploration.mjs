// Original drills. Each row teaches one distinct word, contrast, fact or situation.
const themes=[
 ['nature',[
  ['le nuage','la nube','السَّحَابَة','cloud','云朵'],
  ['la pluie','la lluvia','المَطَر','rain','雨'],
  ['la neige','la nieve','الثَّلْج','snow','雪'],
  ['le vent','el viento','الرِّيح','wind','风'],
  ['le ciel','el cielo','السَّمَاء','sky','天空'],
  ['un éclair','un relámpago','بَرْق','a flash of lightning','一道闪电'],
  ['le soleil','el sol','الشَّمْس','the sun','太阳'],
  ['une étoile','una estrella','نَجْمَة','a star','一颗星星'],
  ['une fleur','una flor','زَهْرَة','a flower','一朵花'],
  ['la colline','la colina','التَّلّ','hill','小山'],
  ['la forêt','el bosque','الغَابَة','forest','森林'],
  ['la montagne','la montaña','الجَبَل','mountain','山'],
  ['la rivière','el río','النَّهْر','river','河流'],
  ['la plage','la playa','الشَّاطِئ','beach','沙滩'],
  ['la mer','el mar','البَحْر','sea','海'],
  ['le sable','la arena','الرَّمْل','sand','沙子'],
  ['la feuille','la hoja','وَرَقَة الشَّجَرَة','leaf','树叶'],
  ['l’herbe','la hierba','العُشْب','grass','草'],
  ['le renard','el zorro','الثَّعْلَب','fox','狐狸'],
  ['le lapin','el conejo','الأَرْنَب','rabbit','兔子'],
  ['le canard','el pato','البَطَّة','duck','鸭子'],
  ['le cheval','el caballo','الحِصَان','horse','马'],
  ['la tortue','la tortuga','السُّلَحْفَاة','turtle','龟'],
  ['l’oiseau','el pájaro','الطَّائِر','bird','鸟'],
  ['la coccinelle','la mariquita','الدُّعْسُوقَة','ladybird','瓢虫'],
  ['l’abeille','la abeja','النَّحْلَة','bee','蜜蜂'],
 ]],
 ['architecture',[
  ['la chambre','el dormitorio','غُرْفَة النَّوْم','bedroom','卧室'],
  ['la cuisine','la cocina','المَطْبَخ','kitchen','厨房'],
  ['la fenêtre','la ventana','النَّافِذَة','window','窗户'],
  ['le mur','la pared','الجِدَار','wall','墙'],
  ['le toit','el tejado','السَّقْف','roof','屋顶'],
  ['le plafond','el techo','سَقْف الغُرْفَة','ceiling','室内天花板'],
  ['la salle','la sala','القَاعَة','hall','大厅'],
  ['la tour','la torre','البُرْج','tower','塔'],
  ['le palais','el palacio','القَصْر','palace','宫殿'],
  ['le château','el castillo','القَلْعَة','castle','城堡'],
  ['la clé','la llave','المِفْتَاح','key','钥匙'],
  ['la banque','el banco','المَصْرِف','bank','银行'],
  ['l’hôtel','el hotel','الفُنْدُق','hotel','旅馆'],
  ['la pharmacie','la farmacia','الصَّيْدَلِيَّة','pharmacy','药店'],
  ['le marché','el mercado','السُّوق','market','市场'],
  ['la boulangerie','la panadería','المَخْبَز','bakery','面包店'],
  ['le musée','el museo','المَتْحَف','museum','博物馆'],
  ['l’hôpital','el hospital','المُسْتَشْفَى','hospital','医院'],
  ['l’ascenseur','el ascensor','المِصْعَد','lift','电梯'],
 ]],
 ['words',[
  ['le lait','la leche','الحَلِيب','milk','牛奶'],
  ['le fromage','el queso','الجُبْن','cheese','奶酪'],
  ['le beurre','la mantequilla','الزُّبْدَة','butter','黄油'],
  ['le riz','el arroz','الأَرُزّ','rice','大米'],
  ['le sel','la sal','المِلْح','salt','盐'],
  ['le sucre','el azúcar','السُّكَّر','sugar','糖'],
  ['le miel','la miel','العَسَل','honey','蜂蜜'],
  ['la soupe','la sopa','الحَسَاء','soup','汤'],
  ['le citron','el limón','اللَّيْمُون','lemon','柠檬'],
  ['la fraise','la fresa','الفَرَاوِلَة','strawberry','草莓'],
  ['la banane','el plátano','المَوْزَة','banana','香蕉'],
  ['la carotte','la zanahoria','الجَزَرَة','carrot','胡萝卜'],
  ['la pomme de terre','la patata','البَطَاطِس','potato','土豆'],
  ['la tomate','el tomate','الطَّمَاطِم','tomato','番茄'],
  ['le poulet','el pollo','الدَّجَاج','chicken','鸡肉'],
  ['le poisson','el pescado','السَّمَك','fish','鱼肉'],
  ['le chocolat','el chocolate','الشُّوكُولَاتَة','chocolate','巧克力'],
  ['la bouteille','la botella','الزُّجَاجَة','bottle','瓶子'],
  ['la cuillère','la cuchara','المِلْعَقَة','spoon','勺子'],
  ['la fourchette','el tenedor','الشَّوْكَة','fork','餐叉'],
  ['le couteau','el cuchillo','السِّكِّين','knife','刀'],
  ['l’assiette','el plato','الطَّبَق','plate','盘子'],
  ['le verre','el vaso','الكَأْس','drinking glass','玻璃杯'],
  ['le manteau','el abrigo','المِعْطَف','coat','外套'],
  ['la chemise','la camisa','القَمِيص','shirt','衬衫'],
  ['la jupe','la falda','التَّنُّورَة','skirt','半身裙'],
  ['le pantalon','los pantalones','السِّرْوَال','trousers','长裤'],
  ['la chaussette','el calcetín','الجَوْرَب','sock','袜子'],
  ['la chaussure','el zapato','الحِذَاء','shoe','鞋'],
  ['le chapeau','el sombrero','القُبَّعَة','hat','帽子'],
  ['la valise','la maleta','حَقِيبَة السَّفَر','suitcase','行李箱'],
  ['le passeport','el pasaporte','جَوَاز السَّفَر','passport','护照'],
  ['le billet','el billete','التَّذْكِرَة','ticket','票'],
  ['le train','el tren','القِطَار','train','火车'],
  ['le bateau','el barco','القَارِب','boat','船'],
  ['l’avion','el avión','الطَّائِرَة','plane','飞机'],
  ['le vélo','la bicicleta','الدَّرَّاجَة','bicycle','自行车'],
  ['un stylo','un bolígrafo','قَلَم حِبْر','a pen','一支钢笔或圆珠笔'],
  ['la gomme','la goma','المِمْحَاة','eraser','橡皮'],
  ['le cahier','el cuaderno','الدَّفْتَر','notebook','笔记本'],
  ['la chaise','la silla','الكُرْسِيّ','chair','椅子'],
  ['la table','la mesa','الطَّاوِلَة','table','桌子'],
  ['la montre','el reloj de pulsera','سَاعَة اليَد','wristwatch','手表'],
  ['le téléphone','el teléfono','الهَاتِف','phone','电话'],
  ['la main','la mano','اليَد','hand','手'],
  ['le pied','el pie','القَدَم','foot','脚'],
  ['la bouche','la boca','الفَم','mouth','嘴'],
  ['le nez','la nariz','الأَنْف','nose','鼻子'],
  ['l’oreille','la oreja','الأُذُن','ear','耳朵'],
  ['le cœur','el corazón','القَلْب','heart','心脏'],
  ['le matin','la mañana','الصَّبَاح','morning','早晨'],
  ['le soir','la tarde','المَسَاء','evening','傍晚'],
  ['le printemps','la primavera','الرَّبِيع','spring','春季'],
  ['l’été','el verano','الصَّيْف','summer','夏季'],
  ['l’automne','el otoño','الخَرِيف','autumn','秋季'],
  ['l’hiver','el invierno','الشِّتَاء','winter','冬季'],
 ]],
];
const collocations=[
 ['B1','catch a glimpse of','瞥见','From the bridge, we managed to ___ the moon through a gap in the clouds.','catch a glimpse of','catch up with','A glimpse 是匆匆看一眼。'],
 ['B2','shed light on','阐明','The newly catalogued letters could ___ how apprentices were trained.','shed light on','take shelter from','shed light on 表示为问题提供线索、让人看得更清楚。'],
 ['B2','draw a distinction between','区分','The guide ___ restoration and reconstruction.','draws a distinction between','reaches an agreement on','draw a distinction between A and B 强调说明两者的差异。'],
 ['C1','lend credence to','增加可信度','Several independent observations ___ the astronomer’s explanation.','lend credence to','take issue with','lend credence to 表示让某个说法显得更可信。'],
 ['B1','make room for','腾出空间','Could you move your bag to ___ the next visitor?','make room for','take turns with','make room for 表示为别人腾出位置。'],
 ['B2','pose a threat to','构成威胁','Persistent moisture can ___ fragile manuscripts.','pose a threat to','bear a resemblance to','pose a threat to 表示对某事物构成威胁。'],
 ['B2','rule out','排除','A repeated test helped the team ___ a fault in the measuring instrument.','rule out','put forward','rule out 表示排除一种可能性。'],
 ['C1','withstand scrutiny','经得起审查','A strong argument should ___ even when readers question its assumptions.','withstand scrutiny','escape attention','scrutiny 是仔细审视。'],
];
const readings=[
 ['B1','culture','在北半球看到北极星靠近地平线时，观测者更可能位于哪里？',['靠近赤道','靠近北极','月球背面'],'在北半球，北极星的仰角大致等于观测者所在地的纬度。'],
 ['A1','culture','我们为什么会看到月亮发亮？',['月球反射太阳光','月球表面持续燃烧','地球的城市灯光照亮月球'],'可见月光主要是月球表面反射的太阳光。'],
 ['A1','culture','虹桥上的彩虹通常来自哪两样东西？',['阳光和水滴','云和月光','岩石和树叶'],'阳光进入水滴后发生折射、反射和色散。'],
 ['A1','architecture','石拱桥的拱圈主要通过哪种受力方式传力？',['受压','只受拉','只受扭'],'合理设计的石拱会沿拱圈把荷载以压力传向桥台。'],
 ['A2','culture','中国古代手卷通常怎样欣赏？',['边展开边观看局部','必须把整幅固定在墙上','先折成册页再读'],'传统手卷供人逐段展阅，观看顺序与展开过程相关。'],
 ['A1','culture','日晷靠什么指示时间？',['日影的位置','空气温度变化','风吹动盘面'],'随着太阳在天空中的视位置改变，晷针影子在盘面上移动。'],
 ['A1','nature','雾与云有哪些相同之处？',['可由悬浮的细小水滴组成','都是固体烟尘','都只在夜间出现'],'雾可理解为贴近地表的云。云也可能含冰晶。'],
 ['A2','culture','雨后阳光从你身后照来时，彩虹通常在哪一侧？',['前方','身后太阳旁','一定在头顶'],'常见彩虹以反太阳点为中心，太阳在观察者背后。'],
 ['A2','culture','用望远镜看天体时，较大的口径首先意味着什么？',['能收集更多光','会改变天体实际大小','不用调焦'],'较大的有效口径能让更多光进入望远镜。'],
 ['A1','nature','植物叶片中的叶绿素有什么作用？',['吸收光能','让根系直接吸收空气','把夜晚变成白天'],'叶绿素吸收光能，供光合作用使用。'],
 ['A2','architecture','彩窗中用于连接传统独立玻璃片的成形金属条常用什么材料？',['铅','木炭','生铁铸块'],'传统铅条有槽口，用来嵌住玻璃边缘。'],
];
const dialogue=[
 ['A1','The guide asks: “Would you like a map?” Choose a polite acceptance.',['Yes, please.','Yes, it is.','Near the gate.'],'接受对方好意可用 Yes, please。'],
 ['A2','Your partner says: “I took the wrong bus.” Offer a practical next step.',['Get off at the next stop and check the route.','I ordered soup yesterday.','Is the museum made of stone?'],'先下车再确认路线，回应了乘错车的问题。'],
 ['B1','The museum guide is speaking too quickly. Ask them to slow down.',['Could you speak a little more slowly, please?','Would you speed things up?','Have you just left the museum?'],'Could you…? 是礼貌请求。slowly 修饰 speak。'],
 ['B2','A teammate missed the briefing. Offer to summarize without blaming them.',['I can walk you through the main decisions.','It’s entirely your fault.','Learning is completely pointless now.'],'walk someone through something 是带对方逐步理解。'],
];
const grammar=[
 ['A1','There ___ two chairs by the window.',['are','is','be'],'two chairs 是复数，存在句用 there are。'],
 ['A2','We have lived near the harbour ___ 2021.',['since','for','during'],'since 后接起点，for 后接一段时间。'],
 ['B1','If the bridge is closed tomorrow, we ___ the ferry.',['will take','would have taken','had taken'],'真实的未来条件，if 从句现在时，主句可用 will。'],
 ['B2','I wish I ___ my camera yesterday.',['had brought','bring','will bring'],'对过去的遗憾在 wish 后用过去完成时。'],
 ['C1','Only after we checked the register ___ the error.',['did we notice','we noticed','had we noticing'],'Only after 放句首时主句发生部分倒装。'],
 ['C2','Were the archive ___, researchers would need new permits.',['to close','closed yesterday','closing last year'],'Were + 主语 + to do 是省略 if 的条件倒装。'],
];
const ielts=[
 ['B2','overview','IELTS Task 1 概述。三年间，铁路出行占比从20%升至38%，私家车从58%降至42%，公交维持在约20%。写两句概述。',['Rail travel became more common while car use declined. The share of bus journeys remained broadly stable.'],'概述提炼主要变化与稳定项。把逐年具体数字留给细节段。'],
 ['B2','reading','Information: Access to the observatory is free, but the evening tour requires advance booking. Statement: Visitors must pay to enter the observatory.',['False','Not Given','True'],'题干说必须付费，原文说免费，二者矛盾。预订要求不等于收费。'],
 ['C1','writing','IELTS Task 2 论证练习：市中心是否应减少停车位以支持公共交通？提出立场，并回应交通不便地区居民的顾虑。',['City centres should gradually reduce parking where frequent public transport is available. Before removing spaces, however, cities should improve links for residents who live beyond the main routes.'],'自评：有条件地提出立场，回应出行公平问题，并给出具体措施。'],
];
export function addExploration(add,choice){
  const batch='exploration-20261128';
  for(const [topic,rows] of themes){
    for(const [index,row] of rows.entries()){
      const [fr,es,ar,en,meaning]=row;
      const wrong=[rows[(index+5)%rows.length][4],rows[(index+11)%rows.length][4]];
      for(const [lang,word] of Object.entries({fr,es,ar,en})){
        choice(lang,'A1',topic,'「'+word+'」对应哪个意思？',[meaning,...wrong],
          word+' 表示「'+meaning+'」。'+(lang==='fr'||lang==='es'?'朗读时一起记住词条显示的冠词。':''),
          {skill:'discovery-'+topic,batch,modelAudio:word});
      }
    }
  }
  for(const [level,term,meaning,prompt,answer,wrong,explanation] of collocations)
    choice('en',level,'words',prompt,[answer,wrong],term+' 表示「'+meaning+'」。'+explanation,{skill:'collocation',batch});
  for(const [lang,topic,rows] of [['zh',null,readings],['en','grammar',grammar],['en','dialogue',dialogue]]){
    for(const row of rows){
      const level=row[0],[prompt,options,explanation]=row.slice(topic?1:2);
      choice(lang,level,topic??row[1],prompt,options,explanation,{skill:'exploration',batch});
    }
  }
  for(const [level,skill,prompt,answers,explanation] of ielts){
    if(skill==='reading')choice('en',level,'ielts',prompt,answers,explanation,{skill,batch});
    else add('en',level,'ielts','open',prompt,answers,explanation,{skill,batch});
  }
}
