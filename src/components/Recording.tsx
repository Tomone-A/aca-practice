import { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Download, CheckCircle } from 'lucide-react';

interface RecordingProps {
  onComplete: () => void;
}

// サポートされているMIMEタイプを取得
const getSupportedMimeType = (): string => {
  const types = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];

  for (const type of types) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }

  return 'audio/webm'; // デフォルト
};

// ファイル拡張子を取得
const getFileExtension = (mimeType: string): string => {
  if (mimeType.includes('mp4')) return 'mp4';
  if (mimeType.includes('ogg')) return 'ogg';
  return 'webm';
};

function Recording({ onComplete }: RecordingProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [mimeType, setMimeType] = useState<string>('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);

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

      // サポートされているMIMEタイプを取得
      const supportedMimeType = getSupportedMimeType();
      setMimeType(supportedMimeType);

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: supportedMimeType,
      });

      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      setRecordingTime(0);

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: supportedMimeType });
        setRecordedBlob(blob);
        stream.getTracks().forEach((track) => track.stop());
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      };

      mediaRecorder.start();
      setIsRecording(true);

      // タイマー開始
      timerRef.current = window.setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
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
      const timestamp = new Date()
        .toISOString()
        .replace(/[:.]/g, '-')
        .slice(0, -5);
      const extension = getFileExtension(mimeType);
      a.download = `acapella-practice-${timestamp}.${extension}`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  // 時間フォーマット
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-2">練習終了</h2>
      <p className="text-sm text-gray-600 mb-6">
        今日の成果を録音して保存しましょう
      </p>

      {/* 録音状態表示 */}
      <div className="mb-6 p-6 bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl">
        <div className="text-center">
          {isRecording ? (
            <>
              <div className="inline-block w-16 h-16 bg-red-500 rounded-full mb-4 animate-pulse flex items-center justify-center">
                <Mic className="w-8 h-8 text-white" />
              </div>
              <div className="text-3xl font-bold text-gray-800 mb-2">
                {formatTime(recordingTime)}
              </div>
              <p className="text-sm text-gray-600">録音中...</p>
            </>
          ) : recordedBlob ? (
            <>
              <div className="inline-block w-16 h-16 bg-green-500 rounded-full mb-4 flex items-center justify-center">
                <CheckCircle className="w-8 h-8 text-white" />
              </div>
              <p className="text-lg font-semibold text-gray-800 mb-2">
                録音完了
              </p>
              <p className="text-sm text-gray-600">
                {formatTime(recordingTime)}
              </p>
            </>
          ) : (
            <>
              <div className="inline-block w-16 h-16 bg-gray-300 rounded-full mb-4 flex items-center justify-center">
                <Mic className="w-8 h-8 text-gray-600" />
              </div>
              <p className="text-lg font-semibold text-gray-800 mb-2">
                録音準備完了
              </p>
              <p className="text-sm text-gray-600">
                録音ボタンを押して開始してください
              </p>
            </>
          )}
        </div>
      </div>

      {/* 録音コントロール */}
      <div className="mb-4">
        {!isRecording && !recordedBlob && (
          <button
            onClick={startRecording}
            className="flex items-center justify-center gap-2 w-full py-4 bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold transition-colors text-lg"
          >
            <Mic className="w-6 h-6" />
            録音開始
          </button>
        )}

        {isRecording && (
          <button
            onClick={stopRecording}
            className="flex items-center justify-center gap-2 w-full py-4 bg-gray-700 hover:bg-gray-800 text-white rounded-lg font-semibold transition-colors text-lg"
          >
            <Square className="w-6 h-6" />
            録音停止
          </button>
        )}

        {recordedBlob && (
          <div className="space-y-3">
            <div className="flex gap-3">
              {!isPlaying ? (
                <button
                  onClick={playRecording}
                  className="flex items-center justify-center gap-2 flex-1 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold transition-colors"
                >
                  <Play className="w-5 h-5" />
                  再生
                </button>
              ) : (
                <button
                  onClick={stopPlaying}
                  className="flex items-center justify-center gap-2 flex-1 py-3 bg-gray-700 hover:bg-gray-800 text-white rounded-lg font-semibold transition-colors"
                >
                  <Square className="w-5 h-5" />
                  停止
                </button>
              )}
              <button
                onClick={downloadRecording}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold transition-colors"
              >
                <Download className="w-5 h-5" />
                保存
              </button>
            </div>

            <button
              onClick={() => {
                setRecordedBlob(null);
                setRecordingTime(0);
              }}
              className="w-full py-2 text-sm text-gray-600 hover:text-gray-800 font-medium"
            >
              録り直す
            </button>
          </div>
        )}
      </div>

      {/* 完了ボタン */}
      <div className="pt-6 border-t mt-6">
        <button
          onClick={onComplete}
          className="w-full py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-lg font-semibold transition-colors"
        >
          練習を終了する
        </button>
      </div>

      <div className="mt-4">
        <p className="text-xs text-gray-500 text-center">
          💡 録音した音源はローカルに保存されます
        </p>
      </div>
    </div>
  );
}

export default Recording;
