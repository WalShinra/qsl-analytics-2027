import type { Locale } from "@/lib/types";

export interface Dictionary {
  brand: {
    title: string;
    subtitle: string;
    seasonBadge: string;
  };
  nav: {
    ariaLabel: string;
    standings: string;
    players: string;
    compare: string;
    dashboard: string;
    clubProfile: string;
    matchStudio: string;
    methodology: string;
    menu: string;
    closeMenu: string;
    languageLabel: string;
    selectClub: string;
  };
  footer: {
    architecture: string;
    integrity: string;
    lastUpdated: string;
    methodologyLink: string;
  };
  common: {
    na: string;
    allRounds: string;
    round: string;
    home: string;
    away: string;
    vs: string;
    finished: string;
    scheduled: string;
    postponed: string;
    backToDashboard: string;
    readMethodology: string;
    xgAvailable: string;
    xgUnavailable: string;
    partialXg: string;
    sortedBy: string;
    ascending: string;
    descending: string;
    rows: string;
  };
  dashboard: {
    eyebrow: string;
    title: string;
    description: string;
    headlineFactLabel: string;
    latestRoundHeading: string;
    matchCardLink: string;
    noRoundYet: string;
    leaderLabel: string;
    kpi: {
      rounds: string;
      finishedMatches: string;
      xgCoverage: string;
      trackedClubs: string;
    };
    table: {
      heading: string;
      subheading: string;
      caption: string;
      quickSortLabel: string;
      presetRealRank: string;
      presetXpts: string;
      presetPtsDelta: string;
      presetAttackDelta: string;
      colRank: string;
      colExpectedRank: string;
      colClub: string;
      colPlayed: string;
      colWdl: string;
      colGd: string;
      colPts: string;
      colXpts: string;
      colPtsDelta: string;
      colXgPair: string;
      colAttackDelta: string;
      colDefenseDelta: string;
      colForm: string;
      sortHint: string;
      partialNote: string;
      defenseHint: string;
      xgPendingNotice: string;
    };
    chart: {
      heading: string;
      subheading: string;
      modeAttack: string;
      modePoints: string;
      overperforming: string;
      underperforming: string;
      noXgData: string;
    };
    matches: {
      heading: string;
      subheading: string;
      roundFilterLabel: string;
      scoreLabel: string;
      xgLabel: string;
      xptsLabel: string;
      empty: string;
    };
    emptyState: {
      title: string;
      body: string;
      hint: string;
      action: string;
    };
  };
  club: {
    breadcrumb: string;
    switcherLabel: string;
    rankLabel: string;
    xRankLabel: string;
    pointsLabel: string;
    xptsLabel: string;
    goalsForLabel: string;
    goalsAgainstLabel: string;
    xgForLabel: string;
    xgAgainstLabel: string;
    attackDeltaLabel: string;
    defenseDeltaLabel: string;
    intervals: {
      heading: string;
      subheading: string;
      coverage: string;
      goalsFor: string;
      goalsAgainst: string;
      net: string;
      empty: string;
    };
    quota: {
      heading: string;
      subheading: string;
      ruleLabel: string;
      lineupsCoverage: string;
      peakForeign: string;
      peakForeignCapNote: string;
      peakTalented: string;
      peakTalentedCapNote: string;
      capSuffix: string;
      minutesShareTitle: string;
      giShareTitle: string;
      groupVsLocalTitle: string;
      foreign: string;
      talented: string;
      quotaGroup: string;
      local: string;
      colCategory: string;
      colUniquePlayers: string;
      colAppearances: string;
      colMinutes: string;
      colMinutesPct: string;
      colGoals: string;
      colAssists: string;
      colGi: string;
      colGiPct: string;
      empty: string;
    };
    benchImpact: {
      heading: string;
      subheading: string;
      giLabel: string;
      goalsLabel: string;
      assistsLabel: string;
      appearancesLabel: string;
      appsSingular: string;
      appsPlural: string;
      perAppLabel: string;
      empty: string;
    };
    gameState: {
      heading: string;
      subheading: string;
      scoredFirst: string;
      concededFirst: string;
      matchesLabel: string;
      pointsLabel: string;
      ppmLabel: string;
      empty: string;
    };
    matches: {
      heading: string;
      subheading: string;
      empty: string;
      ownGoalTag: string;
      penaltyTag: string;
    };
    unavailable: {
      title: string;
      body: string;
      emptyHint: string;
    };
  };
  matchStudio: {
    breadcrumb: string;
    title: string;
    subtitle: string;
    switcherLabel: string;
    roundShortPrefix: string;
    openStudio: string;
    formatLabel: string;
    formatSocial: string;
    formatBroadcast: string;
    exportPng: string;
    exporting: string;
    exportSuccess: string;
    exportError: string;
    previewCaption: string;
    exportedPreviewTitle: string;
    downloadAgain: string;
    resolutionLabel: string;
    dataSummaryHeading: string;
    dataSummarySubheading: string;
    viewClubProfile: string;
    card: {
      eyebrow: string;
      broadcastBadge: string;
      xg: string;
      xpts: string;
      winProb: string;
      drawProb: string;
      shots: string;
      shotsOnTarget: string;
      possession: string;
      goalTimeline: string;
      noGoals: string;
      goalsUnavailable: string;
      probabilitiesTitle: string;
      probabilitiesNote: string;
      probabilitiesUnavailable: string;
      quotaBandTitle: string;
      quotaUnavailable: string;
      quotaForeign: string;
      quotaTalented: string;
      quotaLocal: string;
      kickoff: string;
      stadium: string;
      halfTime: string;
      fullTime: string;
      homeTag: string;
      awayTag: string;
      ownGoalTag: string;
      penaltyTag: string;
      moreGoals: string;
      rawDataFooter: string;
    };
    unavailable: {
      title: string;
      body: string;
      hint: string;
    };
  };
  players: {
    eyebrow: string;
    title: string;
    subtitle: string;
    countLabel: string;
    filters: {
      categoryLabel: string;
      all: string;
      localQat: string;
      talentedU21: string;
      foreign: string;
      club: string;
      allClubs: string;
      minMinutes: string;
      sort: string;
    };
    sort: {
      impact90: string;
      goals: string;
      assists: string;
      bench: string;
    };
    columns: {
      rank: string;
      player: string;
      played: string;
      minutes: string;
      goals: string;
      assists: string;
      impact90: string;
      bench: string;
    };
    badge: {
      qat: string;
      u21: string;
    };
    superSubs: {
      heading: string;
      scopeNote: string;
      subtitle: string;
      appsSuffixSingular: string;
      appsSuffix: string;
      goalsShort: string;
      assistsShort: string;
      empty: string;
    };
    loadMore: string;
    remainingLabel: string;
    empty: string;
    resetFilters: string;
  };
  compare: {
    eyebrow: string;
    title: string;
    roundsProcessedPrefix: string;
    roundsProcessedSuffix: string;
    selectA: string;
    selectB: string;
    exportPng: string;
    exporting: string;
    exportSuccess: string;
    exportError: string;
    exportedPreviewTitle: string;
    downloadAgain: string;
    partialRoundNote: string;
    unavailable: string;
    summaryHeading: string;
    summarySubheading: string;
    rows: {
      rankVsXpts: string;
      rankShort: string;
      expectedRankShort: string;
      pointsShort: string;
      xptsShort: string;
      deltaShort: string;
      form: string;
      intervalsTitle: string;
      intervalsAttack: string;
      intervalsDefense: string;
      intervalsEmpty: string;
      qfaQuota: string;
      quotaMinutesShare: string;
      quotaGiShare: string;
      quotaForeign: string;
      quotaTalented: string;
      quotaLocal: string;
      benchImpact: string;
      benchAppsSingular: string;
      benchApps: string;
      benchPerApp: string;
      giShort: string;
      gameState: string;
      scoredFirst: string;
      concededFirst: string;
      matchesShort: string;
      ppmShort: string;
      topPlayers: string;
      goalsShort: string;
      assistsShort: string;
      impact90Short: string;
    };
    form: {
      W: string;
      D: string;
      L: string;
    };
    cardEyebrow: string;
    cardFooter: string;
  };
  methodology: {
    eyebrow: string;
    title: string;
    description: string;
    liveMetaTitle: string;
    seasonLabel: string;
    leagueLabel: string;
    quotaRuleLabel: string;
    xgMatchesLabel: string;
    sections: {
      xpts: {
        title: string;
        p1: string;
        p2: string;
        formulaNote: string;
        deltaBulletsTitle: string;
        bulletAttack: string;
        bulletDefense: string;
        bulletPoints: string;
        missingXgTitle: string;
        missingXgBody: string;
      };
      intervals: {
        title: string;
        p1: string;
        bucketHeaders: [string, string];
        buckets: Array<[string, string]>;
        ownGoalNote: string;
      };
      quota: {
        title: string;
        p1: string;
        foreignRule: string;
        talentedRule: string;
        localRule: string;
        metricsNote: string;
      };
      pipeline: {
        title: string;
        p1: string;
        steps: [string, string, string, string];
      };
    };
  };
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  ar: {
    brand: {
      title: "تحليلات دوري نجوم قطر",
      subtitle: "مركز البيانات والتكتيك",
      seasonBadge: "2026–2027",
    },
    nav: {
      ariaLabel: "التنقل الرئيسي",
      standings: "الترتيب",
      players: "اللاعبون",
      compare: "المقارنة",
      dashboard: "الترتيب",
      clubProfile: "الأندية",
      matchStudio: "بطاقة المباراة",
      methodology: "المنهجية",
      menu: "القائمة",
      closeMenu: "إغلاق القائمة",
      languageLabel: "اختيار اللغة",
      selectClub: "اختر نادياً",
    },
    footer: {
      architecture: "منصة ثابتة بالكامل — Python ETL ← JSON ← Next.js Static Export",
      integrity: "تعتمد البيانات حصراً على ملفات دوري نجوم قطر 2026-2027 الخام دون أي إحصاءات مُختلَقة. تظهر القيم المفقودة بصيغة «غير متاح».",
      lastUpdated: "آخر تحديث",
      methodologyLink: "قراءة المنهجية",
    },
    common: {
      na: "غير متاح",
      allRounds: "جميع الجولات",
      round: "الجولة",
      home: "داخل الديار",
      away: "خارج الديار",
      vs: "ضد",
      finished: "مكتملة",
      scheduled: "مجدولة",
      postponed: "مؤجلة",
      backToDashboard: "العودة إلى لوحة البيانات",
      readMethodology: "عرض المنهجية",
      xgAvailable: "xG متوفر",
      xgUnavailable: "xG: غير متاح",
      partialXg: "تغطية جزئية لـ xG",
      sortedBy: "تم الترتيب حسب",
      ascending: "تصاعدي",
      descending: "تنازلي",
      rows: "صفوف",
    },
    dashboard: {
      eyebrow: "دوري بنك الدوحة لنجوم قطر · 2026–2027",
      title: "الترتيب الفعلي مقابل النقاط المتوقعة (xPTS)",
      description:
        "جدول الترتيب مع النقاط المتوقعة المحسوبة مباشرة من بيانات xG الخام، وفروق الأهداف المتوقعة لكل نادٍ.",
      headlineFactLabel: "رقم الجولة البارز",
      latestRoundHeading: "مباريات آخر جولة",
      matchCardLink: "بطاقة المباراة",
      noRoundYet: "في انتظار الجولة 1",
      leaderLabel: "المتصدر الحالي",
      kpi: {
        rounds: "الجولات المعالجة",
        finishedMatches: "المباريات المكتملة",
        xgCoverage: "تغطية بيانات xG",
        trackedClubs: "الأندية المتابعة",
      },
      table: {
        heading: "جدول الترتيب المتقدم",
        subheading: "اضغط على عنوان أي عمود لإعادة الترتيب حسب النقاط الفعلية أو xPTS أو فروق الأهداف − xG.",
        caption: "جدول ترتيب أندية دوري نجوم قطر 2026-2027 ومقارنة xPTS وفارق الأهداف − xG",
        quickSortLabel: "فرز سريع",
        presetRealRank: "الترتيب الفعلي",
        presetXpts: "xPTS",
        presetPtsDelta: "النقاط − xPTS",
        presetAttackDelta: "الأهداف − xG",
        colRank: "الترتيب",
        colExpectedRank: "الترتيب المتوقع",
        colClub: "النادي",
        colPlayed: "لعب",
        colWdl: "ف-ت-خ",
        colGd: "الفارق",
        colPts: "نقاط",
        colXpts: "xPTS",
        colPtsDelta: "النقاط − xPTS",
        colXgPair: "xG / xGA",
        colAttackDelta: "الأهداف − xG",
        colDefenseDelta: "المستقبلة − xGA",
        colForm: "الشكل",
        sortHint: "قابل للفرز",
        partialNote: "الفروق تُحسب فقط للمباريات التي تتوفر فيها بيانات xG.",
        defenseHint: "في الدفاع (المستقبلة − xGA)، القيمة السالبة تعني استقبال أهداف أقل من المتوقع.",
        xgPendingNotice: "بيانات الأهداف المتوقعة (xG) بانتظار المزامنة — ستظهر الأعمدة المتقدمة (الترتيب المتوقع، xPTS، وفروق xG) تلقائياً فور توفرها.",
      },
      chart: {
        heading: "الأداء الفائق مقابل دون المتوقع",
        subheading: "قياس الفارق بين النتائج الفعلية والتوقعات الإحصائية للمباريات التي تحتوي على xG.",
        modeAttack: "الأهداف - xG (الهجوم)",
        modePoints: "النقاط - xPTS",
        overperforming: "أداء أعلى من المتوقع",
        underperforming: "أداء أقل من المتوقع",
        noXgData: "لا تتوفر بيانات xG كافية لعرض المخطط.",
      },
      matches: {
        heading: "سجل المباريات",
        subheading: "بطاقات المباريات مع النتيجة وبيانات xG الخام والنقاط المتوقعة xPTS.",
        roundFilterLabel: "تصفية حسب الجولة",
        scoreLabel: "النتيجة",
        xgLabel: "xG",
        xptsLabel: "xPTS",
        empty: "لا توجد مباريات مسجّلة حالياً في بيانات JSON الثابتة.",
      },
      emptyState: {
        title: "لا توجد بيانات جولات محمّلة بعد",
        body: "ملفات data/raw/round_*.json غير متوفرة حالياً، لذلك تم تصدير ملفات JSON فارغة وصالحة دون أي إحصاءات مُختلَقة.",
        hint: "بمجرد إضافة ملفات الجولات وتشغيل python pipeline/build_analytics.py ثم إعادة البناء، سيظهر الترتيب والمخططات وبطاقات المباريات تلقائياً.",
        action: "اطّلع على المنهجية وقواعد الحساب",
      },
    },
    club: {
      breadcrumb: "الأندية",
      switcherLabel: "الانتقال إلى نادٍ آخر",
      rankLabel: "الترتيب الفعلي",
      xRankLabel: "الترتيب المتوقع",
      pointsLabel: "النقاط",
      xptsLabel: "xPTS",
      goalsForLabel: "أهداف مسجلة",
      goalsAgainstLabel: "أهداف مستقبلة",
      xgForLabel: "xG هجومي",
      xgAgainstLabel: "xGA دفاعي",
      attackDeltaLabel: "الأهداف − xG",
      defenseDeltaLabel: "المستقبلة − xGA",
      intervals: {
        heading: "توزيع الأهداف حسب فترات 15 دقيقة",
        subheading: "الأهداف المسجلة والمستقبلة عبر ست شرائح زمنية تشمل الوقت بدل الضائع.",
        coverage: "تغطية أحداث الأهداف",
        goalsFor: "مسجلة",
        goalsAgainst: "مستقبلة",
        net: "الصافي",
        empty: "لا تتوفر أحداث أهداف بتوقيت الدقائق لهذا النادي بعد (غير متاح).",
      },
      quota: {
        heading: "مردود حصص الاتحاد القطري (5+2)",
        subheading: "توزيع الدقائق والمساهمات التهديفية (أهداف + تمريرات حاسمة) بين الأجانب والموهوبين والمحليين.",
        ruleLabel: "لائحة 2026-2027",
        lineupsCoverage: "تغطية التشكيلات",
        peakForeign: "أقصى أجانب مشاركين / مباراة (شاملاً البدلاء)",
        peakForeignCapNote: "سقف الاتحاد القطري: 5 لاعبين في الملعب في وقت واحد",
        peakTalented: "أقصى موهوبين مشاركين / مباراة (شاملاً البدلاء)",
        peakTalentedCapNote: "سقف الاتحاد القطري: لاعبان (2) في الملعب في وقت واحد",
        capSuffix: "الحد الأقصى",
        minutesShareTitle: "حصة دقائق اللعب (%)",
        giShareTitle: "حصة المساهمات التهديفية (أ+ص %)",
        groupVsLocalTitle: "مجموعة الحصة (5+2) مقابل المحليين",
        foreign: "أجانب",
        talented: "موهوبون",
        quotaGroup: "حصة (5+2)",
        local: "محليون",
        colCategory: "الفئة",
        colUniquePlayers: "لاعبون",
        colAppearances: "مشاركات",
        colMinutes: "الدقائق",
        colMinutesPct: "نسبة الدقائق",
        colGoals: "أهداف",
        colAssists: "تمريرات حاسمة",
        colGi: "أ+ص",
        colGiPct: "نسبة أ+ص",
        empty: "لا تتوفر بيانات تشكيلات اللاعبين لهذا النادي بعد (غير متاح).",
      },
      benchImpact: {
        heading: "أثر مقاعد البدلاء",
        subheading: "المساهمات التهديفية للاعبين بعد الدخول من مقاعد البدلاء.",
        giLabel: "أ+ص",
        goalsLabel: "أهداف",
        assistsLabel: "تمريرات حاسمة",
        appearancesLabel: "مشاركات البدلاء",
        appsSingular: "مشاركة بديل",
        appsPlural: "مشاركات بديل",
        perAppLabel: "أ+ص / مشاركة",
        empty: "لا تتوفر بيانات لأثر مقاعد البدلاء حالياً.",
      },
      gameState: {
        heading: "إدارة المباراة",
        subheading: "النقاط المحصّلة بعد افتتاح التسجيل مقابل النقاط بعد استقبال الهدف الأول.",
        scoredFirst: "بعد افتتاح التسجيل",
        concededFirst: "بعد استقبال الهدف الأول",
        matchesLabel: "مباريات",
        pointsLabel: "نقاط",
        ppmLabel: "ن/م",
        empty: "لا تتوفر بيانات لإدارة المباراة حالياً.",
      },
      matches: {
        heading: "مباريات النادي",
        subheading: "النتائج التفصيلية مع توقيت الأهداف وبيانات xG.",
        empty: "لا توجد مباريات مسجّلة لهذا النادي حالياً.",
        ownGoalTag: "ذاتي",
        penaltyTag: "جزاء",
      },
      unavailable: {
        title: "ملف النادي غير متاح حالياً",
        body: "لم يتم العثور على بيانات لهذا النادي في ملف web/public/data/clubs.json. لا يعرض النظام أي بيانات افتراضية أو مُختلَقة.",
        emptyHint: "ستُنشأ صفحات جميع الأندية تلقائياً فور توفير ملفات data/raw/round_*.json وإعادة تشغيل خط المعالجة.",
      },
    },
    matchStudio: {
      breadcrumb: "المباراة",
      title: "استوديو بطاقة المباراة",
      subtitle: "صمّم وصدّر بطاقة مباراة لدوري نجوم قطر 2026-2027.",
      switcherLabel: "المباراة",
      roundShortPrefix: "ج",
      openStudio: "بطاقة المباراة",
      formatLabel: "تنسيق التصدير",
      formatSocial: "سوشيال",
      formatBroadcast: "بث تلفزيوني",
      exportPng: "تحميل PNG",
      exporting: "جارٍ التصدير...",
      exportSuccess: "تم تصدير صورة PNG بنجاح.",
      exportError: "تعذّر تصدير صورة PNG. يرجى المحاولة مرة أخرى.",
      previewCaption: "معاينة مطابقة للصورة المُصدَّرة",
      exportedPreviewTitle: "تم التحقق من صورة PNG المُصدَّرة",
      downloadAgain: "تنزيل مجدداً",
      resolutionLabel: "الدقة",
      dataSummaryHeading: "ملخص أرقام المباراة",
      dataSummarySubheading: "قراءة سريعة ومتاحة للبيانات الخام للمباراة.",
      viewClubProfile: "ملف النادي",
      card: {
        eyebrow: "دوري بنك الدوحة لنجوم قطر · 2026-2027",
        broadcastBadge: "تحليل المباراة",
        xg: "xG",
        xpts: "xPTS",
        winProb: "فوز",
        drawProb: "تعادل",
        shots: "التسديدات",
        shotsOnTarget: "على المرمى",
        possession: "الاستحواذ",
        goalTimeline: "تسلسل الأهداف",
        noGoals: "لا توجد أهداف مسجلة",
        goalsUnavailable: "تفاصيل الأهداف غير متوفرة",
        probabilitiesTitle: "احتمالات بواسون وxPTS",
        probabilitiesNote: "بواسون (xG خام)",
        probabilitiesUnavailable: "غير متاح — بيانات xG غير متوفرة لهذا اللقاء",
        quotaBandTitle: "حصة الاتحاد القطري 5+2 — الدقائق حسب الفئة",
        quotaUnavailable: "غير متاح — بيانات التشكيلة غير متوفرة",
        quotaForeign: "أجانب",
        quotaTalented: "موهوبون",
        quotaLocal: "محليون",
        kickoff: "الموعد",
        stadium: "الملعب",
        halfTime: "ش1",
        fullTime: "نهاية",
        homeTag: "أرضه",
        awayTag: "ضيف",
        ownGoalTag: "ذاتي",
        penaltyTag: "جزاء",
        moreGoals: "أهداف إضافية",
        rawDataFooter: "المصدر: بيانات دوري نجوم قطر 2026-2027 · QSL Analytics Hub",
      },
      unavailable: {
        title: "بطاقة المباراة غير متاحة حالياً",
        body: "لم يتم العثور على هذه المباراة في ملف web/public/data/matches.json. لا يعرض النظام أي أرقام مختلقة.",
        hint: "ستظهر بطاقات المباريات تلقائياً فور معالجة ملفات الجولات وإعادة البناء.",
      },
    },
    players: {
      eyebrow: "اللاعبون",
      title: "رادار اللاعبين: المحليون، U21 وأثر البدلاء",
      subtitle: "التأثير / 90 = (الأهداف + التمريرات الحاسمة) × 90 / الدقائق. الحد الأدنى الافتراضي: 180 دقيقة.",
      countLabel: "لاعب",
      filters: {
        categoryLabel: "الفئة",
        all: "الكل",
        localQat: "محليون QAT",
        talentedU21: "موهوبون U21",
        foreign: "أجانب",
        club: "النادي",
        allClubs: "جميع الأندية",
        minMinutes: "الدقائق",
        sort: "الترتيب",
      },
      sort: {
        impact90: "التأثير / 90",
        goals: "الأهداف",
        assists: "التمريرات",
        bench: "البدلاء",
      },
      columns: {
        rank: "#",
        player: "اللاعب",
        played: "لعب",
        minutes: "دقائق",
        goals: "أهداف",
        assists: "صناعة",
        impact90: "تأثير / 90",
        bench: "البدلاء",
      },
      badge: {
        qat: "QAT",
        u21: "U21",
      },
      superSubs: {
        heading: "أفضل البدلاء الحاسمين",
        scopeNote: "الترتيب العام للدوري",
        subtitle: "الأهداف والتمريرات الحاسمة المسجلة بعد الدخول من مقاعد البدلاء.",
        appsSuffixSingular: "مشاركة بديل",
        appsSuffix: "مشاركات بديل",
        goalsShort: "أ",
        assistsShort: "ص",
        empty: "غير متاح",
      },
      loadMore: "عرض 50 لاعباً إضافياً",
      remainingLabel: "متبقي",
      empty: "لا يوجد لاعبون مطابقون للفلاتر المحددة.",
      resetFilters: "إعادة ضبط الفلاتر",
    },
    compare: {
      eyebrow: "ما قبل المباراة",
      title: "مقارنة الأندية قبل المباراة",
      roundsProcessedPrefix: "بيانات بعد",
      roundsProcessedSuffix: "جولات",
      selectA: "النادي أ",
      selectB: "النادي ب",
      exportPng: "تحميل بطاقة ما قبل المباراة PNG",
      exporting: "جارٍ التصدير...",
      exportSuccess: "تم تصدير بطاقة ما قبل المباراة بنجاح.",
      exportError: "تعذّر تصدير صورة PNG. يرجى المحاولة مرة أخرى.",
      exportedPreviewTitle: "تم التحقق من صورة PNG المُصدَّرة",
      downloadAgain: "تنزيل مجدداً",
      partialRoundNote: "عدد المباريات مختلف",
      unavailable: "المقارنة غير متاحة حالياً لعدم توفر نادِيَين على الأقل.",
      summaryHeading: "ملخص المقارنة التفصيلي",
      summarySubheading: "قراءة متاحة ومنظمة لبيانات الناديين قبل المباراة.",
      rows: {
        rankVsXpts: "الترتيب الفعلي مقابل xPTS",
        rankShort: "المركز",
        expectedRankShort: "المتوقع",
        pointsShort: "نقاط",
        xptsShort: "xPTS",
        deltaShort: "الفارق",
        form: "الشكل (آخر 5 مباريات)",
        intervalsTitle: "فترات الـ 15 دقيقة",
        intervalsAttack: "يسجل أ / يستقبل ب",
        intervalsDefense: "يسجل ب / يستقبل أ",
        intervalsEmpty: "غير متاح — لا تتوفر أحداث أهداف بتوقيت",
        qfaQuota: "حصة الاتحاد القطري 5+2",
        quotaMinutesShare: "نسبة دقائق الحصة (5+2)",
        quotaGiShare: "نسبة أ+ص للحصة",
        quotaForeign: "أجانب",
        quotaTalented: "موهوبون",
        quotaLocal: "محليون",
        benchImpact: "أثر مقاعد البدلاء",
        benchAppsSingular: "مشاركة بديل",
        benchApps: "مشاركات بديل",
        benchPerApp: "أ+ص / مشاركة",
        giShort: "أ+ص",
        gameState: "إدارة المباراة",
        scoredFirst: "سجّل أولاً",
        concededFirst: "استقبل أولاً",
        matchesShort: "مباراة",
        ppmShort: "ن/م",
        topPlayers: "أكثر لاعبين حسماً",
        goalsShort: "أ",
        assistsShort: "ص",
        impact90Short: "/90",
      },
      form: {
        W: "ف",
        D: "ت",
        L: "خ",
      },
      cardEyebrow: "ما قبل المباراة · دوري نجوم قطر 2026-2027",
      cardFooter: "المصدر: بيانات دوري نجوم قطر 2026-2027 · QSL Analytics Hub",
    },
    methodology: {
      eyebrow: "دليل الحساب والنزاهة الإحصائية",
      title: "المنهجية والمعادلات المعتمدة",
      description:
        "شرح موجز وشفاف لكيفية حساب النقاط المتوقعة (xPTS)، وفروق الأهداف المتوقعة، وشرائح الزمن، وقواعد حصص الاتحاد القطري لكرة القدم لموسم 2026-2027.",
      liveMetaTitle: "حالة مجموعة البيانات الحالية",
      seasonLabel: "الموسم",
      leagueLabel: "البطولة",
      quotaRuleLabel: "قاعدة الحصة",
      xgMatchesLabel: "مباريات مزودة بـ xG",
      sections: {
        xpts: {
          title: "1. حساب النقاط المتوقعة (xPTS) من بيانات xG الخام",
          p1: "لا نستخدم أي نموذج xG داخلي. تُقرأ قيم xg_home وxg_away كما هي من البيانات الخام، ثم نطبق توزيع بواسون المستقل لكل مباراة لحساب احتمالات الفوز والتعادل والخسارة.",
          p2: "تمتد عملية الجمع الرقمي على مصفوفة نتائج كاملة لتغطية القيم المرتفعة من الأهداف المتوقعة بدقة عددية عالية.",
          formulaNote: "تُحوّل الاحتمالات إلى نقاط متوقعة وفق قاعدة 3 نقاط للفوز ونقطة واحدة للتعادل:",
          deltaBulletsTitle: "مؤشرات الفروق المشتقة",
          bulletAttack: "الأهداف − xG (الهجوم): الفرق بين الأهداف المسجلة وxG. القيمة الموجبة تعكس كفاءة تهديفية أعلى من المتوقع.",
          bulletDefense: "المستقبلة − xGA (الدفاع): الفرق بين الأهداف المستقبلة وxGA. القيمة السالبة تعكس أداءً دفاعياً/حراسة أفضل من المتوقع.",
          bulletPoints: "النقاط − xPTS: الفرق بين النقاط الفعلية والنقاط المتوقعة ضمن المباريات المغطاة ببيانات xG.",
          missingXgTitle: "سياسة القيم المفقودة (مقارنة متكافئة)",
          missingXgBody:
            "إذا غاب xG لأحد الفريقين أو كليهما، لا يتم استبداله بالصفر أبداً. يُعرض الحقل بصيغة «غير متاح» وتُستثنى تلك المباراة من حسابات xPTS وفروق الأهداف − xG بحيث تظل المقارنة عادلة ومتكافئة.",
        },
        intervals: {
          title: "2. شرائح الـ 15 دقيقة وتوقيت الأهداف",
          p1: "تُجمع جميع أحداث الأهداف في ست فترات زمنية قياسية لتسهيل تحليل البدايات والتحولات ونهايات الأشواط.",
          bucketHeaders: ["الشريحة", "النطاق الزمني"],
          buckets: [
            ["0-15", "الدقائق 1 إلى 15 من الشوط الأول"],
            ["16-30", "الدقائق 16 إلى 30 من الشوط الأول"],
            ["31-45+", "الدقائق 31 إلى 45 مع الوقت بدل الضائع للشوط الأول"],
            ["46-60", "الدقائق 46 إلى 60 من الشوط الثاني"],
            ["61-75", "الدقائق 61 إلى 75 من الشوط الثاني"],
            ["76-90+", "الدقائق 76 إلى 90 مع الوقت بدل الضائع للشوط الثاني"],
          ],
          ownGoalNote: "الأهداف العكسية تُحتسب لصالح الفريق المستفيد ضمن الشريحة الزمنية الفعلية لحدوث الهدف.",
        },
        quota: {
          title: "3. قواعد حصص الاتحاد القطري لموسم 2026-2027 (5+2)",
          p1: "تُصنّف مشاركات اللاعبين وفق ثلاث فئات رسمية لمراقبة الاعتماد والإنتاجية داخل كل نادٍ.",
          foreignRule: "أجانب (Foreign): بحد أقصى 5 لاعبين في الملعب في وقت واحد.",
          talentedRule:
            "موهوبون (Talented): بحد أقصى لاعبين (2) في الملعب في وقت واحد. ملاحظة: يشير الوسم «موهوبون U21» / U21 في صفحة اللاعبين مباشرةً إلى فئة talented الرسمية في بيانات الاتحاد القطري لعدم وجود حقل تاريخ الميلاد في الملفات الخام.",
          localRule: "محليون (Local): باقي اللاعبين خارج حصة 5+2.",
          metricsNote:
            "يُحسب عدد اللاعبين الفريدين لمن لعب أكثر من 0 دقيقة فقط. نسب الدقائق والمساهمات التهديفية (أ+ص) تُقسم على إجمالي النادي؛ وفي حال غياب التشكيلات تظهر القيمة «غير متاح» دون قسمة على صفر.",
        },
        pipeline: {
          title: "4. البنية الثابتة ونزاهة البيانات",
          p1: "يعمل الموقع بدون خادم أو قاعدة بيانات وبكلفة استضافة صفرية، مع تحقق صارم عبر المخططات قبل البناء.",
          steps: [
            "ملفات الجولات الخام: data/raw/round_*.json",
            "خط المعالجة والتحقق: Python + Pydantic v2 (pipeline/build_analytics.py)",
            "المخرجات الثابتة: web/public/data/standings.json، clubs.json، matches.json",
            "واجهة العرض: Next.js Static Export (output: 'export') مع قراءة JSON حصراً",
          ],
        },
      },
    },
  },

