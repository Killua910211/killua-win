'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';

const STEP_INTERVAL_MS = 120;
// 全页只有这一个查看器，用固定 id。useId 在这套 RSC 结构下服务端和客户端
// 算出的前缀不一样，水合时会报属性对不上。
const RANGE_ID = 'aligner-stage-range';

type AlignerViewId = 'front' | 'upper' | 'lower';

type AlignerView = {
  id: AlignerViewId;
  label: string;
  english: string;
  caption: string;
  /** 这一副牙要走的步数：下牙 15 步就到位，上牙和正面走满 30 步。 */
  stages: number;
  /** 裁切后的实际像素，用来固定画面比例，换步、换视角时画面不位移。 */
  width: number;
  height: number;
  /**
   * 画框的最大宽度。正面是横幅，撑满 980 也只有 600 出头高；上下牙接近正方，
   * 同样撑满就有 900～970 高，一屏装不下。按这里的上限收一收，三个视角的
   * 画框高度都落在 600 上下，换视角时版面也不跳。
   */
  maxWidth: number;
};

// 三个视角各自裁切，比例不同；同一视角的各步共用一个裁切框，所以拖动时画面不会跳。
const ALIGNER_VIEWS: readonly AlignerView[] = [
  {
    id: 'front',
    label: '正面',
    english: 'Front',
    caption: '上下牙咬合的正面',
    stages: 30,
    width: 635,
    height: 391,
    maxWidth: 980,
  },
  {
    id: 'upper',
    label: '上牙',
    english: 'Upper',
    caption: '上颌，从咬合面看',
    stages: 30,
    width: 618,
    height: 613,
    maxWidth: 620,
  },
  {
    id: 'lower',
    label: '下牙',
    english: 'Lower',
    caption: '下颌，从咬合面看。下牙只要 15 副，走到第 15 步就到位了。',
    stages: 15,
    width: 636,
    height: 588,
    maxWidth: 660,
  },
];

function stageName(stage: number) {
  return String(stage).padStart(2, '0');
}

function frameSource(view: AlignerViewId, stage: number) {
  return `/health/aligner/${view}/stage-${stageName(stage)}.webp`;
}

function prefersReducedMotion() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function viewById(id: AlignerViewId) {
  return ALIGNER_VIEWS.find((item) => item.id === id) ?? ALIGNER_VIEWS[0];
}

/**
 * 矫正方案的逐步查看器。
 *
 * 一个视角的所有帧一次性挂进 DOM，靠 opacity 切换当前帧：拖动进度条时
 * 不换 src，也就不会在换图的瞬间闪一下。代价是这一视角要取十几到三十张图，
 * 所以只挂载用户真的看过的视角（点开后保留），其余视角不进 DOM。
 *
 * 图片带 loading="lazy"：这一段在页面最底部，滚动到附近才开始取图。
 */
