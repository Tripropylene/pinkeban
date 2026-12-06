import {lessons,topics} from './everglow/lessons.js';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

import { classTimelineDialog, classTimelineTemplates } from './class-timeline.mjs';
import { enrollmentRules, enrollmentQuestions } from './enrollment-rules.mjs';

const ruleParagraphBreaks = {
  '班级费用': [
    ['人民币应付金额', 'The amount payable'],
    ['报名前请确认课表', 'Check the schedule'],
  ],
  '锁班与入群': [
    ['锁班前可自行退出', 'You can leave'],
    ['锁班后由组织者', 'The organizers'],
  ],
  '锁班前增员': [['征得现有学员同意后', 'Once they agree']],
  '上课平台': [['老师使用 Zoom', 'Teachers use the free version']],
  '班级沟通（严禁私聊老师）': [['课程内容、作业', 'Ask the teacher']],
};

function splitRuleText(text, starts) {
  const breaks = starts.map(start => text.indexOf(start)).filter(position => position > 0);
  return [0, ...breaks].map((start, index) => text.slice(start, breaks[index] ?? text.length).trim());
}

const ruleSections = enrollmentRules.map(([title, body, titleEn, bodyEn]) => {
  const breaks = ruleParagraphBreaks[title] ?? [];
  const paragraphs = splitRuleText(body, breaks.map(([start]) => start));
  const english = splitRuleText(bodyEn, breaks.map(([,start]) => start));
  return {
    title, titleEn,
    paragraphs: paragraphs.length === english.length ? paragraphs : [body],
    english: paragraphs.length === english.length ? english : [bodyEn],
  };
});

const rulesMarkup = ruleSections.map(({title, paragraphs}, index) =>
  '<li><span class="rules-mark" aria-hidden="true">' + (index % 3 === 0 ? '✧' : '·') +
  '</span><div><h3>' + title + '</h3>' + paragraphs.map(paragraph => '<p>' + paragraph + '</p>').join('') + '</div></li>'
).join('');
const rulesTranslations = Object.fromEntries([
  ...ruleSections.flatMap(({title, titleEn, paragraphs, english}) =>
    [[title, titleEn], ...paragraphs.map((paragraph, index) => [paragraph, english[index]])]),
  ...enrollmentQuestions.flat(2),
]);

const heroAtmosphereCSS = readFileSync('hero-atmosphere.css', 'utf8');
const timelineCSS = readFileSync('class-timeline.css', 'utf8');
const timelineMotion = readFileSync('class-timeline-motion.js', 'utf8');
const holidayThemeEnabled = true;
const holidayThemeCSS = holidayThemeEnabled ? readFileSync('holiday-theme.css', 'utf8') : '';

const timelineTemplates = (locales) => {
  const templates = classTimelineTemplates(locales);
  return holidayThemeEnabled
    ? templates.replaceAll('/assets/timeline-letter-garden.webp', '/assets/magic-scene-prince.webp')
      .replaceAll('/assets/timeline-prince-portrait.webp', '/assets/holiday-prince-sled.webp')
    : templates;
};

const runner = readFileSync('christmas-runner.html', 'utf8');
const runnerScript = readFileSync('christmas-runner.js', 'utf8');
const explorationScript=readFileSync('everglow/exploration-guide.js','utf8');
const explorationStyle=readFileSync('everglow/exploration-guide.css','utf8');

const addChristmasRunner = (html, isArabic = false) => html
  .replace('/* CHRISTMAS_RUNNER_SCRIPT */', () => explorationScript+'\n'+runnerScript)
  .replace('</style>',()=>explorationStyle+'\n</style>')
  .replace('<!-- CHRISTMAS_RUNNER -->', () => isArabic
    ? runner.replace('href="/christmas-tree"', 'href="/christmas-tree?lang=ar"')
      .replaceAll('星光圣诞树', 'شجرة عيد الميلاد المضيئة')
    : runner);

const addPageTheme = html => html
  .replace('/* HERO_ATMOSPHERE_CSS */', () => heroAtmosphereCSS)
  .replace('/* HOLIDAY_THEME_CSS */', () => holidayThemeCSS)
  .replace('<body>', holidayThemeEnabled ? '<body data-holiday-theme>' : '<body>');

