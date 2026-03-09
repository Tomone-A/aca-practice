import { useState, useRef, useEffect } from 'react';
import { Volume2, Mic, Square, Play, Download, Pause } from 'lucide-react';

interface CadencePracticeProps {
  onComplete: () => void;
}

// 音階の周波数定義
const NOTE_FREQUENCIES: Record<string, number> = {
  'C3': 130.81,
  'F3': 174.61,
  'G3': 196.00,
  'G2': 98.00,
  'B3': 246.94,
  'C4': 261.63,
  'D4': 293.66,
  'E4': 329.63,
  'F4': 349.23,
  'G4': 392.00,
  'A4': 440.00,
};

// 各パートのコード進行
const PART_PROGRESSIONS: Record<string, string[]> = {
  '1st': ['G4', 'A4', 'G4', 'G4', 'G4'],
  '2nd': ['E4', 'F4', 'E4', 'D4', 'E4'],
  '3rd': ['C4', 'C4', 'C4', 'B3', 'C4'],
  'Bass': ['C3', 'F3', 'G3', 'G2', 'C3'],
};

interface Part {
  name: string;
  displayName: string;
  color: string;
}

const parts: Part[] = [
  { name: '1st', displayName: '1st', color: 'bg-blue-500' },
  { name: '2nd', displayName: '2nd', color: 'bg-green-500' },
  { name: '3rd', displayName: '3rd', color: 'bg-yellow-500' },
  { name: 'Bass', displayName: 'Bass', color: 'bg-purple-500' },
];

