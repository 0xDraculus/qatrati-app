import { getLocales } from 'expo-localization';

export type AppLanguage = 'ar' | 'en';

export const TRANSLATIONS: Record<AppLanguage, Record<string, string>> = {
  ar: {
    page_title: 'قطرتي وجرعتي — منبه الأدوية وقطرات العين الذكي',
    splash_badge: 'مذكرة العلاج النباتية • Botanical Care',
    splash_title: 'قطرتي وجرعتي • Qatrati',
    splash_subtitle: 'اختر لغة الواجهة المفضلة لديك. يضبط التطبيق اتجاه القراءة (RTL / LTR) وتنسيق الأرقام والتواريخ والإشعارات فوراً.',
    splash_device_note: 'يمكنك تغيير اللغة في أي وقت من شاشة «الإعدادات والخصوصية» أو الشريط العلوي.',
    splash_continue: 'متابعة إلى التطبيق',

    app_header_title: 'قطرتي وجرعتي (Qatrati)',
    app_header_badge: 'طابع نباتي كلاسيكي • ثنائي اللغة',
    app_header_subtitle: 'منبه دوائي سريري آمن • يحترم الفواصل الزمنية ولا يفترض النوم تلقائياً',

    status_local_storage: 'تخزين محلي SQLite',
    status_sensor_on: 'تقدير النشاط: مفعّل',
    status_sensor_off: 'الوضع اليدوي فقط',

    notif_header_now: 'تذكير بموعد الجرعة الآن',
    notif_safety_note: 'ملاحظة الأمان: خيار «تذكيري لاحقاً» يؤجل وقت التنبيه فقط (١٥ دقيقة) ولا يسجل الجرعة كمأخوذة ولا يغير جدول العلاج الأصلي.',
    action_dose_taken: 'تم أخذ الجرعة',
    action_remind_later: 'تذكيري لاحقاً',
    action_skipped: 'تم التخطي',
    action_remind_later_plus15: 'تذكيري لاحقاً (+١٥د)',

    wakeup_estimate_badge: 'تقدير غير مؤكد • استئناف نشاط الهاتف',
    btn_hide: 'إخفاء',
    wakeup_question_prompt: '«يبدو أنك قد استيقظت للتو. هل ترغب في تعديل جدول اليوم؟»',
    wakeup_source_active: 'تم رصد نهاية جلسة النوم أو استئناف نشاط الهاتف صباحاً. هذا مجرد تقدير؛ لا يفترض التطبيق أنك كنت نائماً دون تأكيدك، ولن يعدّل سوى الأدوية المسموح بجدولتها حسب الاستيقاظ.',
    wakeup_source_manual: 'مراقبة نشاط الهاتف متوقفة بناءً على اختيارك. يمكنك إدخال أو تأكيد وقت الاستيقاظ يدوياً في أي وقت دون أي تتبع خلفي.',
    wakeup_label_actual: 'وقت الاستيقاظ الفعلي (HH:MM):',
    wakeup_btn_preview: 'معاينة الأوقات المقترحة',

    dash_title: 'لوحة جرعات اليوم',
    dash_wake_label: 'وقت الاستيقاظ المعتمد',
    wake_confirmed_tag: 'مؤكد',
    wake_pending_tag: 'بانتظار التأكيد',
    btn_edit: 'تعديل / استيقاظ',
    stat_total: 'إجمالي اليوم',
    stat_taken: 'تم أخذها',
    stat_pending: 'متبقية / مؤجلة',
    dash_progress_label: 'مؤشر إنجاز جرعات اليوم',

    legend_title: 'دليل أنواع الجداول الدوائية:',
    legend_subtitle: 'لا يتم دمج الأنواع تلقائياً',
    legend_fixed: 'جدول ثابت (فاصل صارم حتى أثناء النوم)',
    legend_adaptive: 'جدول متكيّف (ساعات اليقظة / يبدأ بالاستيقاظ)',
    legend_daily_count: 'عدد مرات يومياً (دون افتراض كل ٦ ساعات)',

    dash_list_heading: 'مواعيد الجرعات لليوم',
    filter_all: 'الكل',
    filter_pending: 'المتبقية',
    filter_eye_drops: 'قطرات العين',
    empty_filter_title: 'لا توجد جرعات مطابقة لهذا الفلتر حالياً',
    empty_filter_desc: 'يمكنك عرض جميع الجرعات أو إضافة دواء جديد من تبويب «إضافة دواء».',

    add_title: 'إضافة دواء أو قطرة عين',
    add_subtitle: 'أدخل التعليمات الطبية بدقة؛ لا يقوم التطبيق بتحويل «4 مرات يومياً» إلى «كل 6 ساعات» تلقائياً.',
    btn_prefill_eyedrop: 'تعبئة مثال قطرة عين',
    label_med_name: 'اسم الدواء أو قطرة العين *',
    ph_med_name: 'مثال: قطرة تيمولول 0.5% أو قطرة مرطبة',
    label_med_category: 'النوع *',
    cat_eye_drops: 'قطرة عين',
    cat_oral_pill: 'أقراص / كبسولات',
    cat_ointment: 'مرهم عيني / موضعي',
    label_med_dose: 'مقدار الجرعة *',
    ph_med_dose: 'مثال: قطرة واحدة في كل عين',
    label_med_usage: 'طريقة الاستخدام *',
    ph_med_usage: 'مثال: إمالة الرأس للخلف والضغط اللطيف على القناة الدمعية',
    label_start_date: 'تاريخ البدء (YYYY-MM-DD) *',
    label_end_date: 'تاريخ الانتهاء (YYYY-MM-DD) *',
    label_timing_taxonomy: 'تعليمات التوقيت (ميّز بدقة بين الأنماط الثلاثة) *',
    mode_fixed_title: '1. فاصل زمني ثابت (مثل: كل 6 ساعات أو كل 8 ساعات)',
    badge_fixed_short: 'جدول ثابت',
    mode_fixed_desc: 'يستمر التذكير بنفس الفاصل الزمني بدقة على مدار 24 ساعة (حتى أثناء ساعات النوم) للحفاظ على المستوى العلاجي.',
    mode_daily_title: '2. عدد جرعات محدد يومياً (مثل: 4 مرات يومياً)',
    badge_no_autoconvert: 'لا يُحوّل إلى كل 6 ساعات',
    mode_daily_desc: 'يحدد عدد المرات في اليوم بأوقات مخصصة يختارها المريض أو الطبيب دون تحويلها تلقائياً إلى فاصل 24/4.',
    mode_waking_title: '3. جرعات تؤخذ خلال ساعات اليقظة فقط',
    badge_adaptive_short: 'قابل للتكيّف',
    mode_waking_desc: 'تبدأ الجرعة الأولى عند الاستيقاظ وتتكرر بفاصل ثابت خلال النهار فقط (مثال: استيقاظ 8:00 ص ثم كل 6 ساعات ← 2:00 م و8:00 م).',
    label_interval_hours: 'الفاصل الزمني بين الجرعات (بالساعات)',
    opt_every_4h: 'كل 4 ساعات',
    opt_every_6h: 'كل 6 ساعات',
    opt_every_8h: 'كل 8 ساعات',
    opt_every_12h: 'كل 12 ساعة',
    label_min_safe_interval: 'الحد الأدنى الآمن للفاصل (ساعات)',
    label_daily_count: 'عدد الجرعات في اليوم:',
    opt_2_daily: 'مرتان يومياً (2)',
    opt_3_daily: '3 مرات يومياً (3)',
    opt_4_daily: '4 مرات يومياً (بدون تحويلها لكل 6 ساعات)',
    label_custom_daily_times: 'الأوقات المحددة للجرعات اليومية (HH:MM):',
    label_allow_wake_adapt: 'تفعيل الجدولة المبنية على وقت الاستيقاظ لهذا الدواء',
    desc_allow_wake_adapt: 'متاح فقط لأن تعليمات الدواء تسمح بالبدء عند الاستيقاظ مع احترام الفاصل الزمني الكامل دون تقليصه أبداً.',
    safety_guarantees_title: 'ضمانات السلامة الدوائية:',
    safety_guarantee_1: '• لن يقوم التطبيق أبداً بتقليص الفاصل الموصوف أو اقتراح مضاعفة الجرعة لتعويض جرعة فائتة.',
    safety_guarantee_2: '• في حال وجود تعارض مع آخر جرعة مسجلة، سيطلب منك التطبيق استشارة الطبيب أو الصيدلي.',
    btn_save_med: '+ حفظ الدواء وإنشاء جدول التذكير',
    err_validation_required: 'يرجى تعبئة اسم الدواء، ومقدار الجرعة، وطريقة الاستخدام، وتواريخ البدء والانتهاء بشكل صحيح.',
    err_validation_dates: 'تاريخ الانتهاء يجب أن يكون في نفس يوم تاريخ البدء أو بعده (بصيغة YYYY-MM-DD).',
    err_validation_time: 'يرجى إدخال الوقت بصيغة صحيحة (HH:MM مثل 08:00).',

    sched_title: 'الجدول القادم وحالة التكيّف',
    sched_subtitle: 'يوضح هذا العرض ما إذا كان جدول كل دواء ثابتاً أو متكيّفاً، مع شرح سبب أي تعديل مقترح وفحص الفواصل الزمنية.',
    sched_sim_title: 'محاكاة تغيير وقت الاستيقاظ وفحص التعارضات',
    sched_sim_note: 'الحد الأدنى للفواصل محفوظ دائماً',
    btn_calc_proposed: 'حساب الأوقات المقترحة',
    btn_sim_late_dose: 'محاكاة جرعة سابقة متأخرة (٠٤:٣٠ ص)',

    hist_title: 'سجل الجرعات والتنبيهات',
    hist_subtitle: 'توثيق كامل للجرعات المأخوذة، المؤجلة (تذكيري لاحقاً)، والمتخطاة.',
    hist_no_double_rule: 'قاعدة عدم مضاعفة الجرعة: عند تسجيل جرعة كـ «تم التخطي» أو فوات موعدها، لا يقترح التطبيق مضاعفة الجرعة التالية أبداً، ويعتمد على وقت آخر جرعة فعلية لحساب أمان الجرعة القادمة.',
    hist_empty: 'لا توجد سجلات حتى الآن.',
    export_bar_title: 'تصدير سجل الجرعات للطبيب أو الصيدلي',
    export_bar_desc: 'يُنشئ ملفاً محلياً مباشرة من قاعدة بيانات الجهاز (SQLite) دون أي خادم.',
    btn_export_csv: 'تصدير CSV',
    btn_export_pdf: 'تقرير PDF',

    set_title: 'إعدادات اللغة والنوم والخصوصية',
    set_subtitle: 'تبديل فوري للغة (العربية RTL / الإنجليزية LTR)، تخزين محلي افتراضي، وتحكم كامل بتقدير فترات النوم.',
    set_lang_heading: 'لغة التطبيق واتجاه التخطيط',
    set_lang_desc: 'يطبق التغيير فوراً مع عكس اتجاه الواجهة والأيقونات وتنسيق التواريخ والأرقام والإشعارات.',
    set_reopen_splash_label: 'معاينة شاشة الترحيب واختيار اللغة عند التشغيل الأول:',
    btn_open_splash: 'فتح شاشة الترحيب',
    set_privacy_heading: 'التخزين المحلي الافتراضي (On-Device SQLite)',
    set_privacy_desc: 'تُحفظ جميع بيانات الأدوية وسجل الجرعات محلياً على جهازك دون أي حساب أو خادم سحابي أو تحليلات.',
    badge_always_on: 'مفعّل دائماً',
    set_activity_heading: 'تقدير فترة النوم من انخفاض نشاط الهاتف / الصحة',
    set_activity_desc: 'اختياري ومغلق افتراضياً وسهل الإيقاف. يُعامل كتقدير فقط ولا يفترض أنك نائم دون سؤالك.',
    toggle_enabled: 'مفعّل ✓',
    toggle_disabled_manual: 'متوقف (تأكيد يدوي فقط)',
    set_health_heading: 'الربط الاختياري بمنصات الصحة (تقديرات مساعدة فقط):',
    set_samsung_title: 'Samsung Health (عبر Health Connect)',
    set_samsung_desc: 'قراءة تقديرات النوم المشاركة عبر Android Health Connect',
    set_google_title: 'Android Health Connect / Apple HealthKit',
    set_google_desc: 'قراءة جلسات النوم (واجهات Google Fit القديمة متوقفة)',
    health_connected: 'متصل (تقديري) ✓',
    health_disconnected: 'غير متصل',
    set_transparency_note: 'الشفافية وعدم تزييف البيانات: عند عدم توفر بيانات النوم أو رفض الإذن، يعتمد التطبيق على التأكيد اليدوي لوقت الاستيقاظ ولا يعرض بيانات وهمية أبداً.',
    queue_card_title: 'إدارة طابور الإشعارات المحلية (حد 64 إشعاراً في iOS و Exact Alarms في Android)',
    queue_card_desc: 'يسمح نظام iOS بجدولة 64 إشعاراً محلياً كحد أقصى في الوقت الواحد. لذلك يجدول التطبيق تلقائياً الجرعات للأيام القادمة (بحد أقصى 60 تنبيهاً مع حجز 4 خانات للتأجيل)، ويعيد تعبئة الطابور تلقائياً عند كل فتح للتطبيق أو تحديث خلفي.',
    btn_refill_queue: '🔄 إعادة تعبئة طابور الإشعارات الآن (Sync OS Queue)',
    btn_request_os_perms: '🔔 فحص وطلب أذونات الإشعارات والمنبهات الدقيقة',
    sqlite_card_title: 'قاعدة البيانات المحلية (SQLite) وخطة الترقية (Migrations)',
    sqlite_card_desc: 'تُدار التغييرات عبر PRAGMA user_version (الإصدار الحالي v3).',
    mig_v1: '• v1: جداول الأدوية (medications)، جرعات اليوم (scheduled_doses)، وسجل الجرعات (dose_history).',
    mig_v2: '• v2: جدول طابور الإشعارات المجدولة (notification_queue) لإدارة حد 64 إشعاراً ومنبهات أندرويد الدقيقة.',
    mig_v3: '• v3: جدول تقديرات النوم الاختيارية (sleep_estimates) مع إمكانية الحذف الفوري.',
    btn_delete_all_data: 'حذف جميع البيانات المحلية وإلغاء المنبهات',
    btn_restore_sample_data: 'استعادة الأدوية التجريبية الافتراضية',
    set_os_limits_title: 'قيود نظامي Android و iOS والأذونات الخلفية:',
    set_os_android: 'Android (13–15): يتطلب إذن الإشعارات (POST_NOTIFICATIONS) وإذن المنبهات الدقيقة (SCHEDULE_EXACT_ALARM / USE_EXACT_ALARM) لتجاوز وضع Doze، ومستقبل BOOT_COMPLETED لإعادة الجدولة بعد إعادة التشغيل.',
    set_os_ios: 'iOS (16–18): لا يسمح iOS بمراقبة نشاط الهاتف بالخلفية بشكل مستمر كما في أندرويد؛ تُجدول التنبيهات عبر UNNotificationCategory (طابور متجدد حتى 60 تنبيهاً) مع قراءة بيانات النوم من HealthKit عند فتح التطبيق فقط.',
    set_os_google_fit: 'ملاحظة Google Fit: تم إيقاف واجهات Google Fit البرمجية لصالح Android Health Connect الذي يقرأ بيانات النوم من Samsung Health والتطبيقات المتوافقة.',

    hc_modal_title: 'إذن قراءة تقديرات النوم (اختياري)',
    hc_modal_badge: 'Health Connect / Apple HealthKit',
    hc_modal_what_read: 'ماذا يقرأ التطبيق ولماذا؟',
    hc_modal_what_desc: '• يطلب التطبيق إذن قراءة سجلات النوم فقط (READ_SLEEP / SleepSession) عبر Health Connect على أندرويد (بما في ذلك بيانات Samsung Health المشاركة) أو Apple HealthKit على iOS.',
    hc_modal_why_desc: '• الهدف الوحيد هو تقدير وقت استيقاظك وسؤالك: «يبدو أنك قد استيقظت للتو. هل ترغب في تعديل جدول اليوم؟» للأدوية المسموح بجدولتها خلال ساعات اليقظة فقط.',
    hc_modal_privacy_desc: '• لا تُرسل هذه البيانات لأي خادم خارجي، ويمكنك إيقاف الميزة أو سحب الإذن بضغطة واحدة في أي وقت.',
    hc_btn_allow: 'منح الإذن وتفعيل التقدير',
    hc_btn_manual: 'رفض (استخدام التأكيد اليدوي)',

    del_modal_title: 'حذف جميع البيانات المحلية نهائياً؟',
    del_modal_subtitle: 'سيتم مسح جداول SQLite وإلغاء جميع المنبهات المجدولة على الجهاز.',
    del_modal_desc: 'بما أن التطبيق لا يستخدم أي حسابات أو خوادم سحابية، فإن حذف البيانات المحلية من قاعدة بيانات الجهاز (SQLite) لا يمكن التراجع عنه. ننصح بتصدير سجل الجرعات (CSV أو PDF) أولاً إذا كنت بحاجة إليه.',
    del_btn_confirm: 'نعم، احذف جميع البيانات',
    del_btn_cancel: 'إلغاء والاحتفاظ بالبيانات',

    nav_dashboard: 'لوحة اليوم',
    nav_add: 'إضافة دواء',
    nav_schedule: 'الجدول القادم',
    nav_history: 'سجل الجرعات',
    nav_settings: 'الإعدادات',
  },

  en: {
    page_title: 'Qatrati — Smart Medication & Eye Drops Reminder',
    splash_badge: 'Botanical Care • Apothecary Journal',
    splash_title: 'Qatrati • قطرتي وجرعتي',
    splash_subtitle: 'Choose your preferred interface language. The layout direction (RTL / LTR), date/number formatting, and notifications adapt immediately.',
    splash_device_note: 'You can switch languages anytime from the Settings screen or the top bar.',
    splash_continue: 'Continue to App',

    app_header_title: 'Qatrati (قطرتي وجرعتي)',
    app_header_badge: 'Vintage Botanical Chalkboard • Bilingual',
    app_header_subtitle: 'Safe Clinical Medication Reminder • Respects prescribed intervals & never assumes sleep',

    status_local_storage: 'On-Device SQLite',
    status_sensor_on: 'Activity Estimate: On',
    status_sensor_off: 'Manual Mode Only',

    notif_header_now: 'Dose Reminder Due Now',
    notif_safety_note: 'Safety Note: "Remind me later" snoozes only the alert time (+15 min). It never marks the dose as taken or alters your treatment schedule.',
    action_dose_taken: 'Dose taken',
    action_remind_later: 'Remind me later',
    action_skipped: 'Skipped',
    action_remind_later_plus15: 'Remind me later (+15m)',

    wakeup_estimate_badge: 'Unconfirmed Estimate • Phone Activity Resumed',
    btn_hide: 'Dismiss',
    wakeup_question_prompt: '“It looks like you may have woken up. Would you like to adjust today’s schedule?”',
    wakeup_source_active: 'Sleep session end or morning phone activity was detected. This is treated strictly as an estimate; the app never assumes you were asleep without your confirmation and only adjusts eligible waking-hours medicines.',
    wakeup_source_manual: 'Activity monitoring is disabled. You can manually enter or confirm your wake-up time whenever you choose without background tracking.',
    wakeup_label_actual: 'Actual wake-up time (HH:MM):',
    wakeup_btn_preview: 'Preview Suggested Times',

    dash_title: 'Today’s Dashboard',
    dash_wake_label: 'Confirmed Wake-Up Time',
    wake_confirmed_tag: 'Confirmed',
    wake_pending_tag: 'Pending',
    btn_edit: 'Edit / Wake-Up',
    stat_total: 'Total Today',
    stat_taken: 'Dose Taken',
    stat_pending: 'Remaining / Snoozed',
    dash_progress_label: 'Today’s Dose Completion',

    legend_title: 'Medication Schedule Types:',
    legend_subtitle: 'Never auto-converted across types',
    legend_fixed: 'Fixed Schedule (Strict interval even during sleep)',
    legend_adaptive: 'Adaptive Schedule (Waking hours / starts at wake-up)',
    legend_daily_count: 'Daily Count (e.g. 4 times daily — never converted to every 6h)',

    dash_list_heading: 'Today’s Scheduled Doses',
    filter_all: 'All',
    filter_pending: 'Remaining',
    filter_eye_drops: 'Eye Drops',
    empty_filter_title: 'No doses match this filter right now',
    empty_filter_desc: 'Switch back to "All" or add a new medicine from the "Add Medicine" tab.',

    add_title: 'Add Medicine or Eye Drops',
    add_subtitle: 'Enter prescribed instructions accurately. "4 times daily" is never automatically converted into "every 6 hours."',
    btn_prefill_eyedrop: 'Prefill Eye Drops Example',
    label_med_name: 'Medicine or Eye Drops Name *',
    ph_med_name: 'e.g., Timolol 0.5% Eye Drops or Lubricating Drops',
    label_med_category: 'Category *',
    cat_eye_drops: 'Eye Drops',
    cat_oral_pill: 'Tablets / Capsules',
    cat_ointment: 'Ophthalmic / Topical Ointment',
    label_med_dose: 'Dose Amount *',
    ph_med_dose: 'e.g., 1 drop in each eye',
    label_med_usage: 'How It Is Used *',
    ph_med_usage: 'e.g., Tilt head back and gently press tear duct corner',
    label_start_date: 'Start Date (YYYY-MM-DD) *',
    label_end_date: 'End Date (YYYY-MM-DD) *',
    label_timing_taxonomy: 'Timing Instructions (Strictly distinguishes all 3 modes) *',
    mode_fixed_title: '1. Fixed Interval (e.g., every 6 hours or every 8 hours)',
    badge_fixed_short: 'Fixed Schedule',
    mode_fixed_desc: 'Repeats at the exact prescribed interval around the clock (24 hours, including during sleep) to maintain therapeutic levels.',
    mode_daily_title: '2. Number of Doses Per Day (e.g., 4 times daily)',
    badge_no_autoconvert: 'Never converted to every 6h',
    mode_daily_desc: 'Schedules a specific number of doses at custom daytime slots without dividing 24 hours by 4.',
    mode_waking_title: '3. Doses Taken Only During Waking Hours',
    badge_adaptive_short: 'Wake-Adaptive',
    mode_waking_desc: 'Starts at your confirmed wake-up time and repeats at the full required interval during waking hours (e.g., 8:00 AM wake-up then every 6 hours → 2:00 PM & 8:00 PM).',
    label_interval_hours: 'Interval Between Doses (Hours)',
    opt_every_4h: 'Every 4 hours',
    opt_every_6h: 'Every 6 hours',
    opt_every_8h: 'Every 8 hours',
    opt_every_12h: 'Every 12 hours',
    label_min_safe_interval: 'Minimum Safe Interval (Hours)',
    label_daily_count: 'Number of Doses Per Day:',
    opt_2_daily: '2 times daily',
    opt_3_daily: '3 times daily',
    opt_4_daily: '4 times daily (never converted to every 6 hours)',
    label_custom_daily_times: 'Specific Daytime Dose Times (HH:MM):',
    label_allow_wake_adapt: 'Enable wake-time-based scheduling for this medicine',
    desc_allow_wake_adapt: 'Available only because the medicine’s instructions allow starting at wake-up while strictly preserving the full interval.',
    safety_guarantees_title: 'Clinical Safety Guarantees:',
    safety_guarantee_1: '• Never shortens prescribed intervals, delays doses automatically, or recommends doubling a missed dose.',
    safety_guarantee_2: '• Checks the last recorded dose and minimum interval before suggesting changes; if a conflict arises, instructs you to check with your doctor or pharmacist.',
    btn_save_med: '+ Save Medicine & Create Reminder Schedule',
    err_validation_required: 'Please fill in the medicine name, dose amount, usage instructions, and valid start/end dates.',
    err_validation_dates: 'End date must be on or after the start date (YYYY-MM-DD format).',
    err_validation_time: 'Please enter a valid 24-hour time in HH:MM format (e.g., 08:00).',

    sched_title: 'Upcoming Schedule & Adaptation Status',
    sched_subtitle: 'Clearly shows whether each schedule is fixed or adaptive, explains why any change is suggested, and checks minimum intervals.',
    sched_sim_title: 'Simulate Wake-Up Time Change & Conflict Check',
    sched_sim_note: 'Minimum intervals strictly enforced',
    btn_calc_proposed: 'Calculate Suggested Times',
    btn_sim_late_dose: 'Simulate Late Prior Dose (4:30 AM)',

    hist_title: 'Dose & Notification History',
    hist_subtitle: 'Complete log of doses marked as "Dose taken", "Remind me later" (snoozed), and "Skipped".',
    hist_no_double_rule: 'No Double-Dosing Rule: When a dose is marked "Skipped" or missed, the app never recommends doubling your next dose, and always checks your last actual recorded dose for interval safety.',
    hist_empty: 'No dose records recorded yet.',
    export_bar_title: 'Export Dose History for Doctor or Pharmacist',
    export_bar_desc: 'Generates a local CSV or printable PDF report directly from on-device SQLite storage with zero servers.',
    btn_export_csv: 'Export CSV',
    btn_export_pdf: 'PDF Report',

    set_title: 'Language, Sleep & Privacy Settings',
    set_subtitle: 'Instant language switching (Arabic RTL / English LTR), default local storage, and optional sleep activity estimation.',
    set_lang_heading: 'App Language & Layout Direction',
    set_lang_desc: 'Applies immediately, mirroring navigation, icons, progress bars, and localized date/time formatting.',
    set_reopen_splash_label: 'Preview first-launch language & welcome screen:',
    btn_open_splash: 'Open Welcome Screen',
    set_privacy_heading: 'Default Local Storage (On-Device SQLite)',
    set_privacy_desc: 'All medication schedules and dose logs are stored locally on your device by default with zero accounts, zero servers, and zero analytics.',
    badge_always_on: 'Always On',
    set_activity_heading: 'Estimate Sleep Periods from Reduced Activity / Health',
    set_activity_desc: 'Optional, off by default, and easy to disable. Treated strictly as an estimate; never assumes you are asleep without asking.',
    toggle_enabled: 'Enabled ✓',
    toggle_disabled_manual: 'Disabled (Manual Only)',
    set_health_heading: 'Optional Health Integrations (Estimates Only):',
    set_samsung_title: 'Samsung Health (via Health Connect)',
    set_samsung_desc: 'Read shared sleep estimates via Android Health Connect',
    set_google_title: 'Android Health Connect / Apple HealthKit',
    set_google_desc: 'Reads sleep sessions (legacy Google Fit APIs are deprecated)',
    health_connected: 'Connected (Estimate) ✓',
    health_disconnected: 'Not Connected',
    set_transparency_note: 'Transparency & No Fake Telemetry: When sleep integration is unavailable or denied, the app uses manual wake-up confirmation and never presents simulated data as real monitoring.',
    queue_card_title: 'Local Notification Queue Manager (iOS 64-Limit & Android Exact Alarms)',
    queue_card_desc: 'iOS allows at most 64 pending local notifications at once. The app schedules the next N days (up to 60 slots, reserving 4 for snoozes) and automatically refills the queue whenever the app opens or runs a background refresh.',
    btn_refill_queue: '🔄 Refill & Sync OS Notification Queue Now',
    btn_request_os_perms: '🔔 Check & Request Notification / Exact Alarm Permissions',
    sqlite_card_title: 'On-Device SQLite Database & Schema Migration Plan',
    sqlite_card_desc: 'Schema upgrades run transactionally via PRAGMA user_version (current: v3).',
    mig_v1: '• v1: Core tables for medications, scheduled_doses, and dose_history.',
    mig_v2: '• v2: Added notification_queue table to track iOS 64-slot rolling window & Android Exact Alarm IDs.',
    mig_v3: '• v3: Added optional sleep_estimates table (off by default, revocable anytime).',
    btn_delete_all_data: 'Delete All Local Data & Cancel Alarms',
    btn_restore_sample_data: 'Restore Default Sample Medications',
    set_os_limits_title: 'Android & iOS Limits, Background Permissions & Notifications:',
    set_os_android: 'Android (13–15): Requires POST_NOTIFICATIONS and SCHEDULE_EXACT_ALARM / USE_EXACT_ALARM to bypass Doze mode, plus BOOT_COMPLETED receiver to reschedule after reboot.',
    set_os_ios: 'iOS (16–18): iOS does not allow continuous background phone activity monitoring like Android; alerts use UNNotificationCategory (rolling 60-slot queue) and HealthKit sleep analysis on launch.',
    set_os_google_fit: 'Google Fit Note: Legacy Google Fit APIs are deprecated (sunset end of 2026); Android now uses Health Connect, which also reads shared Samsung Health sleep sessions.',

    hc_modal_title: 'Optional Sleep Estimate Permission',
    hc_modal_badge: 'Health Connect / Apple HealthKit',
    hc_modal_what_read: 'What is read and why?',
    hc_modal_what_desc: '• Requests read-only access to sleep records (READ_SLEEP / SleepSession) via Android Health Connect (including shared Samsung Health data) or iOS Apple HealthKit.',
    hc_modal_why_desc: '• Used solely to estimate when you wake up and ask: "It looks like you may have woken up. Would you like to adjust today’s schedule?" for eligible waking-hours medicines.',
    hc_modal_privacy_desc: '• Never leaves your device, is off by default, and can be disabled or revoked in one tap.',
    hc_btn_allow: 'Grant Permission & Enable',
    hc_btn_manual: 'Deny (Use Manual Confirmation)',

    del_modal_title: 'Permanently Delete All Local Data?',
    del_modal_subtitle: 'Wipes all on-device SQLite tables and cancels all scheduled OS alarms.',
    del_modal_desc: 'Because Qatrati uses no accounts or cloud servers, deleting your local SQLite database is permanent. Consider exporting your dose history (CSV or PDF) first.',
    del_btn_confirm: 'Yes, Delete Everything',
    del_btn_cancel: 'Cancel & Keep Data',

    nav_dashboard: 'Dashboard',
    nav_add: 'Add Medicine',
    nav_schedule: 'Schedule',
    nav_history: 'History',
    nav_settings: 'Settings',
  },
};

