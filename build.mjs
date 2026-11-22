import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

import { classTimelineDialog, classTimelineTemplates } from './class-timeline.mjs';
import { enrollmentRules, enrollmentQuestions } from './enrollment-rules.mjs';

const rulesMarkup = enrollmentRules.map(([title, body]) =>
  '<li><strong>' + title + '</strong>　' + body + '</li>'
).join('');
const rulesTranslations = Object.fromEntries([
  ...enrollmentRules.flatMap(([title,body,titleEn,bodyEn]) => [[title,titleEn],[body,bodyEn]]),
  ...enrollmentQuestions.flat(2),
]);

const heroAtmosphereCSS = readFileSync('hero-atmosphere.css', 'utf8');
const timelineCSS = readFileSync('class-timeline.css', 'utf8');
const timelineMotion = readFileSync('class-timeline-motion.js', 'utf8');
const addClassTimeline = (html, locales, closeLabel) => html
  .replace('/* CLASS_TIMELINE_MOTION */', () => timelineMotion)
  .replace('/* CLASS_TIMELINE_CSS */', () => timelineCSS)
  .replace('/* HERO_ATMOSPHERE_CSS */', () => heroAtmosphereCSS)
  .replace('<!-- CLASS_TIMELINE_DIALOG -->', () => classTimelineDialog(closeLabel))
  .replace('<!-- CLASS_TIMELINE_TEMPLATES -->', () => classTimelineTemplates(locales));

const page = addClassTimeline(readFileSync('page.html', 'utf8'), ['zh','en'], '关闭')
  .replace('/* ROSTER_EXPORT_UI */', () => readFileSync('roster-export-ui.js', 'utf8'))
  .replace('<!-- ROSTER_EXPORT_DIALOG -->', () => readFileSync('roster-export-ui.html', 'utf8'))
  .replace('/* QUICK_MATCH_UI */', () => readFileSync('quick-match.js', 'utf8'))
  .replace('/* SHARED_STORY_MOTION */', () => readFileSync('story-motion.js', 'utf8'))
  .replace('/* STUDENT_PROFILE_UI */', readFileSync('profile-ui.js', 'utf8'))
  .replace('/* ENROLLMENT_RULES_UI */', () => readFileSync('enrollment-rules-ui.js', 'utf8'))
  .replace('<!-- ENROLLMENT_RULES -->', () => rulesMarkup)
  .replace('/* ENROLLMENT_RULES_TRANSLATIONS */', () => JSON.stringify(rulesTranslations).slice(1, -1) + ',');
const officialGroups = readFileSync('official-groups.mjs', 'utf8');
const cardArt = readFileSync('card-art.mjs', 'utf8');
const siteAssets = Object.fromEntries(readdirSync('assets')
  .filter(name => /^(?:storybook-hero|class-timeline-(?:zh|en)|class-toys|prince-play-[a-z]+|class-illustrations|prince-follower(?:-[a-z]+)?|timeline-(?:feather|drops|letter-garden|prince-portrait|pose-[1-9]|margin-(?:drop|stars|flowers|boat|petals|bird|leaves|feather)))\.webp$/.test(name) || /^timeline-(?:wenkai|longcang|allura|dancing-script|naskh)\.ttf$/.test(name))
  .map(name => ['/assets/' + name, readFileSync('assets/' + name).toString('base64')]));
const worker = readFileSync('worker.mjs', 'utf8');
const profiles = readFileSync('profiles.mjs', 'utf8');
const profileImport = readFileSync('profile-import.mjs', 'utf8');
const enrollmentConsent = readFileSync('enrollment-consent.mjs', 'utf8');
const schoolPage = addClassTimeline(readFileSync('school.html', 'utf8'), ['ar'], 'إغلاق')
  .replace('/* SHARED_STORY_MOTION */', () => readFileSync('story-motion.js', 'utf8'))
  .replace('/* SHARED_STORY_CSS */', () => readFileSync('story-motion.css', 'utf8'));
mkdirSync('dist/server', { recursive: true });
writeFileSync('dist/server/index.js',
  'const page = ' + JSON.stringify(page) + ';\n' +
  'const schoolPage = ' + JSON.stringify(schoolPage) + ';\n' +
  'const siteAssets = ' + JSON.stringify(siteAssets) + ';\n' +
  'const enrollmentQuestionBank = ' + JSON.stringify(enrollmentQuestions) + ';\n' +
  officialGroups + '\n' + cardArt + '\n' + profiles + '\n' + profileImport + '\n' + enrollmentConsent + '\n' +
  ['roster-holidays.mjs','roster-xlsx.mjs','roster-export.mjs'].map(name => readFileSync(name,'utf8')).join('\n') + '\n' + worker);
