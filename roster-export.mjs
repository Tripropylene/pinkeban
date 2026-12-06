const rosterCourses = {
  '英语口语': ['Conversational English', 'المحادثة باللغة الإنجليزية', 60, 1850],
  '法语': ['French', 'الفرنسية', 60, 1850],
  '西班牙语': ['Spanish', 'الإسبانية', 50, 3000],
  '雅思': ['IELTS Preparation', 'التحضير لاختبار آيلتس', 45, 3000],
  '德语': ['German', 'الألمانية', 50, 4000],
  '日语': ['Japanese', 'اليابانية', 50, 4000],
  '阿拉伯语': ['Arabic', 'العربية', 50, 4000],
};

const rosterLocale = {
  en: { locale:'en-GB', labels:['Class','Weekly schedule','Tentative start date','Expected first lesson','Expected final lesson','Total hours'], headers:['No.','WeChat Nickname','Full Name','English Name','Email','WhatsApp','WeChat ID'], pending:'Not set up yet', beijing:'Beijing', cairo:'Cairo', standard:'standard time', summer:'daylight time', unknown:'To be confirmed', notes:'Course hours' },
  ar: { locale:'ar-EG-u-ca-gregory-nu-arab', labels:['الفصل','الجدول الأسبوعي','تاريخ البدء المبدئي','الدرس الأول المتوقع','الدرس الأخير المتوقع','إجمالي الساعات'], headers:['م','الاسم المستعار على وي تشات','الاسم الكامل','الاسم بالإنجليزية','البريد الإلكتروني','واتساب','معرّف وي تشات'], pending:'لم يُفعّل بعد', beijing:'بكين', cairo:'القاهرة', standard:'التوقيت الشتوي', summer:'التوقيت الصيفي', unknown:'قيد التأكيد', notes:'ساعات الدورات' },
  student: { locale:'zh-CN', labels:['班级','每周课表','拟开课日期','预计首课','预计结课','总课时'], headers:['序号','微信昵称','英文名','微信 ID','预计首课日期','预计结课日期'], beijing:'北京时间', cairo:'开罗时间', standard:'冬令时', summer:'夏令时', unknown:'待确认', notes:'课程课时' },
};

const rosterDay = 86400000;
const rosterEnglishTime = new Intl.DateTimeFormat('en-US',{timeZone:'UTC',hour:'numeric',minute:'2-digit',hour12:true});
const rosterCompactTime = value => value.replace(/:00(?=\s*[AP]M)/g,'').replace(/[\u00A0\u202F]/g,' ');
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
      sessions.push({ begins, ends:new Date(+begins + duration*60000) });
      minutes -= duration;
      if (minutes <= 0) break;
    }
    if (!group.schedule.length) break;
  }
  return {first:sessions[0], last:minutes <= 0 && rosterCourses[group.language] ? sessions.at(-1) : null,
    offsets: [...new Set(sessions.map(s => rosterCairoOffset(s.begins)))]};
}

function rosterLocalTime(date, zone, copy, full) {
  const options = full ? {weekday:'short',year:'numeric',month:'short',day:'numeric'} : {weekday:'short'};
  if (copy === rosterLocale.en) {
    const day = new Intl.DateTimeFormat(copy.locale,{...options,timeZone:zone}).format(date);
    const time = new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'numeric',minute:'2-digit',hour12:true});
    return day + ', ' + rosterCompactTime(time.format(date));
  }
  return new Intl.DateTimeFormat(copy.locale,{...options,timeZone:zone,hourCycle:'h23',hour:'2-digit',minute:'2-digit'}).format(date);
}

function rosterTimeRange(begins, ends, copy, full) {
  const offset = rosterCairoOffset(begins);
  const both = zone => {
    const end = full && rosterDate(begins,zone) === rosterDate(ends,zone)
      ? (copy === rosterLocale.en
        ? rosterCompactTime(new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'numeric',minute:'2-digit',hour12:true}).format(ends))
        : new Intl.DateTimeFormat(copy.locale,{timeZone:zone,hourCycle:'h23',hour:'2-digit',minute:'2-digit'}).format(ends))
      : rosterLocalTime(ends,zone,copy,full);
    return rosterLocalTime(begins,zone,copy,full) + ' – ' + end;
  };
  return [
    both(rosterBeijing) + ' (' + copy.beijing + ', UTC+08:00)',
    both(rosterCairo) + ' (' + copy.cairo + ', ' + (offset === 'UTC+02:00' ? copy.standard : copy.summer) + ', ' + offset + ')',
  ];
}

