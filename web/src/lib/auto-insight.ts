import {
  formatDecimal,
  formatPercent,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import type { CompareClubVM } from "@/lib/compare";
import type {
  ClubProfile,
  ClubRef,
  LeagueYouthSummary,
  Locale,
  MatchCard,
  PlayerStat,
  PositionGroup,
} from "@/lib/types";

export const STUDIO_SITE_DOMAIN = "qsl-analytics-2027.pages.dev";

export interface TeamOfSeasonPlayer {
  player: PlayerStat;
  club: ClubRef;
  slotGroup: PositionGroup;
  slotIndex: number;
}

export interface TeamOfSeasonResult {
  formation: "4-3-3";
  minMinutes: number;
  starters: TeamOfSeasonPlayer[];
  avgRating: number | null;
  localCount: number;
  topClub: { club: ClubRef; count: number } | null;
  topRated: TeamOfSeasonPlayer | null;
}

export interface PlayerPairSimilarity {
  stylePct: number;
  levelPct: number;
}

function isFiniteNum(v: number | null | undefined): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

/**
 * Computes an adaptive single-line font size so long club or player names
 * never wrap across borders or truncate with ellipses inside fixed PNG canvases.
 */
export function getAdaptiveFontSize(
  text: string,
  basePx: number,
  minPx: number,
  softLimitChars = 11,
): number {
  const len = text.trim().length;
  if (len <= softLimitChars) return basePx;
  const ratio = softLimitChars / len;
  const scaled = Math.round(basePx * Math.pow(ratio, 0.72));
  return Math.max(minPx, Math.min(basePx, scaled));
}

export function formatSeasonRoundFooter(
  locale: Locale,
  roundNumber?: number | null,
): string {
  const hasRound = isFiniteNum(roundNumber) && roundNumber > 0;
  if (locale === "ar") {
    return hasRound
      ? `دوري نجوم قطر 2026-2027 · الجولة ${roundNumber}`
      : "دوري نجوم قطر 2026-2027";
  }
  if (locale === "fr") {
    return hasRound
      ? `QSL 2026-2027 · Journée ${roundNumber}`
      : "QSL · Saison 2026-2027";
  }
  return hasRound
    ? `QSL 2026-2027 · Round ${roundNumber}`
    : "QSL · 2026-2027 Season";
}

/**
 * Deterministic 1-sentence editorial headline for a single match visual.
 */
export function generateMatchInsight(match: MatchCard, locale: Locale): string {
  const home = getLocalizedText(match.home_team.name, locale);
  const away = getLocalizedText(match.away_team.name, locale);

  // Scheduled / upcoming fixture with pre-match projection
  if (match.status !== "finished") {
    const pre = match.pre_match_prediction;
    if (pre) {
      const homePct = formatPercent(pre.win_prob_home * 100, 1);
      const awayPct = formatPercent(pre.win_prob_away * 100, 1);
      const favIsHome = pre.win_prob_home >= pre.win_prob_away;
      const fav = favIsHome ? home : away;
      const favPct = favIsHome ? homePct : awayPct;
      if (locale === "ar") {
        return `قبل اللقاء: ${fav} الأوفر حظاً بنسبة ${favPct} مع sqxG متوقع ${formatDecimal(pre.projected_xg_home, 2)} مقابل ${formatDecimal(pre.projected_xg_away, 2)}.`;
      }
      if (locale === "fr") {
        return `Avant-match : ${fav} part favori (${favPct}) avec un sqxG projeté de ${formatDecimal(pre.projected_xg_home, 2)} à ${formatDecimal(pre.projected_xg_away, 2)}.`;
      }
      return `Pre-match: ${fav} enters as favorite (${favPct}) with projected sqxG at ${formatDecimal(pre.projected_xg_home, 2)} vs ${formatDecimal(pre.projected_xg_away, 2)}.`;
    }
    if (locale === "ar") {
      return `مواجهة الجولة ${match.round_number} بين ${home} و${away}.`;
    }
    if (locale === "fr") {
      return `Affiche de la Journée ${match.round_number} entre ${home} et ${away}.`;
    }
    return `Round ${match.round_number} fixture between ${home} and ${away}.`;
  }

  const sH = match.score.home;
  const sA = match.score.away;
  const xgH = match.xg.available ? match.xg.home : null;
  const xgA = match.xg.available ? match.xg.away : null;
  const possH = match.stats?.possession_home ?? null;
  const possA = match.stats?.possession_away ?? null;

  // 1. sqxG vs Possession contrast (one team controlled ball, other created better quality)
  if (
    isFiniteNum(xgH) &&
    isFiniteNum(xgA) &&
    isFiniteNum(possH) &&
    isFiniteNum(possA)
  ) {
    const possDiff = possH - possA;
    const xgDiff = xgH - xgA;
    if (Math.abs(possDiff) >= 8 && Math.abs(xgDiff) >= 0.35 && possDiff * xgDiff < 0) {
      const ballTeam = possDiff > 0 ? home : away;
      const ballPct = formatPercent(Math.max(possH, possA), 1);
      const threatTeam = xgDiff > 0 ? home : away;
      const threatXg = formatDecimal(Math.max(xgH, xgA), 2);
      const otherXg = formatDecimal(Math.min(xgH, xgA), 2);
      if (locale === "ar") {
        return `${threatTeam} صنع الخطورة الأكبر (${threatXg} مقابل ${otherXg} sqxG) رغم استحواذ ${ballTeam} بنسبة ${ballPct}.`;
      }
      if (locale === "fr") {
        return `${threatTeam} a créé le plus de danger (${threatXg} contre ${otherXg} sqxG) malgré ${ballPct} de possession pour ${ballTeam}.`;
      }
      return `${threatTeam} generated the higher threat (${threatXg} vs ${otherXg} sqxG) despite ${ballTeam} holding ${ballPct} possession.`;
    }
  }

  // 2. Clinical overperformance (winner won despite trailing in sqxG or massive finishing swing)
  if (isFiniteNum(sH) && isFiniteNum(sA) && isFiniteNum(xgH) && isFiniteNum(xgA)) {
    const scoreDiff = sH - sA;
    const xgDiff = xgH - xgA;

    if (scoreDiff !== 0 && scoreDiff * xgDiff < 0 && Math.abs(xgDiff) >= 0.25) {
      const winner = scoreDiff > 0 ? home : away;
      const loser = scoreDiff > 0 ? away : home;
      const winXg = formatDecimal(scoreDiff > 0 ? xgH : xgA, 2);
      const loseXg = formatDecimal(scoreDiff > 0 ? xgA : xgH, 2);
      if (locale === "ar") {
        return `فعالية حاسمة: ${winner} حسم النتيجة بـ ${winXg} sqxG مقابل ${loseXg} sqxG لصالح ${loser}.`;
      }
      if (locale === "fr") {
        return `Réalisme décisif : ${winner} s'impose avec ${winXg} sqxG face aux ${loseXg} sqxG de ${loser}.`;
      }
      return `Clinical edge: ${winner} took the win on ${winXg} sqxG against ${loser}'s ${loseXg} sqxG.`;
    }

    // 3. Clear sqxG dominance
    if (Math.abs(xgDiff) >= 0.65) {
      const dom = xgDiff > 0 ? home : away;
      const domXg = formatDecimal(Math.max(xgH, xgA), 2);
      const oppXg = formatDecimal(Math.min(xgH, xgA), 2);
      const domShots =
        xgDiff > 0 ? match.stats?.shots_home : match.stats?.shots_away;
      if (isFiniteNum(domShots)) {
        if (locale === "ar") {
          return `${dom} فرض أفضليته الهجومية بـ ${domXg} مقابل ${oppXg} sqxG عبر ${domShots} تسديدة.`;
        }
        if (locale === "fr") {
          return `${dom} a dominé la qualité d'occasions (${domXg} à ${oppXg} sqxG) sur ${domShots} tirs.`;
        }
        return `${dom} controlled chance quality (${domXg} vs ${oppXg} sqxG) across ${domShots} shots.`;
      }
      if (locale === "ar") {
        return `${dom} تفوّق في جودة الفرص بـ ${domXg} مقابل ${oppXg} sqxG.`;
      }
      if (locale === "fr") {
        return `${dom} a nettement dominé aux sqxG (${domXg} contre ${oppXg}).`;
      }
      return `${dom} led clearly on chance quality (${domXg} vs ${oppXg} sqxG).`;
    }

    // 4. Tight sqxG battle
    if (locale === "ar") {
      return `لقاء متكافئ في الفرص (${formatDecimal(xgH, 2)} مقابل ${formatDecimal(xgA, 2)} sqxG) انتهى ${sH} مقابل ${sA}.`;
    }
    if (locale === "fr") {
      return `Duel équilibré dans les occasions (${formatDecimal(xgH, 2)} à ${formatDecimal(xgA, 2)} sqxG), conclu sur le score de ${sH} à ${sA}.`;
    }
    return `Balanced contest on chance quality (${formatDecimal(xgH, 2)} vs ${formatDecimal(xgA, 2)} sqxG), finishing ${sH} to ${sA}.`;
  }

  // Fallback when sqxG is unavailable
  if (isFiniteNum(sH) && isFiniteNum(sA)) {
    if (sH === sA) {
      if (locale === "ar") {
        return `تعادل ${home} و${away} بنتيجة ${sH} مقابل ${sA} في الجولة ${match.round_number}.`;
      }
      if (locale === "fr") {
        return `${home} et ${away} se neutralisent (${sH} à ${sA}) lors de la Journée ${match.round_number}.`;
      }
      return `${home} and ${away} shared the points (${sH} to ${sA}) in Round ${match.round_number}.`;
    }
    const winner = sH > sA ? home : away;
    if (locale === "ar") {
      return `${winner} يحصد النقاط الثلاث بنتيجة ${sH} مقابل ${sA} في الجولة ${match.round_number}.`;
    }
    if (locale === "fr") {
      return `${winner} s'impose ${sH} à ${sA} lors de la Journée ${match.round_number}.`;
    }
    return `${winner} secured a ${sH} to ${sA} victory in Round ${match.round_number}.`;
  }

  if (locale === "ar") {
    return `مواجهة ${home} ضد ${away} في الجولة ${match.round_number}.`;
  }
  if (locale === "fr") {
    return `Confrontation ${home} contre ${away} en Journée ${match.round_number}.`;
  }
  return `${home} against ${away} in Round ${match.round_number}.`;
}

/**
 * Deterministic 1-sentence editorial headline for a Club vs Club comparison visual.
 */
export function generateClubCompareInsight(
  clubA: CompareClubVM,
  clubB: CompareClubVM,
  locale: Locale,
): string {
  const nameA = getLocalizedText(clubA.name, locale);
  const nameB = getLocalizedText(clubB.name, locale);

  // 1. Points vs xPTS divergence between the two clubs
  if (isFiniteNum(clubA.xpts) && isFiniteNum(clubB.xpts)) {
    const ptsDiff = clubA.points - clubB.points;
    const xptsDiff = clubA.xpts - clubB.xpts;
    if (ptsDiff !== 0 && ptsDiff * xptsDiff < 0 && Math.abs(xptsDiff) >= 0.8) {
      const ptsLeader = ptsDiff > 0 ? nameA : nameB;
      const ptsLeadVal = Math.max(clubA.points, clubB.points);
      const ptsTrailVal = Math.min(clubA.points, clubB.points);
      const xptsLeader = xptsDiff > 0 ? nameA : nameB;
      const xptsLeadVal = formatDecimal(Math.max(clubA.xpts, clubB.xpts), 1);
      const xptsTrailVal = formatDecimal(Math.min(clubA.xpts, clubB.xpts), 1);
      if (locale === "ar") {
        return `${ptsLeader} يتقدم بالنقاط (${ptsLeadVal} مقابل ${ptsTrailVal}) لكن ${xptsLeader} يتفوق في النقاط المتوقعة (${xptsLeadVal} مقابل ${xptsTrailVal} xPTS).`;
      }
      if (locale === "fr") {
        return `${ptsLeader} devance au classement (${ptsLeadVal} pts contre ${ptsTrailVal}), mais ${xptsLeader} domine aux xPTS (${xptsLeadVal} contre ${xptsTrailVal}).`;
      }
      return `${ptsLeader} leads on points (${ptsLeadVal} vs ${ptsTrailVal}), while ${xptsLeader} holds the xPTS edge (${xptsLeadVal} vs ${xptsTrailVal}).`;
    }
  }

  // 2. Pressing / Territory contrast (Field Tilt + PPDA)
  const ftA = clubA.tactical.fieldTiltPct;
  const ftB = clubB.tactical.fieldTiltPct;
  const ppdaA = clubA.tactical.ppdaProxy;
  const ppdaB = clubB.tactical.ppdaProxy;
  if (
    isFiniteNum(ftA) &&
    isFiniteNum(ftB) &&
    Math.abs(ftA - ftB) >= 7.5
  ) {
    const dom = ftA > ftB ? clubA : clubB;
    const opp = ftA > ftB ? clubB : clubA;
    const domName = getLocalizedText(dom.name, locale);
    const oppName = getLocalizedText(opp.name, locale);
    const domFt = formatPercent(dom.tactical.fieldTiltPct!, 1);
    const oppFt = formatPercent(opp.tactical.fieldTiltPct!, 1);
    if (isFiniteNum(ppdaA) && isFiniteNum(ppdaB)) {
      const sharperPress = ppdaA <= ppdaB ? nameA : nameB;
      const sharperVal = formatDecimal(Math.min(ppdaA, ppdaB), 1);
      if (locale === "ar") {
        return `${domName} يفرض سيطرته الميدانية (${domFt} مقابل ${oppFt})، فيما يسجل ${sharperPress} ضغطاً أعلى (${sharperVal} PPDA).`;
      }
      if (locale === "fr") {
        return `${domName} domine le territoire (${domFt} contre ${oppFt} Field Tilt) face à ${oppName}, avec un pressing référence de ${sharperPress} (${sharperVal} PPDA).`;
      }
      return `${domName} commands territory (${domFt} vs ${oppFt} Field Tilt) over ${oppName}, with ${sharperPress} setting the pressing pace (${sharperVal} PPDA).`;
    }
    if (locale === "ar") {
      return `${domName} يتفوق في السيطرة الميدانية (${domFt} مقابل ${oppFt}) على حساب ${oppName}.`;
    }
    if (locale === "fr") {
      return `${domName} impose un net avantage territorial (${domFt} contre ${oppFt} Field Tilt) face à ${oppName}.`;
    }
    return `${domName} holds a clear territorial edge (${domFt} vs ${oppFt} Field Tilt) over ${oppName}.`;
  }

  // 3. Monte Carlo title / points projection gap
  const fcA = clubA.forecast;
  const fcB = clubB.forecast;
  if (fcA && fcB) {
    const lead = fcA.projected_points_mean >= fcB.projected_points_mean ? clubA : clubB;
    const trail = lead === clubA ? clubB : clubA;
    const leadName = getLocalizedText(lead.name, locale);
    const trailName = getLocalizedText(trail.name, locale);
    const leadProj = formatDecimal(lead.forecast!.projected_points_mean, 1);
    const trailProj = formatDecimal(trail.forecast!.projected_points_mean, 1);
    const titleP = formatPercent(lead.forecast!.title_prob_pct, 1);
    if (locale === "ar") {
      return `التوقعات ترجّح ${leadName} بـ ${leadProj} نقطة متوقعة (${titleP} للقب) مقابل ${trailProj} نقطة لـ ${trailName}.`;
    }
    if (locale === "fr") {
      return `Projection Monte Carlo : ${leadName} vise ${leadProj} pts (${titleP} de titre) contre ${trailProj} pts pour ${trailName}.`;
    }
    return `Monte Carlo projection favors ${leadName} at ${leadProj} projected pts (${titleP} title odds) vs ${trailProj} pts for ${trailName}.`;
  }

  // 4. Straight points & rank summary
  const top = clubA.points >= clubB.points ? clubA : clubB;
  const bot = top === clubA ? clubB : clubA;
  const topName = getLocalizedText(top.name, locale);
  const botName = getLocalizedText(bot.name, locale);
  if (locale === "ar") {
    return `${topName} (#${top.rank} · ${top.points} نقطة) يواجه ${botName} (#${bot.rank} · ${bot.points} نقطة).`;
  }
  if (locale === "fr") {
    return `${topName} (#${top.rank}, ${top.points} pts) face à ${botName} (#${bot.rank}, ${bot.points} pts).`;
  }
  return `${topName} (#${top.rank}, ${top.points} pts) meets ${botName} (#${bot.rank}, ${bot.points} pts).`;
}

/**
 * Deterministic 1-sentence editorial headline for a Player vs Player duel visual.
 */
export function generatePlayerDuelInsight(
  playerA: PlayerStat,
  playerB: PlayerStat,
  locale: Locale,
): string {
  const nameA = getPlayerDisplayName(playerA.name, playerA.name_ar, locale);
  const nameB = getPlayerDisplayName(playerB.name, playerB.name_ar, locale);

  // Both goalkeepers
  if (playerA.position_group === "GK" && playerB.position_group === "GK") {
    if (isFiniteNum(playerA.save_pct) && isFiniteNum(playerB.save_pct)) {
      const stopper = playerA.save_pct >= playerB.save_pct ? playerA : playerB;
      const other = stopper === playerA ? playerB : playerA;
      const stopperName = getPlayerDisplayName(stopper.name, stopper.name_ar, locale);
      const otherName = getPlayerDisplayName(other.name, other.name_ar, locale);
      if (
        isFiniteNum(stopper.avg_pass_accuracy) &&
        isFiniteNum(other.avg_pass_accuracy) &&
        other.avg_pass_accuracy > stopper.avg_pass_accuracy + 2
      ) {
        if (locale === "ar") {
          return `${stopperName} يتفوق في نسبة التصدي (${formatPercent(stopper.save_pct!, 1)}) مقابل دقة بناء لعب أعلى لـ ${otherName} (${formatPercent(other.avg_pass_accuracy, 1)}).`;
        }
        if (locale === "fr") {
          return `${stopperName} domine sur la ligne (${formatPercent(stopper.save_pct!, 1)} d'arrêts) face à la relance de ${otherName} (${formatPercent(other.avg_pass_accuracy, 1)} de passes).`;
        }
        return `${stopperName} leads in shot-stopping (${formatPercent(stopper.save_pct!, 1)} saves) against ${otherName}'s distribution (${formatPercent(other.avg_pass_accuracy, 1)} pass accuracy).`;
      }
      if (locale === "ar") {
        return `مواجهة حراس: ${stopperName} يسجل ${formatPercent(stopper.save_pct!, 1)} تصديات مقابل ${formatPercent(other.save_pct!, 1)} لـ ${otherName}.`;
      }
      if (locale === "fr") {
        return `Duel de gardiens : ${stopperName} affiche ${formatPercent(stopper.save_pct!, 1)} d'arrêts contre ${formatPercent(other.save_pct!, 1)} pour ${otherName}.`;
      }
      return `Goalkeeper duel: ${stopperName} posts a ${formatPercent(stopper.save_pct!, 1)} save rate vs ${formatPercent(other.save_pct!, 1)} for ${otherName}.`;
    }
  }

  // Creation vs Recovery contrast (key passes vs tackles+interceptions)
  const kpA = playerA.key_passes_per_90;
  const kpB = playerB.key_passes_per_90;
  const defA =
    (isFiniteNum(playerA.tackles_per_90) ? playerA.tackles_per_90 : 0) +
    (isFiniteNum(playerA.interceptions_per_90) ? playerA.interceptions_per_90 : 0);
  const defB =
    (isFiniteNum(playerB.tackles_per_90) ? playerB.tackles_per_90 : 0) +
    (isFiniteNum(playerB.interceptions_per_90) ? playerB.interceptions_per_90 : 0);
  const hasDef =
    (isFiniteNum(playerA.tackles_per_90) || isFiniteNum(playerA.interceptions_per_90)) &&
    (isFiniteNum(playerB.tackles_per_90) || isFiniteNum(playerB.interceptions_per_90));

  if (isFiniteNum(kpA) && isFiniteNum(kpB) && hasDef) {
    const kpDiff = kpA - kpB;
    const defDiff = defA - defB;
    if (Math.abs(kpDiff) >= 0.45 && Math.abs(defDiff) >= 0.55 && kpDiff * defDiff < 0) {
      const creator = kpDiff > 0 ? playerA : playerB;
      const breaker = defDiff > 0 ? playerA : playerB;
      const cName = getPlayerDisplayName(creator.name, creator.name_ar, locale);
      const bName = getPlayerDisplayName(breaker.name, breaker.name_ar, locale);
      const cKp = formatDecimal(creator.key_passes_per_90!, 2);
      const bDef = formatDecimal(breaker === playerA ? defA : defB, 2);
      if (locale === "ar") {
        return `تباين الأدوار: ${cName} يتصدر الصناعة (${cKp} تمريرة مفتاحية/90) مقابل تفوّق ${bName} في الاسترجاع (${bDef} تدخل واعتراض/90).`;
      }
      if (locale === "fr") {
        return `Opposition de styles : ${cName} mène la création (${cKp} passes clés/90) face à la récupération de ${bName} (${bDef} tacles+interc./90).`;
      }
      return `Style contrast: ${cName} drives chance creation (${cKp} key passes/90) while ${bName} leads ball recovery (${bDef} tackles+int./90).`;
    }
  }

  // Impact / 90 comparison
  if (isFiniteNum(playerA.gi_per_90) && isFiniteNum(playerB.gi_per_90)) {
    const diff = Math.abs(playerA.gi_per_90 - playerB.gi_per_90);
    if (diff >= 0.15) {
      const lead = playerA.gi_per_90 >= playerB.gi_per_90 ? playerA : playerB;
      const trail = lead === playerA ? playerB : playerA;
      const leadName = getPlayerDisplayName(lead.name, lead.name_ar, locale);
      const trailName = getPlayerDisplayName(trail.name, trail.name_ar, locale);
      if (locale === "ar") {
        return `${leadName} يتفوق في الحسم (${formatDecimal(lead.gi_per_90!, 2)} مساهمة/90) مقابل ${formatDecimal(trail.gi_per_90!, 2)} لـ ${trailName}.`;
      }
      if (locale === "fr") {
        return `${leadName} affiche un impact supérieur (${formatDecimal(lead.gi_per_90!, 2)} B+P/90) devant ${trailName} (${formatDecimal(trail.gi_per_90!, 2)}).`;
      }
      return `${leadName} holds the higher direct impact (${formatDecimal(lead.gi_per_90!, 2)} G+A/90) ahead of ${trailName} (${formatDecimal(trail.gi_per_90!, 2)}).`;
    }
  }

  // Average rating comparison
  if (isFiniteNum(playerA.avg_rating) && isFiniteNum(playerB.avg_rating)) {
    const lead = playerA.avg_rating >= playerB.avg_rating ? playerA : playerB;
    const trail = lead === playerA ? playerB : playerA;
    const leadName = getPlayerDisplayName(lead.name, lead.name_ar, locale);
    const trailName = getPlayerDisplayName(trail.name, trail.name_ar, locale);
    if (locale === "ar") {
      return `مقارنة متقاربة: ${leadName} بمعدل ${formatDecimal(lead.avg_rating!, 2)} مقابل ${formatDecimal(trail.avg_rating!, 2)} لـ ${trailName}.`;
    }
    if (locale === "fr") {
      return `Duel serré : ${leadName} tourne à ${formatDecimal(lead.avg_rating!, 2)} de note moyenne contre ${formatDecimal(trail.avg_rating!, 2)} pour ${trailName}.`;
    }
    return `Close matchup: ${leadName} averages a ${formatDecimal(lead.avg_rating!, 2)} rating against ${trailName}'s ${formatDecimal(trail.avg_rating!, 2)}.`;
  }

  if (locale === "ar") {
    return `مقارنة فنية مباشرة بين ${nameA} و${nameB} هذا الموسم.`;
  }
  if (locale === "fr") {
    return `Comparaison directe des profils de ${nameA} et ${nameB} cette saison.`;
  }
  return `Head-to-head profile comparison between ${nameA} and ${nameB} this season.`;
}

/**
 * Deterministic 1-sentence editorial headline for an individual Player Scouting Card.
 */
export function generatePlayerCardInsight(
  player: PlayerStat,
  clubName: string,
  locale: Locale,
): string {
  const name = getPlayerDisplayName(player.name, player.name_ar, locale);

  if (player.position_group === "GK") {
    if (isFiniteNum(player.save_pct) && isFiniteNum(player.clean_sheet_pct)) {
      if (locale === "ar") {
        return `${name} (${clubName}) يحقق نسبة تصدي ${formatPercent(player.save_pct, 1)} وشباك نظيفة في ${formatPercent(player.clean_sheet_pct, 1)} من مبارياته.`;
      }
      if (locale === "fr") {
        return `${name} (${clubName}) affiche ${formatPercent(player.save_pct, 1)} d'arrêts et ${formatPercent(player.clean_sheet_pct, 1)} de clean sheets cette saison.`;
      }
      return `${name} (${clubName}) records a ${formatPercent(player.save_pct, 1)} save rate with ${formatPercent(player.clean_sheet_pct, 1)} clean sheets this season.`;
    }
    if (isFiniteNum(player.avg_rating)) {
      if (locale === "ar") {
        return `${name} (${clubName}) بمعدل تقييم ${formatDecimal(player.avg_rating, 2)} خلال ${player.minutes_played} دقيقة.`;
      }
      if (locale === "fr") {
        return `${name} (${clubName}) cumule ${player.minutes_played} minutes à ${formatDecimal(player.avg_rating, 2)} de moyenne.`;
      }
      return `${name} (${clubName}) averages a ${formatDecimal(player.avg_rating, 2)} rating across ${player.minutes_played} minutes.`;
    }
  }

  if (player.goal_involvements >= 5 && isFiniteNum(player.gi_per_90)) {
    if (locale === "ar") {
      return `${name} (${clubName}) يساهم في ${player.goal_involvements} هدفاً (${player.goals} هدف · ${player.assists} صناعة) بمعدل ${formatDecimal(player.gi_per_90, 2)} كل 90 دقيقة.`;
    }
    if (locale === "fr") {
      return `${name} (${clubName}) totalise ${player.goal_involvements} contributions décisives (${player.goals} buts, ${player.assists} passes) soit ${formatDecimal(player.gi_per_90, 2)} par 90 min.`;
    }
    return `${name} (${clubName}) delivers ${player.goal_involvements} goal involvements (${player.goals}G, ${player.assists}A) at ${formatDecimal(player.gi_per_90, 2)} per 90.`;
  }

  if (isFiniteNum(player.key_passes_per_90) && player.key_passes_per_90 >= 1.8) {
    if (locale === "ar") {
      return `${name} (${clubName}) يصنع ${formatDecimal(player.key_passes_per_90, 2)} تمريرة مفتاحية كل 90 دقيقة مع دقة تمرير ${isFiniteNum(player.avg_pass_accuracy) ? formatPercent(player.avg_pass_accuracy, 1) : "N/A"}.`;
    }
    if (locale === "fr") {
      return `${name} (${clubName}) délivre ${formatDecimal(player.key_passes_per_90, 2)} passes clés/90${isFiniteNum(player.avg_pass_accuracy) ? ` pour ${formatPercent(player.avg_pass_accuracy, 1)} de précision` : ""}.`;
    }
    return `${name} (${clubName}) creates ${formatDecimal(player.key_passes_per_90, 2)} key passes/90${isFiniteNum(player.avg_pass_accuracy) ? ` at ${formatPercent(player.avg_pass_accuracy, 1)} pass accuracy` : ""}.`;
  }

  if (isFiniteNum(player.tackles_per_90) && player.tackles_per_90 >= 1.8) {
    if (locale === "ar") {
      return `${name} (${clubName}) يبرز دفاعياً بـ ${formatDecimal(player.tackles_per_90, 2)} تدخل كل 90 دقيقة خلال ${player.minutes_played} دقيقة.`;
    }
    if (locale === "fr") {
      return `${name} (${clubName}) s'impose à la récupération avec ${formatDecimal(player.tackles_per_90, 2)} tacles/90 sur ${player.minutes_played} minutes.`;
    }
    return `${name} (${clubName}) anchors the ball-winning phase with ${formatDecimal(player.tackles_per_90, 2)} tackles/90 over ${player.minutes_played} minutes.`;
  }

  if (isFiniteNum(player.avg_rating)) {
    if (locale === "ar") {
      return `${name} (${clubName}) بمعدل تقييم ${formatDecimal(player.avg_rating, 2)} خلال ${player.matches_played} مباراة و${player.minutes_played} دقيقة.`;
    }
    if (locale === "fr") {
      return `${name} (${clubName}) affiche ${formatDecimal(player.avg_rating, 2)} de note moyenne sur ${player.matches_played} matchs (${player.minutes_played} min).`;
    }
    return `${name} (${clubName}) holds a ${formatDecimal(player.avg_rating, 2)} average rating across ${player.matches_played} matches (${player.minutes_played} min).`;
  }

  if (locale === "ar") {
    return `${name} (${clubName}) خاض ${player.matches_played} مباراة بمجموع ${player.minutes_played} دقيقة.`;
  }
  if (locale === "fr") {
    return `${name} (${clubName}) compte ${player.matches_played} apparitions pour ${player.minutes_played} minutes jouées.`;
  }
  return `${name} (${clubName}) has logged ${player.matches_played} appearances and ${player.minutes_played} minutes.`;
}

/**
 * Deterministic 1-sentence editorial headline for Youth Observatory PNG export.
 */
export function generateYouthObservatoryInsight(
  clubs: readonly ClubProfile[],
  summary: LeagueYouthSummary | null | undefined,
  locale: Locale,
): string {
  const ranked = [...clubs]
    .filter((c) => isFiniteNum(c.youth_development?.u23_local_minutes_share_pct))
    .sort(
      (a, b) =>
        (b.youth_development?.u23_local_minutes_share_pct ?? -1) -
        (a.youth_development?.u23_local_minutes_share_pct ?? -1),
    );
  const leader = ranked[0];
  const leagueLoc = summary?.u23_local_minutes_share_pct;

  if (leader && isFiniteNum(leader.youth_development?.u23_local_minutes_share_pct)) {
    const lName = getLocalizedText(leader.name, locale);
    const lPct = formatPercent(leader.youth_development.u23_local_minutes_share_pct, 1);
    const avgTxt = isFiniteNum(leagueLoc) ? formatPercent(leagueLoc, 1) : null;
    if (locale === "ar") {
      return avgTxt
        ? `${lName} يتصدر دقائق المحليين تحت 23 سنة بنسبة ${lPct} مقابل معدل دوري يبلغ ${avgTxt}.`
        : `${lName} يتصدر دقائق اللاعبين المحليين تحت 23 سنة بنسبة ${lPct}.`;
    }
    if (locale === "fr") {
      return avgTxt
        ? `${lName} mène le temps de jeu des locaux QAT U23 (${lPct}) contre ${avgTxt} en moyenne en QSL.`
        : `${lName} mène le classement du temps de jeu des locaux QAT U23 avec ${lPct}.`;
    }
    return avgTxt
      ? `${lName} leads QAT local U23 minutes share at ${lPct} against a ${avgTxt} league average.`
      : `${lName} leads all clubs in QAT local U23 minutes share at ${lPct}.`;
  }

  if (locale === "ar") {
    return "توزيع دقائق اللاعبين تحت 23 سنة والمواهب المحلية في دوري نجوم قطر 2026-2027.";
  }
  if (locale === "fr") {
    return "Répartition du temps de jeu des U23 et locaux qatariens en QSL 2026-2027.";
  }
  return "Minutes distribution for U23 and Qatari local prospects across the 2026-2027 QSL.";
}

/**
 * Deterministic selection of the QSL Team of the Season (1 GK, 4 DEF, 3 MID, 3 FWD)
 * among players qualified with >= 180 minutes, ranked by average rating.
 */
export function computeTeamOfTheSeason(
  players: readonly PlayerStat[],
  clubs: readonly ClubRef[],
  minMinutes = 180,
): TeamOfSeasonResult {
  const clubMap = new Map(clubs.map((c) => [c.id, c]));
  const qualified = players.filter(
    (p) => p.minutes_played >= minMinutes && isFiniteNum(p.avg_rating),
  );

  const sortPlayers = (list: PlayerStat[]) =>
    [...list].sort(
      (a, b) =>
        (b.avg_rating ?? -1) - (a.avg_rating ?? -1) ||
        b.goal_involvements - a.goal_involvements ||
        b.minutes_played - a.minutes_played ||
        a.player_id.localeCompare(b.player_id, "en"),
    );

  const pick = (group: PositionGroup, count: number): TeamOfSeasonPlayer[] => {
    const matching = sortPlayers(
      qualified.filter((p) => p.position_group === group),
    );
    const seen = new Set<string>();
    const chosen: TeamOfSeasonPlayer[] = [];
    for (const p of matching) {
      if (seen.has(p.player_id)) continue;
      seen.add(p.player_id);
      const club: ClubRef = clubMap.get(p.club_id) ?? {
        id: p.club_id,
        name: p.club_name,
        short_name: null,
        logo_url: `/logos/${p.club_id}.png`,
      };
      chosen.push({
        player: p,
        club,
        slotGroup: group,
        slotIndex: chosen.length,
      });
      if (chosen.length >= count) break;
    }
    return chosen;
  };

  const starters = [
    ...pick("GK", 1),
    ...pick("DEF", 4),
    ...pick("MID", 3),
    ...pick("FWD", 3),
  ];

  const ratings = starters
    .map((s) => s.player.avg_rating)
    .filter((v): v is number => isFiniteNum(v));
  const avgRating =
    ratings.length > 0
      ? ratings.reduce((sum, v) => sum + v, 0) / ratings.length
      : null;

  const localCount = starters.filter(
    (s) => s.player.category === "local",
  ).length;

  const clubCounts = new Map<string, { club: ClubRef; count: number }>();
  for (const s of starters) {
    const existing = clubCounts.get(s.club.id);
    if (existing) {
      existing.count += 1;
    } else {
      clubCounts.set(s.club.id, { club: s.club, count: 1 });
    }
  }
  const topClub =
    [...clubCounts.values()].sort(
      (a, b) => b.count - a.count || a.club.id.localeCompare(b.club.id, "en"),
    )[0] ?? null;

  const topRated =
    [...starters].sort(
      (a, b) =>
        (b.player.avg_rating ?? -1) - (a.player.avg_rating ?? -1) ||
        b.player.goal_involvements - a.player.goal_involvements,
    )[0] ?? null;

  return {
    formation: "4-3-3",
    minMinutes,
    starters,
    avgRating,
    localCount,
    topClub,
    topRated,
  };
}

/**
 * Deterministic 1-sentence editorial headline for QSL Team of the Season PNG export.
 */
export function generateTeamOfSeasonInsight(
  xi: TeamOfSeasonResult,
  locale: Locale,
): string {
  if (xi.starters.length === 0) {
    if (locale === "ar") {
      return "التشكيلة المثالية لدوري نجوم قطر 2026-2027 غير متاحة بعد.";
    }
    if (locale === "fr") {
      return "Le XI de la saison QSL 2026-2027 n'est pas encore disponible.";
    }
    return "The 2026-2027 QSL Team of the Season is not yet available.";
  }

  const topPlayerName = xi.topRated
    ? getPlayerDisplayName(
        xi.topRated.player.name,
        xi.topRated.player.name_ar,
        locale,
      )
    : null;
  const topRatingStr =
    xi.topRated && isFiniteNum(xi.topRated.player.avg_rating)
      ? formatDecimal(xi.topRated.player.avg_rating, 2)
      : null;
  const avgStr = isFiniteNum(xi.avgRating) ? formatDecimal(xi.avgRating, 2) : null;
  const clubName = xi.topClub
    ? getLocalizedText(xi.topClub.club.name, locale)
    : null;

  if (topPlayerName && topRatingStr && clubName && xi.topClub && avgStr) {
    if (locale === "ar") {
      return `تشكيلة الموسم بمعدل ${avgStr}: ${topPlayerName} الأعلى تقييماً (${topRatingStr}) و${clubName} الأكثر تمثيلاً (${xi.topClub.count} لاعبين).`;
    }
    if (locale === "fr") {
      return `XI à ${avgStr} de moyenne : ${topPlayerName} signe la meilleure note (${topRatingStr}) et ${clubName} place ${xi.topClub.count} joueurs.`;
    }
    return `Season XI averaging ${avgStr}: ${topPlayerName} leads all ratings (${topRatingStr}) and ${clubName} supplies ${xi.topClub.count} starters.`;
  }

  if (locale === "ar") {
    return `التشكيلة المثالية لـ 11 لاعباً في دوري نجوم قطر 2026-2027 (الحد الأدنى ${xi.minMinutes} دقيقة).`;
  }
  if (locale === "fr") {
    return `Meilleur XI QSL 2026-2027 établi par note moyenne (seuil ${xi.minMinutes} min).`;
  }
  return `2026-2027 QSL Best XI selected by average rating (${xi.minMinutes}+ min qualified).`;
}

/**
 * Computes or retrieves Style % (cosine) and Level % (Euclidean proximity)
 * when two players belong to the same position group.
 */
const OUTFIELD_SIM_AXES: Array<keyof PlayerStat> = [
  "goals_per_90",
  "assists_per_90",
  "key_passes_per_90",
  "shots_per_90",
  "tackles_per_90",
  "avg_rating",
  "duels_won_per_90",
  "passes_completed_per_90",
  "dribbles_won_per_90",
  "interceptions_per_90",
];

const GK_SIM_AXES: Array<keyof PlayerStat> = [
  "saves_per_90",
  "save_pct",
  "goals_conceded_per_90",
  "clean_sheet_pct",
  "avg_pass_accuracy",
  "passes_completed_per_90",
  "avg_rating",
];

function cosineSimilarityPct(vecA: number[], vecB: number[]): number {
  let dot = 0;
  let sqA = 0;
  let sqB = 0;
  for (let i = 0; i < vecA.length; i += 1) {
    dot += vecA[i] * vecB[i];
    sqA += vecA[i] * vecA[i];
    sqB += vecB[i] * vecB[i];
  }
  const normA = Math.sqrt(sqA);
  const normB = Math.sqrt(sqB);
  let cos = 0;
  if (normA < 1e-9 && normB < 1e-9) cos = 1;
  else if (normA < 1e-9 || normB < 1e-9) cos = 0;
  else cos = Math.max(-1, Math.min(1, dot / (normA * normB)));
  return Math.round(((cos + 1) / 2) * 1000) / 10;
}

function levelProximityPct(vecA: number[], vecB: number[]): number {
  if (vecA.length === 0 || vecA.length !== vecB.length) return 50;
  let sqDiff = 0;
  for (let i = 0; i < vecA.length; i += 1) {
    const d = vecA[i] - vecB[i];
    sqDiff += d * d;
  }
  const rms = Math.sqrt(sqDiff / vecA.length);
  return Math.round((100 / (1 + 0.5 * rms)) * 10) / 10;
}

export function computePlayerPairSimilarity(
  playerA: PlayerStat,
  playerB: PlayerStat,
  cohortPlayers?: readonly PlayerStat[],
): PlayerPairSimilarity | null {
  if (
    !playerA.position_group ||
    !playerB.position_group ||
    playerA.position_group !== playerB.position_group
  ) {
    return null;
  }

  // 1. Exact precomputed lookup if playerB is in playerA.similar_all (or vice versa)
  const directAB = playerA.similar_all?.find(
    (s) => s.player_id === playerB.player_id,
  );
  if (directAB && isFiniteNum(directAB.similarity_pct)) {
    return {
      stylePct: directAB.similarity_pct,
      levelPct: isFiniteNum(directAB.level_similarity_pct)
        ? directAB.level_similarity_pct
        : directAB.similarity_pct,
    };
  }
  const directBA = playerB.similar_all?.find(
    (s) => s.player_id === playerA.player_id,
  );
  if (directBA && isFiniteNum(directBA.similarity_pct)) {
    return {
      stylePct: directBA.similarity_pct,
      levelPct: isFiniteNum(directBA.level_similarity_pct)
        ? directBA.level_similarity_pct
        : directBA.similarity_pct,
    };
  }

  // 2. Cohort z-score cosine + Euclidean level proximity (exact pipeline formula)
  const pos = playerA.position_group;
  const axes = pos === "GK" ? GK_SIM_AXES : OUTFIELD_SIM_AXES;
  if (cohortPlayers && cohortPlayers.length >= 3) {
    const cohort = cohortPlayers.filter(
      (p) => p.position_group === pos && p.minutes_played >= 180,
    );
    if (cohort.length >= 3) {
      const vecA: number[] = [];
      const vecB: number[] = [];
      for (const axis of axes) {
        const rawA = playerA[axis];
        const rawB = playerB[axis];
        if (!isFiniteNum(rawA as number | null | undefined) || !isFiniteNum(rawB as number | null | undefined)) {
          continue;
        }
        const vals = cohort
          .map((p) => p[axis])
          .filter((v): v is number => isFiniteNum(v as number | null | undefined));
        if (vals.length < 2) continue;
        const mean = vals.reduce((s, v) => s + v, 0) / vals.length;
        const variance =
          vals.reduce((s, v) => s + (v - mean) * (v - mean), 0) / vals.length;
        const std = Math.sqrt(variance);
        vecA.push(std < 1e-9 ? 0 : ((rawA as number) - mean) / std);
        vecB.push(std < 1e-9 ? 0 : ((rawB as number) - mean) / std);
      }
      if (vecA.length >= 3) {
        return {
          stylePct: cosineSimilarityPct(vecA, vecB),
          levelPct: levelProximityPct(vecA, vecB),
        };
      }
    }
  }

  // 3. Fallback: standardized percentile vectors (uniform std ~ 28.87)
  const pctA = pos === "GK" ? playerA.gk_percentiles : playerA.percentiles;
  const pctB = pos === "GK" ? playerB.gk_percentiles : playerB.percentiles;
  if (pctA && pctB) {
    const zA: number[] = [];
    const zB: number[] = [];
    for (const key of Object.keys(pctA) as Array<keyof typeof pctA>) {
      const va = pctA[key];
      const vb = pctB[key];
      if (isFiniteNum(va) && isFiniteNum(vb)) {
        zA.push((va - 50) / 28.87);
        zB.push((vb - 50) / 28.87);
      }
    }
    if (zA.length >= 3) {
      return {
        stylePct: cosineSimilarityPct(zA, zB),
        levelPct: levelProximityPct(zA, zB),
      };
    }
  }

  return null;
}
