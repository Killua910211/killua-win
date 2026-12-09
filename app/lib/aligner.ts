/**
 * 牙齿矫正的换牙套日程。
 *
 * 口径只有一条：2026 年 12 月 3 日（周四）戴上第 1 副，每 7 天换一副，共 30 副，
 * 所以每次换牙套都落在周四，整个疗程 210 天，最后一副在 2027 年 7 月 1 日戴完。
 * 下面所有日期都由这一条推出来，不另外维护一张手写表，改开始日期或副数时全跟着动。
 */

/** 第 1 副戴上的时刻。按北京时间取整点，和页面其他读数同一个时区口径。 */
export const ALIGNER_START_AT_ISO = '2026-12-03T00:00:00+08:00';
export const ALIGNER_TOTAL_STAGES = 30;
/** 下牙的方案只有 15 副，走到第 15 副就到位。 */
export const ALIGNER_LOWER_STAGES = 15;
export const ALIGNER_DAYS_PER_STAGE = 7;

const ALIGNER_TIME_ZONE = 'Asia/Shanghai';
const DAY_MS = 86_400_000;
/** 表里只列这几副：首尾加每 5 副一个节点，够看出节奏，又不至于排 30 行。 */
const MILESTONE_STAGES = [1, 5, 10, 15, 20, 25, 30] as const;

const DATE_PARTS = new Intl.DateTimeFormat('en-CA', {
  timeZone: ALIGNER_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function partsOf(milliseconds: number) {
  const parts = DATE_PARTS.formatToParts(new Date(milliseconds));
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
  return { year: read('year'), month: read('month'), day: read('day') };
}

/** 2026-12-03，给 <time dateTime> 用。 */
function isoDate(milliseconds: number) {
  const { year, month, day } = partsOf(milliseconds);
  return `${year}-${month}-${day}`;
}

/** 2026.12.03，表格里用，等宽对齐。 */
function dottedDate(milliseconds: number) {
  const { year, month, day } = partsOf(milliseconds);
  return `${year}.${month}.${day}`;
}

/** 2027年3月18日 */
function longDate(milliseconds: number) {
  const { year, month, day } = partsOf(milliseconds);
  return `${year}年${Number(month)}月${Number(day)}日`;
}

/** 12月3日，进度条两端用，省掉年份。 */
function shortDate(milliseconds: number) {
  const { month, day } = partsOf(milliseconds);
  return `${Number(month)}月${Number(day)}日`;
}

export type AlignerMilestoneState = 'done' | 'current' | 'upcoming';

export type AlignerMilestone = {
  stage: number;
  startIso: string;
  startLabel: string;
  endIso: string;
  endLabel: string;
  state: AlignerMilestoneState;
};

export type AlignerScheduleSnapshot = {
  totalStages: number;
  lowerStages: number;
  daysPerStage: number;
  totalDays: number;
  /** 已经戴满的整天数，0 到 210 之间。 */
  elapsedDays: number;
  remainingDays: number;
  /** 0 到 100。按整天算，和「剩余 N 天」对得上。 */
  percent: number;
  /** 正在戴的那一副；全部戴完后是 null。 */
  currentStage: number | null;
  /** 正在戴的这一副换下来的日子，例如「12月10日」。 */
  currentEndShort: string | null;
  startShort: string;
  startLong: string;
  finishShort: string;
  finishLong: string;
  halfShort: string;
  halfLong: string;
  lastStageStartLong: string;
  /** 下牙走完第 15 副的日子，正好是整个疗程的一半。 */
  lowerFinishLong: string;
  milestones: readonly AlignerMilestone[];
};

export function getAlignerScheduleSnapshot(asOfMilliseconds = Date.now()): AlignerScheduleSnapshot {
  const startMilliseconds = Date.parse(ALIGNER_START_AT_ISO);
  const totalDays = ALIGNER_TOTAL_STAGES * ALIGNER_DAYS_PER_STAGE;
  const atDay = (day: number) => startMilliseconds + day * DAY_MS;
  // 第 N 副：第 (N-1)×7 天戴上，第 N×7 天换下。
  const stageStart = (stage: number) => atDay((stage - 1) * ALIGNER_DAYS_PER_STAGE);
  const stageEnd = (stage: number) => atDay(stage * ALIGNER_DAYS_PER_STAGE);

  const elapsedDays = Math.min(
    totalDays,
    Math.max(0, Math.floor((asOfMilliseconds - startMilliseconds) / DAY_MS)),
  );
  const remainingDays = totalDays - elapsedDays;
  const currentStage = elapsedDays >= totalDays
    ? null
    : Math.floor(elapsedDays / ALIGNER_DAYS_PER_STAGE) + 1;

  const milestones = MILESTONE_STAGES.map((stage) => {
    const start = stageStart(stage);
    const end = stageEnd(stage);
    const state: AlignerMilestoneState = elapsedDays >= stage * ALIGNER_DAYS_PER_STAGE
      ? 'done'
      : stage === currentStage
        ? 'current'
        : 'upcoming';
    return {
      stage,
      startIso: isoDate(start),
      startLabel: dottedDate(start),
      endIso: isoDate(end),
      endLabel: dottedDate(end),
      state,
    };
  });

  return {
    totalStages: ALIGNER_TOTAL_STAGES,
    lowerStages: ALIGNER_LOWER_STAGES,
    daysPerStage: ALIGNER_DAYS_PER_STAGE,
    totalDays,
    elapsedDays,
    remainingDays,
    percent: (elapsedDays / totalDays) * 100,
    currentStage,
    currentEndShort: currentStage === null ? null : shortDate(stageEnd(currentStage)),
    startShort: shortDate(atDay(0)),
    startLong: longDate(atDay(0)),
    finishShort: shortDate(atDay(totalDays)),
    finishLong: longDate(atDay(totalDays)),
    halfShort: shortDate(atDay(totalDays / 2)),
    halfLong: longDate(atDay(totalDays / 2)),
    lastStageStartLong: longDate(stageStart(ALIGNER_TOTAL_STAGES)),
    lowerFinishLong: longDate(stageEnd(ALIGNER_LOWER_STAGES)),
    milestones,
  };
}
