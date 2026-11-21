let studentProfile = null;
let profileSeed = null;
let profileReady;
let profileLoadFailed = false;
let pendingProfileAction = null;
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
    profileLoadFailed = false;
  } catch {
    profileLoadFailed = true;
    byId('profile-entry-status').textContent = '暂时无法加载资料，请点击填写 / 修改资料重试。';
    return false;
  }
  renderProfileEntry();
  return true;
}

function updateProfileFormOptions() {
  for (const name of ['whatsappCountryCode','whatsappNationalNumber']) {
    profileForm.elements[name].disabled = profileForm.elements.whatsappPending.checked;
    profileForm.elements[name].required = !profileForm.elements.whatsappPending.checked;
  }
}

function populateProfileForm() {
  profileForm.reset();
  const value = studentProfile || profileSeed || {};
  const mapping = { nickname:'nickname', wechat:'wechat_id', englishName:'english_name',
    familyName:'family_name',givenName:'given_name',email:'email' };
  for (const [field, key] of Object.entries(mapping)) profileForm.elements[field].value = value[key] || '';
  profileForm.elements.whatsappPending.checked = Boolean(value.whatsapp_pending);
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
  byId('profile-copy-status').textContent = '';
  byId('profile-continue').hidden = !studentProfile || Boolean(studentProfile.needs_review) || !studentProfile.family_name || !studentProfile.given_name || !pendingProfileAction;
  updateProfileFormOptions();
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

async function openStudentProfile(action = null) {
  await profileReady;
  if (!await loadStudentProfile()) {
    notice('暂时无法加载资料，请稍后重试。');
    return;
  }
  pendingProfileAction = action;
  populateProfileForm();
  byId('profile-recovery-status').textContent = '';
  byId('profile-recovery-code').value = '';
  byId('profile-access').open = false;
  byId('profile-modal').showModal();
  await displayProfileCode();
}

async function ensureStudentProfile(action) {
  await profileReady;
  if (profileLoadFailed && !await loadStudentProfile()) {
    notice('暂时无法加载资料，请稍后重试。');
    return false;
  }
  if (studentProfile && !studentProfile.needs_review && studentProfile.family_name && studentProfile.given_name) return true;
  await openStudentProfile(action);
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
profileForm.elements.whatsappPending.addEventListener('change', updateProfileFormOptions);
profileForm.elements.whatsappNationalNumber.addEventListener('input', event => {
  event.target.value = event.target.value.replace(/[^0-9]/g,'');
});
byId('profile-modal').addEventListener('close', () => { pendingProfileAction = null; });
byId('profile-continue').addEventListener('click', () => {
  const action = pendingProfileAction;
  pendingProfileAction = null;
  byId('profile-modal').close();
  if (action) action();
});
document.querySelectorAll('.edit-enrollment-profile').forEach(control => {
  control.addEventListener('click', () => {
    const dialog = control.closest('dialog');
    const action = dialog.id === 'join-modal'
      ? () => { const group = groups.find(group => group.id === joinId); if (group) openJoinWithConsent(group,joinRulesToken); }
      : () => { fillEnrollmentProfile(createForm); dialog.showModal(); };
    dialog.close();
    openStudentProfile(action);
  });
});

profileForm.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = profileForm.querySelector('[type=submit]');
  submit.disabled = true;
  byId('profile-status').textContent = '正在保存…';
  const fields = profileForm.elements;
  const data = {
    nickname:fields.nickname.value, wechat:fields.wechat.value, englishName:fields.englishName.value,
    familyName:fields.familyName.value,givenName:fields.givenName.value,email:fields.email.value,
    whatsappCountryCode:fields.whatsappCountryCode.value,whatsappNationalNumber:fields.whatsappNationalNumber.value,
    whatsappPending:fields.whatsappPending.checked,
    consent:fields.consent.checked, revision:studentProfile?.revision ?? 0,
  };
  try {
    const result = await api('profile-save', data);
    studentProfile = result.profile;
    renderProfileEntry();
    byId('profile-student-id').textContent = studentProfile.student_id;
    byId('profile-status').textContent = result.recoveredImport
      ? '已验证并关联原导入资料，资料已保存，可以继续报名或建班。请保存私密管理码。'
      : '资料已保存，已有报名已关联，之后报名可直接复用。请保存私密管理码。';
    byId('profile-access').open = true;
    byId('profile-continue').hidden = !pendingProfileAction;
    await displayProfileCode();
  } catch (error) {
    const existingWechat = typeof error.message === 'string' && error.message.includes('这个微信号已有资料');
    if (existingWechat) {
      byId('profile-status').textContent = '这个微信号已有学员资料。为保护原有报名，请先使用原私密管理码找回身份，再修改联系方式。如果没有管理码，请联系组织者人工核对；不要重新注册或改用其他微信号。';
      const recovery = byId('profile-recovery');
      recovery.open = true;
      byId('profile-recovery-status').textContent = '已有资料不会被覆盖。请输入以前保存的私密管理码；如果没有管理码，请联系组织者进行身份核对。';
      recovery.scrollIntoView({ behavior:'smooth', block:'nearest' });
    } else {
      byId('profile-status').textContent = error.message;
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
    profileLoadFailed = false;
    populateProfileForm();
    renderProfileEntry();
    byId('profile-recovery-status').textContent = '已找回原身份的资料和报名。';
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
