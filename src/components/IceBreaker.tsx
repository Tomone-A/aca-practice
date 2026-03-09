import { useState } from 'react';
import { RefreshCw } from 'lucide-react';

interface IceBreakerProps {
  onComplete: () => void;
}

const questions = [
  '最近のヘビロテ曲を1つ教えて!',
  '一番直近で聴いた曲は?',
  '最近カラオケで歌った曲を1つ教えて!',
  '今カラオケで歌いたい曲を教えて!',
  '今やってみたいパートはある?',
  'あなたがリードを歌いたい曲を1つ教えて!',
  '最近気になるアカペラバンドについて教えて!',
  '最近ライブに行った/行きたいアーティストを教えて!',
  '最近新しく好きになった曲を教えて!',
  '最近演奏して楽しかった曲は?',
  '今日、頭から離れない曲（脳内ループしている曲）はある?',
  '練習に向かう途中でテンションを上げるために聴く曲は?',
  'ハモリが綺麗で好きなアーティストや曲を1つ教えて!',
  '今、季節モノの曲を1曲やるなら何?',
];

function IceBreaker({ onComplete }: IceBreakerProps) {
  const [currentQuestion, setCurrentQuestion] = useState(() => {
    const randomIndex = Math.floor(Math.random() * questions.length);
    return questions[randomIndex];
  });

  const getNewQuestion = () => {
    let newQuestion = currentQuestion;
    // 同じ質問が連続しないようにする
    while (newQuestion === currentQuestion) {
      const randomIndex = Math.floor(Math.random() * questions.length);
      newQuestion = questions[randomIndex];
    }
    setCurrentQuestion(newQuestion);
  };

  return (
    <div>
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          練習開始
        </h2>
        <p className="text-sm text-gray-600">
          まずはバンドメンバーに挨拶！
        </p>
      </div>

      <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-8 mb-6 min-h-[200px] flex items-center justify-center">
        <p className="text-2xl font-semibold text-gray-800 text-center leading-relaxed">
          {currentQuestion}
        </p>
      </div>

      <div className="flex flex-col gap-3 mb-6">
        <button
          onClick={getNewQuestion}
          className="flex items-center justify-center gap-2 w-full py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold transition-colors"
        >
          <RefreshCw className="w-5 h-5" />
          別の質問を表示
        </button>
      </div>

      <div className="pt-6 border-t">
        <button
          onClick={onComplete}
          className="w-full py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold transition-colors mb-4"
        >
          次のステップへ進む
        </button>
        <p className="text-xs text-gray-500 text-center">
          💡 全員が話し終わったら、次のステップに進みましょう
        </p>
      </div>
    </div>
  );
}

export default IceBreaker;
