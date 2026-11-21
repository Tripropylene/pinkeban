export const enrollmentRules = [
  ['报名资格','仅限年满 18 周岁的成年人报名。未成年人不得报名，也不得代未成年人报名。','Eligibility','Students must be at least 18. Nobody may enroll on behalf of a minor.'],
  ['开课时间','学费转账完成并向学校提交付款凭证后，学校开始为期一周的开课准备。具体开课时间以班级通知为准。','Course start','The school starts its one-week preparation period once payment is transferred and the receipt is submitted. Check your class notice for the start date.'],
  ['班级费用','所有班级均按 10 人班总价收费，即使最终只有 1–2 人，也按 10 人班总价结算。班级总价由最终确认的学员均摊，例如最终确认 5 人，每人承担总价的五分之一。人民币应付金额会根据汇率波动和换汇服务费调整，实际结算汇率和应付金额以缴费通知为准。报名前请确认课表和授课级别。缴费后不接受转课。年末及白五优惠价可能在活动结束后调整。','Class fees','All classes are charged the full 10-student price, even if only one or two students are ultimately confirmed. The total is split equally among confirmed students. For example, with five students, each pays one fifth of the total. The amount payable in RMB may change based on exchange-rate movements and currency exchange service fees. Check the payment notice for the applicable rate and amount due. Check the schedule and teaching level before enrolling. Course transfers are closed after payment. Year-end and White Friday prices may change after the promotion.'],
  ['锁班与入群','班级达到设定的满员人数后开始计时，连续满员 24 小时后锁班。可用「成班状态」筛选，锁班前在班级卡片上查看具体锁班时间（北京时间）。锁班前可自行退出或重新选班，锁班后不可自行退出或转班。锁班后由组织者统一发班级微信群二维码，请扫码入群，禁止自行建立班级群。','Class lock and WeChat','The 24-hour lock countdown starts when the class reaches its set capacity. Use the class status filter and check the card for the exact lock time in Beijing time. You can leave or choose another class before it locks. After locking, you cannot leave or switch classes yourself. The organizers will share the official WeChat group QR code after the class locks. Scan it to join. Do not create a separate class group.'],
  ['锁班前增员','已成班但未锁班、且已报名不足 10 人的班级，可以申请增员。请先在班级讨论区留言，或在已有交流群里 @ 已报名学员，询问是否同意加人。征得现有学员同意后，联系班级协调员调整满员人数。名额开放后再报名。若班级因退出或增员变为未满，再次满员后重新计时 24 小时。','Adding a seat before lock','If a class is full at its set capacity, has fewer than 10 students, and has not yet locked, you can request an extra seat. Ask the enrolled students in the class discussion area or tag them in the existing community chat. Once they agree, contact the class coordinator to adjust capacity. Enroll once the seat opens. If a student leaves or capacity increases and the class is no longer full, the 24-hour countdown restarts when it fills again.'],
  ['上课平台','上课使用 Zoom，需要使用梯子。报名前请测试网络，确认能稳定入会。老师使用 Zoom 免费版，会议每约 40 分钟会结束一次。会议结束后请及时重新加入，继续上课。','Class platform','Classes use Zoom. A VPN is required from mainland China. Test your connection before enrolling. Teachers use the free version of Zoom, so the meeting ends about every 40 minutes. Rejoin promptly to continue the lesson.'],
  ['退款规则','学校不受理个人退款。学校只在第一节课后考虑班级集体退款，且须是学校方面的问题未得到妥善解决。上完两节完整课程后，不予退款。','Refunds','The school does not process individual refunds. It considers group refunds only after the first lesson and only if an issue on its side remains unresolved. No refunds are given after two full lessons.'],
  ['更换老师','全班学员一致同意更换老师时，学校会立即更换。换老师申请请交给班级协调员，由协调员向学校反馈。','Teacher changes','The school will replace the teacher immediately if every student in the class agrees. Send teacher change requests to the class coordinator, who will contact the school.'],
  ['班级沟通（严禁私聊老师）','学员与老师的沟通必须在指定班级群内进行。私下给老师发消息的学员将被学校移出课程。课程内容、作业等日常问题请在群里问老师。群里解决不了的问题，或需要与学校协调的事项，请联系班级协调员。群内沟通须保持尊重。','Class communication (no private messages to teachers)','All communication with teachers must take place in the designated class group. The school will remove any student who messages a teacher privately. Ask the teacher about lessons, homework, and other routine matters in the group. Contact the class coordinator for issues the group cannot resolve or that require the school’s help. Treat others in the group with respect.'],
  ['调课与补课','遇法定节假日、大范围网络故障，或老师突发疾病、紧急情况，学校可取消或调整课程。取消的每一节课，学校都会安排补课。','Schedule changes and make-ups','The school may cancel or reschedule a lesson due to a public holiday, widespread internet outage, or instructor illness or emergency. Every canceled lesson will be made up.'],
];