function rosterProfileStatus(member) {
  return !member.student_id || !member.email || !member.whatsapp || member.whatsapp_pending ? 2 : member.needs_review || !member.family_name || !member.given_name ? 1 : 0;
}

function rosterSheet(group, variant, startDate, schedule) {
  const copy = rosterLocale[variant];
  const language = rosterCourses[group.language]?.[variant === 'en' ? 0 : 1] ?? group.language;
  const course = variant === 'student' ? group.language : language;
  const date = new Intl.DateTimeFormat(copy.locale,{timeZone:'UTC', year:'numeric',month:'long',day:'numeric'}).format(new Date(startDate));
  const lesson = entry => entry ? rosterTimeRange(entry.begins,entry.ends,copy,true) : [copy.unknown];

  const beijingWeek = new Intl.DateTimeFormat(copy.locale,{timeZone:'UTC',weekday:'short'});
  const localDigits = value => variant === 'ar' ? value.replace(/\d/g,n=>'٠١٢٣٤٥٦٧٨٩'[n]) : value;
  const wrapSlots = slots => slots.reduce((lines, slot, i) => {
    if (i%2===0) lines.push(slot);
    else lines[lines.length-1] += ' / ' + slot;
    return lines;
  },[]).join('\n');
  const englishSlot = time => rosterCompactTime(rosterEnglishTime.format(new Date('2000-01-01T'+time+':00Z')));
  const week = wrapSlots(group.schedule.map(slot =>
    beijingWeek.format(new Date(Date.UTC(2026,10,22 + slot.day))) + ' ' + (variant === 'en' ? englishSlot(slot.start)+' – '+englishSlot(slot.end) : localDigits(slot.start+'–'+slot.end))));
  const slotTime = (day, time, offset) => {
    const utc = Date.parse('2026-11-' + (22+day) + 'T' + time + ':00+08:00');
    return new Date(utc + Number(offset.slice(4,6))*3600000);
  };
  const cairoWeek = schedule.offsets.map(offset => {
    const format = new Intl.DateTimeFormat(copy.locale,{timeZone:'UTC',weekday:'short',hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
    const times = wrapSlots(group.schedule.map(slot => {
      if (variant === 'en') {
        const start = slotTime(slot.day,slot.start,offset);
        const end = slotTime(slot.day,slot.end,offset);
        return beijingWeek.format(start)+' '+rosterCompactTime(rosterEnglishTime.format(start))+' – '+rosterCompactTime(rosterEnglishTime.format(end));
      }
      return format.format(slotTime(slot.day,slot.start,offset)) + '–' + format.format(slotTime(slot.day,slot.end,offset));
    }));
    const season = offset === 'UTC+02:00' ? copy.standard : copy.summer;
    return times + ' (' + copy.cairo + ', ' + season + ', ' + offset + ')';
  });
  const summary = {
    en: ['Class size', 'Language', 'Level', 'students'],
    ar: ['عدد الطلاب', 'اللغة', 'المستوى', 'طالب'],
    student: ['班级人数', '语言', '等级', '人'],
  }[variant];
  const count = localDigits(String(group.members.length));
  const stacked = (label, values) => [label, '', values.join('\n')];
  const student = variant === 'student';
  const studentDate = entry => {
    if (!entry) return copy.unknown;
    const [year,month,day] = rosterDate(entry.begins,rosterBeijing).split('-').map(Number);
    const weekday = new Intl.DateTimeFormat('zh-CN',{timeZone:rosterBeijing,weekday:'short'}).format(entry.begins);
    return year+'.'+month+'.'+day+'（'+weekday+'）';
  };
  const studentTime = entry => {
    if (!entry) return copy.unknown;
    const formatter = new Intl.DateTimeFormat('zh-CN',{timeZone:rosterBeijing,hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
    return formatter.format(entry.begins)+'–'+formatter.format(entry.ends);
  };
  const firstDate = student ? studentDate(schedule.first) : null;
  const lastDate = student ? studentDate(schedule.last) : null;
  const scheduleRows = student ? [
    stacked('所选时区', ['北京时间（UTC+08:00）']),
    stacked('预计首课日期', [firstDate]),
    stacked('预计首课时段', [studentTime(schedule.first)]),
    stacked('预计结课日期', [lastDate]),
    stacked('预计结课时段', [studentTime(schedule.last)]),
    stacked(copy.labels[1], [week]),
  ] : [
    stacked(copy.labels[2], [date + ' (' + copy.beijing + ', UTC+08:00)']),
    stacked(copy.labels[3], lesson(schedule.first)),
    stacked(copy.labels[4], lesson(schedule.last)),
    stacked(copy.labels[1], [week + ' (' + copy.beijing + ', UTC+08:00)', ...cairoWeek]),
  ];
  const rows = [
    stacked(summary[0] + '  ' + count + ' ' + summary[3], [group.exportCode]),
    stacked(summary[1], [course]),
    stacked(summary[2], [group.level]),
    ...scheduleRows,
    stacked(copy.labels[5], [localDigits(String(rosterCourses[group.language]?.[2] ?? copy.unknown))]),
  ];
  const header = rows.length;
  rows.push(copy.headers);
  for (const [i, member] of group.members.entries()) {
    const full = member.family_name && member.given_name ? member.family_name + ' ' + member.given_name : member.pinyin_name || [member.family_name,member.given_name].filter(Boolean).join(' ');
    rows.push(variant === 'student'
      ? [i+1,member.nickname,member.english_name,member.wechat_id,firstDate,lastDate]
      : [i+1,member.nickname,full,member.english_name,member.email,member.whatsapp_pending ? copy.pending : member.whatsapp,member.wechat_id]);
  }
  return {name:group.exportCode, rows, header, summary:true, rtl:variant==='ar',
    widths:variant==='student'?[9,26,24,24,24,24]:[8,27,24,21,35,22,23]};
}

function rosterNotes(variant) {
  const copy = rosterLocale[variant];
  const rows = [[{en:'Language',ar:'اللغة',student:'语言'}[variant],copy.labels[5]]];
  for (const [zh,[en,ar,hours]] of Object.entries(rosterCourses)) rows.push([variant==='student'?zh:variant==='ar'?ar:en,hours]);
  return {name:copy.notes, rows, rtl:variant==='ar', widths:[45,30]};
}

function rosterBatchSheet(groups, schedules, variant, sentDate) {
  const copy = rosterLocale[variant];
  const arabic = variant === 'ar';
  const dateFormat = new Intl.DateTimeFormat(copy.locale,{timeZone:'UTC',year:'numeric',month:'long',day:'numeric'});
  const lessonDate = new Intl.DateTimeFormat(copy.locale,{timeZone:rosterBeijing,weekday:'short',year:'numeric',month:'short',day:'numeric'});
  const weekday = new Intl.DateTimeFormat(copy.locale,{timeZone:'UTC',weekday:'short'});
  const time = new Intl.DateTimeFormat(copy.locale,{timeZone:'UTC',hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
  const number = new Intl.NumberFormat(copy.locale);
  const send = dateFormat.format(new Date(sentDate));
  const titles = arabic
    ? ['ملخص الدفعة','رمز الفصل','الدورة','المستوى','حصص أسبوعيًا','الجدول (توقيت بكين، UTC+08:00)','الجدول (توقيت القاهرة)','تاريخ إرسال الدفعة','البدء المتوقع','الانتهاء المتوقع','إجمالي الساعات','عدد الطلاب','إجمالي رسوم الفصل (جنيه مصري)']
    : ['Class Batch Summary','Class code','Course','Level','Lessons per week','Schedule (Beijing, UTC+08:00)','Schedule (Cairo)','Submission date','Expected start date','Expected end date','Total hours','Students','Total Class Fee (EGP)'];
  const [name,...columns] = titles;
  const rows = [[arabic ? 'ملخص الفصول المرسلة – '+send : 'Class submission summary – '+send], columns];
  const formattedSlots = (slots, hours) => slots.map(slot => {
    const day = '2026-11-' + (22+slot.day);
    const start = new Date(Date.parse(day+'T'+slot.start+':00Z') + hours*3600000);
    const end = new Date(Date.parse(day+'T'+slot.end+':00Z') + hours*3600000);
    if (!arabic) return weekday.format(start)+' '+rosterCompactTime(rosterEnglishTime.format(start))+' – '+rosterCompactTime(rosterEnglishTime.format(end));
    return weekday.format(start) + ' ' + time.format(start) + '–' + time.format(end);
  }).join('\n');
  for (const group of groups) {
    const schedule = schedules.get(group.id);
    const course = rosterCourses[group.language];
    const cairo = schedule.offsets.map(offset => formattedSlots(group.schedule,Number(offset.slice(4,6))-8) + ' (' + offset + ')').join('\n\n');
    const date = lesson => lesson ? lessonDate.format(lesson.begins) : copy.unknown;
    const courseName = group.language === '雅思' ? 'IELTS' : course?.[arabic?1:0] ?? group.language;
    rows.push([group.exportCode,courseName,group.level,
      arabic?number.format(group.schedule.length):group.schedule.length,
      formattedSlots(group.schedule,0),cairo || copy.unknown,send,date(schedule.first),date(schedule.last),
      course?.[2] ?? copy.unknown,group.occupied,course ? course[3] * 10 : copy.unknown]);
  }
  return {name, rows, header:1, title:true, rtl:arabic, widths:[19,32,12,18,33,34,22,23,23,16,14,36]};
}

function rosterAttachment(bytes, name, type) {
  const fallback = name.replace(/[^a-zA-Z0-9_.-]+/g,'-');
  const encoded = encodeURIComponent(name).replace(/['()*]/g,ch=>'%'+ch.charCodeAt(0).toString(16));
  return new Response(bytes, {headers:{'Content-Type':type,'Content-Disposition':"attachment; filename=\""+fallback+"\"; filename*=UTF-8''"+encoded,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}

function rosterFilename(groups, variant) {
  const edition = {en:'EN', ar:'AR', student:'学员'}[variant];
  if (groups.length > 1) {
    return groups[0].exportCode+'_'+groups.at(-1).exportCode+'_'+groups.length+'-classes_'+edition+'.xlsx';
  }
  const [group] = groups;
  const course = rosterCourses[group.language]?.[variant==='ar'?1:0] ?? group.language;
  const name = group.language==='雅思' ? 'IELTS' : variant==='student' ? group.language : course;
  const unit = {en:'students',ar:'طالب',student:'人'}[variant];
  return group.exportCode+'_'+name.replace(/[\\/:*?"<>|\s]+/g,'-')+'_'+group.members.length+'-'+unit+'_'+edition+'.xlsx';
}

const rosterXlsxType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

async function rosterGroups(db) {
  await syncLockNumbers(db);
  const {results} = await db.prepare(`SELECT g.*, n.number AS lock_number,
    (SELECT count(*) FROM seats s WHERE s.group_id=g.id) AS occupied
    FROM groups g LEFT JOIN group_lock_numbers n ON n.group_id=g.id
    ORDER BY g.rowid`).all();
  const labels = classLabels(results);
  return results.filter(row => row.cancelled_at == null).map(row => {
    const code = labels.get(row.id)?.code ?? row.id.slice(0,8);
    const lockNumber = row.lock_number == null || !classLocked(row) ? (classLocked(row) ? 'PENDING' : 'OPEN') : String(row.lock_number).padStart(3,'0');
    return {
      id:row.id, language:row.language, level:taughtLevel(row), schedule:JSON.parse(row.schedule),
      code, exportCode:lockNumber+'-'+code.replace(/^LC-/,''),
      name:groupName(row, labels), occupied:Number(row.occupied),
      status:classLocked(row) ? 'locked' : Number(row.occupied) >= Number(row.capacity) ? 'formed' : 'open',
    };
  });
}

async function rosterExport(request, db, path) {
  if (path === '/api/admin/rosters' && request.method === 'GET') {
    const submissionDate = rosterDate(new Date(),rosterBeijing);
    return reply({groups:await rosterGroups(db), submissionDate, date:new Date(Date.parse(submissionDate) + 7*rosterDay).toISOString().slice(0,10),
      holidayYears:Object.keys(rosterHolidays)});
  }
  if (path === '/api/admin/rosters/all' && request.method === 'GET') return rosterAll(db);
  if (request.method !== 'POST' || !['/api/admin/rosters/export','/api/admin/rosters/summary','/api/admin/rosters/nicknames','/api/admin/rosters/wechat-ids'].includes(path)) return problem('不支持此操作。',405);
  let options;
  try { options = await request.json(); } catch { return problem('无法读取导出选项。',400); }
  if (!Array.isArray(options?.ids) || !options.ids.length || options.ids.length > 500 || options.ids.some(id=>typeof id!=='string'||!idPattern.test(id))) return problem('请选择要处理的班级。',400);
  const ids = new Set(options.ids);
  const groups = (await rosterGroups(db)).filter(group=>ids.has(group.id));
  if (groups.length !== ids.size) return problem('班级列表已变化，请重新打开导出窗口。',409);
  const summaryOnly = path.endsWith('/summary');
  const includeSummary = summaryOnly || (options.includeSummary === true && !options.split && Array.isArray(options.variants) && options.variants.some(v=>v==='en'||v==='ar'));
  const copyWechatIds = path.endsWith('/wechat-ids');
  const copyOnly = copyWechatIds || path.endsWith('/nicknames');
  if (copyOnly && !copyWechatIds && ![1,2].includes(options.status)) return problem('请选择资料状态。',400);
  if (!copyOnly && (!rosterValidDate(options.date) || !Array.isArray(options.variants) || !options.variants.length ||
    options.variants.some(variant=>!Object.hasOwn(rosterLocale,variant) || (summaryOnly && variant==='student')) ||
    (includeSummary && !rosterValidDate(options.submissionDate)) ||
    ![options.skip, options.keep].every(values=>Array.isArray(values)&&values.length<=365&&values.every(rosterValidDate)))) {
    return problem('请检查导出版本、排课日期和停课日期。',400);
  }
  // Reuse the existing roster projection and joins for every selected class.
  const statements = summaryOnly ? [] : groups.map(group=>schoolMembersStatement(db,group.id,true));
  for (let start=0; start<statements.length; start+=25) {
    const batch = await db.batch(statements.slice(start,start+25));
    for (const [i, result] of batch.entries()) groups[start+i].members = result.results;
  }
  if (copyOnly) {
    const status = copyWechatIds ? 2 : options.status;
    const values = new Map();
    for (const group of groups) for (const member of group.members) {
      if (rosterProfileStatus(member) !== status) continue;
      const wechatId = member.wechat_id?.trim();
      const value = copyWechatIds ? wechatId : member.nickname;
      if (!value) continue;
      const key = wechatId?.toLowerCase() || Symbol();
      if (!values.has(key)) values.set(key,value.replace(/[\r\n]+/g,' '));
    }
    return reply({text:[...values.values()].join('\n')});
  }
  const holidays = new Set(options.holidays ? Object.values(rosterHolidays).flat() : []);
  for (const date of options.skip) holidays.add(date);
  for (const date of options.keep) holidays.delete(date);
  groups.sort((a,b)=>a.exportCode.localeCompare(b.exportCode,'en',{numeric:true}));
  const schedules = new Map(groups.map(group=>[group.id,rosterSchedule(group,options,holidays)]));
  const files = [];
  for (const variant of new Set(options.variants)) {
    if (summaryOnly) {
      const filename = 'class-submission-'+options.submissionDate+'-'+variant+'.xlsx';
      files.push([filename,rosterWorkbook([rosterBatchSheet(groups,schedules,variant,options.submissionDate)])]);
      continue;
    }
    for (const subset of options.split ? groups.map(group=>[group]) : [groups]) {
      const sheets = subset.map(group=>rosterSheet(group,variant,options.date,schedules.get(group.id)));
      if (variant === 'student') sheets.push(rosterNotes(variant));
      else if (includeSummary) sheets.unshift(rosterBatchSheet(subset,schedules,variant,options.submissionDate));
      files.push([rosterFilename(subset,variant),rosterWorkbook(sheets)]);
    }
  }
  return files.length===1 ? rosterAttachment(files[0][1],files[0][0],rosterXlsxType)
    : rosterAttachment(rosterZip(files),summaryOnly ? 'class-submission-'+options.submissionDate+'.zip' : groups[0].exportCode+'_'+(groups.length>1?groups.at(-1).exportCode+'_':'')+(options.split?'split':'merged')+'_rosters.zip','application/zip');
}

async function rosterAll(db) {
  const [profiles, enrollments] = await db.batch([
    db.prepare(`SELECT student_id,nickname,wechat_id,english_name,pinyin_name,family_name,given_name,email,whatsapp,
      whatsapp_pending,returning_student,previous_course,school_student_id,needs_review,target_languages,remarks,created_at,updated_at,consented_at
      FROM student_profiles ORDER BY created_at,student_id`),
    db.prepare(`SELECT s.group_id,g.language,g.level,g.schedule,g.cancelled_at,p.student_id,
      COALESCE(p.nickname,s.nickname) AS nickname,COALESCE(p.wechat_id,s.wechat_id) AS wechat_id,
      COALESCE(p.english_name,s.english_name) AS english_name,s.joined_at
      FROM seats s LEFT JOIN groups g ON g.id=s.group_id
      LEFT JOIN student_profile_links link ON link.visitor=s.visitor
      LEFT JOIN student_profiles p ON p.visitor=${rosterProfileJoin}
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

