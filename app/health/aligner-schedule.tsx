import type { CSSProperties } from 'react';
import type { AlignerScheduleSnapshot } from '@/app/lib/aligner';

const STATE_LABEL = {
  done: '已戴完',
  current: '正在戴',
  upcoming: '未开始',
} as const;

/**
 * 换牙套的日程与进度。
 *
 * 整块都是服务端渲染：日期按天走，页面本来就每次请求现算（revalidate = 0），
 * 不需要在客户端再跑一个计时器，也就不用为这一段发 JS。
 */
export function AlignerSchedule({ snapshot }: { snapshot: AlignerScheduleSnapshot }) {
  const percentLabel = `${snapshot.percent.toFixed(1)}%`;
  const progressStyle = { '--aligner-done': `${snapshot.percent}%` } as CSSProperties;
  const currentLabel = snapshot.currentStage === null
    ? '已全部戴完'
    : `第 ${snapshot.currentStage} 副`;
  const currentNote = snapshot.currentEndShort === null
    ? `${snapshot.finishLong}收尾`
    : `戴到 ${snapshot.currentEndShort}`;
  // 中文整句写成模板字符串：JSX 里换行会在断行处塞一个空格，中文里看得出来。
  const lede = `${snapshot.startLong}戴上第 1 副，每 ${snapshot.daysPerStage} 天换一副，共 ${snapshot.totalStages} 副。起点是周四，所以每次换牙套都落在周四，整个疗程 ${snapshot.totalDays} 天。`;
  const tableCaption = `换牙套日程，每 ${snapshot.daysPerStage} 天一副，表中列出第 1、5、10、15、20、25、30 副的起止日期`;
  const lowerNote = `下牙的方案只有 ${snapshot.lowerStages} 副，走到第 ${snapshot.lowerStages} 副就到位，正好是 ${snapshot.lowerFinishLong}，和整个疗程的一半是同一天。`;

  return (
    <section className="aligner-schedule" aria-labelledby="aligner-schedule-heading">
      <h3 id="aligner-schedule-heading">换牙套的日程</h3>
      <p className="aligner-schedule-lede">{lede}</p>

      <div className="aligner-progress">
        <p className="aligner-progress-title">牙套矫正进度</p>
        <p className="aligner-progress-value">{percentLabel}</p>
        <div
          aria-label={`矫正进度 ${percentLabel}，已过 ${snapshot.elapsedDays} 天，共 ${snapshot.totalDays} 天`}
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={Number(snapshot.percent.toFixed(1))}
          className="aligner-progress-track"
          role="progressbar"
          style={progressStyle}
        >
          <span className="aligner-progress-fill" aria-hidden="true" />
          <span className="aligner-progress-half" aria-hidden="true" />
        </div>
        <div className="aligner-progress-axis" aria-hidden="true">
          <span>{snapshot.startShort}</span>
          <span>{snapshot.halfShort} · 50%</span>
          <span>{snapshot.finishShort}</span>
        </div>
        <dl className="aligner-progress-stats">
          <div>
            <dt>当前牙套</dt>
            <dd>{currentLabel}<span>{currentNote}</span></dd>
          </div>
          <div>
            <dt>总矫正周期</dt>
            <dd>{snapshot.totalDays} 天<span>{snapshot.startShort} → {snapshot.finishShort}</span></dd>
          </div>
          <div>
            <dt>剩余时间</dt>
            <dd>{snapshot.remainingDays} 天<span>已经过去 {snapshot.elapsedDays} 天</span></dd>
          </div>
        </dl>
      </div>

      <table className="aligner-schedule-table">
        <caption className="visually-hidden">{tableCaption}</caption>
        <thead>
          <tr>
            <th scope="col">牙套</th>
            <th scope="col">开始日期</th>
            <th scope="col">戴完日期</th>
            <th scope="col">状态</th>
          </tr>
        </thead>
        <tbody>
          {snapshot.milestones.map((item) => (
            <tr
              aria-current={item.state === 'current' ? 'true' : undefined}
              data-state={item.state}
              key={item.stage}
            >
              <th scope="row">第 {item.stage} 副</th>
              <td><time dateTime={item.startIso}>{item.startLabel}</time></td>
              <td><time dateTime={item.endIso}>{item.endLabel}</time></td>
              <td>{STATE_LABEL[item.state]}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="aligner-schedule-marks">
        <li>
          <span>完成一半</span>
          <b>{snapshot.halfLong}</b>
        </li>
        <li>
          <span>开始最后一副</span>
          <b>{snapshot.lastStageStartLong}</b>
        </li>
        <li>
          <span>全部戴完</span>
          <b>{snapshot.finishLong}</b>
        </li>
      </ul>

      <p className="aligner-schedule-note">{lowerNote}</p>
    </section>
  );
}
