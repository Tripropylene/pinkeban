let studentProfile = null;
let profileSeed = null;
let profileReady;
let pendingProfileAction = null;
let profileIdentityChanged = false;
const profileForm = byId('profile-form');

function renderProfileEntry() {
  byId('profile-entry').hidden = adminPage;
  byId('profile-entry-status').textContent = studentProfile
    ? studentProfile.needs_review ? '已从总表导入，请打开核对并保存。' : '资料已保存，之后报名自动复用。'
    : '资料只需填一次，报多个班自动复用。';
}

async function loadStudentProfile() {
  try {
    const result = await api('profile');
    studentProfile = result.profile;
    profileSeed = result.seed;
  } catch {
    byId('profile-entry-status').textContent = '暂时无法加载资料，请点击填写 / 修改资料重试。';
    return false;
  }
  renderProfileEntry();
  return true;
}

function profileComplete() {
  return studentProfile && !studentProfile.needs_review && studentProfile.family_name && studentProfile.given_name && studentProfile.whatsapp && !studentProfile.whatsapp_pending;
}

function populateProfileForm() {
  profileForm.reset();
  const value = studentProfile || profileSeed || {};
  const mapping = { nickname:'nickname', wechat:'wechat_id', englishName:'english_name',
    familyName:'family_name',givenName:'given_name',email:'email' };
  for (const [field, key] of Object.entries(mapping)) profileForm.elements[field].value = value[key] || '';
  byId('profile-import-notice').hidden = !value.needs_review;
  byId('profile-original-name').replaceChildren();
  if (value.pinyin_name && (!value.family_name || !value.given_name)) {
    byId('profile-original-name').append(el('span','原姓名拼音'),document.createTextNode(' '),el('span',value.pinyin_name,'user-content'),el('span',' 请分别核对姓和名。'));
  }
  const phone = splitWhatsApp(value);
  profileForm.elements.whatsappCountryCode.value = phone.country;
  profileForm.elements.whatsappNationalNumber.value = phone.number;
  byId('profile-original-whatsapp').replaceChildren();
  if (value.whatsapp && !phone.number) {
    byId('profile-original-whatsapp').append(el('span','原 WhatsApp'),document.createTextNode(' '),el('span',value.whatsapp,'user-content'));
  }
  profileForm.elements.consent.checked = Boolean(value.consented_at);
  byId('profile-student-id').textContent = studentProfile?.student_id || '';
  byId('profile-status').textContent = '';
  byId('open-profile-recovery').hidden = true;
  byId('profile-copy-status').textContent = '';
}

async function displayProfileCode() {
  byId('profile-code').textContent = '正在加载…';
  try {
    const result = await api('my-code');
    byId('profile-code').textContent = result.managementCode;
  } catch {
    byId('profile-code').textContent = '';
    byId('profile-copy-status').textContent = '暂时无法获取管理码，请重新打开资料。';
  }
}

async function openStudentProfile(action = null, alreadyLoaded = false) {
  await profileReady;
  if (byId('profile-modal').open) return;
  if (!alreadyLoaded && !await loadStudentProfile()) {
    notice('暂时无法加载资料，请稍后重试。');
    return;
  }
  if (byId('profile-modal').open) return;
  pendingProfileAction = action;
  profileIdentityChanged = false;
  populateProfileForm();
  byId('profile-recovery-status').textContent = '';
  byId('profile-recovery-code').value = '';
  byId('profile-recovery').open = !studentProfile && Boolean(action);
  byId('profile-access').open = false;
  byId('profile-modal').showModal();
  if (studentProfile || profileSeed) await displayProfileCode();
  else byId('profile-code').textContent = '';
}

async function ensureStudentProfile(action) {
  await profileReady;
  if (!await loadStudentProfile()) {
    notice('暂时无法加载资料，请稍后重试。');
    return false;
  }
  if (profileComplete()) return true;
  await openStudentProfile(action, true);
  return false;
}

function fillEnrollmentProfile(form) {
  form.elements.nickname.value = studentProfile.nickname;
  form.elements.englishName.value = studentProfile.english_name;
  form.elements.wechat.value = studentProfile.wechat_id;
  form.elements.nickname.readOnly = true;
  form.elements.englishName.readOnly = true;
  form.elements.wechat.required = true;
  form.elements.wechat.readOnly = true;
  form.elements.wechat.closest('label').hidden = false;
}

byId('open-profile').addEventListener('click', () => openStudentProfile());
byId('open-profile-recovery').addEventListener('click', () => {
  byId('profile-recovery').open = true;
  byId('profile-recovery-code').focus();
});
profileForm.elements.whatsappNationalNumber.addEventListener('input', event => {
  event.target.value = event.target.value.replace(/[^0-9]/g,'');
});
byId('profile-modal').addEventListener('close', () => {
  if (!byId('profile-modal').open) pendingProfileAction = null;
});
async function continueAfterProfile() {
  if (!profileComplete() || !pendingProfileAction || !byId('profile-modal').open) return false;
  const studentId = studentProfile.student_id;
  if (!await loadStudentProfile() || studentProfile?.student_id !== studentId) {
    byId('profile-status').textContent = '此浏览器暂未保留资料身份。请在同一个浏览器重新打开网站，使用管理码或恢复码找回。';
    byId('profile-recovery').open = true;
    return false;
  }
  const action = pendingProfileAction;
  if (!action || !byId('profile-modal').open) return false;
  pendingProfileAction = null;
  byId('profile-modal').close();
  await action(profileIdentityChanged);
  return true;
}
document.querySelectorAll('.edit-enrollment-profile').forEach(control => {
  control.addEventListener('click', () => {
    const dialog = control.closest('dialog');
    const action = dialog.id === 'join-modal'
      ? restart => { const group = groups.find(group => group.id === joinId); if (group) restart ? openJoin(group) : openJoinWithConsent(group,joinRulesToken); }
      : restart => { if (restart) openCreate(); else { fillEnrollmentProfile(createForm); dialog.showModal(); } };
    dialog.close();
    openStudentProfile(action);
  });
});