function CadencePractice({ onComplete }: CadencePracticeProps) {
  const [bpm, setBpm] = useState(70);
  const [isMetronomeRunning, setIsMetronomeRunning] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playingPart, setPlayingPart] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const metronomeIntervalRef = useRef<number | null>(null);
  const progressionTimeoutsRef = useRef<number[]>([]);
  const progressionOscillatorRef = useRef<OscillatorNode | null>(null);
  const progressionGainRef = useRef<GainNode | null>(null);

  const beatDuration = 60000 / bpm;

  // 単音を鳴らす
  const playTone = (frequency: number, duration: number = 1) => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
    }

    const ctx = audioContextRef.current;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';
    gainNode.gain.value = 0.3;

    oscillator.start();
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
    oscillator.stop(ctx.currentTime + duration);
  };

  // メトロノーム音を鳴らす
  const playMetronomeClick = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
    }

    const ctx = audioContextRef.current;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.frequency.value = 440;
    gainNode.gain.value = 0.3;

    oscillator.start();
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
    oscillator.stop(ctx.currentTime + 0.1);
  };

  // メトロノーム開始/停止
  const toggleMetronome = () => {
    if (isMetronomeRunning) {
      if (metronomeIntervalRef.current) {
        clearInterval(metronomeIntervalRef.current);
        metronomeIntervalRef.current = null;
      }
      setIsMetronomeRunning(false);
    } else {
      playMetronomeClick();
      metronomeIntervalRef.current = window.setInterval(() => {
        playMetronomeClick();
      }, beatDuration);
      setIsMetronomeRunning(true);
    }
  };

  // コード進行を再生（持続音）
  const playProgression = (partName: string) => {
    const progression = PART_PROGRESSIONS[partName];
    if (!progression) return;

    // 既に再生中の音があれば停止
    if (progressionOscillatorRef.current) {
      progressionOscillatorRef.current.stop();
      progressionOscillatorRef.current = null;
      progressionGainRef.current = null;
    }

    // 既存のタイムアウトをクリア
    progressionTimeoutsRef.current.forEach(clearTimeout);
    progressionTimeoutsRef.current = [];

    setPlayingPart(partName);

    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
    }

    const ctx = audioContextRef.current;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    // Oscillatorの設定（triangleまたはsine）
    oscillator.type = 'triangle';

    // 音量を0から開始
    gainNode.gain.setValueAtTime(0, ctx.currentTime);

    // 最初の音の周波数を設定
    const firstFrequency = NOTE_FREQUENCIES[progression[0]];
    oscillator.frequency.setValueAtTime(firstFrequency, ctx.currentTime);

    // 各音に対して周波数と音量のエンベロープを設定
    progression.forEach((note, index) => {
      const frequency = NOTE_FREQUENCIES[note];
      const startTime = ctx.currentTime + index * 1.0;
      const sustainTime = startTime + 0.8; // 0.8秒間持続
      const endTime = startTime + 1.0; // 1秒で次の音へ

      // 周波数の設定
      oscillator.frequency.setValueAtTime(frequency, startTime);

      // 音量のエンベロープ
      // 1. 音の開始：即座に音量0.3に
      gainNode.gain.setValueAtTime(0.3, startTime);

      // 2. 0.8秒間は音量0.3を維持
      gainNode.gain.setValueAtTime(0.3, sustainTime);

      // 3. 残りの0.2秒で音量0にフェードアウト
      gainNode.gain.linearRampToValueAtTime(0, endTime);
    });

    // Oscillatorを開始
    oscillator.start();

    // 5秒後（progression.length秒後）に停止
    const totalDuration = progression.length * 1.0;
    oscillator.stop(ctx.currentTime + totalDuration);

    progressionOscillatorRef.current = oscillator;
    progressionGainRef.current = gainNode;

    // 再生終了後の処理
    const timeout = window.setTimeout(() => {
      setPlayingPart(null);
      progressionOscillatorRef.current = null;
      progressionGainRef.current = null;
    }, totalDuration * 1000);

    progressionTimeoutsRef.current.push(timeout);
  };

  // 録音開始
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setRecordedBlob(blob);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('録音開始に失敗しました:', error);
      alert('マイクへのアクセスが必要です');
    }
  };

  // 録音停止
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // 再生
  const playRecording = () => {
    if (recordedBlob && !isPlaying) {
      const url = URL.createObjectURL(recordedBlob);
      const audio = new Audio(url);
      audioRef.current = audio;

      audio.onended = () => {
        setIsPlaying(false);
        URL.revokeObjectURL(url);
      };

      audio.play();
      setIsPlaying(true);
    }
  };

  // 再生停止
  const stopPlaying = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
    }
  };

  // ダウンロード
  const downloadRecording = () => {
    if (recordedBlob) {
      const url = URL.createObjectURL(recordedBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cadence-practice-${new Date().getTime()}.webm`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (metronomeIntervalRef.current) {
        clearInterval(metronomeIntervalRef.current);
      }
      progressionTimeoutsRef.current.forEach(clearTimeout);
      if (progressionOscillatorRef.current) {
        try {
          progressionOscillatorRef.current.stop();
        } catch (e) {
          // すでに停止している場合のエラーを無視
        }
      }
    };
  }, []);

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-2">カデンツ練習</h2>
      <p className="text-sm text-gray-600 mb-6">
        基準音を確認して、和音を整えましょう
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
          onChange={(e) => {
            setBpm(Number(e.target.value));
            // BPM変更時にメトロノームが動いていたら再起動
            if (isMetronomeRunning) {
              if (metronomeIntervalRef.current) {
                clearInterval(metronomeIntervalRef.current);
              }
              metronomeIntervalRef.current = window.setInterval(() => {
                playMetronomeClick();
              }, 60000 / Number(e.target.value));
            }
          }}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>60</span>
          <span>80</span>
        </div>
      </div>

      {/* メトロノームボタン */}
      <div className="mb-6">
        <button
          onClick={toggleMetronome}
          className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-semibold transition-colors ${
            isMetronomeRunning
              ? 'bg-gray-700 hover:bg-gray-800 text-white'
              : 'bg-blue-500 hover:bg-blue-600 text-white'
          }`}
        >
          {isMetronomeRunning ? (
            <>
              <Pause className="w-5 h-5" />
              メトロノーム停止
            </>
          ) : (
            <>
              <Play className="w-5 h-5" />
              メトロノーム開始
            </>
          )}
        </button>
      </div>

      {/* パートボタン */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">
          各パートの音取り（コード進行）
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {parts.map((part) => (
            <button
              key={part.name}
              onClick={() => playProgression(part.name)}
              disabled={playingPart !== null && playingPart !== part.name}
              className={`${part.color} hover:opacity-90 disabled:opacity-50 text-white rounded-lg py-4 px-4 font-semibold transition-all active:scale-95 flex items-center justify-center gap-2 ${
                playingPart === part.name ? 'animate-pulse' : ''
              }`}
            >
              <Volume2 className="w-5 h-5" />
              {part.displayName}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-2">
          ※ 各ボタンをタップすると、1秒ごとにコード進行が再生されます
        </p>
      </div>

      {/* 録音機能 */}
      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">
          響きの確認（簡易録音）
        </h3>

        <div className="flex gap-2 mb-3">
          {!isRecording ? (
            <button
              onClick={startRecording}
              disabled={isPlaying}
              className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 disabled:bg-gray-400 text-white rounded-lg font-semibold transition-colors flex-1"
            >
              <Mic className="w-5 h-5" />
              録音開始
            </button>
          ) : (
            <button
              onClick={stopRecording}
              className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-800 text-white rounded-lg font-semibold transition-colors flex-1 animate-pulse"
            >
              <Square className="w-5 h-5" />
              録音停止
            </button>
          )}
        </div>

        {recordedBlob && (
          <div className="flex gap-2">
            {!isPlaying ? (
              <button
                onClick={playRecording}
                className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold transition-colors flex-1"
              >
                <Play className="w-5 h-5" />
                再生
              </button>
            ) : (
              <button
                onClick={stopPlaying}
                className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-800 text-white rounded-lg font-semibold transition-colors flex-1"
              >
                <Square className="w-5 h-5" />
                停止
              </button>
            )}
            <button
              onClick={downloadRecording}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold transition-colors"
            >
              <Download className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      {/* 次へボタン */}
      <div className="pt-4 border-t">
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

export default CadencePractice;
