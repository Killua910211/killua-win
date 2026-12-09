import type { CSSProperties } from 'react';
import { HEALTH_SMOKING_RECORD } from '@/app/lib/health';
import { countCalendarMonths } from './calendar-duration';

type SmokingRecoveryRow = {
  system: string;
  recovery: string;
  judgment: string;
  visual: number | null;
};

/**
 * 整张表是按某一时刻的戒烟时长写死的快照，不随页面访问时间变化。
 * 改这个日期就要把 20 项重估一遍，不能只动日期。
 */
const RECOVERY_ESTIMATED_AT = '2026-12-10';
const RECOVERY_ESTIMATED_AT_ISO = `${RECOVERY_ESTIMATED_AT}T00:00:00+08:00`;

/** 表头和说明共用同一个月数，避免两处各写各的。 */
const RECOVERY_ELAPSED_MONTHS = countCalendarMonths(
  Date.parse(HEALTH_SMOKING_RECORD.lastSmokingAtISO),
  Date.parse(RECOVERY_ESTIMATED_AT_ISO),
);

/**
 * 第一版（2026-09-02，戒烟 8 个月）是用户确认后的原图文字转录。
 * 2026-12-10 按戒烟 11 个月重估：短期项多数已经到顶；心血管、脑卒中、癌症三类
 * 原来的估值高于公开戒烟时间线的里程碑（1 年 / 2–5 年 / 5 年 / 10 年），改为按里程碑折算，
 * 所以这几项的数字比上一版低。静态展示，不参与戒烟计时或重新计算。
 */
const SMOKING_RECOVERY_ROWS: SmokingRecoveryRow[] = [
  { system: '尼古丁清除', recovery: '100%', judgment: '戒烟后几天内已完成', visual: 100 },
  { system: '生理性尼古丁依赖', recovery: '100%', judgment: '已解除', visual: 100 },
  { system: '神经系统适应', recovery: '≈99–100%', judgment: '已稳定', visual: 99 },
  {
    system: '多巴胺/奖赏系统',
    recovery: '≈97–99%',
    judgment: '已高度适应无尼古丁状态',
    visual: 97,
  },
  { system: '戒烟相关睡眠影响', recovery: '100%', judgment: '已结束', visual: 100 },
  {
    system: '心率/血压短期影响',
    recovery: '100%',
    judgment: '吸烟的急性刺激早已消失',
    visual: 100,
  },
  { system: '血液一氧化碳', recovery: '100%', judgment: '戒烟后数天内已正常化', visual: 100 },
  { system: '血管内皮功能', recovery: '≈90–95%', judgment: '仍有长期改善空间', visual: 90 },
  { system: '气道纤毛功能', recovery: '≈95–100%', judgment: '1–9 个月的修复窗口已走完', visual: 95 },
  { system: '气道炎症', recovery: '≈88–95%', judgment: '较吸烟期明显改善', visual: 88 },
  { system: '肺功能可逆部分', recovery: '≈90–95%', judgment: '可逆的部分基本已兑现', visual: 90 },
  { system: '炎症/免疫状态', recovery: '≈88–95%', judgment: '持续改善', visual: 88 },
  { system: '代谢影响', recovery: '≈92–96%', judgment: '戒烟本身影响已经较小', visual: 92 },
  { system: '皮肤微循环', recovery: '≈92–96%', judgment: '明显优于持续吸烟', visual: 92 },
  { system: '口腔环境', recovery: '≈92–96%', judgment: '持续改善', visual: 92 },
  {
    system: '心血管长期风险',
    recovery: '≈45–55%',
    judgment: '满 1 年时冠心病超额风险约减半',
    visual: 45,
  },
  { system: '脑卒中长期风险', recovery: '≈30–45%', judgment: '要到 2–5 年才接近不吸烟者', visual: 30 },
  { system: '肺癌风险逆转', recovery: '≈10–15%', judgment: '参照点是 10 年，才走完第一年', visual: 10 },
  {
    system: '其他癌症风险逆转',
    recovery: '≈20–30%',
    judgment: '口腔、咽喉、食管、膀胱按 5 年折算',
    visual: 20,
  },
  { system: '已形成的结构损伤', recovery: '无法统一百分比', judgment: '部分可能不可逆', visual: null },
];

const RECOVERY_SUMMARY_META = `20 项 · 戒烟满 ${RECOVERY_ELAPSED_MONTHS} 个月`;

// 写成整串常量：直接写在 JSX 里折行，会在中文之间留下空格。
const RECOVERY_NOTE = `这 20 项是按戒烟满 ${RECOVERY_ELAPSED_MONTHS} 个月（估算日期 ${RECOVERY_ESTIMATED_AT}）给的粗略估算，不是体检或影像结果。短期项多数已经到顶；心血管、脑卒中和癌症几项按公开戒烟时间线的里程碑折算，1 年、2–5 年、5 年、10 年分别是它们的参照点。上方的连续戒烟计时是实时的，这张表不是，要按时间整张重估。`;

export function SmokingRecoveryTimeline() {
  return (
    <details className="health-recovery" aria-labelledby="health-recovery-heading">
      <summary className="health-recovery-heading">
        <div>
          <span className="health-milestone-label" aria-hidden="true">
            <b>03</b>
            <span>Recovery</span>
          </span>
          <h3 id="health-recovery-heading">戒烟后的身体变化</h3>
        </div>
        <span className="health-recovery-summary-meta">{RECOVERY_SUMMARY_META}</span>
      </summary>
      <p className="health-recovery-note">{RECOVERY_NOTE}</p>
      <div className="health-recovery-table-wrap">
        <table className="health-recovery-table health-smoking-recovery-table">
          <caption className="visually-hidden">戒烟后的身体变化估算记录</caption>
          <thead>
            <tr>
              <th scope="col">系统</th>
              <th scope="col">估算恢复度</th>
              <th scope="col">当前判断</th>
            </tr>
          </thead>
          <tbody>
            {SMOKING_RECOVERY_ROWS.map((row) => (
              <tr key={row.system}>
                <th scope="row">{row.system}</th>
                <td>
                  {row.recovery}
                  <div
                    className={`health-recovery-meter${row.visual === null ? ' is-unavailable' : ''}`}
                    aria-hidden="true"
                  >
                    <span
                      style={
                        row.visual !== null
                          ? ({
                              '--recovery-width': `${row.visual}%`,
                            } as CSSProperties)
                          : undefined
                      }
                    />
                  </div>
                </td>
                <td>{row.judgment}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
