// 首页所有可编辑文案集中放在这里，修改后重新运行 `node build.mjs` 即可生效。
window.FAREWELL_COPY = {
  brand: '语言小班',
  pageTitle: '语言小班 · 查班与课表',

  introOverlay: {
    hint: '轻点拆开这份冬夜礼物',
    skip: '跳过',
  },

  hero: {
    playLabel: '播放短片',
    pauseLabel: '暂停短片',
    muteLabel: '静音',
    unmuteLabel: '开启声音',
  },

  lookup: {
    heading: '查一下我的班',
    placeholder: '输入微信昵称、英文名或班号（如 004-EN-04）',
    button: '查班',
    searching: '正在查询…',
    emptyInput: '请输入微信昵称、英文名或班级编号。',
    notFound: '没有查到匹配的班级，可以换微信昵称、英文名或班号再试一次。',
    error: '查询暂时没有响应，请稍后再试。',
    duplicateHint: '找到多位同名同学，点一下选自己：',
    classCountSuffix: '个班',
    ticketLabel: '课程票根',
    saveTicket: '保存票根',
    saveTicketDone: '已生成票根图片',
    saveTicketHint: '微信内请长按下方图片保存到相册',
    closeModal: '关闭',
    windowHint: '同班同学 · 点亮小窗看微信',
    expandAll: '展开全部名单',
    collapseAll: '收起名单',
    emptyWechat: '如需联系，请在大群找管理员',
    copyWechat: '复制',
    copiedWechat: '已复制',
    timeUnit: '北京时间',
  },

  notice: {
    title: '前三批的报名先到这里了',
    paragraphs: [
      '这个页面现在不再接收新报名了。',
      '已经报名的同学不用重新报，直接在上面查自己的班就行，上课时间、锁班状态和同班同学的微信都能看到。',
      '前三批的班会继续在这里跟完。第三批名单已经交给学校，开课时间之后和大家商量，留意班群消息就好。',
      '其余报名资料已经转到新网站那边，后面的排班和新班报名都会在新网站进行，链接会发群里。',
    ],
  },

  batch2: {
    title: '第二批预计首课',
    subtitle: '北京时间 · 点班号展开同班名单',
    note: '如有调整，以班群通知为准；学校开具收据后，管理员会发给大家。',
    days: [
      {
        date: '12月9日（周三）',
        classes: [
          { code: '004-EN-04', language: '英语口语', time: '20:00–22:00' },
          { code: '009-EN-12', language: '英语口语', time: '19:00–21:00' },
        ],
      },
      {
        date: '12月10日（周四）',
        classes: [
          { code: '005-EN-02', language: '英语口语', time: '20:00–22:00' },
          { code: '007-EN-20', language: '英语口语', time: '19:00–21:00' },
          { code: '008-EN-03', language: '英语口语', time: '18:00–20:00' },
          { code: '011-FR-12', language: '法语', time: '19:30–21:30' },
          { code: '012-FR-03', language: '法语', time: '20:00–22:00' },
        ],
      },
      {
        date: '12月11日（周五）',
        classes: [
          { code: '014-IELTS-03', language: '雅思', time: '20:00–22:00' },
          { code: '016-FR-01', language: '法语', time: '20:00–22:00' },
          { code: '027-FR-14', language: '法语', time: '20:00–22:00' },
        ],
      },
    ],
  },

  batch3: {
    title: '第三批班级',
    subtitle: '已交给学校，开课时间之后商量 · 点班号看同班名单',
    groups: [
      {
        language: '英语口语',
        codes: ['015-EN-10', '017-EN-17', '018-EN-22', '019-EN-14', '020-EN-18', '024-EN-19', '025-EN-01'],
      },
      {
        language: '法语',
        codes: ['013-FR-06', '026-FR-16'],
      },
      {
        language: '西班牙语',
        codes: ['028-ES-04'],
      },
      {
        language: '德语',
        codes: ['029-DE-04'],
      },
    ],
  },

  footer: {
    lampHint: '点亮这盏小灯',
    lampLit: '灯亮啦',
    blessing: '新年快乐，新的一年上课顺利，身体健康，每天开心。',
  },

  menu: {
    label: '菜单',
    lookup: '查班 / 找同学',
    timeline: '查看送班时间表',
    christmasTree: '星光圣诞树',
    everglow: '秘境魔法学院（3D）',
    lightStudy: '轻量学习',
  },
};