profileForm.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = profileForm.querySelector('[type=submit]');
  submit.disabled = true;
  byId('open-profile-recovery').hidden = true;
  byId('profile-status').textContent = '正在保存…';
  const fields = profileForm.elements;
  const data = {
    nickname:fields.nickname.value, wechat:fields.wechat.value, englishName:fields.englishName.value,
    familyName:fields.familyName.value,givenName:fields.givenName.value,email:fields.email.value,
    whatsappCountryCode:fields.whatsappCountryCode.value,whatsappNationalNumber:fields.whatsappNationalNumber.value,
    consent:fields.consent.checked, revision:studentProfile?.revision ?? 0,
  };
  try {
    const result = await api('profile-save', data);
    studentProfile = result.profile;
    renderProfileEntry();
    byId('profile-student-id').textContent = studentProfile.student_id;
    byId('profile-status').textContent = result.recoveredImport
      ? '已验证并关联原导入资料，资料已保存，可以继续报名或建班。请保存私密管理码。'
      : '资料已保存，之后报名可直接复用。请保存私密管理码。';
    byId('profile-access').open = true;
    if (!await continueAfterProfile()) await displayProfileCode();
  } catch (error) {
    byId('profile-status').textContent = error.message;
    if (error.code === 'profile_exists') {
      byId('open-profile-recovery').hidden = false;
      byId('profile-recovery').open = true;
      byId('open-profile-recovery').focus();
    }
  } finally {
    submit.disabled = false;
  }
});

function splitWhatsApp(value) {
  if (value.whatsapp_country_code && value.whatsapp_national_number) {
    return { country:value.whatsapp_country_code,number:value.whatsapp_national_number };
  }
  const raw = (value.whatsapp || '').replace(/[\s()-]/g,'');
  if (!raw) return { country:'+86',number:'' };
  const codes = ['+971','+966','+886','+852','+853','+855','+880','+353','+351',
    '+86','+44','+20','+33','+49','+61','+64','+81','+82','+91','+65','+66','+60','+62','+63',
    '+84','+90','+39','+34','+31','+32','+41','+46','+47','+48','+55','+52','+27','+1','+7'];
  const country = codes.find(code=>raw.startsWith(code));
  return country ? { country,number:raw.slice(country.length) } : { country:'',number:'' };
}

byId('profile-recovery-form').addEventListener('submit', async event => {
  event.preventDefault();
  const submit = event.currentTarget.querySelector('[type=submit]');
  submit.disabled = true;
  byId('profile-recovery-status').textContent = '正在加载…';
  try {
    const result = await api('profile-recover', { managementCode:byId('profile-recovery-code').value });
    studentProfile = result.profile;
    profileSeed = result.seed;
    profileIdentityChanged ||= result.identityChanged;
    populateProfileForm();
    byId('profile-recovery-code').value = '';
    renderProfileEntry();
    byId('profile-recovery-status').textContent = '已找回原身份的资料和报名。';
    if (await continueAfterProfile()) return;
    await displayProfileCode();
    if (lookupPage) {
      byId('management-code').value = '';
      byId('lookup-form').requestSubmit();
    } else await refresh();
  } catch (error) {
    byId('profile-recovery-status').textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

const copyRecoveryCode = byId('copy-admin-profile-recovery-code');
copyRecoveryCode.addEventListener('click', async () => {
  const code = byId('admin-profile-recovery-code').textContent;
  const status = byId('admin-profile-recovery-status');
  if (!code) return;
  try {
    await navigator.clipboard.writeText(code);
    status.textContent = '已复制，请私下发给本人。';
  } catch {
    status.textContent = '复制失败，请长按恢复码手动复制。';
  }
});

byId('admin-profile-recovery-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = form.querySelector('[type=submit]');
  const status = byId('admin-profile-recovery-status');
  const code = byId('admin-profile-recovery-code');
  code.textContent = '';
  copyRecoveryCode.hidden = true;
  status.textContent = '正在加载…';
  submit.disabled = true;
  try {
    const result = await api('admin/profile-recovery-code', { studentId:form.elements.studentId.value });
    code.textContent = result.code;
    copyRecoveryCode.hidden = false;
    status.textContent = '已生成，请私下发给本人。';
  } catch (error) {
    status.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

byId('copy-profile-code').addEventListener('click', async () => {
  const code = byId('profile-code').textContent;
  if (!/^[0-9a-f-]{36}$/.test(code)) return;
  try {
    await navigator.clipboard.writeText(code);
    byId('profile-copy-status').textContent = '已复制，请保存在私密位置。';
  } catch {
    byId('profile-copy-status').textContent = '请长按管理码复制，或截图私下保存。';
  }
});
