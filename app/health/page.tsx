import type { CSSProperties } from 'react';
import { SiteFooter } from '@/app/components/site-footer';
import { SiteHeader } from '@/app/components/site-header';
import { SectionNav } from '@/app/components/section-nav';
import { PageHero } from '@/app/components/page-hero';
import { SmokingStreak } from './smoking-streak';
import { LifeProgress } from './life-progress';
import { SmokingRecoveryTimeline } from './smoking-recovery';
import { AlignerStages } from './aligner-stages';
import { AlignerSchedule } from './aligner-schedule';
import {
  getHealthLifeProgressSnapshot,
  getHealthWeeklyAverageDisplay,
  HEALTH_NUTRITION_COVERAGE,
  HEALTH_SUPPLEMENTS,
  HEALTH_SMOKING_RECORD,
  HEALTH_TRENDS,
  getHealthNutritionReferenceLabel,
  getHealthNutritionReferenceStatus,
  getHealthNutritionUpperLimitStatus,
} from '@/app/lib/health';
import { getAlignerScheduleSnapshot } from '@/app/lib/aligner';
import { formatHealthWindow, getHealthWeeklyAverages } from '@/app/lib/health-live';
import { buildMetadata } from '@/app/lib/metadata';

export const metadata = buildMetadata({
  title: 'Health',
  description: '从 Apple Health 每日同步的公开健康读数：活动、睡眠、恢复、体能趋势与每日营养补充记录。',
  path: '/health',
});

// 首屏的两个计时器都以服务端当前时间为基准，7 日均值每次请求从 D1 现算；
// 不缓存页面，避免旧读数停留在边缘缓存中。
export const revalidate = 0;

function formatValue(value: number, precision: number) {
  return value.toLocaleString('zh-CN', {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  });
}