export function detectDeviceLanguage(): AppLanguage {
  try {
    const locales = getLocales();
    if (locales && locales.length > 0) {
      const code = (locales[0].languageCode || '').toLowerCase();
      if (code === 'en') return 'en';
      if (code === 'ar') return 'ar';
    }
  } catch (_e) {}
  return 'ar';
}

export function tr(lang: AppLanguage, key: string): string {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.ar;
  return dict[key] !== undefined ? dict[key] : key;
}

export function resolveLocalizedField(
  val: string | { ar?: string; en?: string } | null | undefined,
  lang: AppLanguage
): string {
  if (!val) return '';
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (parsed && typeof parsed === 'object' && (parsed.ar || parsed.en)) {
        return String(parsed[lang] || parsed.ar || parsed.en || '');
      }
    } catch (_e) {
      return val;
    }
    return val;
  }
  if (typeof val === 'object') {
    return String(val[lang] || val.ar || val.en || '');
  }
  return String(val);
}

export function formatNumberLocalized(num: number, lang: AppLanguage): string {
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  try {
    return new Intl.NumberFormat(locale).format(num);
  } catch (_e) {
    return String(num);
  }
}

export function formatPercentLocalized(pct: number, lang: AppLanguage): string {
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(pct / 100);
  } catch (_e) {
    return `${pct}%`;
  }
}

export function formatTimeLocalized(time24: string, lang: AppLanguage): string {
  if (!time24 || !time24.includes(':')) return time24 || '';
  const [hStr, mStr] = time24.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(h) || isNaN(m)) return time24;
  const dateObj = new Date(2026, 9, 27, h, m, 0);
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  try {
    return new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(dateObj);
  } catch (_e) {
    const period = h >= 12 ? (lang === 'ar' ? 'م' : 'PM') : (lang === 'ar' ? 'ص' : 'AM');
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${mStr} ${period}`;
  }
}

export function formatDateLocalized(isoDateStr: string, lang: AppLanguage): string {
  if (!isoDateStr) return '';
  const parts = isoDateStr.split('-');
  if (parts.length !== 3) return isoDateStr;
  const dateObj = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  try {
    return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' }).format(dateObj);
  } catch (_e) {
    return isoDateStr;
  }
}