export function AlignerStages() {
  const [view, setView] = useState<AlignerViewId>('front');
  const [mountedViews, setMountedViews] = useState<readonly AlignerViewId[]>(['front']);
  const [stage, setStage] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [loadedCount, setLoadedCount] = useState<Partial<Record<AlignerViewId, number>>>({});

  const containerRef = useRef<HTMLDivElement>(null);
  // 已经加载完的帧。图片若已在缓存里，onLoad 可能在水合前就发生过，
  // 所以 ref 回调里再按 img.complete 补一次，这个集合负责去重。
  const loadedFramesRef = useRef(new Set<string>());
  const loadedCountRef = useRef<Partial<Record<AlignerViewId, number>>>({});
  const viewRef = useRef<AlignerViewId>('front');
  const inViewRef = useRef(false);
  const autoPlayedRef = useRef(false);

  const activeView = viewById(view);
  const activeLoaded = loadedCount[view] ?? 0;
  const activeReady = activeLoaded >= activeView.stages;

  // 滚到这一段、图也齐了，就自动走一遍第 1 步到最后一步，让人一眼看懂这是什么。
  // 只走一次；用户先动过手，或系统要求减少动态效果，就不走。
  const maybeAutoPlay = useCallback(() => {
    if (autoPlayedRef.current || !inViewRef.current) return;
    const current = viewById(viewRef.current);
    if ((loadedCountRef.current[current.id] ?? 0) < current.stages) return;
    autoPlayedRef.current = true;
    if (prefersReducedMotion()) return;
    setStage(1);
    setPlaying(true);
  }, []);

  const markLoaded = useCallback((viewId: AlignerViewId, index: number) => {
    const key = `${viewId}:${index}`;
    if (loadedFramesRef.current.has(key)) return;
    loadedFramesRef.current.add(key);
    const next = (loadedCountRef.current[viewId] ?? 0) + 1;
    loadedCountRef.current[viewId] = next;
    setLoadedCount((previous) => ({ ...previous, [viewId]: next }));
    maybeAutoPlay();
  }, [maybeAutoPlay]);

  const noteInteraction = useCallback(() => {
    autoPlayedRef.current = true;
  }, []);

  // 换视角时把步数收进新视角的范围：在正面第 25 步切到下牙，下牙那时已经
  // 停在自己的第 15 步，所以收到 15 正好是同一时刻的状态。
  const selectView = useCallback((next: AlignerViewId) => {
    noteInteraction();
    setPlaying(false);
    viewRef.current = next;
    setView(next);
    setStage((current) => Math.min(current, viewById(next).stages));
    setMountedViews((previous) => (previous.includes(next) ? previous : [...previous, next]));
  }, [noteInteraction]);

  const goToStage = useCallback((next: number) => {
    noteInteraction();
    setPlaying(false);
    setStage(Math.min(viewById(viewRef.current).stages, Math.max(1, next)));
  }, [noteInteraction]);

  const togglePlay = useCallback(() => {
    noteInteraction();
    setPlaying((previous) => {
      if (previous) return false;
      // 停在终点时再按播放，从头走一遍，而不是原地不动。
      setStage((current) => (current >= viewById(viewRef.current).stages ? 1 : current));
      return true;
    });
  }, [noteInteraction]);

  // 播放：一步一个 timeout，走到最后一步自己停下。
  useEffect(() => {
    const total = activeView.stages;
    if (!playing || stage >= total) return;
    const timer = window.setTimeout(() => {
      setStage((current) => Math.min(total, current + 1));
      if (stage + 1 >= total) setPlaying(false);
    }, STEP_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [playing, stage, activeView.stages]);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      inViewRef.current = true;
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        inViewRef.current = true;
        observer.disconnect();
        maybeAutoPlay();
      },
      { threshold: 0.3 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [maybeAutoPlay]);

  // 0 → 1 的无单位比例。进度条的填充要按把手实际能走的距离算：
  // 两端各有半个把手（8px）走不到，直接用百分比会和下面的刻度错开。
  const progressStyle = {
    '--aligner-progress': `${(stage - 1) / (activeView.stages - 1)}`,
  } as CSSProperties;

  return (
    <div className="aligner-viewer" ref={containerRef}>
      <div className="aligner-toolbar">
        <div className="aligner-views" role="group" aria-label="矫正视角">
          {ALIGNER_VIEWS.map((item) => (
            <button
              aria-pressed={item.id === view}
              className="aligner-view-button"
              key={item.id}
              onClick={() => selectView(item.id)}
              type="button"
            >
              <b>{item.label}</b>
              <span lang="en">{item.english}</span>
            </button>
          ))}
        </div>
        <p className="aligner-stage-readout">
          <span lang="en">Stage</span>
          <b>{stageName(stage)}</b>
          <span>/ {activeView.stages}</span>
        </p>
      </div>

      <div
        className="aligner-frame"
        style={{
          '--aligner-ratio': `${activeView.width} / ${activeView.height}`,
          '--aligner-frame-max': `${activeView.maxWidth}px`,
        } as CSSProperties}
      >
        {ALIGNER_VIEWS.filter((item) => mountedViews.includes(item.id)).map((item) => (
          <div
            aria-label={`${item.label}视角，第 ${Math.min(stage, item.stages)} 步，共 ${item.stages} 步`}
            className="aligner-plate"
            hidden={item.id !== view}
            key={item.id}
            role="img"
          >
            {Array.from({ length: item.stages }, (unused, index) => index + 1).map((frame) => (
              // 固定尺寸的静态图，Workers 上没有图片优化服务，用原生 img 直接发。
              // eslint-disable-next-line @next/next/no-img-element
              <img
                alt=""
                className={frame === Math.min(stage, item.stages) ? 'is-current' : undefined}
                decoding="async"
                height={item.height}
                key={frame}
                loading="lazy"
                onLoad={() => markLoaded(item.id, frame)}
                ref={(element) => {
                  if (element?.complete) markLoaded(item.id, frame);
                }}
                src={frameSource(item.id, frame)}
                width={item.width}
              />
            ))}
          </div>
        ))}
        {activeReady ? null : (
          <p className="aligner-loading" lang="en">
            Loading {activeLoaded} / {activeView.stages}
          </p>
        )}
      </div>

      <div className="aligner-controls">
        <button
          aria-label="上一步"
          className="aligner-step-button"
          disabled={stage <= 1}
          onClick={() => goToStage(stage - 1)}
          type="button"
        >
          <span aria-hidden="true">←</span>
        </button>

        <div className="aligner-rail" style={progressStyle}>
          <label className="visually-hidden" htmlFor={RANGE_ID}>
            矫正步骤
          </label>
          <input
            aria-valuetext={`第 ${stage} 步，共 ${activeView.stages} 步`}
            className="aligner-range"
            id={RANGE_ID}
            max={activeView.stages}
            min={1}
            onChange={(event) => goToStage(Number(event.target.value))}
            step={1}
            type="range"
            value={stage}
          />
          <div className="aligner-ticks" aria-hidden="true">
            {Array.from({ length: activeView.stages }, (unused, index) => index + 1).map((frame) => (
              <span className={frame <= stage ? 'is-passed' : undefined} key={frame} />
            ))}
          </div>
          <div className="aligner-rail-ends" aria-hidden="true">
            <span>起点</span>
            <span>终点</span>
          </div>
        </div>

        <button
          aria-label="下一步"
          className="aligner-step-button"
          disabled={stage >= activeView.stages}
          onClick={() => goToStage(stage + 1)}
          type="button"
        >
          <span aria-hidden="true">→</span>
        </button>

        <button className="aligner-play-button" onClick={togglePlay} type="button">
          <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
          <b>{playing ? '暂停' : '播放'}</b>
        </button>
      </div>

      <p className="aligner-caption">{activeView.caption}</p>
    </div>
  );
}