export default async function HealthPage() {
  // 同一次服务端渲染的时间同时作为已存活时间、戒烟计时和 7 日窗口的基准，
  // 避免客户端接管前出现“计算中…”或几个读数基准不一致。
  const lifeProgressSnapshot = getHealthLifeProgressSnapshot();
  const initialNowMilliseconds = lifeProgressSnapshot.asOfMilliseconds;
  const weekly = await getHealthWeeklyAverages(initialNowMilliseconds);
  // 换牙套的日程按天走，和上面两个计时器共用同一个服务端时刻。
  const alignerSchedule = getAlignerScheduleSnapshot(initialNowMilliseconds);

  return (
    <>
      <SiteHeader current="health" />

      <main id="main" className="health-page">
        <PageHero
          description="记录活动、睡眠、恢复与体能的长期变化。从日常读数里，看见身体的节奏。"
          eyebrow="Apple Health / 公开视图"
          label="Health readout"
          number="01"
          title={<>BODY,<br />IN DAILY<br /><span className="outline">MOTION.</span></>}
          titleId="health-title"
        />

        <SectionNav
          label="健康页分区"
          items={[
            { href: '#health-timeline', label: '时间线' },
            { href: '#health-snapshot', label: '一周均值' },
            { href: '#health-trends', label: '长期趋势' },
            { href: '#health-nutrition', label: '补剂' },
            { href: '#health-aligner', label: '牙齿矫正' },
          ]}
        />

        <section id="health-timeline" className="health-smoking-section" aria-label="个人时间线">
          <div className="section-label" lang="en">
            <span>02</span>
            <span>Personal timeline</span>
          </div>
          <div className="health-section-body">
            <p className="eyebrow">Milestones / 长期变化</p>
            <div className="health-memorial-stack">
              <div className="health-memorial-grid">
                <article className="health-life-card" aria-labelledby="health-life-heading">
                  <div className="health-life-heading">
                    <span className="health-milestone-label" aria-hidden="true">
                      <b>01</b>
                      <span>Life</span>
                    </span>
                    <h2 id="health-life-heading">已存活时间</h2>
                  </div>
                  <LifeProgress snapshot={lifeProgressSnapshot} />
                </article>
                <article className="health-smoking-card" aria-labelledby="health-smoking-heading">
                  <div className="health-smoking-heading">
                    <span className="health-milestone-label" aria-hidden="true">
                      <b>02</b>
                      <span>Quit</span>
                    </span>
                    <h2 id="health-smoking-heading">戒烟记录</h2>
                  </div>
                  <dl className="health-smoking-grid">
                    <div className="health-smoking-streak">
                      <dt>当前连续戒烟</dt>
                      <SmokingStreak
                        lastSmokingAtISO={HEALTH_SMOKING_RECORD.lastSmokingAtISO}
                        initialNowMilliseconds={initialNowMilliseconds}
                      />
                    </div>
                    <div>
                      <dt>最后一支烟</dt>
                      <dd>{HEALTH_SMOKING_RECORD.lastSmokingAt}</dd>
                    </div>
                  </dl>
                </article>
              </div>
              <SmokingRecoveryTimeline />
            </div>
          </div>
        </section>

        <section id="health-snapshot" className="health-snapshot" aria-labelledby="health-snapshot-heading">
          <div className="section-label" lang="en">
            <span>03</span>
            <span>Seven-day averages</span>
          </div>
          <div className="health-section-body">
            {/* 数据周期并进眉题，不另起段落：同步每周一次，读者要知道这 7 天是哪 7 天。 */}
            <p className="eyebrow">
              7 日均值{weekly.window ? ` · ${formatHealthWindow(weekly.window)}` : ''}
            </p>
            <h2 id="health-snapshot-heading">身体的日常节奏。</h2>
            <dl className="health-kpi-grid">
              {weekly.items.map((item) => {
                const display = getHealthWeeklyAverageDisplay(item);
                return (
                  <div className={`health-kpi is-${item.status}`} key={item.label}>
                    <dt>{item.label}</dt>
                    <dd>
                      <span className="health-kpi-value">
                        {display.value}
                        {display.unit ? <span className="health-kpi-unit">{display.unit}</span> : null}
                      </span>
                    </dd>
                    <p>
                      {item.validDays ?? '—'} / {item.totalDays} {item.sampleUnit}覆盖
                    </p>
                    {display.note ? <p className="health-kpi-note">{display.note}</p> : null}
                  </div>
                );
              })}
            </dl>
          </div>
        </section>

        <section id="health-trends" className="health-trends" aria-labelledby="health-trends-heading">
          <div className="section-label light" lang="en">
            <span>04</span>
            <span>Long view</span>
          </div>
          <div className="health-section-body">
            <p className="eyebrow health-trends-eyebrow">2021 → 2026</p>
            <h2 id="health-trends-heading">把变化放回几年的时间里。</h2>

            <div className="health-trend-grid">
              {HEALTH_TRENDS.map((trend) => {
                const max = Math.max(...trend.points.map((point) => point.value));
                const chartStyle = {
                  '--trend-count': trend.points.length,
                } as CSSProperties;

                return (
                  <article className="health-trend-card" key={trend.label}>
                    <div className="health-trend-heading">
                      <h3>{trend.label}</h3>
                      <span>{trend.unit}</span>
                    </div>
                    <div className="health-year-chart" style={chartStyle} aria-hidden="true">
                      {trend.points.map((point, index) => {
                        const barStyle = {
                          '--bar-height': `${Math.max(10, (point.value / max) * 100)}%`,
                        } as CSSProperties;

                        return (
                          <div className="health-year-column" key={point.year}>
                            <span className="health-year-value">
                              {formatValue(point.value, trend.precision)}
                            </span>
                            <span className="health-year-rail">
                              <span
                                className={index === trend.points.length - 1 ? 'is-current' : undefined}
                                style={barStyle}
                              />
                            </span>
                            <span className="health-year-label">
                              {point.year}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <dl className="visually-hidden">
                      {trend.points.map((point) => (
                        <div key={point.year}>
                          <dt>{point.year}</dt>
                          <dd>
                            {formatValue(point.value, trend.precision)} {trend.unit}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="health-nutrition" className="health-nutrition" aria-label="补剂方案与每日营养覆盖">
          <div className="section-label" lang="en">
            <span>05</span>
            <span>Supplements</span>
          </div>
          <div className="health-section-body">
            <section className="health-recovery health-nutrition-coverage" aria-labelledby="health-nutrition-heading">
              <div className="health-recovery-heading">
                <div>
                  <h3 id="health-nutrition-heading">补剂的每日营养覆盖</h3>
                </div>
              </div>
              <p className="health-nutrition-footnote">
                仅统计本页列出的补充摄入，不包含基础饮食；达到参考量不等于全天营养充足。
              </p>
              <div className="health-recovery-table-wrap">
                <table className="health-recovery-table">
                  <caption className="visually-hidden">补剂每日营养摄入、参考量与耐容上限量</caption>
                  <thead>
                    <tr>
                      <th scope="col">营养素</th>
                      <th scope="col">当前摄入 / 参考量</th>
                      <th scope="col">状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {HEALTH_NUTRITION_COVERAGE.map((item) => {
                      const referenceStatus = getHealthNutritionReferenceStatus(item);
                      const upperLimitStatus = getHealthNutritionUpperLimitStatus(item);

                      return (
                        <tr key={item.nutrient}>
                          <th scope="row">{item.nutrient}</th>
                          <td>
                            <strong className="health-nutrition-amount">{item.intake.display}</strong>
                            <div className="health-nutrition-detail">
                              {referenceStatus.progress !== null ? (
                                <div className="health-recovery-meter" aria-hidden="true">
                                  <span
                                    style={{ '--recovery-width': `${referenceStatus.progress * 100}%` } as CSSProperties}
                                  />
                                </div>
                              ) : null}
                              <small className="health-nutrition-intake">
                                {getHealthNutritionReferenceLabel(item.reference.type)} {item.reference.display}
                              </small>
                              {upperLimitStatus ? (
                                <small className={`health-nutrition-upper-limit is-${upperLimitStatus.tone}`}>
                                  {upperLimitStatus.label}
                                  {item.upperLimit?.note ? `（${item.upperLimit.note}）` : ''}
                                </small>
                              ) : null}
                            </div>
                          </td>
                          <td>
                            <span className="health-nutrition-status">{referenceStatus.label}</span>
                            {item.comparisonNote ? <small>{item.comparisonNote}</small> : null}
                            {upperLimitStatus?.tone === 'warning' ? <small className="is-warning">接近耐容上限</small> : null}
                            {upperLimitStatus?.tone === 'danger' ? <small className="is-danger">超过耐容上限</small> : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="health-supplement-grid">
              {HEALTH_SUPPLEMENTS.map((supplement) => (
                <article className="health-supplement-card" key={supplement.name}>
                  <div className="health-supplement-heading">
                    <h3>{supplement.name}</h3>
                    <span>{supplement.amount}</span>
                  </div>
                  <p className="health-supplement-role">{supplement.role}</p>
                  <dl className="health-supplement-details">
                    {supplement.details.map((detail) => (
                      <div key={detail.label}>
                        <dt>{detail.label}</dt>
                        <dd>{detail.text}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
              ))}
            </div>
          </div>
        </section>


        <section id="health-aligner" className="health-aligner" aria-labelledby="health-aligner-heading">
          <div className="section-label light" lang="en">
            <span>06</span>
            <span>Aligner</span>
          </div>
          <div className="health-section-body">
            <p className="eyebrow health-aligner-eyebrow">Orthodontics / 隐形矫正</p>
            <h2 id="health-aligner-heading">把牙齿挪回该在的位置。</h2>
            <p className="health-section-lede">
              上牙 30 副，下牙 15 副。三个视角各一组：正面咬合、上颌咬合面、下颌咬合面。
              拖动进度条，或者直接按播放，看牙齿一步步挪到位。
            </p>
            <AlignerStages />
            <p className="health-aligner-footnote">
              这些是矫正方案导出的逐步模拟图，不是口内照片：每一步画的是牙套计划中该步的牙齿位置，
              图上的编号与标记来自方案本身。
            </p>
            <AlignerSchedule snapshot={alignerSchedule} />
          </div>
        </section>

      </main>

      <SiteFooter />
    </>
  );
}
