const rosterCourses = {
  '英语口语': ['Conversational English', 'المحادثة باللغة الإنجليزية', 60],
  '法语': ['French', 'الفرنسية', 60],
  '西班牙语': ['Spanish', 'الإسبانية', 50],
  '雅思': ['IELTS Preparation', 'التحضير لاختبار آيلتس', 45],
  '德语': ['German', 'الألمانية', 50],
  '日语': ['Japanese', 'اليابانية', 50],
  '阿拉伯语': ['Arabic', 'العربية', 50],
};

const rosterLocale = {
  en: { locale:'en-GB', labels:['Class','Weekly schedule','Tentative start date','Expected first lesson','Expected final lesson','Total hours','Cairo holiday coverage'], headers:['Language','Level','No.','WeChat Nickname','Full Name','English Name','Email','WhatsApp','WeChat ID','Profile Status'], statuses:['Complete','Pending Verification','Incomplete'], pending:'Not set up yet', beijing:'Beijing', cairo:'Cairo', standard:'standard time', summer:'daylight time', unknown:'To be confirmed', notes:'Course hours' },
  ar: { locale:'ar-EG-u-ca-gregory-nu-arab', labels:['الفصل','الجدول الأسبوعي','تاريخ البدء المبدئي','الدرس الأول المتوقع','الدرس الأخير المتوقع','إجمالي الساعات','تغطية عطلات القاهرة'], headers:['اللغة','المستوى','م','الاسم المستعار على وي تشات','الاسم الكامل','الاسم بالإنجليزية','البريد الإلكتروني','واتساب','معرّف وي تشات','حالة البيانات'], statuses:['مكتملة','بانتظار التحقق','غير مكتملة'], pending:'لم يُفعّل بعد', beijing:'بكين', cairo:'القاهرة', standard:'التوقيت الشتوي', summer:'التوقيت الصيفي', unknown:'قيد التأكيد', notes:'ساعات الدورات' },
  student: { locale:'zh-CN', labels:['班级','每周课表','拟开课日期','预计首课','预计结课','总课时','开罗节假日覆盖'], headers:['语言','等级','微信昵称','微信 ID','英文名','拟开课日期','预计首课','预计结课'], beijing:'北京时间', cairo:'开罗时间', standard:'冬令时', summer:'夏令时', unknown:'待确认', notes:'课程课时' },
};

