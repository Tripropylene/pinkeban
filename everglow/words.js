import {academicWords,oxfordSource} from './academic-words.js';
export const languages={en:'英语',fr:'法语',es:'西班牙语',ar:'阿拉伯语'};
export const voices={en:'en-GB',fr:'fr-FR',es:'es-ES',ar:'ar'};
export const vocabulary={
en:[
['seed','/siːd/','种子','I plant a seed.','plant a seed'],
['bridge','/brɪdʒ/','桥','We cross the bridge.','cross a bridge'],
['lantern','/ˈlæntən/','灯笼','The lantern lights the path.','light a lantern'],
['glimmer','/ˈɡlɪmə/','微光','A glimmer of light appeared.','a glimmer of light'],
['canopy','/ˈkænəpi/','树冠；林冠','Birds sang in the canopy.','a forest canopy'],
['tranquil','/ˈtræŋkwɪl/','宁静的','The lake was tranquil at dawn.','a tranquil lake']],
fr:[
['la fleur','/la flœʁ/','花','La fleur s’ouvre.','une fleur rose'],
['le livre','/lə livʁ/','书','J’ouvre le livre.','ouvrir un livre'],
['la lune','/la lyn/','月亮','La lune brille.','la pleine lune'],
['une luciole','/yn lysjɔl/','萤火虫','Une luciole brille dans le jardin.','voir une luciole'],
['la brume','/la bʁym/','薄雾','La brume recouvre le lac.','une brume légère'],
['un sentier','/œ̃ sɑ̃tje/','小径','Nous suivons un sentier.','un sentier étroit']],
es:[
['la flor','/la floɾ/','花','La flor es rosa.','una flor rosa'],
['el libro','/el ˈliβɾo/','书','Abro el libro.','abrir un libro'],
['la luna','/la ˈluna/','月亮','La luna brilla.','la luna llena'],
['el reflejo','/el reˈflexo/','倒影','Veo el reflejo de la luna.','el reflejo en el agua'],
['el sendero','/el senˈdeɾo/','小径','Seguimos el sendero.','seguir un sendero'],
['la niebla','/la ˈnjeβla/','雾','La niebla cubre el lago.','una niebla espesa']],
ar:[
['زَهْرَة','zahra','花','هَذِهِ زَهْرَةٌ جَمِيلَةٌ.','زَهْرَةٌ جَمِيلَةٌ'],
['كِتَاب','kitāb','书','أَقْرَأُ كِتَابًا.','قِرَاءَةُ كِتَابٍ'],
['قَمَر','qamar','月亮','الْقَمَرُ يُضِيءُ اللَّيْلَ.','ضَوْءُ الْقَمَرِ'],
['ضَبَاب','ḍabāb','雾','الضَّبَابُ يُغَطِّي الْبُحَيْرَةَ.','ضَبَابٌ كَثِيفٌ'],
['شَلَّال','shallāl','瀑布','نَسْمَعُ صَوْتَ الشَّلَّالِ.','صَوْتُ الشَّلَّالِ'],
['فَانُوس','fānūs','灯笼','أَضَأْنَا الْفَانُوسَ.','فَانُوسٌ قَدِيمٌ']]
};

