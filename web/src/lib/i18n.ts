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
    teams: string;
    matches: string;
    cups: string;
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
    quickSearch: {
      button: string;
      placeholder: string;
      close: string;
      clubsGroup: string;
      cupsGroup: string;
      playersGroup: string;
      matchesGroup: string;
      noResults: string;
      emptyPrompt: string;
      loading: string;
      hint: string;
      ptsShort: string;
      goalsShort: string;
      assistsShort: string;
    };
  };
  footer: {
    line: string;
    credit: string;
    authorLabel: string;
    authorName: string;
    contactLabel: string;
    methodologyCta: string;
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
    xgModelBadge: string;
    xgProviderBadge: string;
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
    latestRoundBanner: string;
    nextRoundBanner: string;
    viewAllMatches: string;
    matchesCountSuffix: string;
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
    matrix: {
      heading: string;
      subheading: string;
      modeGroupLabel: string;
      modeEfficiency: string;
      modeEfficiencyFull: string;
      modeStyle: string;
      modeStyleFull: string;
      modePressing: string;
      modePressingFull: string;
      exportPng: string;
      exporting: string;
      exportSuccess: string;
      exportError: string;
      leagueAverage: string;
      howToRead: string;
      readEfficiency: string;
      readStyle: string;
      readPressing: string;
      hoverPrompt: string;
      vsAvg: string;
      unavailableClubs: string;
      emptyState: string;
      tableToggle: string;
      colClub: string;
      colX: string;
      colY: string;
      openClubAria: string;
      xEfficiency: string;
      yEfficiency: string;
      xStyle: string;
      yStyle: string;
      xPressing: string;
      yPressing: string;
      efficiencyQuadrants: {
        qTopRight: string;
        qTopLeft: string;
        qBottomRight: string;
        qBottomLeft: string;
      };
      styleQuadrants: {
        qTopRight: string;
        qTopLeft: string;
        qBottomRight: string;
        qBottomLeft: string;
      };
      pressingQuadrants: {
        qTopRight: string;
        qTopLeft: string;
        qBottomRight: string;
        qBottomLeft: string;
      };
    };
    forecast: {
      heading: string;
      subheading: string;
      colClub: string;
      colCurrentPts: string;
      colProjPts: string;
      colRange: string;
      colTitle: string;
      colTop3: string;
      colBottom2: string;
      colFdr: string;
      colUpcoming: string;
      homeBadge: string;
      awayBadge: string;
      fdrLegend: string;
    };
    youthObservatory: {
      heading: string;
      subheading: string;
      u23ShareLabel: string;
      u23LocalShareLabel: string;
      u23PlayersLabel: string;
      u23LocalPlayersSuffix: string;
      u23GiLabel: string;
      colClub: string;
      colAvgAge: string;
      colU23Players: string;
      colU23LocalPlayers: string;
      colU23MinutesPct: string;
      colLocalU23MinutesPct: string;
      colU23Gi: string;
    };
  };
  matchesPage: {
    eyebrow: string;
    title: string;
    subtitle: string;
    roundLabel: string;
    clubFilterLabel: string;
    allClubs: string;
    prevRound: string;
    nextRound: string;
    jumpLatestCompleted: string;
    jumpNextScheduled: string;
    countLabel: string;
    countLabelOne: string;
    empty: string;
    resetFilters: string;
  };
  clubsPage: {
    eyebrow: string;
    title: string;
    subtitle: string;
    sortLabel: string;
    sortRank: string;
    sortXpts: string;
    sortGoalsMinusXg: string;
    goalsPairLabel: string;
    formLabel: string;
    empty: string;
  };
  club: {
    breadcrumb: string;
    switcherLabel: string;
    printBrief: string;
    avgAgeLabel: string;
    u23ShareLabel: string;
    u23LocalShareLabel: string;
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
    ownGoalsNoteOne: string;
    ownGoalsNote: string;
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
      foreignEstimateNote: string;
      peakTalented: string;
      peakTalentedCapNote: string;
      totalUsedInMatch: string;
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
    xgTrend: {
      heading: string;
      subheading: string;
      xgLabel: string;
      xgaLabel: string;
      roundPrefix: string;
      hoverPrompt: string;
      chartAria: string;
      empty: string;
    };
    homeAway: {
      heading: string;
      subheading: string;
      home: string;
      away: string;
      colVenue: string;
      colPlayed: string;
      colPpg: string;
      colGoals: string;
      colXg: string;
      colXga: string;
      colCleanSheets: string;
      empty: string;
    };
    keyMetrics: {
      cleanSheets: string;
      bigChancesPerMatch: string;
      passesFinalThirdPerMatch: string;
      fieldTiltPct: string;
      ppdaProxy: string;
      highTurnoversPerMatch: string;
      longPassSharePct: string;
      avgFirstSubMinute: string;
      disciplineCards: string;
    };
    forecastTitleLabel: string;
    forecastTop3Label: string;
    forecastProjPtsLabel: string;
    bestXi: {
      heading: string;
      subheading: string;
      formationsHeading: string;
      matchesSuffix: string;
      ppmSuffix: string;
      startsSuffix: string;
      pitchAria: string;
      empty: string;
    };
    partnerships: {
      heading: string;
      subheading: string;
      colAssister: string;
      colScorer: string;
      colGoals: string;
      empty: string;
    };
    squad: {
      heading: string;
      subheading: string;
      empty: string;
      colPlayer: string;
      colMinutes: string;
      colRating: string;
      colKeyPasses90: string;
      colTackles90: string;
      colGi: string;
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
    viewRead: string;
    viewExport: string;
    backToMatch: string;
    formatLabel: string;
    formatSocial: string;
    formatBroadcast: string;
    formatLineup: string;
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
      bigChances: string;
      shotsInsideBox: string;
      passesFinalThird: string;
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
    lineups: {
      heading: string;
      subheading: string;
      legendLocal: string;
      legendTalented: string;
      legendForeign: string;
      legendBestRating: string;
      unavailable: string;
      startersCountNote: string;
      pitchAria: string;
    };
    unavailable: {
      title: string;
      body: string;
      hint: string;
    };
    preMatch: {
      badge: string;
      projXgLabel: string;
      winHomeLabel: string;
      drawLabel: string;
      winAwayLabel: string;
      compareCta: string;
      note: string;
    };
  };
  players: {
    eyebrow: string;
    title: string;
    subtitle: string;
    countLabel: string;
    countLabelOne: string;
    exportCsv: string;
    filters: {
      categoryLabel: string;
      all: string;
      localQat: string;
      talentedU21: string;
      foreign: string;
      positionLabel: string;
      allPositions: string;
      ageBandLabel: string;
      allAges: string;
      u23Only: string;
      u21Only: string;
      club: string;
      allClubs: string;
      minMinutes: string;
      sort: string;
      searchLabel: string;
      searchPlaceholder: string;
      clearSearch: string;
    };
    views: {
      label: string;
      summary: string;
      advanced: string;
    };
    sort: {
      impact90: string;
      rating: string;
      keyPasses90: string;
      tackles90: string;
      goals: string;
      assists: string;
      bench: string;
      npg90: string;
      shotConversion: string;
      dribbles90: string;
      interceptions90: string;
      passAccuracy: string;
    };
    columns: {
      rank: string;
      player: string;
      age: string;
      played: string;
      minutes: string;
      appsShort: string;
      rating: string;
      keyPasses90: string;
      tackles90: string;
      goals: string;
      assists: string;
      impact90: string;
      bench: string;
      npg90: string;
      shotConversion: string;
      dribbles90: string;
      interceptions90: string;
      passAccuracy: string;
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
    shortlist: {
      addButton: string;
      savedButton: string;
      panelHeading: string;
      countSuffix: string;
      quotaSummaryLabel: string;
      avgAgeLabel: string;
      compareTwoCta: string;
      copyLinkCta: string;
      linkCopied: string;
      exportCsvCta: string;
      clearCta: string;
      removeAria: string;
    };
  };
  compare: {
    eyebrow: string;
    title: string;
    modeLabel: string;
    modeClubs: string;
    modePlayers: string;
    roundsProcessedPrefix: string;
    roundsProcessedSuffix: string;
    selectA: string;
    selectB: string;
    selectPlayerA: string;
    selectPlayerB: string;
    exportPng: string;
    exportPlayersPng: string;
    exporting: string;
    exportSuccess: string;
    exportError: string;
    exportedPreviewTitle: string;
    downloadAgain: string;
    partialRoundNote: string;
    unavailable: string;
    playersUnavailable: string;
    summaryHeading: string;
    summarySubheading: string;
    playerSummaryHeading: string;
    playerSummarySubheading: string;
    dualRadarHeading: string;
    dualRadarSubheading: string;
    dualRadarUnavailable: string;
    dualHeatmapHeading: string;
    dualHeatmapSubheading: string;
    playerCardEyebrow: string;
    rows: {
      rankVsXpts: string;
      rankShort: string;
      expectedRankShort: string;
      pointsShort: string;
      xptsShort: string;
      deltaShort: string;
      form: string;
      cleanSheets: string;
      bigChancesPerMatch: string;
      passesFinalThirdPerMatch: string;
      homeAwayPpg: string;
      tacticalProfile: string;
      homeShort: string;
      awayShort: string;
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
    dataUpdatedLabel: string;
    sections: {
      xpts: {
        title: string;
        xgSummaryTitle: string;
        xgSummaryBody: string;
        xgWeightsLine: string;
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
      validation: {
        title: string;
        p1: string;
        matchesEvaluatedLabel: string;
        goalsVsXgLabel: string;
        brierLabel: string;
        skillLabel: string;
        logLossLabel: string;
        binHeaders: [string, string, string, string];
        bins: {
          underdog_lt30: string;
          balanced_30_55: string;
          favorite_gt55: string;
        };
      };
      colophon: {
        title: string;
        body: string;
        youthNote: string;
        authorHeading: string;
        authorRole: string;
        liveUrlLabel: string;
        contactLabel: string;
      };
    };
  };
  player: {
    breadcrumbPlayers: string;
    backToPlayers: string;
    unavailableTitle: string;
    unavailableBody: string;
    positionLabel: string;
    categoryLabel: string;
    ageLabel: string;
    yearsSuffix: string;
    minutesLabel: string;
    ratingLabel: string;
    matchesLabel: string;
    startsLabel: string;
    positions: {
      FWD: string;
      MID: string;
      DEF: string;
      GK: string;
    };
    positionPlural: {
      FWD: string;
      MID: string;
      DEF: string;
      GK: string;
    };
    categories: {
      local: string;
      talented: string;
      foreign: string;
    };
    pizza: {
      headingPrefix: string;
      subheading: string;
      lowMinutesNotice: string;
      gkNotice: string;
      metricCol: string;
      per90Col: string;
      percentileCol: string;
      axes: {
        goals_per_90: string;
        shots_per_90: string;
        key_passes_per_90: string;
        assists_per_90: string;
        avg_rating: string;
        duels_won_per_90: string;
        tackles_per_90: string;
      };
    };
    similar: {
      heading: string;
      tabAll: string;
      tabLocalU21: string;
      methodologyNote: string;
      empty: string;
      similarityLabel: string;
      levelLabel: string;
    };
    gkPizza: {
      heading: string;
      axes: {
        saves_per_90: string;
        save_pct: string;
        goals_conceded_per_90: string;
        clean_sheet_pct: string;
        avg_pass_accuracy: string;
        passes_completed_per_90: string;
        avg_rating: string;
      };
    };
    detailedStats: {
      heading: string;
      npgPer90: string;
      shotConversionPct: string;
      dribblesWonPer90: string;
      interceptionsPer90: string;
      passAccuracyPct: string;
    };
    ratingTrend: {
      heading: string;
      subheading: string;
      averageLabel: string;
      roundPrefix: string;
      minutesShort: string;
      hoverPrompt: string;
      chartAria: string;
      empty: string;
    };
    heatmap: {
      heading: string;
      subheading: string;
      pitchAria: string;
      attackDirection: string;
      dominantZoneLabel: string;
      avgHeightLabel: string;
      sampleLabel: string;
      sourceLineupBadge: string;
      sourceRoleBadge: string;
      corridorsHeading: string;
      corridorLeft: string;
      corridorCenter: string;
      corridorRight: string;
      thirdsHeading: string;
      thirdAttacking: string;
      thirdMiddle: string;
      thirdDefensive: string;
      cols: [string, string, string, string, string];
      methodologyNote: string;
      empty: string;
    };
    cardExport: {
      button: string;
      exporting: string;
      success: string;
      error: string;
      previewTitle: string;
      downloadAgain: string;
      eyebrow: string;
      keyStatsHeading: string;
      similarHeading: string;
      goalsShort: string;
      assistsShort: string;
      giPer90: string;
      keyPassesPer90: string;
    };
    shortlistAdd: string;
    shortlistSaved: string;
    tacticalRoleLabel: string;
    roles: {
      clinical_finisher: string;
      creative_forward: string;
      pressing_forward: string;
      all_round_forward: string;
      chance_creator: string;
      ball_winner: string;
      goal_threat_mid: string;
      two_way_midfielder: string;
      attacking_fullback: string;
      stopper_duelist: string;
      ball_playing_defender: string;
      shot_stopper_gk: string;
      sweeper_keeper: string;
      command_goalkeeper: string;
    };
    matchLog: {
      heading: string;
      subheading: string;
      colRound: string;
      colOpponent: string;
      colScore: string;
      colRole: string;
      colMinutes: string;
      colGoals: string;
      colAssists: string;
      colKeyPasses: string;
      colShots: string;
      colRating: string;
      starterTag: string;
      subTag: string;
      empty: string;
    };
  };
  studio: {
    modal: {
      title: string;
      openPreviewButton: string;
      closeLabel: string;
      langLabel: string;
      formatLabel: string;
      bgLabel: string;
      bgPaper: string;
      bgTransparent: string;
      downloadHd: string;
      downloading: string;
      exportReady: string;
      exportError: string;
      downloadAgain: string;
      transparentHint: string;
    };
    match: {
      sqxgLabel: string;
      fieldTiltLabel: string;
      mvpLabel: string;
      topPerformersTitle: string;
      formationsTitle: string;
      sqxgUnavailable: string;
      qslAvgShort: string;
    };
    compare: {
      forecastHeading: string;
      projectedPts: string;
      titleProb: string;
      top3Prob: string;
      fdrNext5: string;
      pressingTerritory: string;
      fieldTilt: string;
      ppda: string;
      sqxgTrendTitle: string;
      sqxgPerMatch: string;
      passesFinalThirdShort: string;
      benchmarkHeading: string;
      qslAvgShort: string;
      youthU23Heading: string;
      u23MinutesPct: string;
      u23LocalMinutesPct: string;
      similarityHeading: string;
      styleMatch: string;
      levelMatch: string;
    };
    youthExport: {
      button: string;
      eyebrow: string;
      title: string;
    };
    teamOfSeason: {
      eyebrow: string;
      heading: string;
      subheading: string;
      exportButton: string;
      cardEyebrow: string;
      cardTitle: string;
      formationLabel: string;
      avgRatingLabel: string;
      localQatLabel: string;
      qualifiedNote: string;
      empty: string;
    };
  };
  cups: {
    eyebrow: string;
    title: string;
    subtitle: string;
    isolationNote: string;
    breadcrumbRoot: string;
    openCup: string;
    backToCups: string;
    statusLabels: {
      upcoming: string;
      in_progress: string;
      completed: string;
    };
    formatLabels: {
      league: string;
      knockout: string;
      group_and_knockout: string;
    };
    meta: {
      status: string;
      matchesPlayed: string;
      clubsParticipating: string;
      currentStage: string;
      nextKickoff: string;
      winner: string;
      runnerUp: string;
      format: string;
    };
    bracket: {
      heading: string;
      subheading: string;
      empty: string;
      qualifiedTag: string;
      aetTag: string;
      penTag: string;
      openMatch: string;
      tbd: string;
      penaltiesLabel: string;
      extraTimeLabel: string;
    };
    groups: {
      heading: string;
      colClub: string;
      colPlayed: string;
      colWdl: string;
      colGd: string;
      colPts: string;
      empty: string;
    };
    stats: {
      heading: string;
      subheading: string;
      topScorers: string;
      topAssisters: string;
      topRated: string;
      colPlayer: string;
      colClub: string;
      colMatches: string;
      colMinutes: string;
      colGoals: string;
      colAssists: string;
      colRating: string;
      empty: string;
    };
    match: {
      cupBadge: string;
      extraTimeNote: string;
      penaltiesNote: string;
      qualifiedPrefix: string;
      backToCup: string;
      statsUnavailableNote: string;
    };
    unavailable: {
      title: string;
      body: string;
    };
  };
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  ar: {
    brand: {
      title: "تحليلات دوري نجوم قطر",
      subtitle: "دوري بنك الدوحة",
      seasonBadge: "2026–2027",
    },
    nav: {
      ariaLabel: "التنقل الرئيسي",
      standings: "الترتيب",
      teams: "الأندية",
      matches: "المباريات",
      cups: "الكؤوس",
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
      quickSearch: {
        button: "بحث",
        placeholder: "ابحث عن نادٍ أو لاعب أو جولة (بالعربية أو الإنجليزية)...",
        close: "إغلاق",
        clubsGroup: "الأندية",
        cupsGroup: "الكؤوس",
        playersGroup: "اللاعبون",
        matchesGroup: "المباريات",
        noResults: "لا توجد نتائج مطابقة.",
        emptyPrompt: "اقتراحات سريعة أدناه، أو اكتب للبحث عن نادٍ أو لاعب أو جولة (مثل ج12).",
        loading: "جارٍ تحميل فهرس البحث...",
        hint: "استخدم الأسهم للتنقل و Enter للفتح",
        ptsShort: "نقطة",
        goalsShort: "أ",
        assistsShort: "ص",
      },
    },
    footer: {
      line: "تحليلات دوري نجوم قطر · موسم 2026-2027",
      credit: "هندسة البيانات والتحليل التكتيكي · دراسة تطبيقية لموسم الدوحة 2026-2027",
      authorLabel: "إعداد",
      authorName: "وليد بن زينب",
      contactLabel: "تواصل",
      methodologyCta: "المنهجية والمصادر",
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
      backToDashboard: "العودة إلى الترتيب",
      readMethodology: "المنهجية",
      xgAvailable: "xG متوفر",
      xgUnavailable: "xG غير متاح",
      partialXg: "تغطية جزئية لـ xG",
      xgModelBadge: "نموذج جودة التسديد sqxG",
      xgProviderBadge: "xG رسمي",
      sortedBy: "الترتيب حسب",
      ascending: "تصاعدي",
      descending: "تنازلي",
      rows: "صفوف",
    },
    dashboard: {
      eyebrow: "دوري بنك الدوحة لنجوم قطر · 2026–2027",
      title: "الترتيب الفعلي مقابل النقاط المتوقعة",
      description:
        "مقارنة بين نقاط الأندية الفعلية وما تعكسه جودة الفرص من نقاط متوقعة.",
      headlineFactLabel: "رقم الجولة",
      latestRoundHeading: "آخر جولة",
      latestRoundBanner: "آخر جولة",
      nextRoundBanner: "الجولة القادمة",
      viewAllMatches: "عرض جميع المباريات",
      matchesCountSuffix: "مباريات",
      matchCardLink: "بطاقة المباراة",
      noRoundYet: "بانتظار الجولة 1",
      leaderLabel: "المتصدر",
      kpi: {
        rounds: "الجولات",
        finishedMatches: "مباريات مكتملة",
        xgCoverage: "مباريات ببيانات xG",
        trackedClubs: "الأندية",
      },
      table: {
        heading: "جدول الترتيب",
        subheading: "اضغط على أي عمود لإعادة الفرز.",
        caption: "جدول ترتيب دوري نجوم قطر 2026-2027",
        quickSortLabel: "فرز سريع",
        presetRealRank: "الترتيب",
        presetXpts: "xPTS",
        presetPtsDelta: "النقاط − xPTS",
        presetAttackDelta: "الأهداف − xG",
        colRank: "#",
        colExpectedRank: "xRk",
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
        partialNote: "الفروق تشمل المباريات المزودة ببيانات xG فقط.",
        defenseHint: "القيمة السالبة في الدفاع تعني أهدافاً مستقبلة أقل من المتوقع.",
        xgPendingNotice: "تظهر أعمدة xG تلقائياً فور توفر البيانات.",
      },
      chart: {
        heading: "الأداء مقارنة بالمتوقع",
        subheading: "الفارق بين النتائج الفعلية والأرقام المتوقعة.",
        modeAttack: "الأهداف − xG",
        modePoints: "النقاط − xPTS",
        overperforming: "أعلى من المتوقع",
        underperforming: "أقل من المتوقع",
        noXgData: "لا تتوفر بيانات xG كافية.",
      },
      matches: {
        heading: "المباريات",
        subheading: "النتائج وبيانات xG لكل لقاء.",
        roundFilterLabel: "الجولة",
        scoreLabel: "النتيجة",
        xgLabel: "xG",
        xptsLabel: "xPTS",
        empty: "لا توجد مباريات مسجلة بعد.",
      },
      emptyState: {
        title: "لا توجد جولات منشورة بعد",
        body: "ستظهر النتائج والترتيب فور إضافة بيانات الجولة الأولى.",
        hint: "يمكنك الاطلاع على قواعد الحساب في صفحة المنهجية.",
        action: "عرض المنهجية",
      },
      matrix: {
        heading: "المصفوفة التكتيكية للدوري",
        subheading: "قراءة مقارنة للأداء الهجومي والدفاعي وأسلوب اللعب لكل نادٍ.",
        modeGroupLabel: "وضع المصفوفة التكتيكية",
        modeEfficiency: "الفعالية",
        modeEfficiencyFull: "الفعالية · xG المصنوع مقابل xGA المستقبل / المباراة",
        modeStyle: "أسلوب اللعب",
        modeStyleFull: "أسلوب اللعب · الاستحواذ % مقابل التمريرات في الثلث الأخير / المباراة",
        modePressing: "الضغط والمجال",
        modePressingFull: "الضغط والمجال · السيطرة الميدانية % مقابل مؤشر الضغط PPDA",
        exportPng: "تصدير PNG",
        exporting: "جاري التصدير...",
        exportSuccess: "تم حفظ صورة المصفوفة.",
        exportError: "تعذر تصدير الصورة. حاول مجدداً.",
        leagueAverage: "متوسط الدوري",
        howToRead: "كيفية القراءة",
        readEfficiency: "المحور العمودي معكوس: كلما ارتفع النادي قلّ ما يستقبله من xGA. اليمين يعكس صناعة فرص أعلى.",
        readStyle: "يعرض هذا الوضع نسبة الاستحواذ مقابل عدد التمريرات في الثلث الأخير في كل مباراة.",
        readPressing: "المحور العمودي معكوس: كلما ارتفع النادي قلّت التمريرات المسموح بها للخصم قبل التدخل الدفاعي (ضغط عالٍ)، واليمين يعكس سيطرة أكبر في نصف ملعب الخصم.",
        hoverPrompt: "مرّر المؤشر أو حدّد نادياً لعرض أرقامه ومقارنتها بمتوسط الدوري.",
        vsAvg: "مقابل المتوسط",
        unavailableClubs: "بيانات غير متاحة",
        emptyState: "لا تتوفر بيانات كافية لرسم المصفوفة حالياً.",
        tableToggle: "القيم حسب النادي",
        colClub: "النادي",
        colX: "المحور الأفقي",
        colY: "المحور العمودي",
        openClubAria: "{club}: {xLabel} {xVal}، {yLabel} {yVal}",
        xEfficiency: "xG المصنوع / المباراة",
        yEfficiency: "xGA المستقبل / المباراة (الأفضل في الأعلى)",
        xStyle: "الاستحواذ %",
        yStyle: "تمريرات الثلث الأخير / المباراة",
        xPressing: "السيطرة الميدانية %",
        yPressing: "مؤشر الضغط PPDA (الأقوى في الأعلى)",
        efficiencyQuadrants: {
          qTopRight: "فرق متكاملة",
          qTopLeft: "تنظيم دفاعي صلب",
          qBottomRight: "هجومية ومكشوفة",
          qBottomLeft: "في صعوبة",
        },
        styleQuadrants: {
          qTopRight: "سيطرة وكثافة",
          qTopLeft: "لعب مباشر",
          qBottomRight: "استحواذ حذر",
          qBottomLeft: "كتلة منخفضة",
        },
        pressingQuadrants: {
          qTopRight: "ضغط عالٍ وهيمنة ميدانية",
          qTopLeft: "ضغط مباشر واسترجاع",
          qBottomRight: "سيطرة متأنية في ملعب الخصم",
          qBottomLeft: "تكتل دفاعي منخفض",
        },
      },
      forecast: {
        heading: "توقعات نهاية الموسم وصعوبة الجدول",
        subheading: "محاكاة مونت كارلو (10,000 سيناريو) للمباريات المتبقية اعتماداً على القوة الهجومية والدفاعية.",
        colClub: "النادي",
        colCurrentPts: "الحالي",
        colProjPts: "المتوقع",
        colRange: "النطاق 10-90%",
        colTitle: "اللقب %",
        colTop3: "أفضل 3 %",
        colBottom2: "خطر الهبوط %",
        colFdr: "صعوبة الجدول",
        colUpcoming: "المباريات القادمة",
        homeBadge: "د",
        awayBadge: "خ",
        fdrLegend: "مقياس الصعوبة من 1 (مواتٍ) إلى 5 (شديد الصعوبة) حسب قوة الخصم والملعب.",
      },
      youthObservatory: {
        heading: "مرصد تطوير الشباب تحت 23 سنة واللاعبين المحليين",
        subheading: "تتبع دقائق اللاعبين المولودين عام 2003 أو بعده ومساهماتهم الهجومية عبر أندية الدوري.",
        u23ShareLabel: "حصة دقائق تحت 23 في الدوري",
        u23LocalShareLabel: "حصة دقائق المحليين تحت 23",
        u23PlayersLabel: "لاعبون تحت 23 شاركوا",
        u23LocalPlayersSuffix: "محليون",
        u23GiLabel: "مساهمات تهديفية تحت 23",
        colClub: "النادي",
        colAvgAge: "متوسط العمر",
        colU23Players: "لاعبون U23",
        colU23LocalPlayers: "محليون U23",
        colU23MinutesPct: "% دقائق U23",
        colLocalU23MinutesPct: "% محليين U23",
        colU23Gi: "أ+ص U23",
      },
    },
    matchesPage: {
      eyebrow: "دوري بنك الدوحة لنجوم قطر",
      title: "المباريات",
      subtitle: "نتائج الجولات والأهداف المتوقعة والوصول المباشر إلى بطاقة كل مباراة.",
      roundLabel: "الجولة",
      clubFilterLabel: "النادي",
      allClubs: "جميع الأندية",
      prevRound: "الجولة السابقة",
      nextRound: "الجولة التالية",
      jumpLatestCompleted: "آخر جولة مكتملة",
      jumpNextScheduled: "الجولة القادمة",
      countLabel: "مباريات",
      countLabelOne: "مباراة",
      empty: "لا توجد مباريات مطابقة.",
      resetFilters: "إعادة الضبط",
    },
    clubsPage: {
      eyebrow: "دوري بنك الدوحة لنجوم قطر",
      title: "الأندية",
      subtitle: "ملخص تكتيكي للأندية الاثني عشر في موسم 2026-2027 مع الترتيب والفعالية والشكل.",
      sortLabel: "الترتيب حسب",
      sortRank: "الترتيب",
      sortXpts: "xPTS",
      sortGoalsMinusXg: "الأهداف − xG",
      goalsPairLabel: "له / عليه",
      formLabel: "آخر 5",
      empty: "لا توجد أندية مسجلة بعد.",
    },
    club: {
      breadcrumb: "الأندية",
      switcherLabel: "النادي",
      printBrief: "طباعة ملف تكتيكي A4",
      avgAgeLabel: "متوسط عمر التشكيلة",
      u23ShareLabel: "دقائق تحت 23 سنة",
      u23LocalShareLabel: "دقائق محليين تحت 23",
      rankLabel: "الترتيب",
      xRankLabel: "الترتيب المتوقع",
      pointsLabel: "النقاط",
      xptsLabel: "xPTS",
      goalsForLabel: "مسجلة",
      goalsAgainstLabel: "مستقبلة",
      xgForLabel: "xG",
      xgAgainstLabel: "xGA",
      attackDeltaLabel: "الأهداف − xG",
      defenseDeltaLabel: "المستقبلة − xGA",
      ownGoalsNoteOne: "منها هدف عكسي واحد للخصم",
      ownGoalsNote: "منها {count} أهداف عكسية للخصم",
      intervals: {
        heading: "الأهداف حسب فترات 15 دقيقة",
        subheading: "الأهداف المسجلة والمستقبلة عبر شوطَي المباراة.",
        coverage: "مباريات متاحة",
        goalsFor: "مسجلة",
        goalsAgainst: "مستقبلة",
        net: "الصافي",
        empty: "لا تتوفر دقائق الأهداف لهذا النادي.",
      },
      quota: {
        heading: "حصة الاتحاد القطري 5+2",
        subheading: "توزيع الدقائق والمساهمات التهديفية بين فئات اللاعبين.",
        ruleLabel: "2026-2027",
        lineupsCoverage: "مباريات بتشكيلة",
        peakForeign: "أقصى أجانب أساسيين في مباراة",
        peakForeignCapNote: "الحد الأقصى 5 لاعبين في الملعب في الوقت ذاته",
        foreignEstimateNote: "التصنيف حسب الجنسية الرياضية وقد يشمل المقيمين المسجلين لدى الاتحاد القطري.",
        peakTalented: "أقصى موهوبين أساسيين في مباراة",
        peakTalentedCapNote: "الحد الأقصى لاعبان في الملعب في الوقت ذاته",
        totalUsedInMatch: "إجمالي المستخدمين في مباراة (مع البدلاء)",
        capSuffix: "الحد الأقصى",
        minutesShareTitle: "حصة الدقائق",
        giShareTitle: "حصة الأهداف والتمريرات",
        groupVsLocalTitle: "مجموعة الحصة مقابل المحليين",
        foreign: "أجانب",
        talented: "موهوبون",
        quotaGroup: "حصة 5+2",
        local: "محليون",
        colCategory: "الفئة",
        colUniquePlayers: "لاعبون",
        colAppearances: "مشاركات",
        colMinutes: "دقائق",
        colMinutesPct: "% دقائق",
        colGoals: "أهداف",
        colAssists: "صناعة",
        colGi: "أ+ص",
        colGiPct: "% أ+ص",
        empty: "لا تتوفر بيانات التشكيلات لهذا النادي.",
      },
      benchImpact: {
        heading: "أثر البدلاء",
        subheading: "الأهداف والتمريرات بعد الدخول من الدكة.",
        giLabel: "أ+ص",
        goalsLabel: "أهداف",
        assistsLabel: "صناعة",
        appearancesLabel: "مشاركات البدلاء",
        appsSingular: "مشاركة بديل",
        appsPlural: "مشاركات بديل",
        perAppLabel: "أ+ص / مشاركة",
        empty: "لا تتوفر بيانات للبدلاء.",
      },
      gameState: {
        heading: "إدارة المباراة",
        subheading: "النقاط المحصدة بعد افتتاح التسجيل أو استقبال الهدف الأول.",
        scoredFirst: "بعد التقدم في النتيجة",
        concededFirst: "بعد التأخر في النتيجة",
        matchesLabel: "مباريات",
        pointsLabel: "نقاط",
        ppmLabel: "ن/م",
        empty: "لا تتوفر بيانات لإدارة المباراة.",
      },
      xgTrend: {
        heading: "تطور xG مقابل xGA عبر الجولات",
        subheading: "جودة الفرص المصنوعة والمستقبلة من الجولة الأولى حتى الأخيرة.",
        xgLabel: "xG مصنوع",
        xgaLabel: "xGA مستقبل",
        roundPrefix: "ج",
        hoverPrompt: "مرر المؤشر أو اختر جولة لعرض تفاصيل اللقاء.",
        chartAria: "مخطط تطور xG مقابل xGA حسب الجولة",
        empty: "لا تتوفر بيانات xG كافية لرسم المنحنى.",
      },
      homeAway: {
        heading: "داخل الديار مقابل خارج الديار",
        subheading: "مقارنة النتائج والفرص بين ملعب النادي وخارجه.",
        home: "داخل الديار",
        away: "خارج الديار",
        colVenue: "الملعب",
        colPlayed: "لعب",
        colPpg: "ن/م",
        colGoals: "الأهداف",
        colXg: "xG",
        colXga: "xGA",
        colCleanSheets: "شباك نظيفة",
        empty: "لا تتوفر بيانات مقارنة بين الأرض والخارج.",
      },
      keyMetrics: {
        cleanSheets: "شباك نظيفة",
        bigChancesPerMatch: "فرص كبيرة / مباراة",
        passesFinalThirdPerMatch: "تمريرات الثلث الأخير / مباراة",
        fieldTiltPct: "السيطرة الميدانية %",
        ppdaProxy: "مؤشر الضغط PPDA",
        highTurnoversPerMatch: "استرجاع في الثلث الأخير / م",
        longPassSharePct: "نسبة الكرات الطويلة %",
        avgFirstSubMinute: "متوسط دقيقة أول تبديل",
        disciplineCards: "البطاقات (صفراء / حمراء)",
      },
      forecastTitleLabel: "احتمال اللقب",
      forecastTop3Label: "احتمال المراكز الثلاثة",
      forecastProjPtsLabel: "النقاط المتوقعة ختاماً",
      bestXi: {
        heading: "التشكيلة الأساسية الأكثر استخداماً والرسوم التكتيكية",
        subheading: "الأحد عشر لاعباً الأكثر مشاركة كأساسيين وفق الرسم التكتيكي الرئيسي للنادي.",
        formationsHeading: "الرسوم التكتيكية المعتمدة",
        matchesSuffix: "مباريات",
        ppmSuffix: "نقطة/م",
        startsSuffix: "أساسي",
        pitchAria: "مخطط التشكيلة الأساسية الأكثر مشاركة للنادي",
        empty: "لا تتوفر بيانات كافية لبناء التشكيلة الأساسية.",
      },
      partnerships: {
        heading: "أبرز الثنائيات التهديفية (صناعة إلى تسجيل)",
        subheading: "تمريرات حاسمة موثقة تحولت إلى أهداف خلال الموسم.",
        colAssister: "الممرر الحاسم",
        colScorer: "المسجل",
        colGoals: "الأهداف المشتركة",
        empty: "لم تُسجل ثنائيات تهديفية موثقة بعد.",
      },
      squad: {
        heading: "التشكيلة",
        subheading: "أعلى 10 تقييمات في النادي مع 180 دقيقة لعب على الأقل.",
        empty: "لا تتوفر بيانات للاعبين.",
        colPlayer: "اللاعب",
        colMinutes: "دقائق",
        colRating: "متوسط التقييم",
        colKeyPasses90: "تمريرات مفتاحية / 90",
        colTackles90: "تدخلات / 90",
        colGi: "أ+ص",
      },
      matches: {
        heading: "مباريات النادي",
        subheading: "النتائج التفصيلية ودقائق الأهداف.",
        empty: "لا توجد مباريات لهذا النادي.",
        ownGoalTag: "ذاتي",
        penaltyTag: "جزاء",
      },
      unavailable: {
        title: "النادي غير متاح",
        body: "لا توجد بيانات مسجلة لهذا النادي.",
        emptyHint: "ستظهر الصفحة فور توفر بيانات الموسم.",
      },
    },
    matchStudio: {
      breadcrumb: "المباراة",
      title: "بطاقة المباراة",
      subtitle: "صدّر بطاقة المباراة أو التشكيلة بصيغة PNG.",
      switcherLabel: "المباراة",
      roundShortPrefix: "ج",
      openStudio: "بطاقة المباراة",
      viewRead: "ملخص المباراة",
      viewExport: "تصدير PNG",
      backToMatch: "العودة للمباراة",
      formatLabel: "التنسيق",
      formatSocial: "سوشيال",
      formatBroadcast: "بث تلفزيوني",
      formatLineup: "التشكيلة",
      exportPng: "تحميل PNG",
      exporting: "جارٍ التصدير...",
      exportSuccess: "تم حفظ الصورة.",
      exportError: "تعذّر التصدير. حاول مجدداً.",
      previewCaption: "معاينة الصورة",
      exportedPreviewTitle: "الصورة جاهزة",
      downloadAgain: "تنزيل مجدداً",
      resolutionLabel: "الدقة",
      dataSummaryHeading: "أرقام المباراة",
      dataSummarySubheading: "أبرز مؤشرات الأداء لكلا الفريقين.",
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
        bigChances: "الفرص الكبيرة",
        shotsInsideBox: "تسديدات داخل المنطقة",
        passesFinalThird: "تمريرات الثلث الأخير",
        possession: "الاستحواذ",
        goalTimeline: "الأهداف",
        noGoals: "دون أهداف",
        goalsUnavailable: "تفاصيل الأهداف غير متاحة",
        probabilitiesTitle: "الاحتمالات والنقاط المتوقعة",
        probabilitiesNote: "بواسون",
        probabilitiesUnavailable: "xG غير متاح لهذه المباراة",
        quotaBandTitle: "دقائق حصة الاتحاد القطري 5+2",
        quotaUnavailable: "التشكيلة غير متاحة",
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
        moreGoals: "أهداف أخرى",
        rawDataFooter: "تحليلات دوري نجوم قطر · موسم 2026-2027",
      },
      lineups: {
        heading: "التشكيلات",
        subheading: "التشكيلة الأساسية وتقييمات المباراة.",
        legendLocal: "محلي QAT",
        legendTalented: "موهوب U21",
        legendForeign: "أجنبي",
        legendBestRating: "أعلى تقييم",
        unavailable: "التشكيلات غير متاحة.",
        startersCountNote: "{count} أساسيين مسجلين لنادي {team}.",
        pitchAria: "ملعب تكتيكي {home} ضد {away}",
      },
      unavailable: {
        title: "المباراة غير متاحة",
        body: "لم يتم العثور على هذه المباراة.",
        hint: "اختر مباراة أخرى من القائمة.",
      },
      preMatch: {
        badge: "توقعات ما قبل المباراة",
        projXgLabel: "xG متوقع",
        winHomeLabel: "فوز المضيف",
        drawLabel: "تعادل",
        winAwayLabel: "فوز الضيف",
        compareCta: "فتح المقارنة التكتيكية للفريقين",
        note: "تقدير مبني على توزيع بواسون لقوة الهجوم والدفاع المسجلة منذ بداية الموسم.",
      },
    },
    players: {
      eyebrow: "اللاعبون",
      title: "إحصاءات اللاعبين",
      subtitle: "مقارنة المحترفين والمحليين والموهوبين U21. الحد الافتراضي 180 دقيقة.",
      countLabel: "لاعب",
      countLabelOne: "لاعب",
      exportCsv: "تصدير CSV",
      filters: {
        categoryLabel: "الفئة",
        all: "الكل",
        localQat: "محليون QAT",
        talentedU21: "موهوبون U21",
        foreign: "أجانب",
        positionLabel: "المركز",
        allPositions: "كل المراكز",
        ageBandLabel: "العمر",
        allAges: "كل الأعمار",
        u23Only: "تحت 23 (≤ 23)",
        u21Only: "تحت 21 (≤ 21)",
        club: "النادي",
        allClubs: "جميع الأندية",
        minMinutes: "الدقائق",
        sort: "الترتيب",
        searchLabel: "بحث",
        searchPlaceholder: "ابحث باسم اللاعب...",
        clearSearch: "مسح البحث",
      },
      views: {
        label: "عرض الجدول",
        summary: "ملخص",
        advanced: "متقدم",
      },
      sort: {
        impact90: "التأثير / 90",
        rating: "متوسط التقييم",
        keyPasses90: "تمريرات مفتاحية / 90",
        tackles90: "تدخلات / 90",
        goals: "الأهداف",
        assists: "التمريرات",
        bench: "البدلاء",
        npg90: "أهداف دون جزاء / 90",
        shotConversion: "تحويل التسديدات %",
        dribbles90: "مراوغات / 90",
        interceptions90: "اعتراضات / 90",
        passAccuracy: "دقة التمرير %",
      },
      columns: {
        rank: "#",
        player: "اللاعب",
        age: "العمر",
        played: "لعب",
        minutes: "دقائق",
        appsShort: "م",
        rating: "متوسط التقييم",
        keyPasses90: "تمريرات مفتاحية / 90",
        tackles90: "تدخلات / 90",
        goals: "أهداف",
        assists: "صناعة",
        impact90: "تأثير / 90",
        bench: "البدلاء",
        npg90: "أهداف دون جزاء / 90",
        shotConversion: "تحويل التسديدات %",
        dribbles90: "مراوغات / 90",
        interceptions90: "اعتراضات / 90",
        passAccuracy: "دقة التمرير %",
      },
      badge: {
        qat: "QAT",
        u21: "U21",
      },
      superSubs: {
        heading: "أفضل البدلاء",
        scopeNote: "على مستوى الدوري",
        subtitle: "المساهمات التهديفية بعد الدخول بديلاً.",
        appsSuffixSingular: "مشاركة بديل",
        appsSuffix: "مشاركات بديل",
        goalsShort: "أ",
        assistsShort: "ص",
        empty: "غير متاح",
      },
      loadMore: "عرض 50 لاعباً إضافياً",
      remainingLabel: "متبقي",
      empty: "لا توجد نتائج مطابقة.",
      resetFilters: "إعادة الضبط",
      shortlist: {
        addButton: "+ متابعة",
        savedButton: "في القائمة",
        panelHeading: "قائمة المتابعة والانتدابات",
        countSuffix: "لاعبين",
        quotaSummaryLabel: "توازن الحصص",
        avgAgeLabel: "متوسط العمر",
        compareTwoCta: "مقارنة أول لاعبين",
        copyLinkCta: "نسخ رابط القائمة",
        linkCopied: "تم نسخ الرابط",
        exportCsvCta: "تصدير القائمة CSV",
        clearCta: "مسح القائمة",
        removeAria: "إزالة من القائمة",
      },
    },
    compare: {
      eyebrow: "ما قبل المباراة",
      title: "مقارنة ناديين",
      modeLabel: "نوع المقارنة",
      modeClubs: "الأندية",
      modePlayers: "اللاعبون",
      roundsProcessedPrefix: "بعد",
      roundsProcessedSuffix: "جولات",
      selectA: "النادي أ",
      selectB: "النادي ب",
      selectPlayerA: "اللاعب أ",
      selectPlayerB: "اللاعب ب",
      exportPng: "تحميل المقارنة PNG",
      exportPlayersPng: "تحميل بطاقة مقارنة اللاعبين PNG",
      exporting: "جارٍ التصدير...",
      exportSuccess: "تم حفظ صورة المقارنة.",
      exportError: "تعذّر التصدير. حاول مجدداً.",
      exportedPreviewTitle: "الصورة جاهزة",
      downloadAgain: "تنزيل مجدداً",
      partialRoundNote: "عدد المباريات مختلف",
      unavailable: "يلزم وجود ناديين على الأقل للمقارنة.",
      playersUnavailable: "يلزم وجود لاعبين اثنين على الأقل للمقارنة.",
      summaryHeading: "ملخص المقارنة",
      summarySubheading: "أبرز الفوارق الرقمية بين الفريقين.",
      playerSummaryHeading: "مقارنة إحصاءات اللاعبين",
      playerSummarySubheading: "الأرقام الأساسية والمتقدمة لكل 90 دقيقة.",
      dualRadarHeading: "المقارنة المئوية المزدوجة (0-99)",
      dualRadarSubheading: "مقارنة الرتب المئوية لكل لاعب داخل مركزه في الدوري (180 دقيقة فأكثر).",
      dualRadarUnavailable: "يلزم توفر 180 دقيقة لعب على الأقل في نفس فئة المخطط لعرض المقارنة الدائرية.",
      dualHeatmapHeading: "مقارنة خرائط النشاط التكتيكي (15 منطقة)",
      dualHeatmapSubheading: "توزيع التمركز والتدخلات الميدانية لكل لاعب.",
      playerCardEyebrow: "مقارنة كشافين · دوري بنك الدوحة 2026-2027",
      rows: {
        rankVsXpts: "الترتيب مقابل xPTS",
        rankShort: "المركز",
        expectedRankShort: "المتوقع",
        pointsShort: "نقاط",
        xptsShort: "xPTS",
        deltaShort: "الفارق",
        form: "آخر 5 مباريات",
        cleanSheets: "شباك نظيفة",
        bigChancesPerMatch: "فرص كبيرة / مباراة",
        passesFinalThirdPerMatch: "تمريرات الثلث الأخير / مباراة",
        homeAwayPpg: "داخل الديار مقابل خارج الديار (ن/م)",
        tacticalProfile: "المؤشرات التكتيكية",
        homeShort: "أرضه",
        awayShort: "خارج",
        intervalsTitle: "فترات 15 دقيقة",
        intervalsAttack: "يسجل أ / يستقبل ب",
        intervalsDefense: "يسجل ب / يستقبل أ",
        intervalsEmpty: "دقائق الأهداف غير متاحة",
        qfaQuota: "حصة الاتحاد القطري 5+2",
        quotaMinutesShare: "نسبة دقائق الحصة",
        quotaGiShare: "نسبة أ+ص للحصة",
        quotaForeign: "أجانب",
        quotaTalented: "موهوبون",
        quotaLocal: "محليون",
        benchImpact: "أثر البدلاء",
        benchAppsSingular: "مشاركة بديل",
        benchApps: "مشاركات بديل",
        benchPerApp: "أ+ص / مشاركة",
        giShort: "أ+ص",
        gameState: "إدارة المباراة",
        scoredFirst: "سجّل أولاً",
        concededFirst: "استقبل أولاً",
        matchesShort: "مباراة",
        ppmShort: "ن/م",
        topPlayers: "الأكثر حسماً",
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
      cardFooter: "تحليلات دوري نجوم قطر · موسم 2026-2027",
    },
    methodology: {
      eyebrow: "دليل الأرقام",
      title: "المنهجية",
      description:
        "شرح مختصر لطريقة حساب الأهداف المتوقعة والنقاط المتوقعة وقواعد الحصة.",
      liveMetaTitle: "ملخص الموسم",
      seasonLabel: "الموسم",
      leagueLabel: "البطولة",
      quotaRuleLabel: "الحصة",
      xgMatchesLabel: "مباريات ببيانات xG",
      dataUpdatedLabel: "تحديث البيانات",
      sections: {
        xpts: {
          title: "1. الأهداف المتوقعة والنقاط المتوقعة",
          xgSummaryTitle: "الأهداف المتوقعة xG",
          xgSummaryBody:
            "يقيس xG جودة الفرص في كل مباراة اعتماداً على ركلات الجزاء والفرص الكبيرة ومكان التسديد داخل المنطقة أو خارجها. نستخدم هذا التقدير لغياب أرقام xG الرسمية هذا الموسم.",
          xgWeightsLine:
            "الأوزان: ركلة جزاء 0.76 · فرصة كبيرة 0.36 · تسديدة أخرى داخل المنطقة 0.09 · تسديدة خارج المنطقة 0.03.",
          p1: "تحسب احتمالات الفوز والتعادل والخسارة انطلاقاً من xG كل فريق عبر توزيع بواسون.",
          p2: "تمتد الحسابات تلقائياً لتغطية المباريات ذات الفرص الكثيرة بدقة.",
          formulaNote: "تُحسب النقاط المتوقعة بثلاث نقاط للفوز ونقطة للتعادل:",
          deltaBulletsTitle: "قراءة الفروق",
          bulletAttack: "الأهداف − xG: القيمة الموجبة تعني فاعلية هجومية أعلى من المتوقع.",
          bulletDefense: "المستقبلة − xGA: القيمة السالبة تعني دفاعاً أكثر صلابة من المتوقع.",
          bulletPoints: "النقاط − xPTS: الفارق بين الرصيد الفعلي والمستحق إحصائياً.",
          missingXgTitle: "عند غياب xG",
          missingXgBody:
            "لا تُستبدل القيمة المفقودة بصفر أبداً، بل يُستبعد اللقاء من حساب الفروق وتُعرض خانة غير متاح.",
        },
        intervals: {
          title: "2. فترات الـ 15 دقيقة",
          p1: "تُصنف الأهداف ضمن ست فترات زمنية تشمل الوقت بدل الضائع.",
          bucketHeaders: ["الفترة", "النطاق"],
          buckets: [
            ["0-15", "الدقائق 1 إلى 15"],
            ["16-30", "الدقائق 16 إلى 30"],
            ["31-45+", "الدقائق 31 إلى نهاية الشوط الأول"],
            ["46-60", "الدقائق 46 إلى 60"],
            ["61-75", "الدقائق 61 إلى 75"],
            ["76-90+", "الدقائق 76 إلى نهاية المباراة"],
          ],
          ownGoalNote: "تُحتسب الأهداف العكسية للفريق المستفيد في نفس الفترة الزمنية.",
        },
        quota: {
          title: "3. قاعدة الاتحاد القطري 5+2",
          p1: "يُسمح لكل نادٍ بإشراك 5 لاعبين أجانب ولاعبَين موهوبَين U21 في الملعب في الوقت ذاته.",
          foreignRule: "بحد أقصى 5 لاعبين في الملعب في آن واحد.",
          talentedRule: "بحد أقصى لاعبين اثنين في الملعب في آن واحد.",
          localRule: "بقية اللاعبين المسجلين خارج حصة 5+2.",
          metricsNote:
            "تُحسب المشاركات فقط للاعبين الذين خاضوا دقائق فعلية، وتُعرض غير متاح عند غياب البيانات.",
        },
        validation: {
          title: "4. المعايرة الإحصائية ودقة النموذج (Brier Score)",
          p1: "تُقاس دقة احتمالات الفوز والتعادل والخسارة وتقديرات sqxG على جميع المباريات المكتملة في الموسم لمقارنتها بالنتائج الفعلية.",
          matchesEvaluatedLabel: "المباريات المقيّمة",
          goalsVsXgLabel: "الأهداف الفعلية مقابل sqxG",
          brierLabel: "مؤشر براير (1X2 Brier)",
          skillLabel: "التفوق على المعدل المرجعي",
          logLossLabel: "الخسارة اللوغاريتمية (Log-Loss)",
          binHeaders: ["فئة الاحتمال", "التوقعات", "متوسط التوقع", "التحقق الفعلي"],
          bins: {
            underdog_lt30: "أقل من 30% (احتمال منخفض)",
            balanced_30_55: "30% إلى 55% (متكافئ)",
            favorite_gt55: "أكثر من 55% (مرشح)",
          },
        },
        colophon: {
          title: "5. حول المنصة والتوثيق التقني",
          body: "صُممت هذه المنصة التحليلية المستقلة لخدمة المحللين التكتيكيين والكشافين والإعلام الرياضي في قطر بلغات ثلاث، مع التزام صارم بعدم تعويض أي بيان مفقود بقيم افتراضية.",
          youthNote: "يعتمد مرصد تحت 23 سنة على سنة الميلاد الفعلية الموثقة لكل لاعب (مواليد 2003 فأحدث لموسم 2026-2027).",
          authorHeading: "إعداد المنصة والتواصل",
          authorRole: "وليد بن زينب · هندسة البيانات والتحليل التكتيكي لكرة القدم",
          liveUrlLabel: "الرابط الرسمي للمنصة",
          contactLabel: "البريد الإلكتروني المباشر",
        },
      },
    },
    player: {
      breadcrumbPlayers: "اللاعبون",
      backToPlayers: "العودة إلى قائمة اللاعبين",
      unavailableTitle: "بطاقة اللاعب غير متاحة",
      unavailableBody: "لا توجد بيانات مسجلة لهذا اللاعب في الموسم الحالي.",
      positionLabel: "المركز",
      categoryLabel: "الفئة",
      ageLabel: "العمر",
      yearsSuffix: "سنة",
      minutesLabel: "الدقائق",
      ratingLabel: "متوسط التقييم",
      matchesLabel: "مباريات",
      startsLabel: "أساسي",
      positions: {
        FWD: "مهاجم",
        MID: "وسط",
        DEF: "مدافع",
        GK: "حارس",
      },
      positionPlural: {
        FWD: "المهاجمين",
        MID: "لاعبي الوسط",
        DEF: "المدافعين",
        GK: "الحراس",
      },
      categories: {
        local: "محلي قطري",
        talented: "أمل تحت 21",
        foreign: "أجنبي",
      },
      pizza: {
        headingPrefix: "المستوى مقارنة مع",
        subheading: "لاعبو نفس المركز الذين لعبوا 180 دقيقة على الأقل (العدد: {count}). 99 هو الأعلى في الدوري بهذا المركز.",
        lowMinutesNotice: "أقل من 180 دقيقة لعب: لا تُحسب الرتب المئوية لهذا اللاعب.",
        gkNotice: "مخطط الشرائح غير محسوب لحراس المرمى لأن المؤشرات السبعة مخصصة للاعبي الميدان.",
        metricCol: "المؤشر",
        per90Col: "القيمة",
        percentileCol: "الرتبة",
        axes: {
          goals_per_90: "أهداف / 90",
          shots_per_90: "تسديدات / 90",
          key_passes_per_90: "تمريرات مفتاحية / 90",
          assists_per_90: "صناعة / 90",
          avg_rating: "متوسط التقييم",
          duels_won_per_90: "ثنائيات رابحة / 90",
          tackles_per_90: "افتكاكات / 90",
        },
      },
      similar: {
        heading: "أقرب الملفات في دوري نجوم قطر",
        tabAll: "كل اللاعبين",
        tabLocalU21: "بدلاء المحليين القطريين وأمل تحت 21",
        methodologyNote: "درجة التقارب من 0 إلى 100 بين ملفين في نفس المركز، محسوبة على {count} مؤشرات لكل 90 دقيقة: المؤشرات السبعة في المخطط، إضافة إلى التمريرات المكتملة والمراوغات الناجحة والاعتراضات.",
        empty: "لا توجد ملفات مشابهة محسوبة لهذا اللاعب.",
        similarityLabel: "تشابه",
        levelLabel: "المستوى",
      },
      gkPizza: {
        heading: "المستوى مقارنة مع حراس الدوري",
        axes: {
          saves_per_90: "تصديات / 90",
          save_pct: "نسبة التصدي %",
          goals_conceded_per_90: "أهداف مستقبلة / 90",
          clean_sheet_pct: "شباك نظيفة %",
          avg_pass_accuracy: "دقة التمرير %",
          passes_completed_per_90: "تمريرات / 90",
          avg_rating: "متوسط التقييم",
        },
      },
      detailedStats: {
        heading: "إحصاءات مفصلة",
        npgPer90: "أهداف دون جزاء / 90",
        shotConversionPct: "نسبة تحويل التسديدات %",
        dribblesWonPer90: "مراوغات ناجحة / 90",
        interceptionsPer90: "اعتراضات / 90",
        passAccuracyPct: "دقة التمرير %",
      },
      ratingTrend: {
        heading: "استقرار التقييمات حسب الجولة",
        subheading: "تقييم اللاعب في كل مباراة مقارنة بمتوسطه الموسمي.",
        averageLabel: "المتوسط",
        roundPrefix: "ج",
        minutesShort: "د",
        hoverPrompt: "مرر المؤشر أو اختر جولة لعرض التقييم والدقائق.",
        chartAria: "مخطط استقرار تقييم اللاعب عبر الجولات",
        empty: "لا تتوفر تقييمات كافية لرسم منحنى الجولات.",
      },
      heatmap: {
        heading: "خريطة التمركز والنشاط التكتيكي",
        subheading: "توزيع الحضور الميداني وحجم التدخلات عبر 15 منطقة تكتيكية.",
        pitchAria: "خريطة النشاط التكتيكي عبر 15 منطقة في الملعب",
        attackDirection: "اتجاه الهجوم",
        dominantZoneLabel: "المنطقة الأنشط",
        avgHeightLabel: "متوسط علو التمركز",
        sampleLabel: "العينة المسجلة",
        sourceLineupBadge: "إحداثيات التشكيل الأساسية",
        sourceRoleBadge: "ملف الدور التكتيكي",
        corridorsHeading: "التوزيع العرضي للممرات",
        corridorLeft: "الممر الأيسر",
        corridorCenter: "الممر الأوسط",
        corridorRight: "الممر الأيمن",
        thirdsHeading: "التوزيع الطولي للثلث",
        thirdAttacking: "الثلث الهجومي",
        thirdMiddle: "ثلث الوسط",
        thirdDefensive: "الثلث الدفاعي",
        cols: ["منطقة الجزاء", "بناء اللعب", "وسط الملعب", "الثلث الأخير", "منطقة الخصم"],
        methodologyNote: "تجمع النسب بين موقع اللاعب الفعلي في التشكيل وحجم اللمسات والتمريرات والتدخلات الدفاعية والتسديدات في كل منطقة.",
        empty: "لا تتوفر إحداثيات ميدانية كافية لرسم خريطة النشاط لهذا اللاعب.",
      },
      cardExport: {
        button: "تصدير بطاقة اللاعب PNG",
        exporting: "جارٍ التصدير...",
        success: "تم حفظ بطاقة اللاعب.",
        error: "تعذّر تصدير البطاقة. حاول مجدداً.",
        previewTitle: "البطاقة جاهزة",
        downloadAgain: "تنزيل مجدداً",
        eyebrow: "بطاقة كشاف · دوري بنك الدوحة 2026-2027",
        keyStatsHeading: "أرقام بارزة",
        similarHeading: "أقرب ملفين مشابهين",
        goalsShort: "الأهداف",
        assistsShort: "الصناعة",
        giPer90: "أ+ص / 90",
        keyPassesPer90: "تمريرات مفتاحية / 90",
      },
      shortlistAdd: "+ إضافة لقائمة المتابعة",
      shortlistSaved: "محفوظ في قائمة المتابعة",
      tacticalRoleLabel: "الملف التكتيكي",
      roles: {
        clinical_finisher: "هدّاف حاسم في المنطقة",
        creative_forward: "مهاجم صانع للفرص",
        pressing_forward: "مهاجم ضغط واسترجاع",
        all_round_forward: "مهاجم متكامل",
        chance_creator: "صانع ألعاب متقدم",
        ball_winner: "ارتكاز افتكاك وثنائيات",
        goal_threat_mid: "وسط هجومي هدّاف",
        two_way_midfielder: "لاعب وسط مزدوج الأدوار",
        attacking_fullback: "مدافع مساند للهجوم",
        stopper_duelist: "قلب دفاع قوي الثنائيات",
        ball_playing_defender: "مدافع بناء وتدرج",
        shot_stopper_gk: "حارس تصديات عالية",
        sweeper_keeper: "حارس بناء وتوزيع",
        command_goalkeeper: "حارس متوازن",
      },
      matchLog: {
        heading: "سجل المشاركات مباراة بمباراة",
        subheading: "تفاصيل الدقائق والأهداف والتمريرات المفتاحية والتقييم في كل جولة.",
        colRound: "الجولة",
        colOpponent: "المنافس",
        colScore: "النتيجة",
        colRole: "الدور",
        colMinutes: "دقائق",
        colGoals: "أهداف",
        colAssists: "صناعة",
        colKeyPasses: "تمريرات م.",
        colShots: "تسديدات",
        colRating: "التقييم",
        starterTag: "أساسي",
        subTag: "بديل",
        empty: "لا يوجد سجل مباريات متاح لهذا اللاعب.",
      },
    },
    studio: {
      modal: {
        title: "استوديو تصدير PNG",
        openPreviewButton: "معاينة وتصدير PNG",
        closeLabel: "إغلاق",
        langLabel: "لغة التصدير",
        formatLabel: "التنسيق",
        bgLabel: "الخلفية",
        bgPaper: "خلفية ورقية",
        bgTransparent: "تراكب تلفزيوني (شفاف)",
        downloadHd: "تحميل PNG عالي الدقة",
        downloading: "جارٍ التصدير...",
        exportReady: "الصورة جاهزة",
        exportError: "تعذّر التصدير. حاول مجدداً.",
        downloadAgain: "تنزيل مجدداً",
        transparentHint: "خلفية شفافة مع لوحات مقروءة وجاهزة للبث التلفزيوني.",
      },
      match: {
        sqxgLabel: "sqxG",
        fieldTiltLabel: "الميل الميداني",
        mvpLabel: "أفضل لاعب في المباراة",
        topPerformersTitle: "أفضل 3 لاعبين في المباراة",
        formationsTitle: "الرسوم التكتيكية",
        sqxgUnavailable: "بيانات sqxG غير متاحة لهذه المباراة",
        qslAvgShort: "متوسط الدوري",
      },
      compare: {
        forecastHeading: "توقعات مونت كارلو",
        projectedPts: "النقاط المتوقعة",
        titleProb: "حظوظ اللقب",
        top3Prob: "حظوظ التوب 3",
        fdrNext5: "صعوبة الجدول (FDR)",
        pressingTerritory: "الضغط والسيطرة الميدانية",
        fieldTilt: "الميل الميداني %",
        ppda: "PPDA",
        sqxgTrendTitle: "مسار sqxG عبر الجولات",
        sqxgPerMatch: "sqxG / مباراة",
        passesFinalThirdShort: "تمريرات الثلث الأخير",
        benchmarkHeading: "مقارنة مع متوسط الدوري",
        qslAvgShort: "متوسط الدوري",
        youthU23Heading: "مؤشرات تحت 23 سنة",
        u23MinutesPct: "دقائق U23",
        u23LocalMinutesPct: "محليون QAT U23",
        similarityHeading: "التشابه الإحصائي للمركز",
        styleMatch: "الأسلوب",
        levelMatch: "المستوى",
      },
      youthExport: {
        button: "تصدير PNG",
        eyebrow: "مرصد الشباب تحت 23 والمحليين · 2026-2027",
        title: "مرصد دقائق U23 واللاعبين المحليين QAT",
      },
      teamOfSeason: {
        eyebrow: "التشكيلة المثالية",
        heading: "التشكيلة المثالية لدوري نجوم قطر (XI الموسم)",
        subheading: "أفضل 11 لاعباً (1 حارس، 4 دفاع، 3 وسط، 3 هجوم) حسب متوسط التقييم (180 دقيقة فأكثر).",
        exportButton: "تصدير XI الموسم PNG",
        cardEyebrow: "التشكيلة المثالية · دوري بنك الدوحة لنجوم قطر",
        cardTitle: "تشكيلة الموسم QSL",
        formationLabel: "التشكيلة",
        avgRatingLabel: "متوسط التقييم",
        localQatLabel: "محليون QAT",
        qualifiedNote: "المؤهلون: 180 دقيقة فأكثر · الترتيب حسب متوسط التقييم",
        empty: "لا توجد بيانات كافية لتشكيل أفضل 11 لاعباً.",
      },
    },
    cups: {
      eyebrow: "البطولات القطرية · موسم 2026-2027",
      title: "كؤوس الاتحاد القطري لكرة القدم",
      subtitle: "نتائج وأدوار خروج المغلوب في كأس قطر وكأس الأمير لموسم 2026-2027.",
      isolationNote: "بيانات الكؤوس معزولة تماماً عن ترتيب دوري نجوم قطر وعن توقعات الموسم وإحصاءات الدوري.",
      breadcrumbRoot: "الكؤوس",
      openCup: "عرض البطولة",
      backToCups: "كل الكؤوس",
      statusLabels: {
        upcoming: "قادمة",
        in_progress: "جارية",
        completed: "مكتملة",
      },
      formatLabels: {
        league: "دوري",
        knockout: "خروج المغلوب",
        group_and_knockout: "مجموعات وخروج المغلوب",
      },
      meta: {
        status: "الحالة",
        matchesPlayed: "المباريات المكتملة",
        clubsParticipating: "الأندية المشاركة",
        currentStage: "الدور الحالي",
        nextKickoff: "المباراة القادمة",
        winner: "البطل",
        runnerUp: "الوصيف",
        format: "النظام",
      },
      bracket: {
        heading: "مسار الأدوار الإقصائية",
        subheading: "المباريات مرتبة زمنياً حسب الدور مع إبراز النادي المتأهل.",
        empty: "لا توجد مباريات مسجلة في هذه البطولة حالياً.",
        qualifiedTag: "تأهل",
        aetTag: "و.إ",
        penTag: "ترجيح",
        openMatch: "بطاقة المباراة",
        tbd: "غير محدد",
        penaltiesLabel: "ركلات الترجيح",
        extraTimeLabel: "بعد الوقت الإضافي",
      },
      groups: {
        heading: "ترتيب المجموعات",
        colClub: "النادي",
        colPlayed: "لعب",
        colWdl: "ف-ت-خ",
        colGd: "فارق",
        colPts: "نقاط",
        empty: "لا توجد مجموعات مسجلة حالياً.",
      },
      stats: {
        heading: "أرقام البطولة الفردية",
        subheading: "إحصاءات خاصة بهذه الكأس فقط دون دمج مع الدوري.",
        topScorers: "الهدافون",
        topAssisters: "صناع الأهداف",
        topRated: "أعلى التقييمات",
        colPlayer: "اللاعب",
        colClub: "النادي",
        colMatches: "م",
        colMinutes: "د",
        colGoals: "أهداف",
        colAssists: "تمريرات",
        colRating: "التقييم",
        empty: "غير متاح",
      },
      match: {
        cupBadge: "مباراة كأس",
        extraTimeNote: "انتهت بعد الوقت الإضافي",
        penaltiesNote: "ركلات الترجيح",
        qualifiedPrefix: "المتأهل:",
        backToCup: "العودة إلى البطولة",
        statsUnavailableNote: "بعض الإحصاءات التفصيلية أو التشكيلات غير متاحة من المصدر لهذه المباراة.",
      },
      unavailable: {
        title: "بيانات البطولة غير متاحة",
        body: "لم يتم تسجيل مباريات لهذه البطولة بعد في موسم 2026-2027.",
      },
    },
  },

  en: {
    brand: {
      title: "QSL Analytics",
      subtitle: "Doha Bank Stars League",
      seasonBadge: "2026–2027",
    },
    nav: {
      ariaLabel: "Primary navigation",
      standings: "Standings",
      teams: "Teams",
      matches: "Matches",
      cups: "Cups",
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
      quickSearch: {
        button: "Search",
        placeholder: "Search clubs, players, or rounds (Arabic or English)...",
        close: "Close",
        clubsGroup: "Clubs",
        cupsGroup: "Cups",
        playersGroup: "Players",
        matchesGroup: "Matches",
        noResults: "No matching clubs, players, or fixtures.",
        emptyPrompt: "Quick suggestions below, or type to search clubs, players, or rounds (e.g. R12).",
        loading: "Loading search index…",
        hint: "Use arrow keys to navigate and Enter to open",
        ptsShort: "pts",
        goalsShort: "G",
        assistsShort: "A",
      },
    },
    footer: {
      line: "QSL Analytics · 2026-2027 Season · Doha Bank Stars League",
      credit: "Football Analytics & Systems Engineering · Doha 2026-2027 Technical Case Study",
      authorLabel: "Author",
      authorName: "Walid Benzineb",
      contactLabel: "Contact",
      methodologyCta: "Methodology & architecture",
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
      backToDashboard: "Back to standings",
      readMethodology: "Methodology",
      xgAvailable: "xG available",
      xgUnavailable: "xG unavailable",
      partialXg: "Partial xG coverage",
      xgModelBadge: "Shot-quality model sqxG",
      xgProviderBadge: "Official xG",
      sortedBy: "Sorted by",
      ascending: "ascending",
      descending: "descending",
      rows: "rows",
    },
    dashboard: {
      eyebrow: "Doha Bank Stars League · 2026–2027",
      title: "League Table vs Expected Points",
      description:
        "Actual club points set against expected points built from shot quality.",
      headlineFactLabel: "Round stat",
      latestRoundHeading: "Latest round",
      latestRoundBanner: "Latest round",
      nextRoundBanner: "Upcoming round",
      viewAllMatches: "View all matches",
      matchesCountSuffix: "matches",
      matchCardLink: "Match card",
      noRoundYet: "Awaiting Round 1",
      leaderLabel: "Leader",
      kpi: {
        rounds: "Rounds",
        finishedMatches: "Finished matches",
        xgCoverage: "Matches with xG",
        trackedClubs: "Clubs",
      },
      table: {
        heading: "Standings",
        subheading: "Click any column header to sort.",
        caption: "Qatar Stars League 2026-2027 standings",
        quickSortLabel: "Quick sort",
        presetRealRank: "Rank",
        presetXpts: "xPTS",
        presetPtsDelta: "Pts − xPTS",
        presetAttackDelta: "G − xG",
        colRank: "#",
        colExpectedRank: "xRk",
        colClub: "Club",
        colPlayed: "P",
        colWdl: "W-D-L",
        colGd: "GD",
        colPts: "Pts",
        colXpts: "xPTS",
        colPtsDelta: "Pts − xPTS",
        colXgPair: "xG / xGA",
        colAttackDelta: "G − xG",
        colDefenseDelta: "GA − xGA",
        colForm: "Form",
        sortHint: "Sortable",
        partialNote: "Deltas cover matches with xG only.",
        defenseHint: "Negative GA − xGA means fewer goals conceded than expected.",
        xgPendingNotice: "xG columns appear once match data arrives.",
      },
      chart: {
        heading: "Actual vs expected",
        subheading: "Gap between real results and expected output.",
        modeAttack: "G − xG",
        modePoints: "Pts − xPTS",
        overperforming: "Above expected",
        underperforming: "Below expected",
        noXgData: "Not enough xG data yet.",
      },
      matches: {
        heading: "Matches",
        subheading: "Scores and xG for every fixture.",
        roundFilterLabel: "Round",
        scoreLabel: "Score",
        xgLabel: "xG",
        xptsLabel: "xPTS",
        empty: "No matches recorded yet.",
      },
      emptyState: {
        title: "No rounds published yet",
        body: "Standings and fixtures appear as soon as Round 1 data is available.",
        hint: "See the methodology page for how metrics are calculated.",
        action: "Read methodology",
      },
      matrix: {
        heading: "League tactical matrix",
        subheading: "Attacking, defensive, and playing-style profile for every club.",
        modeGroupLabel: "Tactical matrix mode",
        modeEfficiency: "Efficiency",
        modeEfficiencyFull: "Efficiency · xG created vs xGA conceded / match",
        modeStyle: "Playing style",
        modeStyleFull: "Playing style · Possession % vs final-third passes / match",
        modePressing: "Pressing & territory",
        modePressingFull: "Pressing & territory · Field tilt % vs PPDA pressing index",
        exportPng: "Export PNG",
        exporting: "Exporting...",
        exportSuccess: "Matrix image saved.",
        exportError: "Export failed. Please try again.",
        leagueAverage: "League average",
        howToRead: "How to read",
        readEfficiency: "The vertical axis is inverted: the higher a club sits, the less xGA it concedes. Further right means more chances created.",
        readStyle: "This view compares average possession share with final-third passes per match.",
        readPressing: "The vertical axis is inverted: higher clubs allow fewer opponent build-up passes per defensive action (intense press). Further right means greater opposition-half field tilt.",
        hoverPrompt: "Hover or focus a club crest to inspect its numbers against the league average.",
        vsAvg: "vs avg",
        unavailableClubs: "Data unavailable",
        emptyState: "Not enough tactical data to draw the matrix yet.",
        tableToggle: "Values by club",
        colClub: "Club",
        colX: "Horizontal axis",
        colY: "Vertical axis",
        openClubAria: "{club}: {xLabel} {xVal}, {yLabel} {yVal}",
        xEfficiency: "xG created / match",
        yEfficiency: "xGA conceded / match (best at top)",
        xStyle: "Possession %",
        yStyle: "Final-third passes / match",
        xPressing: "Field tilt %",
        yPressing: "PPDA pressing index (intense at top)",
        efficiencyQuadrants: {
          qTopRight: "Complete teams",
          qTopLeft: "Solid blocks",
          qBottomRight: "Open and attacking",
          qBottomLeft: "Struggling",
        },
        styleQuadrants: {
          qTopRight: "Control and volume",
          qTopLeft: "Direct play",
          qBottomRight: "Cautious possession",
          qBottomLeft: "Low block",
        },
        pressingQuadrants: {
          qTopRight: "High press & territory",
          qTopLeft: "Disruptive pressing",
          qBottomRight: "Patient territory",
          qBottomLeft: "Passive low block",
        },
      },
      forecast: {
        heading: "End-of-season projections & schedule difficulty",
        subheading: "Monte Carlo simulation (10,000 runs) across remaining fixtures from team attacking and defensive strengths.",
        colClub: "Club",
        colCurrentPts: "Pts",
        colProjPts: "Proj. Pts",
        colRange: "P10 to P90",
        colTitle: "Title %",
        colTop3: "Top 3 %",
        colBottom2: "Bottom 2 %",
        colFdr: "FDR (5)",
        colUpcoming: "Next fixtures",
        homeBadge: "H",
        awayBadge: "A",
        fdrLegend: "Fixture difficulty scale from 1 (favorable) to 5 (very tough) weighted by opponent strength and venue.",
      },
      youthObservatory: {
        heading: "U23 Youth & Domestic Minutes Observatory",
        subheading: "Playing time and goal involvements for players born in 2003 or later across all twelve clubs.",
        u23ShareLabel: "League U23 minutes share",
        u23LocalShareLabel: "Local QAT U23 minutes share",
        u23PlayersLabel: "Active U23 players",
        u23LocalPlayersSuffix: "local QAT",
        u23GiLabel: "U23 goal involvements",
        colClub: "Club",
        colAvgAge: "Avg age",
        colU23Players: "U23 players",
        colU23LocalPlayers: "Local U23",
        colU23MinutesPct: "% U23 min",
        colLocalU23MinutesPct: "% Local U23",
        colU23Gi: "U23 G+A",
      },
    },
    matchesPage: {
      eyebrow: "Doha Bank Stars League",
      title: "Matches",
      subtitle: "Results, expected goals, and direct access to every match card.",
      roundLabel: "Round",
      clubFilterLabel: "Club",
      allClubs: "All clubs",
      prevRound: "Previous round",
      nextRound: "Next round",
      jumpLatestCompleted: "Latest results",
      jumpNextScheduled: "Next round",
      countLabel: "matches",
      countLabelOne: "match",
      empty: "No matches found.",
      resetFilters: "Reset",
    },
    clubsPage: {
      eyebrow: "Doha Bank Stars League",
      title: "Teams",
      subtitle: "Tactical overview of all twelve clubs in 2026-2027: standings, expected points, form, and key numbers.",
      sortLabel: "Sort by",
      sortRank: "Standings",
      sortXpts: "xPTS",
      sortGoalsMinusXg: "G − xG",
      goalsPairLabel: "GF / GA",
      formLabel: "Last 5",
      empty: "No clubs recorded yet.",
    },
    club: {
      breadcrumb: "Clubs",
      switcherLabel: "Club",
      printBrief: "Print A4 tactical brief",
      avgAgeLabel: "Weighted squad age",
      u23ShareLabel: "U23 minutes share",
      u23LocalShareLabel: "Local U23 share",
      rankLabel: "Rank",
      xRankLabel: "xRk",
      pointsLabel: "Points",
      xptsLabel: "xPTS",
      goalsForLabel: "Goals for",
      goalsAgainstLabel: "Goals against",
      xgForLabel: "xG",
      xgAgainstLabel: "xGA",
      attackDeltaLabel: "G − xG",
      defenseDeltaLabel: "GA − xGA",
      ownGoalsNoteOne: "Incl. 1 opposition own goal",
      ownGoalsNote: "Incl. {count} opposition own goals",
      intervals: {
        heading: "Goals by 15-minute spell",
        subheading: "Goals scored and conceded across each part of the match.",
        coverage: "Matches covered",
        goalsFor: "For",
        goalsAgainst: "Against",
        net: "Net",
        empty: "No goal timings available for this club.",
      },
      quota: {
        heading: "QFA 5+2 Quota",
        subheading: "Minutes and goal contributions split across registration groups.",
        ruleLabel: "2026-2027",
        lineupsCoverage: "Matches with lineups",
        peakForeign: "Peak foreign starters",
        peakForeignCapNote: "QFA cap: 5 on pitch at once",
        foreignEstimateNote: "Based on sporting nationality: QFA residents may be included.",
        peakTalented: "Peak talented U21 starters",
        peakTalentedCapNote: "QFA cap: 2 on pitch at once",
        totalUsedInMatch: "Total used in a match (incl. subs)",
        capSuffix: "Cap",
        minutesShareTitle: "Share of minutes",
        giShareTitle: "Share of goal involvements",
        groupVsLocalTitle: "Quota group vs locals",
        foreign: "Foreign",
        talented: "Talented",
        quotaGroup: "Quota 5+2",
        local: "Local",
        colCategory: "Group",
        colUniquePlayers: "Players",
        colAppearances: "Apps",
        colMinutes: "Minutes",
        colMinutesPct: "% Min",
        colGoals: "G",
        colAssists: "A",
        colGi: "G+A",
        colGiPct: "% G+A",
        empty: "No lineup data available for this club.",
      },
      benchImpact: {
        heading: "Bench impact",
        subheading: "Goals and assists from players coming off the bench.",
        giLabel: "G+A",
        goalsLabel: "Goals",
        assistsLabel: "Assists",
        appearancesLabel: "Sub apps",
        appsSingular: "app",
        appsPlural: "apps",
        perAppLabel: "G+A / app",
        empty: "No bench data available.",
      },
      gameState: {
        heading: "Game state",
        subheading: "Points earned after scoring first or conceding first.",
        scoredFirst: "After scoring first",
        concededFirst: "After conceding first",
        matchesLabel: "Matches",
        pointsLabel: "Pts",
        ppmLabel: "pts/m",
        empty: "No game-state data available.",
      },
      xgTrend: {
        heading: "xG vs xGA by round",
        subheading: "Match-by-match chances created and conceded across the season.",
        xgLabel: "xG for",
        xgaLabel: "xGA against",
        roundPrefix: "R",
        hoverPrompt: "Hover or select a round to inspect match values.",
        chartAria: "Round-by-round xG vs xGA trend chart",
        empty: "Not enough xG match data to draw the trend.",
      },
      homeAway: {
        heading: "Home vs Away",
        subheading: "Points, goals, expected goals, and clean sheets by venue.",
        home: "Home",
        away: "Away",
        colVenue: "Venue",
        colPlayed: "MP",
        colPpg: "Pts/m",
        colGoals: "Goals",
        colXg: "xG",
        colXga: "xGA",
        colCleanSheets: "CS",
        empty: "No home and away breakdown available.",
      },
      keyMetrics: {
        cleanSheets: "Clean sheets",
        bigChancesPerMatch: "Big chances / match",
        passesFinalThirdPerMatch: "Final-third passes / match",
        fieldTiltPct: "Field tilt %",
        ppdaProxy: "PPDA pressing index",
        highTurnoversPerMatch: "High turnovers / match",
        longPassSharePct: "Long-ball share %",
        avgFirstSubMinute: "Avg. 1st sub minute",
        disciplineCards: "Cards (yellow / red)",
      },
      forecastTitleLabel: "Title probability",
      forecastTop3Label: "Top 3 probability",
      forecastProjPtsLabel: "Projected final points",
      bestXi: {
        heading: "Most-used starting XI and tactical systems",
        subheading: "Season primary eleven ordered by starts and minutes within the club's main formation.",
        formationsHeading: "Formations deployed",
        matchesSuffix: "matches",
        ppmSuffix: "pts/m",
        startsSuffix: "starts",
        pitchAria: "Club season most-used starting eleven pitch diagram",
        empty: "Insufficient lineup data to construct a season starting XI.",
      },
      partnerships: {
        heading: "Goal creation combinations (assist to scorer)",
        subheading: "Verified assist-to-goal partnerships recorded across completed league matches.",
        colAssister: "Assister",
        colScorer: "Scorer",
        colGoals: "Joint goals",
        empty: "No assisted goal combinations recorded yet.",
      },
      squad: {
        heading: "Squad",
        subheading: "Top 10 club ratings with at least 180 minutes played.",
        empty: "No player data available.",
        colPlayer: "Player",
        colMinutes: "Min",
        colRating: "Avg. rating",
        colKeyPasses90: "Key passes / 90",
        colTackles90: "Tackles / 90",
        colGi: "G+A",
      },
      matches: {
        heading: "Match log",
        subheading: "Scores, xG, and goal timings.",
        empty: "No matches found for this club.",
        ownGoalTag: "OG",
        penaltyTag: "Pen",
      },
      unavailable: {
        title: "Club unavailable",
        body: "No data found for this club.",
        emptyHint: "Club pages update when season rounds are loaded.",
      },
    },
    matchStudio: {
      breadcrumb: "Match",
      title: "Match card",
      subtitle: "Export match stats or starting lineups as PNG.",
      switcherLabel: "Match",
      roundShortPrefix: "R",
      openStudio: "Match card",
      viewRead: "Match view",
      viewExport: "Export PNG",
      backToMatch: "Back to match",
      formatLabel: "Format",
      formatSocial: "Social",
      formatBroadcast: "Broadcast TV",
      formatLineup: "Lineup",
      exportPng: "Download PNG",
      exporting: "Exporting...",
      exportSuccess: "PNG saved.",
      exportError: "Export failed. Please try again.",
      previewCaption: "Export preview",
      exportedPreviewTitle: "Export ready",
      downloadAgain: "Download again",
      resolutionLabel: "Size",
      dataSummaryHeading: "Key numbers",
      dataSummarySubheading: "Match stats for both sides.",
      viewClubProfile: "Club profile",
      card: {
        eyebrow: "DOHA BANK STARS LEAGUE · 2026-2027",
        broadcastBadge: "MATCH VIEW",
        xg: "xG",
        xpts: "xPTS",
        winProb: "Win",
        drawProb: "Draw",
        shots: "Shots",
        shotsOnTarget: "On target",
        bigChances: "Big chances",
        shotsInsideBox: "Shots inside box",
        passesFinalThird: "Final-third passes",
        possession: "Possession",
        goalTimeline: "Goals",
        noGoals: "No goals",
        goalsUnavailable: "Goal timings unavailable",
        probabilitiesTitle: "Match odds and xPTS",
        probabilitiesNote: "Poisson",
        probabilitiesUnavailable: "xG unavailable for this match",
        quotaBandTitle: "QFA 5+2 minutes",
        quotaUnavailable: "Lineup data unavailable",
        quotaForeign: "Foreign",
        quotaTalented: "Talented",
        quotaLocal: "Local",
        kickoff: "Kickoff",
        stadium: "Venue",
        halfTime: "HT",
        fullTime: "FT",
        homeTag: "HOME",
        awayTag: "AWAY",
        ownGoalTag: "OG",
        penaltyTag: "PEN",
        moreGoals: "more goals",
        rawDataFooter: "QSL Analytics · 2026-2027 Season",
      },
      lineups: {
        heading: "Lineups",
        subheading: "Starting XIs and match ratings.",
        legendLocal: "Local QAT",
        legendTalented: "Talented U21",
        legendForeign: "Foreign",
        legendBestRating: "Top rating",
        unavailable: "Lineups unavailable.",
        startersCountNote: "{count} starters listed for {team}.",
        pitchAria: "Tactical pitch {home} vs {away}",
      },
      unavailable: {
        title: "Match unavailable",
        body: "No fixture found for this match.",
        hint: "Choose another match from the menu.",
      },
      preMatch: {
        badge: "Pre-match projection",
        projXgLabel: "Proj. xG",
        winHomeLabel: "Home win",
        drawLabel: "Draw",
        winAwayLabel: "Away win",
        compareCta: "Open head-to-head tactical comparison",
        note: "Poisson pre-match estimate derived from seasonal attacking and defensive xG strengths.",
      },
    },
    players: {
      eyebrow: "Players",
      title: "Player radar",
      subtitle: "Compare local QAT, U21, and foreign players. Default filter: 180 minutes.",
      countLabel: "players",
      countLabelOne: "player",
      exportCsv: "Export CSV",
      filters: {
        categoryLabel: "Group",
        all: "All",
        localQat: "Local QAT",
        talentedU21: "Talented U21",
        foreign: "Foreign",
        positionLabel: "Position",
        allPositions: "All positions",
        ageBandLabel: "Age",
        allAges: "All ages",
        u23Only: "U23 (≤ 23)",
        u21Only: "U21 (≤ 21)",
        club: "Club",
        allClubs: "All",
        minMinutes: "Minutes",
        sort: "Sort",
        searchLabel: "Search",
        searchPlaceholder: "Search player name...",
        clearSearch: "Clear search",
      },
      views: {
        label: "Table view",
        summary: "Overview",
        advanced: "Advanced",
      },
      sort: {
        impact90: "Impact / 90",
        rating: "Avg. rating",
        keyPasses90: "Key passes / 90",
        tackles90: "Tackles / 90",
        goals: "Goals",
        assists: "Assists",
        bench: "Bench",
        npg90: "Non-penalty goals / 90",
        shotConversion: "Shot conversion %",
        dribbles90: "Dribbles / 90",
        interceptions90: "Interceptions / 90",
        passAccuracy: "Pass accuracy %",
      },
      columns: {
        rank: "#",
        player: "Player",
        age: "Age",
        played: "P",
        minutes: "Min",
        appsShort: "apps",
        rating: "Avg. rating",
        keyPasses90: "Key passes / 90",
        tackles90: "Tackles / 90",
        goals: "G",
        assists: "A",
        impact90: "Impact / 90",
        bench: "Bench",
        npg90: "NP Goals / 90",
        shotConversion: "Shot conv. %",
        dribbles90: "Dribbles / 90",
        interceptions90: "Interceptions / 90",
        passAccuracy: "Pass acc. %",
      },
      badge: {
        qat: "QAT",
        u21: "U21",
      },
      superSubs: {
        heading: "Top Super-Subs",
        scopeNote: "League ranking",
        subtitle: "Goals and assists after coming off the bench.",
        appsSuffixSingular: "app",
        appsSuffix: "apps",
        goalsShort: "G",
        assistsShort: "A",
        empty: "N/A",
      },
      loadMore: "Show 50 more",
      remainingLabel: "left",
      empty: "No players match these filters.",
      resetFilters: "Reset",
      shortlist: {
        addButton: "+ Shortlist",
        savedButton: "Shortlisted",
        panelHeading: "Recruitment shortlist",
        countSuffix: "targets",
        quotaSummaryLabel: "QFA mix",
        avgAgeLabel: "Mean age",
        compareTwoCta: "Compare first 2",
        copyLinkCta: "Copy share link",
        linkCopied: "Link copied",
        exportCsvCta: "Export shortlist CSV",
        clearCta: "Clear",
        removeAria: "Remove from shortlist",
      },
    },
    compare: {
      eyebrow: "Pre-match",
      title: "Club comparison",
      modeLabel: "Comparison mode",
      modeClubs: "Clubs",
      modePlayers: "Players",
      roundsProcessedPrefix: "After",
      roundsProcessedSuffix: "rounds",
      selectA: "Club A",
      selectB: "Club B",
      selectPlayerA: "Player A",
      selectPlayerB: "Player B",
      exportPng: "Download comparison PNG",
      exportPlayersPng: "Download player duel PNG",
      exporting: "Exporting...",
      exportSuccess: "Comparison image saved.",
      exportError: "Export failed. Please try again.",
      exportedPreviewTitle: "Export ready",
      downloadAgain: "Download again",
      partialRoundNote: "Matches played",
      unavailable: "At least two clubs are required to compare.",
      playersUnavailable: "At least two players are required to compare.",
      summaryHeading: "Comparison summary",
      summarySubheading: "Key numbers side by side.",
      playerSummaryHeading: "Player statistical comparison",
      playerSummarySubheading: "Core and advanced per-90 numbers side by side.",
      dualRadarHeading: "Overlaid positional percentiles (0-99)",
      dualRadarSubheading: "Positional percentile ranks within each player's league cohort (180+ minutes).",
      dualRadarUnavailable: "At least 180 minutes in compatible radar roles are required to overlay percentiles.",
      dualHeatmapHeading: "Side-by-side tactical zone maps (15 zones)",
      dualHeatmapSubheading: "Spatial occupancy and action share across the pitch for both players.",
      playerCardEyebrow: "SCOUTING HEAD-TO-HEAD · DOHA BANK STARS LEAGUE · 2026-2027",
      rows: {
        rankVsXpts: "Rank vs xPTS",
        rankShort: "Rk",
        expectedRankShort: "xRk",
        pointsShort: "Pts",
        xptsShort: "xPTS",
        deltaShort: "Pts−xPTS",
        form: "Last 5 matches",
        cleanSheets: "Clean sheets",
        bigChancesPerMatch: "Big chances / match",
        passesFinalThirdPerMatch: "Final-third passes / match",
        homeAwayPpg: "Home vs Away (Pts/m)",
        tacticalProfile: "Tactical metrics",
        homeShort: "Home",
        awayShort: "Away",
        intervalsTitle: "15-min spells",
        intervalsAttack: "A scores / B concedes",
        intervalsDefense: "B scores / A concedes",
        intervalsEmpty: "Goal timings unavailable",
        qfaQuota: "QFA 5+2 quota",
        quotaMinutesShare: "Quota minutes share",
        quotaGiShare: "Quota G+A share",
        quotaForeign: "Foreign",
        quotaTalented: "Talented",
        quotaLocal: "Local",
        benchImpact: "Bench impact",
        benchAppsSingular: "app",
        benchApps: "apps",
        benchPerApp: "G+A / app",
        giShort: "G+A",
        gameState: "Game state",
        scoredFirst: "Scored first",
        concededFirst: "Conceded first",
        matchesShort: "MP",
        ppmShort: "pts/m",
        topPlayers: "Top contributors",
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
      cardFooter: "QSL Analytics · 2026-2027 Season",
    },
    methodology: {
      eyebrow: "Guide",
      title: "Methodology",
      description:
        "How expected goals, expected points, and QFA quota numbers work.",
      liveMetaTitle: "Season snapshot",
      seasonLabel: "Season",
      leagueLabel: "League",
      quotaRuleLabel: "Quota",
      xgMatchesLabel: "Matches with xG",
      dataUpdatedLabel: "Data updated",
      sections: {
        xpts: {
          title: "1. Expected goals and expected points",
          xgSummaryTitle: "Expected goals xG",
          xgSummaryBody:
            "xG measures shot quality from penalties, big chances, and whether each effort comes inside or outside the box. Official league xG is absent this season, so this shot model serves as our reference.",
          xgWeightsLine:
            "Weights: penalty 0.76 · big chance 0.36 · other shot inside box 0.09 · shot outside box 0.03.",
          p1: "Using both teams' xG, a Poisson distribution estimates win, draw, and loss probabilities.",
          p2: "The score grid scales with each match's xG so probabilities add up to 100%.",
          formulaNote: "Expected points award 3 for a win and 1 for a draw:",
          deltaBulletsTitle: "Key gaps",
          bulletAttack: "G − xG: Positive means a team scores more than its chances suggest.",
          bulletDefense: "GA − xGA: Negative means a team concedes less than expected.",
          bulletPoints: "Pts − xPTS: Difference between real points and expected points.",
          missingXgTitle: "Missing xG",
          missingXgBody:
            "Missing xG is never treated as zero. Those fixtures display N/A and stay out of xPTS totals.",
        },
        intervals: {
          title: "2. 15-minute spells",
          p1: "Goals are grouped into six time bands including stoppage time.",
          bucketHeaders: ["Spell", "Range"],
          buckets: [
            ["0-15", "Minutes 1 to 15"],
            ["16-30", "Minutes 16 to 30"],
            ["31-45+", "Minutes 31 to halftime"],
            ["46-60", "Minutes 46 to 60"],
            ["61-75", "Minutes 61 to 75"],
            ["76-90+", "Minutes 76 to full time"],
          ],
          ownGoalNote: "Own goals count for the benefiting side in the spell they occur.",
        },
        quota: {
          title: "3. QFA 5+2 quota rule",
          p1: "Each club can field 5 foreign players and 2 talented U21 players at the same time.",
          foreignRule: "Up to 5 players on the pitch simultaneously.",
          talentedRule: "Up to 2 players on the pitch simultaneously.",
          localRule: "Domestic players outside the 5+2 quota.",
          metricsNote:
            "Only appearances with minutes played count. Shares show N/A when totals are zero.",
        },
        validation: {
          title: "4. Empirical calibration and Brier Score validation",
          p1: "Match outcome probabilities and sqxG totals are audited against all completed fixtures this season to verify real-world calibration.",
          matchesEvaluatedLabel: "Evaluated matches",
          goalsVsXgLabel: "Actual goals vs total sqxG",
          brierLabel: "Multiclass Brier Score",
          skillLabel: "Brier Skill vs base rates",
          logLossLabel: "Multiclass Log-Loss",
          binHeaders: ["Probability tier", "Outcomes", "Mean predicted", "Actual hit rate"],
          bins: {
            underdog_lt30: "Under 30% (low probability)",
            balanced_30_55: "30% to 55% (balanced)",
            favorite_gt55: "Over 55% (favorite)",
          },
        },
        colophon: {
          title: "5. Platform scope and technical reference",
          body: "This independent tactical and scouting hub is built for analysts, scouts, and sports media in Doha across Arabic, English, and French, with strict handling of missing observations as N/A.",
          youthNote: "The U23 observatory tracks verified birth years (born in 2003 or later for the 2026-2027 campaign) to measure youth pathway minutes and local Qatari progression.",
          authorHeading: "Author and direct contact",
          authorRole: "Walid Benzineb · Football Data & Tactical Systems Engineering",
          liveUrlLabel: "Live platform",
          contactLabel: "Direct email",
        },
      },
    },
    player: {
      breadcrumbPlayers: "Players",
      backToPlayers: "Back to players",
      unavailableTitle: "Player profile unavailable",
      unavailableBody: "No recorded data is available for this player in the current season.",
      positionLabel: "Position",
      categoryLabel: "Group",
      ageLabel: "Age",
      yearsSuffix: "yrs",
      minutesLabel: "Minutes",
      ratingLabel: "Average rating",
      matchesLabel: "matches",
      startsLabel: "starts",
      positions: {
        FWD: "FWD",
        MID: "MID",
        DEF: "DEF",
        GK: "GK",
      },
      positionPlural: {
        FWD: "forwards",
        MID: "midfielders",
        DEF: "defenders",
        GK: "goalkeepers",
      },
      categories: {
        local: "Local QAT",
        talented: "U21 Prospect",
        foreign: "Foreign",
      },
      pizza: {
        headingPrefix: "Level vs QSL",
        subheading: "Same-position players with at least 180 minutes (N = {count}). 99 is best in the league at this position.",
        lowMinutesNotice: "Fewer than 180 minutes played: percentiles are not calculated for this player.",
        gkNotice: "The pizza chart is not calculated for goalkeepers because these seven metrics describe outfield roles.",
        metricCol: "Metric",
        per90Col: "Value",
        percentileCol: "Percentile",
        axes: {
          goals_per_90: "Goals / 90",
          shots_per_90: "Shots / 90",
          key_passes_per_90: "Key passes / 90",
          assists_per_90: "Assists / 90",
          avg_rating: "Avg rating",
          duels_won_per_90: "Duels won / 90",
          tackles_per_90: "Tackles / 90",
        },
      },
      similar: {
        heading: "Closest profiles in QSL",
        tabAll: "All players",
        tabLocalU21: "Local QAT & U21 Prospects replacements",
        methodologyNote: "Proximity score from 0 to 100 between two same-position profiles, based on {count} per-90 metrics: the 7 shown on the radar, plus completed passes, successful dribbles, and interceptions.",
        empty: "No comparable profiles calculated for this player.",
        similarityLabel: "Similarity",
        levelLabel: "Output level",
      },
      gkPizza: {
        heading: "Level vs QSL goalkeepers",
        axes: {
          saves_per_90: "Saves / 90",
          save_pct: "Save %",
          goals_conceded_per_90: "Conceded / 90",
          clean_sheet_pct: "Clean sheets %",
          avg_pass_accuracy: "Pass accuracy %",
          passes_completed_per_90: "Passes / 90",
          avg_rating: "Avg rating",
        },
      },
      detailedStats: {
        heading: "Detailed stats",
        npgPer90: "Non-penalty goals / 90",
        shotConversionPct: "Shot conversion %",
        dribblesWonPer90: "Dribbles won / 90",
        interceptionsPer90: "Interceptions / 90",
        passAccuracyPct: "Pass accuracy %",
      },
      ratingTrend: {
        heading: "Match ratings by round",
        subheading: "Round-by-round match ratings set against the season average.",
        averageLabel: "Average",
        roundPrefix: "R",
        minutesShort: "min",
        hoverPrompt: "Hover or select a round to inspect rating and minutes.",
        chartAria: "Player match ratings trend chart",
        empty: "No match ratings available to plot.",
      },
      heatmap: {
        heading: "Tactical zone and activity map",
        subheading: "Spatial occupancy and measured action share across the 15 tactical pitch zones.",
        pitchAria: "15-zone tactical occupancy and activity pitch map",
        attackDirection: "Attacking direction",
        dominantZoneLabel: "Primary zone",
        avgHeightLabel: "Average pitch height",
        sampleLabel: "Tracked sample",
        sourceLineupBadge: "Match lineup coordinates",
        sourceRoleBadge: "Squad tactical role",
        corridorsHeading: "Lateral corridor balance",
        corridorLeft: "Left corridor",
        corridorCenter: "Central corridor",
        corridorRight: "Right corridor",
        thirdsHeading: "Longitudinal third split",
        thirdAttacking: "Final third",
        thirdMiddle: "Middle third",
        thirdDefensive: "Defensive third",
        cols: ["Own box", "Build-up", "Midfield", "Final third", "Att. box"],
        methodologyNote: "Zone shares combine starting pitch coordinates with recorded touches, passes into the final third, defensive actions, and box attempts.",
        empty: "Spatial zone data is unavailable for this player (N/A).",
      },
      cardExport: {
        button: "Export Player Card PNG",
        exporting: "Exporting...",
        success: "Player card saved.",
        error: "Export failed. Please try again.",
        previewTitle: "Card ready",
        downloadAgain: "Download again",
        eyebrow: "SCOUTING CARD · DOHA BANK STARS LEAGUE · 2026-2027",
        keyStatsHeading: "Key numbers",
        similarHeading: "Top 2 similar profiles",
        goalsShort: "Goals",
        assistsShort: "Assists",
        giPer90: "G+A / 90",
        keyPassesPer90: "Key passes / 90",
      },
      shortlistAdd: "+ Add to shortlist",
      shortlistSaved: "Saved in shortlist",
      tacticalRoleLabel: "Tactical profile",
      roles: {
        clinical_finisher: "Box finisher",
        creative_forward: "Chance-creating forward",
        pressing_forward: "Pressing forward",
        all_round_forward: "Complete forward",
        chance_creator: "Advanced playmaker",
        ball_winner: "Ball-winning midfielder",
        goal_threat_mid: "Goal-scoring midfielder",
        two_way_midfielder: "Box-to-box midfielder",
        attacking_fullback: "Attacking defender",
        stopper_duelist: "Duel-winning defender",
        ball_playing_defender: "Ball-playing defender",
        shot_stopper_gk: "Shot-stopping keeper",
        sweeper_keeper: "Distributor keeper",
        command_goalkeeper: "Balanced goalkeeper",
      },
      matchLog: {
        heading: "Match-by-match scouting log",
        subheading: "Round-by-round appearances, minutes, attacking actions, and match ratings.",
        colRound: "Rnd",
        colOpponent: "Opponent",
        colScore: "Result",
        colRole: "Role",
        colMinutes: "Min",
        colGoals: "G",
        colAssists: "A",
        colKeyPasses: "KP",
        colShots: "Sh",
        colRating: "Rating",
        starterTag: "XI",
        subTag: "Sub",
        empty: "No match appearances available for this player.",
      },
    },
    studio: {
      modal: {
        title: "PNG Export Studio",
        openPreviewButton: "Preview & Export PNG",
        closeLabel: "Close",
        langLabel: "Export language",
        formatLabel: "Format",
        bgLabel: "Background",
        bgPaper: "Paper Background",
        bgTransparent: "TV Overlay (Transparent)",
        downloadHd: "Download HD PNG",
        downloading: "Exporting...",
        exportReady: "Export ready",
        exportError: "Export failed. Please try again.",
        downloadAgain: "Download again",
        transparentHint: "Transparent background with semi-opaque panels ready for broadcast feeds.",
      },
      match: {
        sqxgLabel: "sqxG",
        fieldTiltLabel: "Field Tilt",
        mvpLabel: "Match MVP",
        topPerformersTitle: "Top 3 match players",
        formationsTitle: "Tactical formations",
        sqxgUnavailable: "sqxG unavailable for this match",
        qslAvgShort: "QSL Avg",
      },
      compare: {
        forecastHeading: "Monte Carlo Forecast",
        projectedPts: "Projected Pts",
        titleProb: "Title Prob.",
        top3Prob: "Top 3 Prob.",
        fdrNext5: "Schedule (FDR)",
        pressingTerritory: "Pressing & Territory",
        fieldTilt: "Field Tilt %",
        ppda: "PPDA",
        sqxgTrendTitle: "sqxG Trend by Round",
        sqxgPerMatch: "sqxG / match",
        passesFinalThirdShort: "Final-third passes",
        benchmarkHeading: "QSL Benchmarks",
        qslAvgShort: "QSL Avg",
        youthU23Heading: "U23 Youth Indicators",
        u23MinutesPct: "U23 min %",
        u23LocalMinutesPct: "Local QAT U23 %",
        similarityHeading: "Positional Similarity",
        styleMatch: "Style",
        levelMatch: "Level",
      },
      youthExport: {
        button: "Export PNG",
        eyebrow: "U23 & LOCAL QAT OBSERVATORY · 2026-2027",
        title: "U23 & Qatari Local Minutes Observatory",
      },
      teamOfSeason: {
        eyebrow: "Best XI",
        heading: "QSL Team of the Season (Best XI)",
        subheading: "Top 11 qualified players (1 GK, 4 DEF, 3 MID, 3 FWD, 180+ minutes) ranked by average rating.",
        exportButton: "Export Best XI PNG",
        cardEyebrow: "TEAM OF THE SEASON · DOHA BANK STARS LEAGUE",
        cardTitle: "QSL Season Best XI",
        formationLabel: "Formation",
        avgRatingLabel: "XI Avg. Rating",
        localQatLabel: "Local QAT",
        qualifiedNote: "Qualified players: 180+ min · Ranked by average rating",
        empty: "Not enough qualified players to build a full Best XI.",
      },
    },
    cups: {
      eyebrow: "Qatari Competitions · 2026-2027 Season",
      title: "QFA Cup Competitions",
      subtitle: "Knockout brackets and match records for the Qatar Cup and Amir Cup in 2026-2027.",
      isolationNote: "Cup data is strictly isolated from Qatar Stars League standings, season projections, and league player rankings.",
      breadcrumbRoot: "Cups",
      openCup: "Open competition",
      backToCups: "All cups",
      statusLabels: {
        upcoming: "Upcoming",
        in_progress: "In progress",
        completed: "Completed",
      },
      formatLabels: {
        league: "League",
        knockout: "Knockout",
        group_and_knockout: "Groups & Knockout",
      },
      meta: {
        status: "Status",
        matchesPlayed: "Matches finished",
        clubsParticipating: "Clubs",
        currentStage: "Current stage",
        nextKickoff: "Next kickoff",
        winner: "Winner",
        runnerUp: "Runner-up",
        format: "Format",
      },
      bracket: {
        heading: "Knockout Bracket",
        subheading: "Fixtures ordered by stage with advancing clubs highlighted.",
        empty: "No fixtures recorded for this competition yet.",
        qualifiedTag: "Q",
        aetTag: "AET",
        penTag: "PEN",
        openMatch: "Match card",
        tbd: "TBD",
        penaltiesLabel: "Penalties",
        extraTimeLabel: "After extra time",
      },
      groups: {
        heading: "Group Tables",
        colClub: "Club",
        colPlayed: "P",
        colWdl: "W-D-L",
        colGd: "GD",
        colPts: "Pts",
        empty: "No group standings recorded yet.",
      },
      stats: {
        heading: "Cup Individual Leaders",
        subheading: "Statistics counted strictly within this cup competition.",
        topScorers: "Top Scorers",
        topAssisters: "Top Assisters",
        topRated: "Top Rated",
        colPlayer: "Player",
        colClub: "Club",
        colMatches: "M",
        colMinutes: "Min",
        colGoals: "G",
        colAssists: "A",
        colRating: "Rating",
        empty: "N/A",
      },
      match: {
        cupBadge: "Cup Match",
        extraTimeNote: "Decided after extra time",
        penaltiesNote: "Penalty shootout",
        qualifiedPrefix: "Qualified:",
        backToCup: "Back to cup",
        statsUnavailableNote: "Some detailed match stats or lineups were not published by the data feed for this fixture.",
      },
      unavailable: {
        title: "Cup data unavailable",
        body: "No matches have been recorded for this competition in the 2026-2027 season yet.",
      },
    },
  },

  fr: {
    brand: {
      title: "QSL Analytics",
      subtitle: "Doha Bank Stars League",
      seasonBadge: "2026–2027",
    },
    nav: {
      ariaLabel: "Navigation principale",
      standings: "Classement",
      teams: "Équipes",
      matches: "Matchs",
      cups: "Coupes",
      players: "Joueurs",
      compare: "Comparateur",
      dashboard: "Classement",
      clubProfile: "Clubs",
      matchStudio: "Fiche match",
      methodology: "Méthodologie",
      menu: "Menu",
      closeMenu: "Fermer le menu",
      languageLabel: "Choisir la langue",
      selectClub: "Choisir un club",
      quickSearch: {
        button: "Recherche",
        placeholder: "Rechercher un club, un joueur ou une journée (arabe ou latin)...",
        close: "Fermer",
        clubsGroup: "Clubs",
        cupsGroup: "Coupes",
        playersGroup: "Joueurs",
        matchesGroup: "Matchs",
        noResults: "Aucun club, joueur ou match correspondant.",
        emptyPrompt: "Suggestions rapides ci-dessous, ou tapez un club, un joueur ou une journée (ex. J12).",
        loading: "Chargement de l'index de recherche…",
        hint: "Flèches pour naviguer, Entrée pour ouvrir",
        ptsShort: "pts",
        goalsShort: "B",
        assistsShort: "P",
      },
    },
    footer: {
      line: "QSL Analytics · Saison 2026-2027 · Doha Bank Stars League",
      credit: "Ingénierie Football Data & Systèmes · Étude de cas Doha 2026-2027",
      authorLabel: "Auteur",
      authorName: "Walid Benzineb",
      contactLabel: "Contact",
      methodologyCta: "Méthodologie & architecture",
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
      backToDashboard: "Retour au classement",
      readMethodology: "Méthodologie",
      xgAvailable: "xG disponible",
      xgUnavailable: "xG indisponible",
      partialXg: "Couverture xG partielle",
      xgModelBadge: "Modèle qualité de tir sqxG",
      xgProviderBadge: "xG officiel",
      sortedBy: "Trié par",
      ascending: "croissant",
      descending: "décroissant",
      rows: "lignes",
    },
    dashboard: {
      eyebrow: "Doha Bank Stars League · 2026–2027",
      title: "Classement réel et points attendus",
      description:
        "Points réels de chaque club comparés aux points attendus selon la qualité des tirs.",
      headlineFactLabel: "Chiffre de la journée",
      latestRoundHeading: "Dernière journée",
      latestRoundBanner: "Dernière journée",
      nextRoundBanner: "Prochaine journée",
      viewAllMatches: "Voir tous les matchs",
      matchesCountSuffix: "matchs",
      matchCardLink: "Fiche match",
      noRoundYet: "En attente de la J1",
      leaderLabel: "Leader",
      kpi: {
        rounds: "Journées",
        finishedMatches: "Matchs terminés",
        xgCoverage: "Matchs avec xG",
        trackedClubs: "Clubs",
      },
      table: {
        heading: "Classement",
        subheading: "Cliquez sur une colonne pour trier.",
        caption: "Classement de la Qatar Stars League 2026-2027",
        quickSortLabel: "Tri rapide",
        presetRealRank: "Rang",
        presetXpts: "xPTS",
        presetPtsDelta: "Pts − xPTS",
        presetAttackDelta: "Buts − xG",
        colRank: "#",
        colExpectedRank: "xRg",
        colClub: "Club",
        colPlayed: "MJ",
        colWdl: "V-N-D",
        colGd: "Diff",
        colPts: "Pts",
        colXpts: "xPTS",
        colPtsDelta: "Pts − xPTS",
        colXgPair: "xG / xGA",
        colAttackDelta: "Buts − xG",
        colDefenseDelta: "BC − xGA",
        colForm: "Forme",
        sortHint: "Triable",
        partialNote: "Les écarts portent uniquement sur les matchs avec xG.",
        defenseHint: "Un BC − xGA négatif signale moins de buts encaissés que prévu.",
        xgPendingNotice: "Les colonnes xG s'affichent dès que les données sont disponibles.",
      },
      chart: {
        heading: "Réel vs attendu",
        subheading: "Écart entre les résultats et les attentes.",
        modeAttack: "Buts − xG",
        modePoints: "Pts − xPTS",
        overperforming: "Au-dessus des attentes",
        underperforming: "Sous les attentes",
        noXgData: "Pas assez de données xG pour le moment.",
      },
      matches: {
        heading: "Matchs",
        subheading: "Scores et xG de chaque rencontre.",
        roundFilterLabel: "Journée",
        scoreLabel: "Score",
        xgLabel: "xG",
        xptsLabel: "xPTS",
        empty: "Aucun match enregistré pour le moment.",
      },
      emptyState: {
        title: "Aucune journée publiée",
        body: "Le classement et les matchs apparaîtront dès la première journée.",
        hint: "Consultez la méthodologie pour le détail des calculs.",
        action: "Voir la méthodologie",
      },
      matrix: {
        heading: "Matrice tactique de la ligue",
        subheading: "Profil offensif, défensif et style de jeu des douze clubs.",
        modeGroupLabel: "Mode de la matrice tactique",
        modeEfficiency: "Efficacité",
        modeEfficiencyFull: "Efficacité · xG créés vs xGA concédés / match",
        modeStyle: "Style de jeu",
        modeStyleFull: "Style de jeu · Possession % vs passes dernier tiers / match",
        modePressing: "Pressing & territoire",
        modePressingFull: "Pressing & territoire · Field tilt % vs indice de pressing PPDA",
        exportPng: "Exporter PNG",
        exporting: "Export...",
        exportSuccess: "Image de la matrice enregistrée.",
        exportError: "Échec de l'export. Réessayez.",
        leagueAverage: "Moyenne ligue",
        howToRead: "Comment lire",
        readEfficiency: "L'axe vertical est inversé : plus un club est haut, moins il concède d'xGA. Plus il est à droite, plus il crée d'occasions.",
        readStyle: "Ce mode compare la possession moyenne aux passes dans le dernier tiers par match.",
        readPressing: "L'axe vertical est inversé : plus un club est haut, moins il laisse de passes de relance à l'adversaire par action défensive (pressing haut). Plus il est à droite, plus il domine le camp adverse.",
        hoverPrompt: "Survolez ou sélectionnez un écusson pour afficher ses valeurs et son écart à la moyenne.",
        vsAvg: "vs moy.",
        unavailableClubs: "Données indisponibles",
        emptyState: "Pas encore assez de données pour tracer la matrice.",
        tableToggle: "Valeurs par club",
        colClub: "Club",
        colX: "Axe horizontal",
        colY: "Axe vertical",
        openClubAria: "{club} : {xLabel} {xVal}, {yLabel} {yVal}",
        xEfficiency: "xG créés / match",
        yEfficiency: "xGA concédés / match (meilleurs en haut)",
        xStyle: "Possession %",
        yStyle: "Passes dernier tiers / match",
        xPressing: "Field tilt %",
        yPressing: "Indice PPDA (pressing haut en haut)",
        efficiencyQuadrants: {
          qTopRight: "Équipes complètes",
          qTopLeft: "Blocs solides",
          qBottomRight: "Offensives et exposées",
          qBottomLeft: "En difficulté",
        },
        styleQuadrants: {
          qTopRight: "Maîtrise et volume",
          qTopLeft: "Jeu direct",
          qBottomRight: "Possession prudente",
          qBottomLeft: "Bloc bas",
        },
        pressingQuadrants: {
          qTopRight: "Pressing haut & maîtrise",
          qTopLeft: "Pressing de rupture",
          qBottomRight: "Domination patiente",
          qBottomLeft: "Bloc bas passif",
        },
      },
      forecast: {
        heading: "Projections de fin de saison & difficulté du calendrier",
        subheading: "Simulation Monte Carlo (10 000 tirages) sur le calendrier restant selon les forces offensives et défensives.",
        colClub: "Club",
        colCurrentPts: "Pts",
        colProjPts: "Pts proj.",
        colRange: "Intervalle P10-P90",
        colTitle: "Titre %",
        colTop3: "Top 3 %",
        colBottom2: "Zone rouge %",
        colFdr: "Calendrier (5)",
        colUpcoming: "Prochains matchs",
        homeBadge: "D",
        awayBadge: "E",
        fdrLegend: "Indice de difficulté de 1 (favorable) à 5 (très relevé) selon l'adversaire et le lieu.",
      },
      youthObservatory: {
        heading: "Observatoire des minutes U23 et joueurs locaux",
        subheading: "Temps de jeu et actions décisives des joueurs nés en 2003 ou après dans les douze clubs.",
        u23ShareLabel: "Part des minutes U23 ligue",
        u23LocalShareLabel: "Part minutes Locaux QAT U23",
        u23PlayersLabel: "Joueurs U23 utilisés",
        u23LocalPlayersSuffix: "locaux QAT",
        u23GiLabel: "Actions décisives U23",
        colClub: "Club",
        colAvgAge: "Âge moy.",
        colU23Players: "Joueurs U23",
        colU23LocalPlayers: "Locaux U23",
        colU23MinutesPct: "% Min U23",
        colLocalU23MinutesPct: "% Locaux U23",
        colU23Gi: "B+P U23",
      },
    },
    matchesPage: {
      eyebrow: "Doha Bank Stars League",
      title: "Matchs",
      subtitle: "Résultats, xG et accès direct à chaque fiche match.",
      roundLabel: "Journée",
      clubFilterLabel: "Club",
      allClubs: "Tous les clubs",
      prevRound: "Journée précédente",
      nextRound: "Journée suivante",
      jumpLatestCompleted: "Derniers résultats",
      jumpNextScheduled: "Prochaine journée",
      countLabel: "matchs",
      countLabelOne: "match",
      empty: "Aucun match trouvé.",
      resetFilters: "Réinitialiser",
    },
    clubsPage: {
      eyebrow: "Doha Bank Stars League",
      title: "Équipes",
      subtitle: "Vue tactique des douze clubs de la saison 2026-2027 : classement, points attendus, forme et repères clés.",
      sortLabel: "Trier par",
      sortRank: "Classement",
      sortXpts: "xPTS",
      sortGoalsMinusXg: "Buts − xG",
      goalsPairLabel: "BP / BC",
      formLabel: "5 derniers",
      empty: "Aucun club enregistré pour le moment.",
    },
    club: {
      breadcrumb: "Clubs",
      switcherLabel: "Club",
      printBrief: "Imprimer dossier tactique A4",
      avgAgeLabel: "Âge moyen pondéré",
      u23ShareLabel: "Part minutes U23",
      u23LocalShareLabel: "Part locaux U23",
      rankLabel: "Rang",
      xRankLabel: "xRg",
      pointsLabel: "Points",
      xptsLabel: "xPTS",
      goalsForLabel: "Buts pour",
      goalsAgainstLabel: "Buts contre",
      xgForLabel: "xG",
      xgAgainstLabel: "xGA",
      attackDeltaLabel: "Buts − xG",
      defenseDeltaLabel: "BC − xGA",
      ownGoalsNoteOne: "Dont 1 CSC adverse",
      ownGoalsNote: "Dont {count} CSC adverses",
      intervals: {
        heading: "Buts par tranches de 15 minutes",
        subheading: "Buts marqués et encaissés au fil du match.",
        coverage: "Matchs couverts",
        goalsFor: "Marqués",
        goalsAgainst: "Encaissés",
        net: "Net",
        empty: "Aucun horaire de but disponible pour ce club.",
      },
      quota: {
        heading: "Quota QFA 5+2",
        subheading: "Part des minutes et des actions décisives par catégorie.",
        ruleLabel: "2026-2027",
        lineupsCoverage: "Matchs avec compo",
        peakForeign: "Pic de titulaires étrangers",
        peakForeignCapNote: "Plafond QFA : 5 simultanément sur le terrain",
        foreignEstimateNote: "Classement établi selon la nationalité sportive : les résidents QFA peuvent y figurer.",
        peakTalented: "Pic de titulaires espoirs U21",
        peakTalentedCapNote: "Plafond QFA : 2 simultanément sur le terrain",
        totalUsedInMatch: "Total utilisés sur un match (entrants inclus)",
        capSuffix: "Plafond",
        minutesShareTitle: "Part des minutes",
        giShareTitle: "Part des actions décisives",
        groupVsLocalTitle: "Quota 5+2 face aux locaux",
        foreign: "Étrangers",
        talented: "Espoirs U21",
        quotaGroup: "Quota 5+2",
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
        empty: "Aucune composition disponible pour ce club.",
      },
      benchImpact: {
        heading: "Impact du banc",
        subheading: "Buts et passes décisives des joueurs entrés en jeu.",
        giLabel: "B+P",
        goalsLabel: "Buts",
        assistsLabel: "Passes D.",
        appearancesLabel: "Entrées en jeu",
        appsSingular: "entrée",
        appsPlural: "entrées",
        perAppLabel: "B+P / entrée",
        empty: "Aucune donnée disponible pour le banc.",
      },
      gameState: {
        heading: "Gestion de match",
        subheading: "Points pris après avoir marqué ou encaissé le premier but.",
        scoredFirst: "Après avoir ouvert le score",
        concededFirst: "Après avoir concédé le 1er but",
        matchesLabel: "Matchs",
        pointsLabel: "Pts",
        ppmLabel: "pts/m",
        empty: "Aucune donnée disponible.",
      },
      xgTrend: {
        heading: "Évolution xG vs xGA par journée",
        subheading: "Occasions créées et concédées au fil de la saison.",
        xgLabel: "xG créés",
        xgaLabel: "xGA concédés",
        roundPrefix: "J",
        hoverPrompt: "Survolez ou sélectionnez une journée pour voir le détail du match.",
        chartAria: "Courbe d'évolution xG contre xGA par journée",
        empty: "Pas assez de matchs avec xG pour tracer la courbe.",
      },
      homeAway: {
        heading: "Domicile vs Extérieur",
        subheading: "Bilan comptable, buts, xG et clean sheets selon le lieu.",
        home: "Domicile",
        away: "Extérieur",
        colVenue: "Lieu",
        colPlayed: "MJ",
        colPpg: "Pts/m",
        colGoals: "Buts",
        colXg: "xG",
        colXga: "xGA",
        colCleanSheets: "Clean Sheets",
        empty: "Aucune répartition domicile / extérieur disponible.",
      },
      keyMetrics: {
        cleanSheets: "Clean Sheets",
        bigChancesPerMatch: "Grosses occasions / match",
        passesFinalThirdPerMatch: "Passes dernier tiers / match",
        fieldTiltPct: "Field tilt %",
        ppdaProxy: "Indice PPDA",
        highTurnoversPerMatch: "Récupérations hautes / m",
        longPassSharePct: "Part de jeu long %",
        avgFirstSubMinute: "Minute moy. 1er changement",
        disciplineCards: "Cartons (jaunes / rouges)",
      },
      forecastTitleLabel: "Probabilité titre",
      forecastTop3Label: "Probabilité Top 3",
      forecastProjPtsLabel: "Points finaux projetés",
      bestXi: {
        heading: "Onze type de la saison et systèmes tactiques",
        subheading: "Les onze titulaires les plus utilisés selon le schéma principal du club.",
        formationsHeading: "Schémas utilisés",
        matchesSuffix: "matchs",
        ppmSuffix: "pts/m",
        startsSuffix: "titul.",
        pitchAria: "Schéma du onze type de la saison du club",
        empty: "Données de composition insuffisantes pour établir le onze type.",
      },
      partnerships: {
        heading: "Connexions décisives (passeur vers buteur)",
        subheading: "Duos passe décisive vers but enregistrés sur les matchs joués.",
        colAssister: "Passeur",
        colScorer: "Buteur",
        colGoals: "Buts communs",
        empty: "Aucune connexion passeur-buteur enregistrée.",
      },
      squad: {
        heading: "Effectif",
        subheading: "Les 10 meilleures notes du club avec au moins 180 minutes jouées.",
        empty: "Aucune donnée de joueur disponible.",
        colPlayer: "Joueur",
        colMinutes: "Min",
        colRating: "Note moy.",
        colKeyPasses90: "Passes clés / 90",
        colTackles90: "Tacles / 90",
        colGi: "B+P",
      },
      matches: {
        heading: "Matchs du club",
        subheading: "Scores, xG et minutes des buts.",
        empty: "Aucun match enregistré pour ce club.",
        ownGoalTag: "CSC",
        penaltyTag: "Pen",
      },
      unavailable: {
        title: "Club indisponible",
        body: "Aucune donnée trouvée pour ce club.",
        emptyHint: "Cette fiche se remplira dès l'ajout des journées.",
      },
    },
    matchStudio: {
      breadcrumb: "Match",
      title: "Fiche match",
      subtitle: "Exportez les stats ou la composition au format PNG.",
      switcherLabel: "Match",
      roundShortPrefix: "J",
      openStudio: "Fiche match",
      viewRead: "Vue match",
      viewExport: "Exporter PNG",
      backToMatch: "Retour au match",
      formatLabel: "Format",
      formatSocial: "Social",
      formatBroadcast: "Diffusion TV",
      formatLineup: "Compo",
      exportPng: "Télécharger PNG",
      exporting: "Export...",
      exportSuccess: "PNG enregistré.",
      exportError: "Échec de l'export. Réessayez.",
      previewCaption: "Aperçu",
      exportedPreviewTitle: "Export prêt",
      downloadAgain: "Télécharger à nouveau",
      resolutionLabel: "Taille",
      dataSummaryHeading: "Chiffres clés",
      dataSummarySubheading: "Indicateurs principaux des deux équipes.",
      viewClubProfile: "Fiche club",
      card: {
        eyebrow: "DOHA BANK STARS LEAGUE · 2026-2027",
        broadcastBadge: "VUE MATCH",
        xg: "xG",
        xpts: "xPTS",
        winProb: "Victoire",
        drawProb: "Nul",
        shots: "Tirs",
        shotsOnTarget: "Tirs cadrés",
        bigChances: "Grosses occasions",
        shotsInsideBox: "Tirs dans la surface",
        passesFinalThird: "Passes dernier tiers",
        possession: "Possession",
        goalTimeline: "Buts",
        noGoals: "Aucun but",
        goalsUnavailable: "Détail des buts indisponible",
        probabilitiesTitle: "Probabilités et xPTS",
        probabilitiesNote: "Poisson",
        probabilitiesUnavailable: "xG indisponible pour ce match",
        quotaBandTitle: "Minutes quota QFA 5+2",
        quotaUnavailable: "Compositions indisponibles",
        quotaForeign: "Étrangers",
        quotaTalented: "Espoirs U21",
        quotaLocal: "Locaux",
        kickoff: "Coup d'envoi",
        stadium: "Stade",
        halfTime: "MT",
        fullTime: "FIN",
        homeTag: "DOM",
        awayTag: "EXT",
        ownGoalTag: "CSC",
        penaltyTag: "SP",
        moreGoals: "autres buts",
        rawDataFooter: "QSL Analytics · Saison 2026-2027",
      },
      lineups: {
        heading: "Compositions",
        subheading: "Onze de départ et notes du match.",
        legendLocal: "Local QAT",
        legendTalented: "Espoirs U21",
        legendForeign: "Étranger",
        legendBestRating: "Meilleure note",
        unavailable: "Compositions indisponibles.",
        startersCountNote: "{count} titulaires renseignés pour {team}.",
        pitchAria: "Terrain tactique {home} contre {away}",
      },
      unavailable: {
        title: "Match indisponible",
        body: "Ce match n'existe pas.",
        hint: "Choisissez une autre rencontre dans le menu.",
      },
      preMatch: {
        badge: "Projection avant-match",
        projXgLabel: "xG projeté",
        winHomeLabel: "Victoire dom.",
        drawLabel: "Match nul",
        winAwayLabel: "Victoire ext.",
        compareCta: "Ouvrir le comparateur tactique avant-match",
        note: "Estimation de Poisson établie selon les forces offensives et défensives observées cette saison.",
      },
    },
    players: {
      eyebrow: "Joueurs",
      title: "Radar joueurs",
      subtitle: "Comparez locaux QAT, U21 et étrangers. Seuil par défaut : 180 minutes.",
      countLabel: "joueurs",
      countLabelOne: "joueur",
      exportCsv: "Exporter CSV",
      filters: {
        categoryLabel: "Catégorie",
        all: "Tous",
        localQat: "Locaux QAT",
        talentedU21: "Espoirs U21",
        foreign: "Étrangers",
        positionLabel: "Poste",
        allPositions: "Tous postes",
        ageBandLabel: "Âge",
        allAges: "Tous âges",
        u23Only: "U23 (≤ 23)",
        u21Only: "U21 (≤ 21)",
        club: "Club",
        allClubs: "Tous",
        minMinutes: "Minutes",
        sort: "Trier",
        searchLabel: "Recherche",
        searchPlaceholder: "Nom du joueur...",
        clearSearch: "Effacer la recherche",
      },
      views: {
        label: "Vue du tableau",
        summary: "Synthèse",
        advanced: "Avancé",
      },
      sort: {
        impact90: "Impact / 90",
        rating: "Note moy.",
        keyPasses90: "Passes clés / 90",
        tackles90: "Tacles / 90",
        goals: "Buts",
        assists: "Passes",
        bench: "Banc",
        npg90: "Buts hors pen. / 90",
        shotConversion: "Conversion tirs %",
        dribbles90: "Dribbles / 90",
        interceptions90: "Interceptions / 90",
        passAccuracy: "Précision passes %",
      },
      columns: {
        rank: "#",
        player: "Joueur",
        age: "Âge",
        played: "MJ",
        minutes: "Min",
        appsShort: "m.",
        rating: "Note moy.",
        keyPasses90: "Passes clés / 90",
        tackles90: "Tacles / 90",
        goals: "Buts",
        assists: "Passes D.",
        impact90: "Impact / 90",
        bench: "Banc",
        npg90: "Buts hors pen. / 90",
        shotConversion: "Conversion tirs %",
        dribbles90: "Dribbles / 90",
        interceptions90: "Interceptions / 90",
        passAccuracy: "Précision passes %",
      },
      badge: {
        qat: "QAT",
        u21: "U21",
      },
      superSubs: {
        heading: "Meilleurs remplaçants",
        scopeNote: "Classement global de la ligue",
        subtitle: "Buts et passes décisives après entrée en jeu.",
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
      shortlist: {
        addButton: "+ Suivre",
        savedButton: "Suivi",
        panelHeading: "Shortlist recrutement",
        countSuffix: "cibles",
        quotaSummaryLabel: "Répartition QFA",
        avgAgeLabel: "Âge moyen",
        compareTwoCta: "Comparer les 2 premiers",
        copyLinkCta: "Copier le lien",
        linkCopied: "Lien copié",
        exportCsvCta: "Exporter shortlist CSV",
        clearCta: "Vider",
        removeAria: "Retirer de la shortlist",
      },
    },
    compare: {
      eyebrow: "Avant-match",
      title: "Comparateur",
      modeLabel: "Type de comparaison",
      modeClubs: "Clubs",
      modePlayers: "Joueurs",
      roundsProcessedPrefix: "Après",
      roundsProcessedSuffix: "journées",
      selectA: "Club A",
      selectB: "Club B",
      selectPlayerA: "Joueur A",
      selectPlayerB: "Joueur B",
      exportPng: "Télécharger la comparaison PNG",
      exportPlayersPng: "Télécharger le duel joueurs PNG",
      exporting: "Export...",
      exportSuccess: "Comparaison enregistrée.",
      exportError: "Échec de l'export. Réessayez.",
      exportedPreviewTitle: "Export prêt",
      downloadAgain: "Télécharger à nouveau",
      partialRoundNote: "Matchs joués",
      unavailable: "Deux clubs minimum sont requis pour comparer.",
      playersUnavailable: "Deux joueurs minimum sont requis pour comparer.",
      summaryHeading: "Synthèse",
      summarySubheading: "Les chiffres clés face à face.",
      playerSummaryHeading: "Comparaison statistique des joueurs",
      playerSummarySubheading: "Indicateurs clés et avancés par 90 minutes face à face.",
      dualRadarHeading: "Comparaison des centiles par poste (0-99)",
      dualRadarSubheading: "Rangs centiles de chaque joueur au sein de son poste en QSL (180+ minutes).",
      dualRadarUnavailable: "Au moins 180 minutes dans une catégorie de radar compatible sont requises.",
      dualHeatmapHeading: "Cartes d'activité tactique face à face (15 zones)",
      dualHeatmapSubheading: "Occupation spatiale et répartition des actions des deux joueurs.",
      playerCardEyebrow: "DUEL SCOUTING · DOHA BANK STARS LEAGUE · 2026-2027",
      rows: {
        rankVsXpts: "Classement vs xPTS",
        rankShort: "Rg",
        expectedRankShort: "xRg",
        pointsShort: "Pts",
        xptsShort: "xPTS",
        deltaShort: "Pts−xPTS",
        form: "5 derniers matchs",
        cleanSheets: "Clean Sheets",
        bigChancesPerMatch: "Grosses occasions / match",
        passesFinalThirdPerMatch: "Passes dernier tiers / match",
        homeAwayPpg: "Domicile vs Extérieur (Pts/m)",
        tacticalProfile: "Repères tactiques",
        homeShort: "Dom.",
        awayShort: "Ext.",
        intervalsTitle: "Tranches de 15 min",
        intervalsAttack: "A marque / B encaisse",
        intervalsDefense: "B marque / A encaisse",
        intervalsEmpty: "Horaires de buts indisponibles",
        qfaQuota: "Quota QFA 5+2",
        quotaMinutesShare: "Part min. quota",
        quotaGiShare: "Part B+P quota",
        quotaForeign: "Étrangers",
        quotaTalented: "Espoirs U21",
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
        topPlayers: "Joueurs décisifs",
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
      cardFooter: "QSL Analytics · Saison 2026-2027",
    },
    methodology: {
      eyebrow: "Repères",
      title: "Méthodologie",
      description:
        "Comment sont calculés les xG, les points attendus et le quota QFA.",
      liveMetaTitle: "État de la saison",
      seasonLabel: "Saison",
      leagueLabel: "Championnat",
      quotaRuleLabel: "Quota",
      xgMatchesLabel: "Matchs avec xG",
      dataUpdatedLabel: "Données au",
      sections: {
        xpts: {
          title: "1. xG et points attendus",
          xgSummaryTitle: "Modèle xG",
          xgSummaryBody:
            "Le xG estime la qualité des tirs à partir des penalties, des grosses occasions et de la zone de tir. Aucun xG officiel n'étant fourni cette saison, ce modèle sert de référence.",
          xgWeightsLine:
            "Pondérations : penalty 0.76 · grosse occasion 0.36 · autre tir dans la surface 0.09 · tir hors surface 0.03.",
          p1: "À partir du xG des deux équipes, la loi de Poisson calcule les probabilités de victoire, de nul et de défaite.",
          p2: "La grille de scores s'adapte à chaque match pour couvrir tous les scénarios probables.",
          formulaNote: "Conversion en points attendus : 3 pour une victoire, 1 pour un nul.",
          deltaBulletsTitle: "Lecture des écarts",
          bulletAttack: "Buts − xG : positif signifie une finition au-dessus des attentes.",
          bulletDefense: "BC − xGA : négatif signifie moins de buts encaissés que prévu.",
          bulletPoints: "Pts − xPTS : écart entre les points réels et attendus.",
          missingXgTitle: "Si le xG manque",
          missingXgBody:
            "Un xG absent n'est jamais remplacé par zéro. Le match affiche N/A et reste exclu des cumuls.",
        },
        intervals: {
          title: "2. Tranches de 15 minutes",
          p1: "Les buts sont répartis en six périodes qui incluent le temps additionnel.",
          bucketHeaders: ["Tranche", "Période"],
          buckets: [
            ["0-15", "Minutes 1 à 15"],
            ["16-30", "Minutes 16 à 30"],
            ["31-45+", "Minutes 31 à la pause"],
            ["46-60", "Minutes 46 à 60"],
            ["61-75", "Minutes 61 à 75"],
            ["76-90+", "Minutes 76 à la fin du match"],
          ],
          ownGoalNote: "Les buts contre son camp comptent pour l'équipe qui en profite.",
        },
        quota: {
          title: "3. Règle QFA 5+2",
          p1: "Chaque club peut aligner 5 étrangers et 2 Espoirs U21 en même temps sur le terrain.",
          foreignRule: "Maximum 5 joueurs en même temps sur le terrain.",
          talentedRule: "Maximum 2 joueurs en même temps sur le terrain.",
          localRule: "Joueurs nationaux hors quota 5+2.",
          metricsNote:
            "Seuls les joueurs ayant joué au moins une minute comptent. Les parts affichent N/A si le total est nul.",
        },
        validation: {
          title: "4. Calibration empirique et validation Brier Score",
          p1: "Les probabilités 1N2 et les cumuls sqxG sont confrontés à l'ensemble des matchs terminés de la saison pour mesurer leur calibration réelle.",
          matchesEvaluatedLabel: "Matchs évalués",
          goalsVsXgLabel: "Buts réels vs cumul sqxG",
          brierLabel: "Brier Score multiclasse",
          skillLabel: "Gain Brier vs taux de base",
          logLossLabel: "Log-Loss multiclasse",
          binHeaders: ["Tranche de probabilité", "Issues", "Moy. prédite", "Taux observé"],
          bins: {
            underdog_lt30: "Moins de 30 % (outsider)",
            balanced_30_55: "30 % à 55 % (équilibré)",
            favorite_gt55: "Plus de 55 % (favori)",
          },
        },
        colophon: {
          title: "5. Périmètre de la plateforme et référence technique",
          body: "Cette plateforme indépendante d'analyse tactique et de recrutement est conçue pour les analystes, recruteurs et médias sportifs à Doha en arabe, anglais et français, avec affichage strict de N/A dès qu'une mesure manque.",
          youthNote: "L'observatoire U23 s'appuie sur l'année de naissance vérifiée de chaque joueur (nés en 2003 ou après sur la saison 2026-2027) afin de suivre l'intégration des jeunes talents.",
          authorHeading: "Auteur et contact direct",
          authorRole: "Walid Benzineb · Ingénierie Football Data & Systèmes Tactiques",
          liveUrlLabel: "Plateforme en ligne",
          contactLabel: "Contact direct",
        },
      },
    },
    player: {
      breadcrumbPlayers: "Joueurs",
      backToPlayers: "Retour aux joueurs",
      unavailableTitle: "Fiche joueur indisponible",
      unavailableBody: "Aucune donnée enregistrée pour ce joueur sur la saison en cours.",
      positionLabel: "Poste",
      categoryLabel: "Catégorie",
      ageLabel: "Âge",
      yearsSuffix: "ans",
      minutesLabel: "Minutes",
      ratingLabel: "Note moyenne",
      matchesLabel: "matchs",
      startsLabel: "titul.",
      positions: {
        FWD: "ATT",
        MID: "MIL",
        DEF: "DEF",
        GK: "GAR",
      },
      positionPlural: {
        FWD: "attaquants",
        MID: "milieux",
        DEF: "défenseurs",
        GK: "gardiens",
      },
      categories: {
        local: "Local QAT",
        talented: "Espoirs U21",
        foreign: "Étranger",
      },
      pizza: {
        headingPrefix: "Niveau face aux",
        subheading: "Joueurs du même poste ayant joué au moins 180 minutes (N = {count}). 99 est le meilleur niveau de la ligue à ce poste.",
        lowMinutesNotice: "Moins de 180 minutes jouées : les rangs ne sont pas calculés.",
        gkNotice: "Le profil en pizza n'est pas calculé pour les gardiens.",
        metricCol: "Indicateur",
        per90Col: "Valeur",
        percentileCol: "Rang",
        axes: {
          goals_per_90: "Buts / 90",
          shots_per_90: "Tirs / 90",
          key_passes_per_90: "Passes clés / 90",
          assists_per_90: "Passes D. / 90",
          avg_rating: "Note moyenne",
          duels_won_per_90: "Duels gagnés / 90",
          tackles_per_90: "Tacles / 90",
        },
      },
      similar: {
        heading: "Profils les plus proches en QSL",
        tabAll: "Tous les joueurs",
        tabLocalU21: "Remplaçants Locaux QAT & Espoirs U21",
        methodologyNote: "Proximité de 0 à 100 entre deux profils du même poste, calculée sur {count} indicateurs par 90 minutes : les 7 du radar, plus les passes réussies, les dribbles réussis et les interceptions.",
        empty: "Aucun profil comparable calculé pour ce joueur.",
        similarityLabel: "Similarité",
        levelLabel: "Niveau",
      },
      gkPizza: {
        heading: "Niveau face aux gardiens de QSL",
        axes: {
          saves_per_90: "Arrêts / 90",
          save_pct: "Arrêts %",
          goals_conceded_per_90: "Concédés / 90",
          clean_sheet_pct: "Clean sheets %",
          avg_pass_accuracy: "Précision passes %",
          passes_completed_per_90: "Passes / 90",
          avg_rating: "Note moyenne",
        },
      },
      detailedStats: {
        heading: "Statistiques détaillées",
        npgPer90: "Buts hors pen. / 90",
        shotConversionPct: "Conversion tirs %",
        dribblesWonPer90: "Dribbles réussis / 90",
        interceptionsPer90: "Interceptions / 90",
        passAccuracyPct: "Précision passes %",
      },
      ratingTrend: {
        heading: "Régularité des notes par journée",
        subheading: "Évolution des notes par match face à la moyenne du joueur.",
        averageLabel: "Moyenne",
        roundPrefix: "J",
        minutesShort: "min",
        hoverPrompt: "Survolez ou sélectionnez une journée pour afficher la note et les minutes.",
        chartAria: "Graphique de régularité des notes par journée",
        empty: "Aucune note par journée disponible pour ce joueur.",
      },
      heatmap: {
        heading: "Carte d'activité et zones tactiques",
        subheading: "Occupation spatiale et volume d'actions répartis sur les 15 zones tactiques du terrain.",
        pitchAria: "Carte tactique d'activité sur 15 zones",
        attackDirection: "Sens de l'attaque",
        dominantZoneLabel: "Zone dominante",
        avgHeightLabel: "Hauteur moyenne",
        sampleLabel: "Échantillon suivi",
        sourceLineupBadge: "Coordonnées de composition",
        sourceRoleBadge: "Rôle tactique effectif",
        corridorsHeading: "Équilibre par couloir",
        corridorLeft: "Couloir gauche",
        corridorCenter: "Couloir axial",
        corridorRight: "Couloir droit",
        thirdsHeading: "Répartition par tiers",
        thirdAttacking: "Dernier tiers",
        thirdMiddle: "Tiers médian",
        thirdDefensive: "Tiers défensif",
        cols: ["Surface déf.", "Relance", "Milieu", "Dernier tiers", "Surface off."],
        methodologyNote: "Les parts combinent la position réelle dans le onze avec les ballons touchés, passes dans le dernier tiers, duels défensifs et tirs.",
        empty: "Données spatiales indisponibles pour ce joueur (N/A).",
      },
      cardExport: {
        button: "Exporter Carte Joueur PNG",
        exporting: "Export...",
        success: "Carte joueur enregistrée.",
        error: "Échec de l'export. Réessayez.",
        previewTitle: "Carte prête",
        downloadAgain: "Télécharger à nouveau",
        eyebrow: "FICHE SCOUTING · DOHA BANK STARS LEAGUE · 2026-2027",
        keyStatsHeading: "Chiffres clés",
        similarHeading: "Top 2 profils similaires",
        goalsShort: "Buts",
        assistsShort: "Passes D.",
        giPer90: "B+P / 90",
        keyPassesPer90: "Passes clés / 90",
      },
      shortlistAdd: "+ Ajouter à la shortlist",
      shortlistSaved: "Dans la shortlist",
      tacticalRoleLabel: "Profil tactique",
      roles: {
        clinical_finisher: "Finisseur de surface",
        creative_forward: "Attaquant créateur",
        pressing_forward: "Attaquant de pressing",
        all_round_forward: "Attaquant complet",
        chance_creator: "Meneur créateur",
        ball_winner: "Milieu récupérateur",
        goal_threat_mid: "Milieu projecteur",
        two_way_midfielder: "Milieu relayeur",
        attacking_fullback: "Défenseur offensif",
        stopper_duelist: "Stoppeur de duels",
        ball_playing_defender: "Défenseur relanceur",
        shot_stopper_gk: "Gardien sur sa ligne",
        sweeper_keeper: "Gardien relanceur",
        command_goalkeeper: "Gardien équilibré",
      },
      matchLog: {
        heading: "Journal de scouting match par match",
        subheading: "Temps de jeu, actions offensives et notes détaillées à chaque journée.",
        colRound: "J",
        colOpponent: "Adversaire",
        colScore: "Score",
        colRole: "Statut",
        colMinutes: "Min",
        colGoals: "B",
        colAssists: "P",
        colKeyPasses: "PC",
        colShots: "Tirs",
        colRating: "Note",
        starterTag: "Titul.",
        subTag: "Remp.",
        empty: "Aucune feuille de match disponible pour ce joueur.",
      },
    },
    studio: {
      modal: {
        title: "Studio d'export PNG",
        openPreviewButton: "Aperçu & Exporter PNG",
        closeLabel: "Fermer",
        langLabel: "Langue d'export",
        formatLabel: "Format",
        bgLabel: "Fond",
        bgPaper: "Fond Papier",
        bgTransparent: "Incrustation TV (Transparent)",
        downloadHd: "Télécharger PNG HD",
        downloading: "Export...",
        exportReady: "Export prêt",
        exportError: "Échec de l'export. Réessayez.",
        downloadAgain: "Télécharger à nouveau",
        transparentHint: "Fond transparent avec panneaux lisibles, prêt pour un flux vidéo TV.",
      },
      match: {
        sqxgLabel: "sqxG",
        fieldTiltLabel: "Field Tilt",
        mvpLabel: "MVP du match",
        topPerformersTitle: "Top 3 joueurs du match",
        formationsTitle: "Schémas tactiques",
        sqxgUnavailable: "sqxG indisponible pour ce match",
        qslAvgShort: "Moy. QSL",
      },
      compare: {
        forecastHeading: "Projections Monte Carlo",
        projectedPts: "Pts projetés",
        titleProb: "Prob. Titre",
        top3Prob: "Prob. Top 3",
        fdrNext5: "Calendrier (FDR)",
        pressingTerritory: "Pressing & Territoire",
        fieldTilt: "Field Tilt %",
        ppda: "PPDA",
        sqxgTrendTitle: "Courbe sqxG par journée",
        sqxgPerMatch: "sqxG / match",
        passesFinalThirdShort: "Passes dernier tiers",
        benchmarkHeading: "Repères Moy. QSL",
        qslAvgShort: "Moy. QSL",
        youthU23Heading: "Indicateurs Jeunes U23",
        u23MinutesPct: "Min. U23 %",
        u23LocalMinutesPct: "Locaux QAT U23 %",
        similarityHeading: "Similarité statistique au poste",
        styleMatch: "Style",
        levelMatch: "Niveau",
      },
      youthExport: {
        button: "Exporter PNG",
        eyebrow: "OBSERVATOIRE U23 & LOCAUX · 2026-2027",
        title: "Observatoire U23 & Locaux QAT",
      },
      teamOfSeason: {
        eyebrow: "Équipe-type",
        heading: "Équipe-type QSL (XI de la saison)",
        subheading: "Meilleur onze qualifié (1 GK, 4 DEF, 3 MID, 3 FWD, 180 min minimum) classé par note moyenne.",
        exportButton: "Exporter XI de la saison PNG",
        cardEyebrow: "ÉQUIPE-TYPE DE LA SAISON · DOHA BANK STARS LEAGUE",
        cardTitle: "XI de la saison QSL",
        formationLabel: "Système",
        avgRatingLabel: "Note moy. XI",
        localQatLabel: "Locaux QAT",
        qualifiedNote: "Joueurs qualifiés : 180 min minimum · Classés par note moyenne",
        empty: "Données insuffisantes pour établir un XI complet.",
      },
    },
    cups: {
      eyebrow: "Compétitions qatariennes · Saison 2026-2027",
      title: "Coupes QFA",
      subtitle: "Tableaux à élimination directe et fiches de matchs pour la Coupe du Qatar et la Coupe de l'Émir 2026-2027.",
      isolationNote: "Les données de coupe sont isolées du classement de Qatar Stars League, des projections et des percentiles du championnat.",
      breadcrumbRoot: "Coupes",
      openCup: "Ouvrir la coupe",
      backToCups: "Toutes les coupes",
      statusLabels: {
        upcoming: "À venir",
        in_progress: "En cours",
        completed: "Terminée",
      },
      formatLabels: {
        league: "Championnat",
        knockout: "Élimination directe",
        group_and_knockout: "Groupes et élimination",
      },
      meta: {
        status: "Statut",
        matchesPlayed: "Matchs joués",
        clubsParticipating: "Clubs",
        currentStage: "Tour en cours",
        nextKickoff: "Prochain coup d'envoi",
        winner: "Vainqueur",
        runnerUp: "Finaliste",
        format: "Format",
      },
      bracket: {
        heading: "Tableau à élimination directe",
        subheading: "Rencontres ordonnées par tour avec mise en avant du club qualifié.",
        empty: "Aucune rencontre enregistrée pour cette coupe.",
        qualifiedTag: "Q",
        aetTag: "a.p.",
        penTag: "t.a.b.",
        openMatch: "Fiche match",
        tbd: "À définir",
        penaltiesLabel: "Tirs au but",
        extraTimeLabel: "Après prolongation",
      },
      groups: {
        heading: "Classements de groupes",
        colClub: "Club",
        colPlayed: "J",
        colWdl: "V-N-D",
        colGd: "Diff",
        colPts: "Pts",
        empty: "Aucun groupe enregistré.",
      },
      stats: {
        heading: "Classements individuels de la coupe",
        subheading: "Statistiques calculées uniquement sur les matchs de cette coupe.",
        topScorers: "Meilleurs buteurs",
        topAssisters: "Meilleurs passeurs",
        topRated: "Meilleures notes",
        colPlayer: "Joueur",
        colClub: "Club",
        colMatches: "M",
        colMinutes: "Min",
        colGoals: "B",
        colAssists: "P",
        colRating: "Note",
        empty: "N/A",
      },
      match: {
        cupBadge: "Match de coupe",
        extraTimeNote: "Décidé après prolongation",
        penaltiesNote: "Tirs au but",
        qualifiedPrefix: "Qualifié :",
        backToCup: "Retour à la coupe",
        statsUnavailableNote: "Certaines statistiques détaillées ou compositions ne sont pas fournies pour cette rencontre.",
      },
      unavailable: {
        title: "Données de coupe non disponibles",
        body: "Aucun match n'est encore enregistré pour cette compétition sur la saison 2026-2027.",
      },
    },
  },
};