const addClassTimeline = (html, locales, closeLabel) => html
  .replace('/* CLASS_TIMELINE_MOTION */', () => timelineMotion)
  .replace('/* CLASS_TIMELINE_CSS */', () => timelineCSS)
  .replace('<!-- CLASS_TIMELINE_DIALOG -->', () => classTimelineDialog(closeLabel))
  .replace('<!-- CLASS_TIMELINE_TEMPLATES -->', () => timelineTemplates(locales));

const page = addChristmasRunner(addClassTimeline(addPageTheme(readFileSync('page.html', 'utf8')), ['zh','en'], '关闭'))
  .replace('/* ROSTER_EXPORT_UI */', () => readFileSync('roster-export-ui.js', 'utf8'))
  .replace('<!-- ROSTER_EXPORT_DIALOG -->', () => readFileSync('roster-export-ui.html', 'utf8'))
  .replace('/* QUICK_MATCH_UI */', () => readFileSync('quick-match.js', 'utf8'))
  .replace('/* CLASS_TIMEZONE_JS */', () => readFileSync('schedule-timezones.js', 'utf8'))
  .replace('/* CLASS_TIMEZONE_CSS */', () => readFileSync('schedule-timezones.css', 'utf8'))
  .replace('/* SHARED_STORY_MOTION */', () => readFileSync('story-motion.js', 'utf8'))
  .replace('/* STUDENT_PROFILE_UI */', readFileSync('profile-ui.js', 'utf8'))
  .replace('/* ENROLLMENT_RULES_UI */', () => readFileSync('enrollment-rules-ui.js', 'utf8'))
  .replace('<!-- ENROLLMENT_RULES -->', () => rulesMarkup)
  .replace('/* ENROLLMENT_RULES_TRANSLATIONS */', () => JSON.stringify(rulesTranslations).slice(1, -1) + ',');
const runnerCSS = holidayThemeCSS
  .slice(holidayThemeCSS.indexOf('.christmas-tree-link[hidden]'))
  .replaceAll('#32205355', '#10192b66')
  .replaceAll('#352c46f0', '#182336f0');
const farewellCopyScript = readFileSync('copy.js', 'utf8');
const farewellPage = addChristmasRunner(
  addClassTimeline(readFileSync('farewell.html', 'utf8'), ['zh'], '关闭')
)
  .replace('</style>', () => runnerCSS + '\n</style>')
  .replace('/* FAREWELL_APP_SCRIPT */', () => readFileSync('farewell.js', 'utf8'));
const farewellApi = readFileSync('farewell-api.mjs', 'utf8');

const officialGroups = readFileSync('official-groups.mjs', 'utf8');
const cardArt = readFileSync('card-art.mjs', 'utf8');
const siteAssets = Object.fromEntries(readdirSync('assets')
  .filter(name => /^(?:storybook-(?:hero|holiday-aurora(?:-mobile)?(?:-motion)?)|holiday-(?:class-art-soft|sleigh-painted|prince-(?:sled|skate|lantern))|winter-postcard-(?:[1-9]|[12][0-9]|30)|winter-panorama-[a-z]+|winter-starlight-(?:paris|village|coast|santa)|winter-scene-(?:fir|fox|lantern|moon|prince|rose)|magic-scene-(?:english|french|spanish|arabic|ielts|prince)|class-timeline-(?:zh|en)|class-toys|prince-play-[a-z]+|class-illustrations|prince-follower(?:-[a-z]+)?|timeline-(?:feather|drops|letter-garden|prince-portrait|pose-[1-9]|margin-(?:drop|stars|flowers|boat|petals|bird|leaves|feather)))\.webp$/.test(name) || /^timeline-(?:wenkai|longcang|allura|dancing-script|naskh)\.ttf$/.test(name))
  .filter(name => holidayThemeEnabled || !/holiday|magic-/.test(name))
  .map(name => ['/assets/' + name, readFileSync('assets/' + name).toString('base64')]));