  en: {
    brand: {
      title: "QSL Analytics Hub",
      subtitle: "Tactical & Data Desk",
      seasonBadge: "2026–2027",
    },
    nav: {
      ariaLabel: "Primary navigation",
      standings: "Standings",
      players: "Players",
      compare: "Compare",
      dashboard: "Standings",
      clubProfile: "Clubs",
      matchStudio: "Match Card",
      methodology: "Methodology",
      menu: "Menu",
      closeMenu: "Close menu",
      languageLabel: "Select language",
      selectClub: "Select a club",
    },
    footer: {
      architecture: "100% static architecture — Python ETL → JSON → Next.js Static Export",
      integrity: "Powered exclusively by raw Qatar Stars League 2026-2027 data with zero fabricated stats. Missing metrics display as N/A.",
      lastUpdated: "Generated",
      methodologyLink: "Read methodology",
    },
    common: {
      na: "N/A",
      allRounds: "All rounds",
      round: "Round",
      home: "Home",
      away: "Away",
      vs: "vs",
      finished: "Finished",
      scheduled: "Scheduled",
      postponed: "Postponed",
      backToDashboard: "Back to dashboard",
      readMethodology: "View methodology",
      xgAvailable: "xG available",
      xgUnavailable: "xG: N/A",
      partialXg: "Partial xG coverage",
      sortedBy: "Sorted by",
      ascending: "ascending",
      descending: "descending",
      rows: "rows",
    },
    dashboard: {
      eyebrow: "Doha Bank Stars League · 2026–2027",
      title: "Actual Table vs Expected Points (xPTS)",
      description:
        "League standings paired with Poisson-derived xPTS and finishing differentials computed strictly from raw match xG.",
      headlineFactLabel: "Round Key Metric",
      latestRoundHeading: "Latest Round",
      matchCardLink: "Match Card",
      noRoundYet: "Awaiting Round 1",
      leaderLabel: "Current leader",
      kpi: {
        rounds: "Rounds processed",
        finishedMatches: "Finished matches",
        xgCoverage: "xG coverage",
        trackedClubs: "Tracked clubs",
      },
      table: {
        heading: "Advanced Standings Table",
        subheading: "Sort by real rank, xPTS, points delta, or attacking Goals - xG differential.",
        caption: "Qatar Stars League 2026-2027 standings comparing actual points, xPTS, and Goals - xG",
        quickSortLabel: "Quick view",
        presetRealRank: "Real Rank",
        presetXpts: "xPTS",
        presetPtsDelta: "Pts - xPTS",
        presetAttackDelta: "Goals - xG",
        colRank: "Rk",
        colExpectedRank: "xRk",
        colClub: "Club",
        colPlayed: "MP",
        colWdl: "W-D-L",
        colGd: "GD",
        colPts: "Pts",
        colXpts: "xPTS",
        colPtsDelta: "Pts - xPTS",
        colXgPair: "xG / xGA",
        colAttackDelta: "G - xG",
        colDefenseDelta: "GA - xGA",
        colForm: "Form",
        sortHint: "Sortable",
        partialNote: "xPTS and Goals - xG deltas are computed strictly across matches with raw xG available.",
        defenseHint: "For defense (GA - xGA), negative values indicate conceding fewer goals than expected.",
        xgPendingNotice: "xG data pending synchronization — advanced columns (xRk, xPTS, Pts - xPTS, G - xG, GA - xGA) will appear automatically once available.",
      },
      chart: {
        heading: "Over / Underperformance Tracker",
        subheading: "Diverging view of finishing variance and points earned relative to raw xG expectations.",
        modeAttack: "Goals - xG (Attack)",
        modePoints: "Pts - xPTS",
        overperforming: "Above expectation",
        underperforming: "Below expectation",
        noXgData: "No matches with raw xG available yet to chart deltas.",
      },
      matches: {
        heading: "Match Feed",
        subheading: "Scores, raw match xG, and Poisson xPTS per fixture.",
        roundFilterLabel: "Filter by round",
        scoreLabel: "Score",
        xgLabel: "xG",
        xptsLabel: "xPTS",
        empty: "No match records are currently present in the static JSON outputs.",
      },
      emptyState: {
        title: "No round data ingested yet",
        body: "No data/raw/round_*.json files were found, so the ETL pipeline emitted valid empty JSON files with zero fabricated statistics.",
        hint: "Add validated round files, run python pipeline/build_analytics.py, and rebuild to populate the table, charts, and match feed.",
        action: "Review methodology & formulas",
      },
    },
    club: {
      breadcrumb: "Clubs",
      switcherLabel: "Switch club",
      rankLabel: "Actual Rank",
      xRankLabel: "Expected Rank",
      pointsLabel: "Points",
      xptsLabel: "xPTS",
      goalsForLabel: "Goals For",
      goalsAgainstLabel: "Goals Against",
      xgForLabel: "Attack xG",
      xgAgainstLabel: "Defense xGA",
      attackDeltaLabel: "G - xG",
      defenseDeltaLabel: "GA - xGA",
      intervals: {
        heading: "15-Minute Goal Intervals",
        subheading: "Goals scored and conceded across six standard buckets including stoppage time.",
        coverage: "Goal-event coverage",
        goalsFor: "Goals For",
        goalsAgainst: "Goals Against",
        net: "Net",
        empty: "No timestamped goal events are available for this club yet (N/A).",
      },
      quota: {
        heading: "QFA 5+2 Quota Output",
        subheading: "Minutes played and goal-involvement (G+A) share across Foreign, Talented, and Local players.",
        ruleLabel: "2026-2027 Rule",
        lineupsCoverage: "Lineup coverage",
        peakForeign: "Peak foreign used / match (subs incl.)",
        peakForeignCapNote: "QFA cap: 5 on pitch simultaneously",
        peakTalented: "Peak talented used / match (subs incl.)",
        peakTalentedCapNote: "QFA cap: 2 on pitch simultaneously",
        capSuffix: "Cap",
        minutesShareTitle: "Minutes Share (%)",
        giShareTitle: "Goal Involvements Share (G+A %)",
        groupVsLocalTitle: "Quota Group (5+2) vs Local",
        foreign: "Foreign",
        talented: "Talented",
        quotaGroup: "Quota (5+2)",
        local: "Local",
        colCategory: "Category",
        colUniquePlayers: "Players",
        colAppearances: "Apps",
        colMinutes: "Minutes",
        colMinutesPct: "Min %",
        colGoals: "G",
        colAssists: "A",
        colGi: "G+A",
        colGiPct: "G+A %",
        empty: "No lineup appearance data is available for this club yet (N/A).",
      },
      benchImpact: {
        heading: "Bench Impact",
        subheading: "Decisive contributions by players entering from the bench.",
        giLabel: "G+A",
        goalsLabel: "Goals",
        assistsLabel: "Assists",
        appearancesLabel: "Sub appearances",
        appsSingular: "sub app",
        appsPlural: "sub apps",
        perAppLabel: "G+A / app",
        empty: "No bench impact data available.",
      },
      gameState: {
        heading: "Game State Management",
        subheading: "Points earned after scoring first versus after conceding the opening goal.",
        scoredFirst: "Scored first",
        concededFirst: "Conceded first",
        matchesLabel: "Matches",
        pointsLabel: "Pts",
        ppmLabel: "pts/m",
        empty: "No game-state data available.",
      },
      matches: {
        heading: "Club Match Log",
        subheading: "Fixtures, xG differentials, and timestamped goal events.",
        empty: "No fixtures recorded for this club yet.",
        ownGoalTag: "OG",
        penaltyTag: "Pen",
      },
      unavailable: {
        title: "Club profile unavailable",
        body: "No profile matching this slug exists in web/public/data/clubs.json. No placeholder or fictional statistics are displayed.",
        emptyHint: "Club routes are generated statically once data/raw/round_*.json files are processed by the ETL pipeline.",
      },
    },
    matchStudio: {
      breadcrumb: "Match",
      title: "Studio Match Card",
      subtitle: "Export Qatar Stars League 2026-2027 match graphics in Social or Broadcast TV format.",
      switcherLabel: "Match",
      roundShortPrefix: "R",
      openStudio: "Match Card",
      formatLabel: "Export format",
      formatSocial: "Social",
      formatBroadcast: "Broadcast TV",
      exportPng: "Download PNG",
      exporting: "Exporting...",
      exportSuccess: "PNG exported at native resolution.",
      exportError: "Failed to export PNG. Please try again.",
      previewCaption: "Scaled preview matching the exported PNG",
      exportedPreviewTitle: "Verified PNG export",
      downloadAgain: "Download again",
      resolutionLabel: "Resolution",
      dataSummaryHeading: "Match Statistical Breakdown",
      dataSummarySubheading: "Accessible, mobile-friendly view of the raw match metrics.",
      viewClubProfile: "Club profile",
      card: {
        eyebrow: "DOHA BANK STARS LEAGUE · 2026-2027",
        broadcastBadge: "MATCH ANALYTICS",
        xg: "xG",
        xpts: "xPTS",
        winProb: "Win",
        drawProb: "Draw",
        shots: "Shots",
        shotsOnTarget: "On Target",
        possession: "Possession",
        goalTimeline: "Goal Timeline",
        noGoals: "No goals scored",
        goalsUnavailable: "Goal timeline unavailable",
        probabilitiesTitle: "Poisson Probabilities & xPTS",
        probabilitiesNote: "Poisson (raw xG)",
        probabilitiesUnavailable: "N/A — xG unavailable for this match",
        quotaBandTitle: "QFA 5+2 Quota — Minutes by Category",
        quotaUnavailable: "N/A — lineup quota unavailable",
        quotaForeign: "Foreign",
        quotaTalented: "Talented",
        quotaLocal: "Local",
        kickoff: "Kickoff",
        stadium: "Stadium",
        halfTime: "HT",
        fullTime: "FT",
        homeTag: "HOME",
        awayTag: "AWAY",
        ownGoalTag: "OG",
        penaltyTag: "P",
        moreGoals: "more goals",
        rawDataFooter: "Source: QSL 2026-2027 data · QSL Analytics Hub",
      },
      unavailable: {
        title: "Match Studio unavailable",
        body: "No fixture matching this ID exists in web/public/data/matches.json. Zero fabricated or placeholder statistics are displayed.",
        hint: "Match studio routes are generated statically once round files are processed by the ETL pipeline.",
      },
    },
    players: {
      eyebrow: "Players",
      title: "Player Radar: Locals, U21 & Bench Impact",
      subtitle: "Impact / 90 = (goals + assists) × 90 / minutes. Default threshold: 180 minutes.",
      countLabel: "players",
      filters: {
        categoryLabel: "Category",
        all: "All",
        localQat: "Local QAT",
        talentedU21: "Talented U21",
        foreign: "Foreign",
        club: "Club",
        allClubs: "All clubs",
        minMinutes: "Minutes",
        sort: "Sort",
      },
      sort: {
        impact90: "Impact / 90",
        goals: "Goals",
        assists: "Assists",
        bench: "Bench",
      },
      columns: {
        rank: "#",
        player: "Player",
        played: "MP",
        minutes: "Min",
        goals: "G",
        assists: "A",
        impact90: "Impact / 90",
        bench: "Bench",
      },
      badge: {
        qat: "QAT",
        u21: "U21",
      },
      superSubs: {
        heading: "Top Super-Subs",
        scopeNote: "League-wide ranking",
        subtitle: "Goals and assists contributed after entering from the bench.",
        appsSuffixSingular: "sub app",
        appsSuffix: "sub apps",
        goalsShort: "G",
        assistsShort: "A",
        empty: "N/A",
      },
      loadMore: "Show 50 more",
      remainingLabel: "remaining",
      empty: "No players match the selected filters.",
      resetFilters: "Reset filters",
    },
    compare: {
      eyebrow: "Pre-Match",
      title: "Pre-Match Club Comparator",
      roundsProcessedPrefix: "Data after",
      roundsProcessedSuffix: "rounds",
      selectA: "Club A",
      selectB: "Club B",
      exportPng: "Download Pre-Match Sheet PNG",
      exporting: "Exporting...",
      exportSuccess: "Pre-match PNG exported at native resolution.",
      exportError: "Failed to export PNG. Please try again.",
      exportedPreviewTitle: "Verified PNG export",
      downloadAgain: "Download again",
      partialRoundNote: "Matches played",
      unavailable: "Comparison unavailable: at least two clubs are required.",
      summaryHeading: "Pre-Match Statistical Comparison",
      summarySubheading: "Accessible mirrored breakdown readable on all viewports.",
      rows: {
        rankVsXpts: "Actual Rank vs xPTS",
        rankShort: "Rk",
        expectedRankShort: "xRk",
        pointsShort: "Pts",
        xptsShort: "xPTS",
        deltaShort: "Pts−xPTS",
        form: "5-Match Form",
        intervalsTitle: "15-Minute Intervals",
        intervalsAttack: "A scores / B concedes",
        intervalsDefense: "B scores / A concedes",
        intervalsEmpty: "N/A — no timestamped goal events",
        qfaQuota: "QFA 5+2 Quota",
        quotaMinutesShare: "Quota (5+2) min share",
        quotaGiShare: "Quota G+A share",
        quotaForeign: "Foreign",
        quotaTalented: "Talented",
        quotaLocal: "Local",
        benchImpact: "Bench Impact",
        benchAppsSingular: "sub app",
        benchApps: "sub apps",
        benchPerApp: "G+A / app",
        giShort: "G+A",
        gameState: "Game State",
        scoredFirst: "Scored first",
        concededFirst: "Conceded first",
        matchesShort: "MP",
        ppmShort: "pts/m",
        topPlayers: "Top 2 Decisive Players",
        goalsShort: "G",
        assistsShort: "A",
        impact90Short: "/90",
      },
      form: {
        W: "W",
        D: "D",
        L: "L",
      },
      cardEyebrow: "PRE-MATCH · DOHA BANK STARS LEAGUE · 2026-2027",
      cardFooter: "Source: QSL 2026-2027 data · QSL Analytics Hub",
    },
    methodology: {
      eyebrow: "Formulas & Data Integrity",
      title: "Methodology",
      description:
        "Concise reference for expected points (xPTS), Goals - xG differentials, 15-minute goal buckets, and QFA 2026-2027 5+2 quota tracking.",
      liveMetaTitle: "Current Dataset Snapshot",
      seasonLabel: "Season",
      leagueLabel: "League",
      quotaRuleLabel: "Quota Rule",
      xgMatchesLabel: "Matches with xG",
      sections: {
        xpts: {
          title: "1. Expected Points (xPTS) from Raw Match xG",
          p1: "We do not build or train a custom xG model. Raw xg_home and xg_away values are taken directly from the source data and fed into an independent Poisson distribution to derive win, draw, and loss probabilities.",
          p2: "Summation covers a dynamic upper goal bound sized to the match peak xG so total probability always normalizes to 1.0.",
          formulaNote: "Outcome probabilities convert to expected points using 3 for a win and 1 for a draw:",
          deltaBulletsTitle: "Derived Differentials",
          bulletAttack: "G - xG (Attack): Actual goals scored minus xG. Positive indicates finishing above expectation.",
          bulletDefense: "GA - xGA (Defense): Actual goals conceded minus xGA. Negative indicates conceding fewer goals than expected.",
          bulletPoints: "Pts - xPTS: Real points minus expected points across xG-covered matches.",
          missingXgTitle: "Missing xG Policy (Apples-to-Apples)",
          missingXgBody:
            "Whenever xg_home or xg_away is missing, it is never coerced to 0.0. Those matches display N/A and are excluded from xPTS and Goals - xG accumulators so deltas compare identical match sets.",
        },
        intervals: {
          title: "2. 15-Minute Goal Time Intervals",
          p1: "Goal events are grouped into six fixed intervals to analyze fast starts, half transitions, and late-game volatility.",
          bucketHeaders: ["Interval", "Definition"],
          buckets: [
            ["0-15", "Minutes 1 to 15 (first half)"],
            ["16-30", "Minutes 16 to 30 (first half)"],
            ["31-45+", "Minutes 31 to 45 plus first-half stoppage time"],
            ["46-60", "Minutes 46 to 60 (second half)"],
            ["61-75", "Minutes 61 to 75 (second half)"],
            ["76-90+", "Minutes 76 to 90 plus second-half stoppage time"],
          ],
          ownGoalNote: "Own goals are credited to the benefiting team inside the interval in which the goal occurred.",
        },
        quota: {
          title: "3. QFA 2026-2027 Quota Rules (5+2)",
          p1: "Squad appearances are tracked under the three official registration categories to measure reliance and output.",
          foreignRule: "Foreign: Maximum 5 players on pitch simultaneously.",
          talentedRule:
            "Talented: Maximum 2 players on pitch simultaneously. Note: the 'Talented U21' / U21 label on the Players page maps directly to the official QFA 'talented' category (raw files contain no birth-date field).",
          localRule: "Local: Domestic players outside the 5+2 quota.",
          metricsNote:
            "Unique players and appearances count only entries with minutes_played > 0. Minutes % and G+A % shares return N/A whenever club totals are 0 (no division by zero).",
        },
        pipeline: {
          title: "4. Static Architecture & Integrity",
          p1: "Zero-backend, zero-cost publishing pipeline with strict schema validation prior to export.",
          steps: [
            "Raw match files: data/raw/round_*.json",
            "Validation & ETL: Python + Pydantic v2 (pipeline/build_analytics.py)",
            "Static JSON outputs: web/public/data/standings.json, clubs.json, matches.json",
            "Frontend: Next.js Static Export (output: 'export') reading JSON only",
          ],
        },
      },
    },
  },