const rosterDay = 86400000;
const rosterBeijing = 'Asia/Shanghai';
const rosterCairo = 'Africa/Cairo';
const rosterDateFormatters = new Map([rosterBeijing,rosterCairo].map(zone =>
  [zone,new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'})]));
const rosterDate = (date, zone) => rosterDateFormatters.get(zone).format(date);
const rosterCairoOffsetFormatter = new Intl.DateTimeFormat('en',{timeZone:rosterCairo,timeZoneName:'longOffset'});
const rosterCairoOffset = date => rosterCairoOffsetFormatter.formatToParts(date)
  .find(part => part.type === 'timeZoneName').value.replace('GMT','UTC');
function rosterValidDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
}

function rosterSchedule(group, options, holidays) {
  const start = Date.parse(options.date);
  const sessions = [];
  let minutes = (rosterCourses[group.language]?.[2] ?? 0) * 60;
  for (let day = 0; day < 730 && (minutes > 0 || !sessions.length); day++) {
    const date = new Date(start + day * rosterDay);
    const weekday = date.getUTCDay() || 7;
    const slots = group.schedule.filter(slot => slot.day === weekday).sort((a,b) => a.start.localeCompare(b.start));
    for (const slot of slots) {
      const begins = new Date(date.toISOString().slice(0,10) + 'T' + slot.start + ':00+08:00');
      const cairoDate = rosterDate(begins, rosterCairo);
      if (holidays.has(cairoDate)) continue;
      const duration = Math.min(minutes || 120, 120);
      sessions.push({ begins, ends:new Date(+begins + duration*60000), cairoDate });
      minutes -= duration;
      if (minutes <= 0) break;
    }
    if (!group.schedule.length) break;
  }
  return {first:sessions[0], last:minutes <= 0 && rosterCourses[group.language] ? sessions.at(-1) : null,
    coverage: options.holidays ? [...new Set(sessions.map(s => s.cairoDate.slice(0,4)))].filter(y => !Object.hasOwn(rosterHolidays, y)) : [],
    offsets: [...new Set(sessions.map(s => rosterCairoOffset(s.begins)))]};
}

function rosterLocalTime(date, zone, copy, full) {
  const options = full ? {weekday:'short',year:'numeric',month:'short',day:'numeric'} : {weekday:'short'};
  return new Intl.DateTimeFormat(copy.locale,{...options,timeZone:zone,hourCycle:'h23',hour:'2-digit',minute:'2-digit'}).format(date);
}

function rosterTimeRange(begins, ends, copy, full) {
  const offset = rosterCairoOffset(begins);
  const both = zone => rosterLocalTime(begins,zone,copy,full) + ' – ' + rosterLocalTime(ends,zone,copy,full);
  return [
    copy.beijing + ' (UTC+08:00) ' + both(rosterBeijing),
    copy.cairo + ' (' + (offset === 'UTC+02:00' ? copy.standard : copy.summer) + ', ' + offset + ') ' + both(rosterCairo),
  ];
}

function rosterProfileStatus(member) {
  return !member.student_id ? 2 : member.needs_review || !member.family_name || !member.given_name ? 1 : 0;
}

function rosterSheet(group, variant, startDate, schedule) {
  const copy = rosterLocale[variant];
  const language = rosterCourses[group.language]?.[variant === 'en' ? 0 : 1] ?? group.language;
  const course = variant === 'student' ? group.language : language;
  const date = new Intl.DateTimeFormat(copy.locale,{timeZone:'UTC', year:'numeric',month:'long',day:'numeric'}).format(new Date(startDate));
  const lesson = entry => entry ? rosterTimeRange(entry.begins,entry.ends,copy,true) : [copy.unknown];
  const first = lesson(schedule.first);
  const last = lesson(schedule.last);
  const beijingWeek = new Intl.DateTimeFormat(copy.locale,{timeZone:'UTC',weekday:'short'});
  const localDigits = value => variant === 'ar' ? value.replace(/\d/g,n=>'٠١٢٣٤٥٦٧٨٩'[n]) : value;
  const week = group.schedule.map(slot =>
    beijingWeek.format(new Date(Date.UTC(2026,10,22 + slot.day))) + ' ' + localDigits(slot.start+'–'+slot.end)).join(' / ');
  const slotTime = (day, time, offset) => {
    const utc = Date.parse('2026-11-' + (22+day) + 'T' + time + ':00+08:00');
    return new Date(utc + Number(offset.slice(4,6))*3600000);
  };
  const cairoWeek = schedule.offsets.map(offset => {
    const format = new Intl.DateTimeFormat(copy.locale,{timeZone:'UTC',weekday:'short',hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
    const times = group.schedule.map(slot =>
      format.format(slotTime(slot.day,slot.start,offset)) + '–' + format.format(slotTime(slot.day,slot.end,offset))).join(' / ');
    const season = offset === 'UTC+02:00' ? copy.standard : copy.summer;
    return copy.cairo + ' (' + season + ', ' + offset + ') ' + times;
  });
  const rows = [
    [copy.labels[0], group.code + ' · ' + course + ' · ' + group.level],
    [copy.labels[1], copy.beijing + ' (UTC+08:00) ' + week],
    ...cairoWeek.map(text=>[copy.labels[1],text]),
    [copy.labels[2], date, copy.beijing + ' (UTC+08:00)'],
    [copy.labels[3], ...first],
    [copy.labels[4], ...last],
    [copy.labels[5], rosterCourses[group.language]?.[2] ?? copy.unknown],
  ];
  if (schedule.coverage.length) rows.push([copy.labels[6], copy.unknown + ' (' + schedule.coverage.join(', ') + ')']);
  const header = rows.length;
  rows.push(copy.headers);
  for (const [i, member] of group.members.entries()) {
    const full = member.family_name && member.given_name ? member.family_name + ' ' + member.given_name : member.pinyin_name || [member.family_name,member.given_name].filter(Boolean).join(' ');
    rows.push(variant === 'student'
      ? [course,group.level,member.nickname,member.wechat_id,member.english_name,date,first.join(' / '),last.join(' / ')]
      : [course,group.level,i+1,member.nickname,full,member.english_name,member.email,member.whatsapp_pending ? copy.pending : member.whatsapp,member.wechat_id,copy.statuses[rosterProfileStatus(member)]]);
  }
  return {name:group.code, rows, header, rtl:variant==='ar',
    widths:variant==='student'?[20,17,28,27,23,24,100,100]:[33,20,50,29,28,25,36,24,28,25]};
}

function rosterNotes(variant) {
  const copy = rosterLocale[variant];
  const rows = [[copy.headers[0],copy.labels[5]]];
  for (const [zh,[en,ar,hours]] of Object.entries(rosterCourses)) rows.push([variant==='student'?zh:variant==='ar'?ar:en,hours]);
  return {name:copy.notes, rows, rtl:variant==='ar', widths:[45,30]};
}

function rosterAttachment(bytes, name, type) {
  return new Response(bytes, {headers:{'Content-Type':type,'Content-Disposition':'attachment; filename="'+name+'"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
const rosterXlsxType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

async function rosterGroups(db) {
  const {results} = await db.prepare(`SELECT g.*, n.number AS lock_number,
    (SELECT count(*) FROM seats s WHERE s.group_id=g.id) AS occupied
    FROM groups g LEFT JOIN group_lock_numbers n ON n.group_id=g.id
    ORDER BY g.rowid`).all();
  const labels = classLabels(results);
  return results.filter(row => row.cancelled_at == null).map(row => ({
    id:row.id, language:row.language, level:taughtLevel(row), schedule:JSON.parse(row.schedule),
    code:labels.get(row.id)?.code ?? row.id.slice(0,8),
    name:groupName(row, labels), occupied:Number(row.occupied),
    status:classLocked(row) ? 'locked' : Number(row.occupied) >= Number(row.capacity) ? 'formed' : 'open',
  }));
}

async function rosterExport(request, db, path) {
  if (path === '/api/admin/rosters' && request.method === 'GET') {
    return reply({groups:await rosterGroups(db), date:new Date(Date.parse(rosterDate(new Date(),rosterBeijing)) + 7*rosterDay).toISOString().slice(0,10),
      holidayYears:Object.keys(rosterHolidays)});
  }
  if (path === '/api/admin/rosters/all' && request.method === 'GET') return rosterAll(db);
  if (request.method !== 'POST' || !['/api/admin/rosters/export','/api/admin/rosters/nicknames'].includes(path)) return problem('不支持此操作。',405);
  let options;
  try { options = await request.json(); } catch { return problem('无法读取导出选项。',400); }
  if (!Array.isArray(options?.ids) || !options.ids.length || options.ids.length > 500 || options.ids.some(id=>typeof id!=='string'||!idPattern.test(id))) return problem('请选择要处理的班级。',400);
  const ids = new Set(options.ids);
  const groups = (await rosterGroups(db)).filter(group=>ids.has(group.id));
  if (groups.length !== ids.size) return problem('班级列表已变化，请重新打开导出窗口。',409);
  const copyOnly = path.endsWith('/nicknames');
  if (copyOnly && ![1,2].includes(options.status)) return problem('请选择资料状态。',400);
  if (!copyOnly && (!rosterValidDate(options.date) || !Array.isArray(options.variants) || !options.variants.length ||
    options.variants.some(variant=>!Object.hasOwn(rosterLocale,variant)) ||
    ![options.skip, options.keep].every(values=>Array.isArray(values)&&values.length<=365&&values.every(rosterValidDate)))) {
    return problem('请检查导出版本、排课日期和停课日期。',400);
  }
  // Reuse the existing roster projection and joins for every selected class.
  const statements = groups.map(group=>schoolMembersStatement(db,group.id));
  for (let start=0; start<statements.length; start+=25) {
    const batch = await db.batch(statements.slice(start,start+25));
    for (const [i, result] of batch.entries()) groups[start+i].members = result.results;
  }
  if (copyOnly) {
    const names = new Map();
    for (const group of groups) for (const member of group.members) {
      if (rosterProfileStatus(member)!==options.status || !member.nickname) continue;
      const key = member.wechat_id?.trim().toLowerCase();
      if (key && names.has(key)) continue;
      names.set(key || Symbol(),member.nickname.replace(/[\r\n]+/g,' '));
    }
    return reply({text:[...names.values()].join('\n')});
  }
  const holidays = new Set(options.holidays ? Object.values(rosterHolidays).flat() : []);
  for (const date of options.skip) holidays.add(date);
  for (const date of options.keep) holidays.delete(date);
  const schedules = new Map(groups.map(group=>[group.id,rosterSchedule(group,options,holidays)]));
  const files = [];
  for (const variant of new Set(options.variants)) {
    for (const subset of options.split ? groups.map(group=>[group]) : [groups]) {
      const sheets = subset.map(group=>rosterSheet(group,variant,options.date,schedules.get(group.id)));
      sheets.push(rosterNotes(variant));
      const code = options.split ? subset[0].code+'-' : '';
      files.push(['rosters-'+code+variant+'.xlsx',rosterWorkbook(sheets)]);
    }
  }
  return files.length===1 ? rosterAttachment(files[0][1],files[0][0],rosterXlsxType)
    : rosterAttachment(rosterZip(files),'class-rosters.zip','application/zip');
}

async function rosterAll(db) {
  const [profiles, enrollments] = await db.batch([
    db.prepare(`SELECT student_id,nickname,wechat_id,english_name,pinyin_name,family_name,given_name,email,whatsapp,
      whatsapp_pending,returning_student,previous_course,school_student_id,needs_review,target_languages,remarks,created_at,updated_at,consented_at
      FROM student_profiles ORDER BY created_at,student_id`),
    db.prepare(`SELECT s.group_id,g.language,g.level,g.schedule,g.cancelled_at,p.student_id,
      s.nickname,s.wechat_id,s.english_name,s.joined_at
      FROM seats s LEFT JOIN groups g ON g.id=s.group_id
      LEFT JOIN student_profile_links link ON link.visitor=s.visitor
      LEFT JOIN student_profiles p ON p.visitor=COALESCE(link.profile_visitor,s.visitor)
      ORDER BY s.joined_at,s.rowid`),
  ]);
  const date = value=>value==null?'':new Date(Number(value)).toISOString();
  const keys = ['student_id','nickname','wechat_id','english_name','pinyin_name','family_name','given_name','email','whatsapp','whatsapp_pending','returning_student','previous_course','school_student_id','needs_review','target_languages','remarks'];
  const sheets = [
    {name:'学员档案',rows:[['平台学员编号','微信昵称','微信 ID','英文名','姓名拼音','姓','名','邮箱','WhatsApp','WhatsApp 待开通','老学员','既往课程','学校学员编号','资料待核对','意向语言','备注','注册时间（UTC）','更新时间（UTC）','同意时间（UTC）'],
      ...profiles.results.map(p=>[...keys.map(k=>p[k]),date(p.created_at),date(p.updated_at),date(p.consented_at)])]},
    {name:'报名记录',rows:[['班级记录编号','语言','等级','课表（北京时间）','班级关闭时间（UTC）','平台学员编号','报名时微信昵称','报名时微信 ID','报名时英文名','报名时间（UTC）'],
      ...enrollments.results.map(s=>[s.group_id,s.language,s.level,s.schedule,date(s.cancelled_at),s.student_id,s.nickname,s.wechat_id,s.english_name,date(s.joined_at)])]},
  ];
  return rosterAttachment(rosterWorkbook(sheets),'all-students-and-enrollments.xlsx',rosterXlsxType);
}

