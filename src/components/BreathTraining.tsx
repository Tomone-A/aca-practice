import { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';

interface BreathTrainingProps {
  onComplete: () => void;
}

type Phase = 'countin' | 'exhale' | 'hold' | 'inhale';

interface PhaseConfig {
  name: string;
  beats: number;
  color: string;
  displayText: string;
}

const phases: Record<Phase, PhaseConfig> = {
  countin: { name: 'countin', beats: 4, color: '#6b7280', displayText: 'カウントイン' },
  exhale: { name: 'exhale', beats: 8, color: '#3b82f6', displayText: '吐く' },
  hold: { name: 'hold', beats: 3, color: '#eab308', displayText: '止める' },
  inhale: { name: 'inhale', beats: 1, color: '#f97316', displayText: '吸う' },
};

const TOTAL_BEATS = 12;
const COUNTIN_BEATS = 4;
const TOTAL_CYCLES = 4;

function BreathTraining({ onComplete }: BreathTrainingProps) {
  const [bpm, setBpm] = useState(80);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isCountIn, setIsCountIn] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [currentCycle, setCurrentCycle] = useState(1);
  const [isCompleted, setIsCompleted] = useState(false);
  const intervalRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const beatDuration = 60000 / bpm;

  // 現在のフェーズを計算
  const getCurrentPhase = (beat: number): Phase => {
    if (isCountIn) return 'countin';
    if (beat < phases.exhale.beats) return 'exhale';
    if (beat < phases.exhale.beats + phases.hold.beats) return 'hold';
    return 'inhale';
  };

  const currentPhase = getCurrentPhase(currentBeat);
  const phaseConfig = phases[currentPhase];

  // フェーズ内のビート数を計算
  const getPhaseProgress = (beat: number, phase: Phase): number => {
    if (phase === 'countin') return beat;
    if (phase === 'exhale') return beat;
    if (phase === 'hold') return beat - phases.exhale.beats;
    return beat - phases.exhale.beats - phases.hold.beats;
  };

  // メトロノーム音を鳴らす
  const playClick = (isAccent: boolean = false) => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
    }

    const ctx = audioContextRef.current;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    // アクセント（1拍目）は高い音
    oscillator.frequency.value = isAccent ? 880 : 440;
    gainNode.gain.value = 0.3;

    oscillator.start();
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
    oscillator.stop(ctx.currentTime + 0.1);
  };

  // トレーニング開始/停止
  const togglePlay = () => {
    if (!isPlaying) {
      // 初回起動またはリセット後の場合のみカウントインから開始
      if (currentBeat === 0 && currentCycle === 1 && !isCountIn) {
        setIsCountIn(true);
        setIsCompleted(false);
      }
      // それ以外（一時停止からの再開）は現在の状態を維持
    }
    setIsPlaying(!isPlaying);
  };

  // リセット
  const reset = () => {
    setIsPlaying(false);
    setIsCountIn(false);
    setCurrentBeat(0);
    setCurrentCycle(1);
    setIsCompleted(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  // メトロノームのタイマー
  useEffect(() => {
    if (isPlaying) {
      // 最初の音を鳴らす
      playClick(currentBeat === 0);

      intervalRef.current = window.setInterval(() => {
        setCurrentBeat((prevBeat) => {
          const nextBeat = prevBeat + 1;

          return nextBeat;
        });
      }, beatDuration);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isPlaying, beatDuration]);

  // ビートの変化を監視して音を鳴らす
  useEffect(() => {
    if (isPlaying && currentBeat > 0) {
      playClick(currentBeat === 0);
    }
  }, [currentBeat, isPlaying]);

  // ビートのカウントとフェーズ管理
  useEffect(() => {
    if (!isPlaying) return;

    // カウントイン中
    if (isCountIn && currentBeat >= COUNTIN_BEATS) {
      setIsCountIn(false);
      setCurrentBeat(0);
      return;
    }

    // 本編中
    if (!isCountIn && currentBeat >= TOTAL_BEATS) {
      setCurrentCycle((prevCycle) => {
        const nextCycle = prevCycle + 1;

        if (nextCycle > TOTAL_CYCLES) {
          // 全サイクル完了
          setIsPlaying(false);
          setIsCompleted(true);
          setCurrentBeat(0);
          return prevCycle;
        }

        setCurrentBeat(0);
        return nextCycle;
      });
    }
  }, [currentBeat, isPlaying, isCountIn]);

  // 円環の描画
  const renderCircle = () => {
    const radius = 120;
    const centerX = 150;
    const centerY = 150;
    const strokeWidth = 20;

    // カウントイン中は単色の円
    if (isCountIn) {
      const totalBeats = COUNTIN_BEATS;
      const ticks = Array.from({ length: totalBeats }, (_, i) => {
        const angle = (i / totalBeats) * 360 - 90;
        const rad = (angle * Math.PI) / 180;

        const innerRadius = radius - strokeWidth / 2 - 5;
        const outerRadius = radius - strokeWidth / 2 + 5;

        const x1 = centerX + innerRadius * Math.cos(rad);
        const y1 = centerY + innerRadius * Math.sin(rad);
        const x2 = centerX + outerRadius * Math.cos(rad);
        const y2 = centerY + outerRadius * Math.sin(rad);

        const isCurrent = i === currentBeat;

        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={isCurrent ? '#1f2937' : '#d1d5db'}
            strokeWidth={isCurrent ? 3 : 2}
            strokeLinecap="round"
          />
        );
      });

      const currentAngle = (currentBeat / totalBeats) * 360 - 90;
      const currentRad = (currentAngle * Math.PI) / 180;
      const indicatorX = centerX + radius * Math.cos(currentRad);
      const indicatorY = centerY + radius * Math.sin(currentRad);

      return (
        <svg width="300" height="300" viewBox="0 0 300 300">
          <circle
            cx={centerX}
            cy={centerY}
            r={radius}
            fill="none"
            stroke={phases.countin.color}
            strokeWidth={strokeWidth}
          />
          {ticks}
          <circle cx={indicatorX} cy={indicatorY} r={8} fill="#1f2937" />
        </svg>
      );
    }

    // 各フェーズのパスを生成
    const createArc = (
      startBeat: number,
      endBeat: number,
      color: string
    ): JSX.Element => {
      const startAngle = (startBeat / TOTAL_BEATS) * 360 - 90;
      const endAngle = (endBeat / TOTAL_BEATS) * 360 - 90;

      const startRad = (startAngle * Math.PI) / 180;
      const endRad = (endAngle * Math.PI) / 180;

      const x1 = centerX + radius * Math.cos(startRad);
      const y1 = centerY + radius * Math.sin(startRad);
      const x2 = centerX + radius * Math.cos(endRad);
      const y2 = centerY + radius * Math.sin(endRad);

      const largeArcFlag = endBeat - startBeat > TOTAL_BEATS / 2 ? 1 : 0;

      return (
        <path
          key={`${startBeat}-${endBeat}`}
          d={`M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      );
    };

    // 12個の目盛り
    const ticks = Array.from({ length: TOTAL_BEATS }, (_, i) => {
      const angle = (i / TOTAL_BEATS) * 360 - 90;
      const rad = (angle * Math.PI) / 180;

      const innerRadius = radius - strokeWidth / 2 - 5;
      const outerRadius = radius - strokeWidth / 2 + 5;

      const x1 = centerX + innerRadius * Math.cos(rad);
      const y1 = centerY + innerRadius * Math.sin(rad);
      const x2 = centerX + outerRadius * Math.cos(rad);
      const y2 = centerY + outerRadius * Math.sin(rad);

      const isCurrent = i === currentBeat;

      return (
        <line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={isCurrent ? '#1f2937' : '#d1d5db'}
          strokeWidth={isCurrent ? 3 : 2}
          strokeLinecap="round"
        />
      );
    });

    // 現在位置のインジケーター
    const currentAngle = (currentBeat / TOTAL_BEATS) * 360 - 90;
    const currentRad = (currentAngle * Math.PI) / 180;
    const indicatorX = centerX + radius * Math.cos(currentRad);
    const indicatorY = centerY + radius * Math.sin(currentRad);

    return (
      <svg width="300" height="300" viewBox="0 0 300 300">
        {/* 背景円 */}
        <circle
          cx={centerX}
          cy={centerY}
          r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={strokeWidth}
        />

        {/* フェーズごとの円弧 */}
        {createArc(0, phases.exhale.beats, phases.exhale.color)}
        {createArc(
          phases.exhale.beats,
          phases.exhale.beats + phases.hold.beats,
          phases.hold.color
        )}
        {createArc(
          phases.exhale.beats + phases.hold.beats,
          TOTAL_BEATS,
          phases.inhale.color
        )}

        {/* 目盛り */}
        {ticks}

        {/* 現在位置のドット */}
        <circle cx={indicatorX} cy={indicatorY} r={8} fill="#1f2937" />
      </svg>
    );
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-2">
        ブレストレーニング
      </h2>
      <p className="text-sm text-gray-600 mb-6">
        リズムに合わせて呼吸を整えましょう
      </p>

      {/* BPM調整 */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-semibold text-gray-700">BPM</label>
          <span className="text-2xl font-bold text-blue-600">{bpm}</span>
        </div>
        <input
          type="range"
          min="60"
          max="80"
          value={bpm}
          onChange={(e) => setBpm(Number(e.target.value))}
          disabled={isPlaying}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>60</span>
          <span>80</span>
        </div>
      </div>

      {/* 円環UI */}
      <div className="flex justify-center mb-6">{renderCircle()}</div>

      {/* 状態表示 */}
      <div className="text-center mb-6">
        <div
          className="text-5xl font-bold mb-2"
          style={{ color: phaseConfig.color }}
        >
          {phaseConfig.displayText}
        </div>
        <div className="text-2xl text-gray-600 mb-2">
          {getPhaseProgress(currentBeat, currentPhase) + 1} / {phaseConfig.beats}
        </div>
        {!isCountIn && (
          <div className="text-lg text-gray-500">
            {currentCycle} / {TOTAL_CYCLES} 周目
          </div>
        )}
        {isCompleted && (
          <div className="text-lg text-green-600 font-semibold mt-2">
            ✓ 完了しました！
          </div>
        )}
      </div>

      {/* コントロールボタン */}
      <div className="flex gap-4 justify-center mb-6">
        <button
          onClick={togglePlay}
          className="flex items-center gap-2 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold transition-colors"
        >
          {isPlaying ? (
            <>
              <Pause className="w-5 h-5" />
              一時停止
            </>
          ) : (
            <>
              <Play className="w-5 h-5" />
              開始
            </>
          )}
        </button>

        <button
          onClick={reset}
          className="flex items-center gap-2 px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          リセット
        </button>
      </div>

      {/* 次のステップへ進むボタン（常に表示） */}
      <div className="pt-6 border-t">
        <button
          onClick={onComplete}
          className="w-full py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold transition-colors"
        >
          次のステップへ進む
        </button>
      </div>
    </div>
  );
}

export default BreathTraining;