// Each entry holds the question, correct answer, and two alternatives, in both languages.
export const enrollmentQuestions = [
  [
    [['成年人可以代未成年人报名吗？','Can an adult enroll on behalf of a minor?'],['不可以','No'],['可以，只要家长同意','Yes, with parental consent'],['可以，只要成年人付款','Yes, if an adult pays']],
  ],
  [
    [['学校的一周开课准备期从什么时候开始？','When does the one-week preparation period begin?'],['学费转账并提交付款凭证后','After payment is transferred and the receipt is submitted'],['班级满员后','When the class fills'],['报名提交后','When enrollment is submitted']],
  ],
  [
    [['最终只有 2 名学员，学校按多少人的班级总价收费？','If only two students are confirmed, what total does the school charge?'],['10 人班总价','The full 10-student price'],['2 人的学费','Fees for two students'],['5 人班总价','The full five-student price']],
    [['如果最终有 5 名学员，每人承担班级总价的多少？','If five students are confirmed, what share of the total does each pay?'],['五分之一','One fifth'],['十分之一','One tenth'],['二分之一','One half']],
    [['缴费时应以哪里公布的汇率和应付金额为准？','Where do you check the applicable exchange rate and amount due?'],['缴费通知','The payment notice'],['第一次看到的汇率','The first rate you saw'],['自己查到的汇率','An exchange rate you looked up yourself']],
    [['人民币应付金额调整时，会考虑哪些因素？','What factors affect adjustments to the RMB amount due?'],['汇率波动和换汇服务费','Exchange-rate movements and currency exchange service fees'],['只看汇率，不考虑换汇服务费','The exchange rate alone, excluding service fees'],['只看首次报名时的汇率','Only the exchange rate at initial enrollment']],
    [['年末及白五活动结束后，优惠价会怎样？','What can happen to the promotional price after the offer ends?'],['有可能调整','It may change'],['必须永久保留','It must remain forever'],['自动再打折','It is automatically reduced again']],
  ],
  [
    [['在哪里查看具体的锁班时间？','Where can you see the exact lock time?'],['班级卡片','On the class card'],['等开课后问老师','Ask the teacher after the course starts'],['只能问班级协调员','Only by asking the class coordinator']],
    [['锁班后，班级微信群怎么加入？','How do you join the WeChat group after the class locks?'],['等组织者发布二维码后扫码','Scan the QR code shared by the organizers'],['自行建群并邀请所有人','Create a separate group and invite everyone'],['网站会自动把学员拉进群','The site adds students automatically']],
  ],
  [
    [['成班但未锁班，目前有 7 人，想申请增员该怎么做？','A full class has seven students and has not locked. How do you request an extra seat?'],['先征得现有学员同意，再联系班级协调员','Get the enrolled students’ agreement, then contact the class coordinator'],['先自行建班级微信群','Create a class WeChat group yourself first'],['直接私聊老师加人','Message the teacher privately to add a seat']],
    [['增员后班级变为未满，再次满员后怎么计时？','If adding a seat leaves the class below capacity, what happens when it fills again?'],['重新计时 24 小时','Restart the 24-hour timer'],['沿用上次的计时','Resume the previous timer'],['立即锁班','Lock immediately']],
  ],
  [
    [['报名之前，要怎么确认能正常上课？','How should you check that you can attend before enrolling?'],['提前准备梯子，并测试能否稳定进入 Zoom','Prepare a VPN if needed and test your Zoom connection'],['开课后再第一次测试','Wait until the first lesson to test'],['能打开报名网站就可以','Check only that the enrollment site opens']],
    [['上课约 40 分钟后，Zoom 免费会议结束了，该怎么做？','What should you do if the free Zoom meeting ends after about 40 minutes?'],['及时重新加入，继续上课','Rejoin promptly and continue the lesson'],['当天的课已经结束','Assume the lesson is over for the day'],['等班级协调员逐个通知','Wait for the coordinator to notify each student']],
  ],
  [
    [['学校在哪种情况下会考虑集体退款？','When will the school consider a group refund?'],['第一节课后，学校方面的问题仍未解决','After the first lesson if a school issue remains unresolved'],['有一名学员因个人原因退出','One student withdraws for personal reasons'],['全班已经上完两节完整课程','The class has completed two full lessons']],
    [['学员因个人安排退出，可以向学校申请个人退款吗？','Can students request an individual refund due to a scheduling conflict?'],['学校不受理个人退款','The school does not process individual refunds'],['第一节课前可以向学校申请','Yes, before the first lesson'],['上完两节课后可以申请','Yes, after completing two lessons']],
  ],
  [
    [['学校立即换老师需要什么条件？','When will the school replace a teacher immediately?'],['全班学员一致同意','Every student in the class agrees'],['半数以上学员同意','A majority agrees'],['一名学员向学校提出要求','One student asks the school']],
    [['全班决定申请更换老师，应联系谁？','Who should the class contact to request a new teacher?'],['班级协调员','The class coordinator'],['其他班的老师','A teacher from another class'],['其他班的学员','Students in another class']],
  ],
  [
    [['有课程内容或作业的问题，应该先怎么做？','What should you do first if you have a question about a lesson or homework?'],['在班级群里问老师','Ask the teacher in the class group'],['先私聊老师','Message the teacher privately first'],['所有问题都先找协调员','Contact the coordinator for every question']],
    [['私下给老师发消息会有什么后果？','What happens if a student messages a teacher privately?'],['学校将该学员移出课程','The school removes the student from the course'],['只会收到提醒，可以继续私聊','The student only gets a reminder and can keep messaging'],['没有任何后果','Nothing happens']],
    [['问题在班级群里解决不了，该联系谁？','Who should you contact if the issue cannot be resolved in the class group?'],['联系班级协调员','Contact the class coordinator'],['找其他班的学员','Ask students in another class'],['在其他学习群发消息','Post in another study group']],
  ],
  [
    [['老师因突发情况取消一节课，学校怎么处理？','What happens if an instructor emergency causes a lesson to be canceled?'],['安排补课','The school schedules a make-up lesson'],['直接扣掉这一课时','The lesson is deducted from the course'],['改为学生自习','Students study on their own instead']],
  ],
];