vocabulary.en.push(
 ['blossom','/ˈblɒsəm/','花朵；开花','The cherry trees blossom in spring.','cherry blossom'],
 ['petal','/ˈpetəl/','花瓣','A petal fell into the water.','rose petals'],
 ['shore','/ʃɔː/','岸边','We sat on the shore of the lake.','on the shore'],
 ['branch','/brɑːntʃ/','树枝','An owl landed on a branch.','a low branch'],
 ['feather','/ˈfeðə/','羽毛','I found a feather by the window.','a soft feather'],
 ['path','/pɑːθ/','小路','Follow the path through the garden.','follow a path'],
 ['spell','/spel/','咒语','The wizard whispered a spell.','cast a spell'],
 ['wing','/wɪŋ/','翅膀','The butterfly opened its wings.','spread your wings'],
 ['stream','/striːm/','溪流','A stream runs under the bridge.','a mountain stream'],
 ['candle','/ˈkændəl/','蜡烛','She lit a candle on the table.','light a candle'],
 ['ripple','/ˈrɪpəl/','涟漪','The stone sent ripples across the pond.','ripples on the water'],
 ['silhouette','/ˌsɪluˈet/','剪影','I saw the silhouette of a tower.','a distant silhouette'],
 ['prism','/ˈprɪzəm/','棱镜','The prism split the light into colours.','a glass prism'],
 ['iridescent','/ˌɪrɪˈdesənt/','有虹彩的','The butterfly had iridescent wings.','iridescent colours'],
 ['luminous','/ˈluːmɪnəs/','发光的','A luminous trail appeared in the sky.','a luminous object'],
 ['constellation','/ˌkɒnstəˈleɪʃən/','星座','We traced a constellation in the night sky.','identify a constellation'],
 ['wander','/ˈwɒndə/','漫步','We wandered through the forest.','wander through the woods'],
 ['flicker','/ˈflɪkə/','闪烁','The candles flickered in the wind.','a flickering light']
);
vocabulary.fr.push(
 ['une étoile','/yn etwal/','星星','Une étoile brille dans le ciel.','une étoile filante'],
 ['le papillon','/lə papijɔ̃/','蝴蝶','Le papillon se pose sur une fleur.','un papillon bleu'],
 ['le jardin','/lə ʒaʁdɛ̃/','花园','Nous marchons dans le jardin.','un jardin fleuri'],
 ['le pont','/lə pɔ̃/','桥','Je traverse le pont.','traverser le pont'],
 ['un reflet','/œ̃ ʁəflɛ/','倒影','Je vois un reflet sur le lac.','le reflet de la lune'],
 ['une étincelle','/yn etɛ̃sɛl/','火花','Une étincelle jaillit du feu.','une petite étincelle']
);
vocabulary.es.push(
 ['la estrella','/la esˈtɾeʝa/','星星','Veo una estrella en el cielo.','una estrella fugaz'],
 ['la mariposa','/la maɾiˈposa/','蝴蝶','La mariposa vuela sobre el jardín.','una mariposa azul'],
 ['el puente','/el ˈpwente/','桥','Cruzamos el puente.','cruzar el puente'],
 ['la vela','/la ˈbela/','蜡烛','Enciendo la vela.','encender una vela'],
 ['el destello','/el desˈteʝo/','闪光','Veo un destello entre los árboles.','un destello de luz'],
 ['el pétalo','/el ˈpetalo/','花瓣','Un pétalo cayó al agua.','un pétalo de rosa']
);
vocabulary.ar.push(
 ['نَجْمَة','najma','星星','أَرَى نَجْمَةً فِي السَّمَاءِ.','نَجْمَةٌ لَامِعَةٌ'],
 ['فَرَاشَة','farāsha','蝴蝶','تَطِيرُ فَرَاشَةٌ فَوْقَ الزَّهْرَةِ.','فَرَاشَةٌ زَرْقَاءُ'],
 ['جِسْر','jisr','桥','نَعْبُرُ الْجِسْرَ.','عُبُورُ الْجِسْرِ'],
 ['شَمْعَة','shamʿa','蜡烛','أُشْعِلُ شَمْعَةً.','إِشْعَالُ شَمْعَةٍ'],
 ['بُحَيْرَة','buḥayra','湖','نَجْلِسُ بِجَانِبِ الْبُحَيْرَةِ.','بُحَيْرَةٌ هَادِئَةٌ'],
 ['ظِلّ','ẓill','阴影','نَجْلِسُ فِي ظِلِّ الشَّجَرَةِ.','ظِلُّ الشَّجَرَةِ']
);

const originalEnglishCount=vocabulary.en.length;
for(const [level,...entry] of academicWords){
  vocabulary.en.push([...entry,level,level==='C2'?'https://dictionary.cambridge.org/dictionary/english/'+entry[0]:oxfordSource]);
}
export function wordIds(lang,level){
  const ordinary=vocabulary[lang].slice(0,lang==='en'?originalEnglishCount:vocabulary[lang].length);
  if(lang==='en'&&['B2','C1','C2'].includes(level)){
    return vocabulary.en.flatMap((entry,i)=>entry[5]===level?['en:'+i]:[]);
  }
  const advancedStart=lang==='en'?16:10;
  return ordinary.flatMap((_,i)=>{
    const advanced=i>=3&&i<=5||i>=advancedStart;
    return advanced===(level==='advanced')?[lang+':'+i]:[];
  });
}