for (const poster of ['hero-poster.jpg', 'hero-aurora-poster.jpg']) {
  if (existsSync(poster)) siteAssets['/' + poster] = readFileSync(poster).toString('base64');
}
const worker = readFileSync('worker.mjs', 'utf8');
const profiles = readFileSync('profiles.mjs', 'utf8');
const profileImport = readFileSync('profile-import.mjs', 'utf8');
const enrollmentConsent = readFileSync('enrollment-consent.mjs', 'utf8');
const schoolPage = addChristmasRunner(addPageTheme(readFileSync('school.html', 'utf8')), true)
  .replace('/* CLASS_TIMEZONE_JS */', () => readFileSync('schedule-timezones.js', 'utf8'))
  .replace('/* CLASS_TIMEZONE_CSS */', () => readFileSync('schedule-timezones.css', 'utf8'))
  .replace('/* SHARED_STORY_MOTION */', () => readFileSync('story-motion.js', 'utf8'))
  .replace('/* SHARED_STORY_CSS */', () => readFileSync('story-motion.css', 'utf8'));
const christmasTree = readFileSync('christmas-tree.html', 'utf8')
  .replace('</style>',()=>explorationStyle+'\n</style>')
  .replace('/* CHRISTMAS_TREE_SCRIPT */', () => readFileSync('christmas-tree.js', 'utf8'))
  .replace('/* EXPLORATION_SCRIPT */', () => explorationScript)
  .replace('/* CHRISTMAS_POSTCARDS */', () => readFileSync('christmas-postcards.js', 'utf8'))
  .replace('/* CHRISTMAS_GAME_SCRIPT */', () => readFileSync('christmas-game.js', 'utf8'))
  .replace('/* WINTER_METEOR_PAINT */', () => readFileSync('winter-meteor-paint.js', 'utf8'))
  .replace('/* WINTER_MAGIC_SCRIPT */', () => readFileSync('winter-magic.js', 'utf8'))
  .replace('/* WINTER_SCENE_SCRIPT */', () => readFileSync('winter-starlight.js', 'utf8'))
  .replace('/* CHRISTMAS_EXPLORATION */', () => readFileSync('christmas-exploration.js','utf8'))
  .replace('/* CHRISTMAS_WISH */', () => readFileSync('christmas-wish.js','utf8'));
const everglowFiles = Object.fromEntries(readdirSync('everglow')
  .filter(name => /\.(?:html|js|css)$/.test(name))
  .map(name => [name,readFileSync('everglow/' + name,'utf8')]));
const studyShards = new Map();
for (const question of lessons) {
  const name = 'questions-' + [question.lang,question.level,question.topic,question.skill].filter(Boolean).join('-') + '.json';
  if (!studyShards.has(name)) studyShards.set(name,[]);
  studyShards.get(name).push(question);
}
const groups = [];
for (const [name,questions] of studyShards) {
  const {lang,level,topic} = questions[0];
  groups.push({name,lang,level,topic,items:questions.map(({id,type,batch})=>({id,type,...(batch?{batch}:{})}))});
  everglowFiles[name] = JSON.stringify(questions);
}
everglowFiles['question-index.json'] = JSON.stringify({topics,groups});
delete everglowFiles['lessons.js'];
delete everglowFiles['lesson-extra.js'];
mkdirSync('dist/server', { recursive: true });
mkdirSync('dist/client', { recursive: true });
for (const staticFile of ['hero.mp4', 'hero-poster.jpg', 'hero-aurora.mp4', 'hero-aurora-poster.jpg', 'copy.js']) {
  if (existsSync(staticFile)) copyFileSync(staticFile, 'dist/client/' + staticFile);
}
writeFileSync('dist/server/index.js',
  'const page = ' + JSON.stringify(page) + ';\n' +
  'const farewellPage = ' + JSON.stringify(farewellPage) + ';\n' +
  'const farewellCopyScript = ' + JSON.stringify(farewellCopyScript) + ';\n' +
  'const christmasTree = ' + JSON.stringify(christmasTree) + ';\n' +
  'const schoolPage = ' + JSON.stringify(schoolPage) + ';\n' +
  'const everglowFiles = ' + JSON.stringify(everglowFiles) + ';\n' +
  'const siteAssets = ' + JSON.stringify(siteAssets) + ';\n' +
  'const enrollmentQuestionBank = ' + JSON.stringify(enrollmentQuestions) + ';\n' +
  officialGroups + '\n' + cardArt + '\n' + profiles + '\n' + profileImport + '\n' + enrollmentConsent + '\n' +
  farewellApi + '\n' +
  ['roster-holidays.mjs','roster-xlsx.mjs','roster-export.mjs'].map(name => readFileSync(name,'utf8')).join('\n') + '\n' + worker);