  fr: {
    brand: {
      title: "QSL Analytics Hub",
      subtitle: "Pôle Tactique & Data",
      seasonBadge: "2026–2027",
    },
    nav: {
      ariaLabel: "Navigation principale",
      standings: "Classement",
      players: "Joueurs",
      compare: "Comparer",
      dashboard: "Classement",
      clubProfile: "Clubs",
      matchStudio: "Fiche match",
      methodology: "Méthodologie",
      menu: "Menu",
      closeMenu: "Fermer le menu",
      languageLabel: "Choisir la langue",
      selectClub: "Choisir un club",
    },
    footer: {
      architecture: "Architecture 100 % statique — Python ETL → JSON → Next.js Static Export",
      integrity: "Données issues exclusivement de la Qatar Stars League 2026-2027 sans aucune statistique fictive. Toute donnée manquante s'affiche N/A.",
      lastUpdated: "Généré le",
      methodologyLink: "Voir la méthodologie",
    },
    common: {
      na: "N/A",
      allRounds: "Toutes les journées",
      round: "Journée",
      home: "Domicile",
      away: "Extérieur",
      vs: "contre",
      finished: "Terminé",
      scheduled: "Programmé",
      postponed: "Reporté",
      backToDashboard: "Retour au tableau de bord",
      readMethodology: "Lire la méthodologie",
      xgAvailable: "xG disponible",
      xgUnavailable: "xG : N/A",
      partialXg: "Couverture xG partielle",
      sortedBy: "Trié par",
      ascending: "croissant",
      descending: "décroissant",
      rows: "lignes",
    },
    dashboard: {
      eyebrow: "Doha Bank Stars League · 2026–2027",
      title: "Classement réel vs Points attendus (xPTS)",
      description:
        "Classement officiel associé aux xPTS calculés par loi de Poisson à partir des xG bruts et aux écarts de finition.",
      headlineFactLabel: "Chiffre marquant",
      latestRoundHeading: "Dernière journée",
      matchCardLink: "Fiche match",
      noRoundYet: "En attente de J1",
      leaderLabel: "Leader actuel",
      kpi: {
        rounds: "Journées traitées",
        finishedMatches: "Matchs terminés",
        xgCoverage: "Couverture xG",
        trackedClubs: "Clubs suivis",
      },
      table: {
        heading: "Classement avancé",
        subheading: "Triez par rang réel, xPTS, écart Pts - xPTS ou différentiel offensif Buts - xG.",
        caption: "Classement Qatar Stars League 2026-2027 comparant points réels, xPTS et Buts - xG",
        quickSortLabel: "Vue rapide",
        presetRealRank: "Rang réel",
        presetXpts: "xPTS",
        presetPtsDelta: "Pts - xPTS",
        presetAttackDelta: "Buts - xG",
        colRank: "Rg",
        colExpectedRank: "xRg",
        colClub: "Club",
        colPlayed: "MJ",
        colWdl: "V-N-D",
        colGd: "Diff",
        colPts: "Pts",
        colXpts: "xPTS",
        colPtsDelta: "Pts - xPTS",
        colXgPair: "xG / xGA",
        colAttackDelta: "Buts - xG",
        colDefenseDelta: "GA - xGA",
        colForm: "Forme",
        sortHint: "Triable",
        partialNote: "Les écarts xPTS et Buts - xG portent uniquement sur les matchs disposant de xG bruts.",
        defenseHint: "En défense (GA - xGA), une valeur négative signifie moins de buts encaissés que prévu.",
        xgPendingNotice: "Données xG en attente de synchronisation — les colonnes avancées (xRg, xPTS, Pts - xPTS, Buts - xG, GA - xGA) s'afficheront automatiquement dès réception.",
      },
      chart: {
        heading: "Sur / Sous-performance",
        subheading: "Visualisation divergente des écarts de finition et de points par rapport aux xG bruts.",
        modeAttack: "Buts - xG (Attaque)",
        modePoints: "Pts - xPTS",
        overperforming: "Au-dessus des attentes",
        underperforming: "En dessous des attentes",
        noXgData: "Aucun match avec xG brut disponible pour afficher ce graphique.",
      },
      matches: {
        heading: "Résultats des matchs",
        subheading: "Scores, xG bruts et xPTS calculés par rencontre.",
        roundFilterLabel: "Filtrer par journée",
        scoreLabel: "Score",
        xgLabel: "xG",
        xptsLabel: "xPTS",
        empty: "Aucun match n'est actuellement présent dans les fichiers JSON statiques.",
      },
      emptyState: {
        title: "Aucune journée chargée pour l'instant",
        body: "Aucun fichier data/raw/round_*.json n'a été détecté : le pipeline a généré des fichiers JSON vides et valides, sans donnée fictive.",
        hint: "Ajoutez les fichiers de journées, exécutez python pipeline/build_analytics.py puis relancez le build pour alimenter le site.",
        action: "Consulter la méthodologie",
      },
    },
    club: {
      breadcrumb: "Clubs",
      switcherLabel: "Changer de club",
      rankLabel: "Rang réel",
      xRankLabel: "Rang attendu",
      pointsLabel: "Points",
      xptsLabel: "xPTS",
      goalsForLabel: "Buts marqués",
      goalsAgainstLabel: "Buts encaissés",
      xgForLabel: "xG offensif",
      xgAgainstLabel: "xGA défensif",
      attackDeltaLabel: "Buts - xG",
      defenseDeltaLabel: "GA - xGA",
      intervals: {
        heading: "Buts par tranches de 15 minutes",
        subheading: "Buts marqués et encaissés sur six tranches incluant le temps additionnel.",
        coverage: "Couverture des événements buts",
        goalsFor: "Marqués",
        goalsAgainst: "Encaissés",
        net: "Net",
        empty: "Aucun événement de but horodaté disponible pour ce club (N/A).",
      },
      quota: {
        heading: "Rendement des quotas QFA (5+2)",
        subheading: "Part des minutes et des implications décisives (B+P) entre étrangers, talentueux et locaux.",
        ruleLabel: "Règle 2026-2027",
        lineupsCoverage: "Couverture des feuilles",
        peakForeign: "Pic étrangers utilisés / match (remplacements inclus)",
        peakForeignCapNote: "Plafond QFA : 5 simultanément sur le terrain",
        peakTalented: "Pic talentueux utilisés / match (remplacements inclus)",
        peakTalentedCapNote: "Plafond QFA : 2 simultanément sur le terrain",
        capSuffix: "Plafond",
        minutesShareTitle: "Part des minutes jouées (%)",
        giShareTitle: "Part des actions décisives (B+P %)",
        groupVsLocalTitle: "Groupe quota (5+2) vs Locaux",
        foreign: "Étrangers",
        talented: "Talentueux",
        quotaGroup: "Quota (5+2)",
        local: "Locaux",
        colCategory: "Catégorie",
        colUniquePlayers: "Joueurs",
        colAppearances: "Matchs",
        colMinutes: "Minutes",
        colMinutesPct: "% Min",
        colGoals: "B",
        colAssists: "PD",
        colGi: "B+P",
        colGiPct: "% B+P",
        empty: "Aucune donnée de composition disponible pour ce club (N/A).",
      },
      benchImpact: {
        heading: "Impact du banc",
        subheading: "Contributions décisives des joueurs entrés en cours de match.",
        giLabel: "B+P",
        goalsLabel: "Buts",
        assistsLabel: "Passes D.",
        appearancesLabel: "Entrées en jeu",
        appsSingular: "entrée",
        appsPlural: "entrées",
        perAppLabel: "B+P / entrée",
        empty: "Aucune donnée d'impact du banc disponible.",
      },
      gameState: {
        heading: "Gestion de match",
        subheading: "Points pris après avoir ouvert le score contre points pris après avoir concédé le 1er but.",
        scoredFirst: "Après avoir ouvert le score",
        concededFirst: "Après avoir concédé le 1er but",
        matchesLabel: "Matchs",
        pointsLabel: "Pts",
        ppmLabel: "pts/m",
        empty: "Aucune donnée de gestion de match disponible.",
      },
      matches: {
        heading: "Journal des matchs",
        subheading: "Rencontres, xG et minutes des buts du club.",
        empty: "Aucun match enregistré pour ce club.",
        ownGoalTag: "CSC",
        penaltyTag: "Pen",
      },
      unavailable: {
        title: "Fiche club indisponible",
        body: "Aucun club correspondant à cet identifiant n'existe dans web/public/data/clubs.json. Aucune donnée fictive n'est affichée.",
        emptyHint: "Les fiches clubs seront générées statiquement dès l'ingestion des fichiers data/raw/round_*.json.",
      },
    },
    matchStudio: {
      breadcrumb: "Match",
      title: "Studio Fiche match",
      subtitle: "Exportez les fiches Qatar Stars League 2026-2027 au format Social ou Broadcast TV.",
      switcherLabel: "Match",
      roundShortPrefix: "J",
      openStudio: "Fiche match",
      formatLabel: "Format d'export",
      formatSocial: "Social",
      formatBroadcast: "Broadcast TV",
      exportPng: "Télécharger PNG",
      exporting: "Génération...",
      exportSuccess: "PNG exporté en résolution native.",
      exportError: "Échec de l'export PNG. Veuillez réessayer.",
      previewCaption: "Aperçu mis à l'échelle fidèle au PNG exporté",
      exportedPreviewTitle: "Export PNG vérifié",
      downloadAgain: "Télécharger à nouveau",
      resolutionLabel: "Résolution",
      dataSummaryHeading: "Synthèse statistique du match",
      dataSummarySubheading: "Lecture rapide et accessible des données brutes du match.",
      viewClubProfile: "Fiche club",
      card: {
        eyebrow: "DOHA BANK STARS LEAGUE · 2026-2027",
        broadcastBadge: "ANALYSE TV",
        xg: "xG",
        xpts: "xPTS",
        winProb: "Victoire",
        drawProb: "Nul",
        shots: "Tirs",
        shotsOnTarget: "Tirs cadrés",
        possession: "Possession",
        goalTimeline: "Chronologie des buts",
        noGoals: "Aucun but",
        goalsUnavailable: "Détail des buts indisponible",
        probabilitiesTitle: "Probabilités Poisson & xPTS",
        probabilitiesNote: "Poisson (xG bruts)",
        probabilitiesUnavailable: "N/A — xG indisponible pour ce match",
        quotaBandTitle: "Quota QFA 5+2 — minutes par catégorie",
        quotaUnavailable: "N/A — feuilles indisponibles",
        quotaForeign: "Étrangers",
        quotaTalented: "Talentueux",
        quotaLocal: "Locaux",
        kickoff: "Coup d'envoi",
        stadium: "Stade",
        halfTime: "MT",
        fullTime: "FIN",
        homeTag: "DOM",
        awayTag: "EXT",
        ownGoalTag: "CSC",
        penaltyTag: "SP",
        moreGoals: "buts supplémentaires",
        rawDataFooter: "Source : données QSL 2026-2027 · QSL Analytics Hub",
      },
      unavailable: {
        title: "Studio Match indisponible",
        body: "Aucun match correspondant à cet identifiant n'existe dans web/public/data/matches.json. Aucune donnée fictive n'est affichée.",
        hint: "Les pages Studio Match seront générées statiquement dès l'ingestion des fichiers de journées.",
      },
    },
    players: {
      eyebrow: "Joueurs",
      title: "Radar joueurs : locaux, U21 et impact du banc",
      subtitle: "Impact / 90 = (buts + passes décisives) × 90 / minutes. Seuil par défaut : 180 minutes.",
      countLabel: "joueurs",
      filters: {
        categoryLabel: "Catégorie",
        all: "Tous",
        localQat: "Locaux QAT",
        talentedU21: "Talentueux U21",
        foreign: "Étrangers",
        club: "Club",
        allClubs: "Tous",
        minMinutes: "Minutes",
        sort: "Trier",
      },
      sort: {
        impact90: "Impact / 90",
        goals: "Buts",
        assists: "Passes",
        bench: "Banc",
      },
      columns: {
        rank: "#",
        player: "Joueur",
        played: "MJ",
        minutes: "Min",
        goals: "Buts",
        assists: "Passes D.",
        impact90: "Impact / 90",
        bench: "Banc",
      },
      badge: {
        qat: "QAT",
        u21: "U21",
      },
      superSubs: {
        heading: "Meilleurs remplaçants",
        scopeNote: "Classement global de la ligue",
        subtitle: "Buts + passes décisives des remplaçants entrés en jeu.",
        appsSuffixSingular: "entrée",
        appsSuffix: "entrées",
        goalsShort: "B",
        assistsShort: "P",
        empty: "N/A",
      },
      loadMore: "Afficher 50 de plus",
      remainingLabel: "reste",
      empty: "Aucun joueur ne correspond aux filtres.",
      resetFilters: "Réinitialiser",
    },
    compare: {
      eyebrow: "Avant-match",
      title: "Comparateur avant-match",
      roundsProcessedPrefix: "Données après",
      roundsProcessedSuffix: "journées",
      selectA: "Club A",
      selectB: "Club B",
      exportPng: "Télécharger Fiche Avant-Match PNG",
      exporting: "Génération...",
      exportSuccess: "Fiche avant-match PNG exportée en résolution native.",
      exportError: "Échec de l'export PNG. Veuillez réessayer.",
      exportedPreviewTitle: "Export PNG vérifié",
      downloadAgain: "Télécharger à nouveau",
      partialRoundNote: "Matchs joués",
      unavailable: "Comparaison indisponible : au moins deux clubs sont requis.",
      summaryHeading: "Synthèse comparative avant-match",
      summarySubheading: "Tableau miroir accessible et lisible sur mobile.",
      rows: {
        rankVsXpts: "Classement réel vs xPTS",
        rankShort: "Rg",
        expectedRankShort: "xRg",
        pointsShort: "Pts",
        xptsShort: "xPTS",
        deltaShort: "Pts−xPTS",
        form: "Forme (5 matchs)",
        intervalsTitle: "Tranches de 15 min",
        intervalsAttack: "A marque / B encaisse",
        intervalsDefense: "B marque / A encaisse",
        intervalsEmpty: "N/A — aucun événement de but horodaté",
        qfaQuota: "Quota QFA 5+2",
        quotaMinutesShare: "Part min. quota (5+2)",
        quotaGiShare: "Part B+P quota",
        quotaForeign: "Étrangers",
        quotaTalented: "Talentueux",
        quotaLocal: "Locaux",
        benchImpact: "Impact du banc",
        benchAppsSingular: "entrée",
        benchApps: "entrées",
        benchPerApp: "B+P / entrée",
        giShort: "B+P",
        gameState: "Gestion de match",
        scoredFirst: "Ouvre le score",
        concededFirst: "Encaisse en premier",
        matchesShort: "MJ",
        ppmShort: "pts/m",
        topPlayers: "Top 2 joueurs décisifs",
        goalsShort: "B",
        assistsShort: "P",
        impact90Short: "/90",
      },
      form: {
        W: "V",
        D: "N",
        L: "D",
      },
      cardEyebrow: "AVANT-MATCH · DOHA BANK STARS LEAGUE · 2026-2027",
      cardFooter: "Source : données QSL 2026-2027 · QSL Analytics Hub",
    },
    methodology: {
      eyebrow: "Formules & Intégrité des données",
      title: "Méthodologie",
      description:
        "Explication synthétique des points attendus (xPTS), des écarts Buts - xG, des tranches temporelles de 15 minutes et des règles QFA 2026-2027.",
      liveMetaTitle: "État actuel du jeu de données",
      seasonLabel: "Saison",
      leagueLabel: "Championnat",
      quotaRuleLabel: "Règle quota",
      xgMatchesLabel: "Matchs avec xG",
      sections: {
        xpts: {
          title: "1. Points attendus (xPTS) à partir des xG bruts",
          p1: "Aucun modèle xG maison n'est créé. Les valeurs brutes xg_home et xg_away sont injectées directement dans une loi de Poisson indépendante pour calculer les probabilités de victoire, nul et défaite.",
          p2: "La borne maximale de buts s'adapte dynamiquement au pic de xG du match afin que la somme des probabilités reste égale à 1.",
          formulaNote: "Conversion en points attendus (3 pts victoire, 1 pt nul) :",
          deltaBulletsTitle: "Écarts dérivés",
          bulletAttack: "Buts - xG (Attaque) : buts marqués moins xG. Positif = finition supérieure aux attentes.",
          bulletDefense: "GA - xGA (Défense) : buts encaissés moins xGA. Négatif = défense/gardien plus performant que prévu.",
          bulletPoints: "Pts - xPTS : points réels moins points attendus sur le périmètre couvert par les xG.",
          missingXgTitle: "Gestion des xG manquants (périmètre comparable)",
          missingXgBody:
            "Si xg_home ou xg_away est absent, il n'est jamais remplacé par 0.0. Le champ affiche N/A et le match est exclu des cumuls xPTS et Buts - xG.",
        },
        intervals: {
          title: "2. Tranches temporelles de 15 minutes",
          p1: "Les buts sont répartis en six tranches standard pour analyser l'entame, la gestion et la fin des rencontres.",
          bucketHeaders: ["Tranche", "Définition"],
          buckets: [
            ["0-15", "Minutes 1 à 15 (1re mi-temps)"],
            ["16-30", "Minutes 16 à 30 (1re mi-temps)"],
            ["31-45+", "Minutes 31 à 45 + temps additionnel de 1re mi-temps"],
            ["46-60", "Minutes 46 à 60 (2e mi-temps)"],
            ["61-75", "Minutes 61 à 75 (2e mi-temps)"],
            ["76-90+", "Minutes 76 à 90 + temps additionnel de 2e mi-temps"],
          ],
          ownGoalNote: "Les buts contre son camp sont crédités à l'équipe bénéficiaire dans la tranche réelle du but.",
        },
        quota: {
          title: "3. Règles de quotas QFA 2026-2027 (5+2)",
          p1: "Les apparitions sont classées selon les trois catégories officielles pour mesurer le poids sportif de chaque groupe.",
          foreignRule: "Étrangers : maximum 5 joueurs simultanément sur le terrain.",
          talentedRule:
            "Talentueux : maximum 2 joueurs simultanément sur le terrain. Note : le libellé « Talentueux U21 » / badge U21 sur la page Joueurs correspond directement à la catégorie officielle QFA talented (les fichiers bruts ne contiennent pas de date de naissance).",
          localRule: "Locaux : joueurs nationaux hors quota 5+2.",
          metricsNote:
            "Les joueurs uniques et apparitions comptabilisent uniquement minutes_played > 0. Les parts (%) retournent N/A si le total du club est nul.",
        },
        pipeline: {
          title: "4. Architecture statique & intégrité",
          p1: "Pipeline 100 % gratuit et statique avec validation stricte des schémas avant publication.",
          steps: [
            "Sources brutes : data/raw/round_*.json",
            "Validation & ETL : Python + Pydantic v2 (pipeline/build_analytics.py)",
            "JSON statiques : web/public/data/standings.json, clubs.json, matches.json",
            "Frontend : Next.js Static Export (output: 'export') lisant uniquement ces JSON",
          ],
        },
      },
    },
  },
};
