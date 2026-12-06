// Original exercises. Each accepted answer is independent of display order.
const vocabulary={
 en:[
 ['A1','door','门','Please close the door.'],['A1','chair','椅子','The chair is by the window.'],['A1','garden','花园','We eat lunch in the garden.'],
 ['A2','receipt','收据','Keep the receipt in your bag.'],['A2','appointment','预约','I have an appointment at noon.'],['A2','entrance','入口','Meet me at the main entrance.'],
 ['B1','deadline','截止日期','We agreed on a Friday deadline.'],['B1','invoice','发票；付款账单','The supplier sent an invoice.'],['B1','estimate','估算','This estimate includes labour.'],
 ['B2','commissioning','试运行；投运调试','Commissioning begins after the inspection.'],['B2','throughput','处理量；吞吐量','The new pump increased throughput.'],['B2','setpoint','设定值','Check the temperature setpoint before startup.'],
 ['B2','procurement','采购','Procurement requested three quotations.'],['B2','pressure drop','压降','The pressure drop increased across the filter.'],['B2','heat exchanger','换热器','The heat exchanger recovers waste heat.'],
 ['C1','bottleneck','瓶颈','The compressor is the production bottleneck.'],['C1','contingency','应急安排；意外情况','The schedule includes a contingency for delays.'],
 ['C1','trade-off','取舍','There is a trade-off between cost and capacity.'],['C2','equivocal','含糊的；无法明确判断的','The early test results were equivocal.'],['C2','intractable','难以处理的','The dispute proved intractable.']
 ],
 fr:[
 ['A1','zéro','零','Il est zéro heure.'],['A1','sept','七','J’ai sept livres.'],['A1','treize','十三','Elle a treize ans.'],['A1','soixante','六十','Le trajet dure soixante minutes.'],
 ['A1','lundi','星期一','Je travaille lundi.'],['A1','jeudi','星期四','Le cours est jeudi.'],['A1','janvier','一月','Elle arrive en janvier.'],['A1','avril','四月','Nous partons en avril.'],
 ['A1','demain','明天','À demain !'],['A1','merci','谢谢','Merci beaucoup !'],['A1','bonjour','你好；早上好','Bonjour, madame.'],['A1','le billet','票','Voici le billet.'],
 ['A2','un rendez-vous','预约；约会','J’ai un rendez-vous à midi.'],['A2','le quartier','街区','J’habite dans ce quartier.'],['A2','la pharmacie','药店','La pharmacie est ouverte.'],
 ['B1','une panne','故障','Le train est arrêté à cause d’une panne.'],['B1','un délai','期限；等待时间','Le délai est de deux semaines.'],
 ['B2','une démarche','办理步骤；做法','Cette démarche prend du temps.'],['B2','la pénurie','短缺','La région connaît une pénurie d’eau.'],['C1','un enjeu','重大问题；利害所在','La sécurité est un enjeu majeur.'],['C2','sibyllin','隐晦难懂的','Sa réponse reste sibylline.']
 ],
 es:[
 ['A1','cero','零','Tengo cero mensajes.'],['A1','siete','七','Hay siete sillas.'],['A1','trece','十三','Tengo trece años.'],['A1','sesenta','六十','La clase dura sesenta minutos.'],
 ['A1','lunes','星期一','Trabajo el lunes.'],['A1','jueves','星期四','Nos vemos el jueves.'],['A1','enero','一月','Viajo en enero.'],['A1','abril','四月','Cumplo años en abril.'],
 ['A1','mañana','明天','Hasta mañana.'],['A1','gracias','谢谢','Muchas gracias.'],['A1','buenos días','早上好','Buenos días, profesora.'],['A1','el billete','车票；纸币','Compro el billete en la estación.'],
 ['A2','la cita','预约；约会','Tengo una cita a las doce.'],['A2','el barrio','街区','Vivo en este barrio.'],['A2','la farmacia','药店','La farmacia está abierta.'],
 ['B1','la avería','故障','El tren se detuvo por una avería.'],['B1','el plazo','期限','El plazo termina el viernes.'],
 ['B2','el trámite','手续','El trámite requiere dos documentos.'],['B2','la escasez','短缺','La escasez de agua preocupa a la ciudad.'],['C1','el matiz','细微差别','Hay un matiz importante en la traducción.'],['C2','inextricable','难以解开的','El caso parecía inextricable.']
 ],
 ar:[
 ['A1','صِفْر','零','الرَّقْمُ صِفْرٌ.'],['A1','سَبْعَة','七','عِنْدِي سَبْعَةُ كُتُبٍ.'],['A1','عَشَرَة','十','عِنْدِي عَشَرَةُ أَقْلَامٍ.'],['A1','مِائَة','一百','هُنَاكَ مِائَةُ طَالِبٍ.'],
 ['A1','الِاثْنَيْن','星期一','الدَّرْسُ يَوْمَ الِاثْنَيْنِ.'],['A1','الْخَمِيس','星期四','نَلْتَقِي يَوْمَ الْخَمِيسِ.'],['A1','يَنَايِر','一月','تَبْدَأُ الدِّرَاسَةُ فِي يَنَايِرَ.'],['A1','أَبْرِيل','四月','أَسَافِرُ فِي أَبْرِيلَ.'],
 ['A1','غَدًا','明天','أَرَاكَ غَدًا.'],['A1','شُكْرًا','谢谢','شُكْرًا جَزِيلًا.'],['A1','مَرْحَبًا','你好','مَرْحَبًا يَا لَيْلَى.'],['A1','تَذْكِرَة','票','هَذِهِ تَذْكِرَةُ الْقِطَارِ.'],
 ['A2','مَوْعِد','预约；约定时间','عِنْدِي مَوْعِدٌ عِنْدَ الظُّهْرِ.'],['A2','حَيّ','街区','أَسْكُنُ فِي هَذَا الْحَيِّ.'],['A2','صَيْدَلِيَّة','药店','الصَّيْدَلِيَّةُ مَفْتُوحَةٌ.'],
 ['B1','عُطْل','故障','تَوَقَّفَ الْقِطَارُ بِسَبَبِ عُطْلٍ.'],['B1','مُهْلَة','宽限期；期限','نَحْتَاجُ إِلَى مُهْلَةٍ إِضَافِيَّةٍ.'],
 ['B2','إِجْرَاء','手续；措施','يَتَطَلَّبُ هَذَا الْإِجْرَاءُ وَثِيقَتَيْنِ.'],['B2','نُدْرَة','稀缺','تُعَانِي الْمِنْطَقَةُ مِنْ نُدْرَةِ الْمِيَاهِ.'],
 ['C1','تَبَايُن','差异；差距','تَكْشِفُ الْبَيَانَاتُ تَبَايُنًا بَيْنَ الْمَنَاطِقِ.'],['C2','اسْتِعْصَاء','顽固难解；难以解决','يَدُلُّ اسْتِعْصَاءُ الْمَسْأَلَةِ عَلَى تَعَقُّدِهَا.']
 ]
};
const grammar=[
 ['en','A1','She ___ two books.',['has'],'第三人称单数 she 搭配 has。'],
 ['en','A1','They ___ at the gate.',['are'],'第三人称复数 they 搭配 are。'],
 ['en','A2','纠错：He don’t read at night.',['He doesn’t read at night.'],'一般现在时 he 后用 doesn’t，read 保持原形。'],
 ['en','A2','纠错：I went there in Monday.',['I went there on Monday.'],'星期几前用 on。'],
 ['en','B1','改被动语态：The team tests every valve.',['Every valve is tested by the team.','Every valve is tested.'],'受事 every valve 作单数主语，用 is tested。'],
 ['en','B1','排序：often / the train / takes / Maya',['Maya often takes the train.'],'频率副词 often 常放在实义动词 takes 前。'],
 ['en','B2','纠错：The equipment are ready.',['The equipment is ready.'],'equipment 不可数，谓语用单数。'],
 ['en','B2','If the valve ___ closed, the test would have failed.',['had remained'],'过去反事实条件句使用 had + 过去分词。'],
 ['en','C1','纠错：Only then we noticed the error.',['Only then did we notice the error.'],'only then 置于句首触发部分倒装。'],
 ['en','C2','补全倒装：___ the report been available, we would have read it.',['Had'],'Had the report been available 相当于 If the report had been available。'],
 ['fr','A1','排序：un thé / voudrais / je',['Je voudrais un thé.'],'先说主语 je，再接 voudrais 和宾语。'],
 ['fr','A2','纠错：Nous est dans la bibliothèque.',['Nous sommes dans la bibliothèque.'],'être 对应 nous 要用 sommes。'],
 ['fr','B1','Il faut que tu ___ ici.（être）',['sois'],'il faut que 后用虚拟式，être 对应 tu 是 sois。'],
 ['es','A1','排序：un libro / lee / Ana',['Ana lee un libro.'],'主语 Ana 后接变位动词 lee 和宾语。'],
 ['es','A2','纠错：Yo tiene dos libros.',['Yo tengo dos libros.','Tengo dos libros.'],'tener 的第一人称是 tengo，主语 yo 可省。'],
 ['es','B1','Te llamaré cuando ___ a casa.（llegar, yo）',['llegue'],'尚未发生的将来时间从句用现在虚拟式。'],
 ['ar','A1','排序：الْمَكْتَبَةُ / هَذِهِ',['هَذِهِ الْمَكْتَبَةُ.'],'指示词 هَذِهِ 放在阴性名词之前，组成「这座图书馆」。'],
 ['ar','A2','补全「我不懂」：لَا ___',['أَفْهَمُ'],'第一人称单数用 أَفْهَمُ；لَا 表示否定。'],
];
const dialogues=[
 ['en','A1','你想礼貌地请对方再说一次。',['Could you say that again, please?'],'Could you…? 是礼貌请求；again 表示再一次。'],
 ['en','A2','你在咖啡店想要一杯不加糖的茶。',['Could I have a tea without sugar, please?'],'without 后接名词 sugar。也可说 some tea。'],
 ['en','B1','会议时间冲突。用一句话提出把会议推迟到周五。',['Could we move the meeting to Friday?'],'move the meeting to + 时间，清楚提出改期。'],
 ['en','B2','设备测试延期。向业主解释已查到压降异常，并承诺提供下一次更新。',['We found an unexpected pressure drop and will send an update after the next test.'],'先交代已知事实，再承诺下一次更新。不要在原因未确认时保证某一结论。'],
 ['en','C1','面试中用 STAR 结构说明如何解决工程变更。',['The vendor changed a valve specification late. I checked the pressure ratings, discussed the options with the lead engineer and issued a revised drawing before the review.'],'结构依次是情境、任务、行动和结果。可补充量化成效。'],
 ['fr','A1','想问现在几点，用法语怎么说？',['Quelle heure est-il ?'],'quelle 修饰阴性名词 heure，est-il 是倒装问句。'],
 ['es','A1','想问一张票多少钱，用西语怎么说？',['¿Cuánto cuesta un billete?','¿Cuánto cuesta el billete?'],'cuánto cuesta 询问单数事物的价格。'],
 ['ar','A1','你想问对方叫什么名字。对男性说。',['مَا اسْمُكَ؟'],'مَا 询问是什么，后缀 ـكَ 表示你的（对男性）。']
];
const ielts=[
 ['B1','listening','The seminar has moved from room 14 to room 40.','输入研讨会的新教室号码。',['40','forty'],'from 14 to 40 先给旧地点，再给新地点。'],
 ['B1','listening','The workshop costs fifteen pounds, but students pay twelve.','学生实际付多少英镑？',['12','twelve'],'but 后明确给出学生价 twelve。'],
 ['B2','reading','All visitors must reserve a ticket online. Children under six may enter without a ticket.','判断陈述：A five-year-old needs a ticket.',['False','错误'],'原文明确说六岁以下免票，所以陈述与原文矛盾。'],
 ['B2','reading','The trial involved twenty households and lasted six months.','判断陈述：Most households were in rural areas.',['Not Given','未提及'],'只给样本量和时长，地点未提到。'],
 ['B2','reading','The map labels the old bridge as the shortest route. The route through the park, however, is better lit.','哪条路线照明更好？',['The route through the park','through the park','穿过公园的路线'],'shortest 指距离最短；however 后的 better lit 指照明更好。'],
 ['B2','writing','','Task 1 原创：A 城骑车通勤比例从 2010 年的 12% 增至 2020 年的 24%，B 城同期从 18% 降至 15%。写一句总览。',['Overall, cycling to work became more common in City A but slightly less common in City B.'],'总览指出两地相反趋势，并说明 B 的降幅较小。'],
 ['C1','writing','','Task 2 原创：城市应优先投入公共交通还是道路扩建？写出立场、依据和一个限制条件。',['Cities should prioritise public transport in dense areas, where one bus can replace many cars. Road improvements may still be necessary in places with limited transit coverage.'],'解释适用条件，支撑因果，避免一概而论。'],
 ['B1','speech','','Part 1 原创：What do you usually do on your way to work? 回答并举一个例子。',['I usually listen to a short podcast. For example, I listen to a French pronunciation lesson while I walk to the station.'],'用频率副词回答，再给明确例子。'],
 ['B2','speech','','Part 2 原创：描述一次学会解决困难问题的经历，说清问题、方法和感受。',['I struggled to read a process diagram. I traced one stream at a time and checked the symbols with a colleague. After a week, I could explain the whole system.'],'用过去时组织经历，并说明如何解决困难。'],
 ['C1','speech','','Part 3 原创：公司应该如何评价员工培训的效果？',['They can compare performance before and after training, but they should also consider changes in workload or team support.'],'提供可衡量指标，再说明干扰因素。']
];
const knowledge=[
 ['history','古代奥运会通常与哪个希腊地点关联？',['奥林匹亚','Olympia'],'古代奥运会在奥林匹亚举行；奥林匹亚与奥林匹斯山是不同地点。'],
 ['history','印刷术发展史中，活字印刷的关键特征是什么？',['字模可重新排列并复用','活字可以重排'],'每个字可以独立排版、取出，再用于新的页面。'],
 ['geography','位于北半球的赤道以北地区，其纬度用哪个字母表示？',['N','北纬'],'纬度以赤道为 0°；以北标 N，以南标 S。'],
 ['geography','连接大西洋与太平洋、位于中美洲的人工航道叫什么？',['巴拿马运河','Panama Canal'],'巴拿马运河横穿巴拿马地峡。'],
 ['literature','叙述者用「我」讲述自己看到的故事，通常是什么人称？',['第一人称','第一人称叙述'],'第一人称受叙述者的亲历与认知范围限制。'],
 ['astronomy','月球主要反射哪颗恒星的光？',['太阳','Sun','the Sun'],'月亮可见的亮度主要来自反射太阳光。'],
 ['astronomy','产生四季变化的主要原因是地轴倾斜还是地日距离变化？',['地轴倾斜'],'地轴倾斜改变各纬度的日照角度和昼长。'],
 ['math','一件商品从 200 元涨到 250 元。涨幅是多少？',['25%','25','百分之二十五'],'涨幅=(250−200)÷200=25%。'],
 ['math','解方程 3x−7=11，x 等于多少？',['6','x=6'],'两边加 7 得 3x=18，再除以 3。'],
 ['science','标准大气压下，纯水凝固点是多少摄氏度？',['0','0°C','0℃'],'在此条件下，纯水的平衡凝固点为 0°C。'],
 ['science','声音能否在理想真空中传播？',['不能','否','no'],'声波是机械波，需要介质。'],
 ['computer','二进制 1010 等于十进制多少？',['10'],'按位展开为 8+0+2+0=10。'],
 ['computer','哪种结构最适合实现撤销操作：栈还是队列？',['栈','stack'],'撤销通常先处理最后一次操作，对应后进先出。'],
 ['culture','在国际通用的 24 小时制里，晚上 8 点写作什么时间？',['20:00','2000'],'下午与晚间时刻通常将 12 小时制小时数加 12。'],
 ['culture','博物馆里写着 “Do not touch” 时，访客应该怎样做？',['不要触摸','请勿触摸'],'这是禁止触碰展品的祈使句。']
];
const matching={
 en:[['seal integrity','密封完整性'],['cavitation','气蚀'],['relief valve','泄压阀']],
 fr:[['la gare','火车站'],['la mairie','市政厅'],['la boulangerie','面包店']],
 es:[['el préstamo','借阅；贷款'],['la devolución','归还'],['el mostrador','柜台']],
 ar:[['مَطَار','机场'],['مَحَطَّة','车站'],['رِحْلَة','旅程']]
};
const englishPronunciation={
 door:'/dɔː(r)/',chair:'/tʃeə(r)/',garden:'/ˈɡɑːdn/',receipt:'/rɪˈsiːt/',appointment:'/əˈpɔɪntmənt/',entrance:'/ˈentrəns/',deadline:'/ˈdedlaɪn/',invoice:'/ˈɪnvɔɪs/',estimate:'/ˈestɪmət/',commissioning:'/kəˈmɪʃənɪŋ/',throughput:'/ˈθruːpʊt/',procurement:'/prəˈkjʊəmənt/',bottleneck:'/ˈbɒtlnek/',contingency:'/kənˈtɪndʒənsi/',equivocal:'/ɪˈkwɪvəkəl/',intractable:'/ɪnˈtræktəbəl/'
};
export function addExtra(add,choice){
 for(const [l,list] of Object.entries(vocabulary))for(const [level,word,meaning,example] of list){
  const pronunciation=l==='en'&&englishPronunciation[word]?' · '+englishPronunciation[word]:'';
  add(l,level,'words','text','写出「'+meaning+'」对应的词。',[word],word+pronunciation+' 表示「'+meaning+'」。例句：'+example,{kind:'translation'});
  add(l,level,'words','text',word+' 的中文意思是什么？',[meaning,...meaning.split('；')],'词义：'+meaning+pronunciation+'。例句：'+example,{modelAudio:word,kind:'meaning'});
 }
 for(const [l,pairs] of Object.entries(matching))add(l,l==='en'?'B2':'A2','words','match','为每个词选择对应的中文释义。',pairs.map(([word,meaning])=>word+' — '+meaning),'逐项核对：'+pairs.map(([word,meaning])=>word+'＝'+meaning).join('，')+'。',{pairs,kind:'matching'});
 for(const [l,k,p,a,e] of grammar)add(l,k,'grammar','text',p,a,e,{kind:p.startsWith('排序')?'word-order':p.startsWith('纠错')?'correction':'grammar-cloze'});
 for(const [l,k,p,a,e] of dialogues)add(l,k,'dialogue','open',p,a,e,{modelAudio:a[0],kind:'roleplay'});
 for(const [k,t,passage,p,a,e] of ielts)add('en',k,'ielts',t==='speech'||t==='writing'?'open':'text',p,a,e,{kind:'ielts-'+t,...(t==='listening'?{audio:passage}:t==='reading'?{passage}:{})});
 for(const [kind,p,a,e] of knowledge)add('zh','A1','culture','text',p,a,e,{kind});
 const sounds=[
  ['fr','哪个词含有鼻化元音 /ɑ̃/？',['sans','si','sel'],'sans 的 an 在这里发鼻化元音 /ɑ̃/。'],
  ['fr','字母 é 在 été 中通常对应哪个音？',['/e/','/ɛ/','/ə/'],'闭口 e 读 /e/，如 été /ete/。'],
  ['fr','字母组合 ch 在 chat 中通常发什么音？',['/ʃ/','/tʃ/','/k/'],'chat /ʃa/ 中 ch 发 /ʃ/。'],
  ['es','西班牙语 ñ 在 año 中读什么音？',['/ɲ/','/n/','/ŋ/'],'ñ 是腭鼻音 /ɲ/，año /ˈaɲo/ 指年。'],
  ['es','哪个词的 h 通常不发音？',['hola','casa','mesa'],'hola /ˈola/ 中 h 不发音。'],
  ['es','哪个词的 rr 对应颤音？',['perro','pero','peso'],'perro 中 rr 读颤音，与 pero 的单击音区分。'],
  ['ar','字母 ب 的主要发音是什么？',['/b/','/t/','/m/'],'ب bāʾ 是双唇浊塞音 /b/。'],
  ['ar','字母 م 的主要发音是什么？',['/m/','/n/','/s/'],'م mīm 是双唇鼻音 /m/。'],
  ['ar','字母 خ 的主要发音是什么？',['/x/','/k/','/h/'],'خ khāʾ 是清软腭擦音，常用 kh 转写。'],
 ];
 for(const [l,p,a,e] of sounds)choice(l,'A1','speech',p,a,e,{kind:'pronunciation'});
}
