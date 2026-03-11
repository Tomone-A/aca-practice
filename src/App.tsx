import { useState } from 'react';
import { CheckCircle2, Circle, X } from 'lucide-react';
import IceBreaker from './components/IceBreaker';
import BreathTraining from './components/BreathTraining';
import CadencePractice from './components/CadencePractice';
import Recording from './components/Recording';

type Step = 1 | 2 | 3 | 4;

interface StepConfig {
  id: Step;
  title: string;
  description: string;
}

const steps: StepConfig[] = [
  { id: 1, title: '練習開始', description: 'まずはアイスブレイク' },
  { id: 2, title: 'ブレストレーニング', description: '呼吸を合わせましょう' },
  { id: 3, title: 'カデンツ', description: '和音を確認しましょう' },
  { id: 4, title: '練習終了', description: '成果を記録しましょう' },
];

function App() {
  const [completedSteps, setCompletedSteps] = useState<Set<Step>>(new Set());
  const [openModal, setOpenModal] = useState<Step | null>(null);

  const handleStepComplete = (step: Step) => {
    setCompletedSteps(prev => new Set(prev).add(step));
    setOpenModal(null);
  };

  const handleStepClick = (step: Step) => {
    setOpenModal(step);
  };

  const closeModal = () => {
    setOpenModal(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-purple-50">
      <div className="max-w-md mx-auto">
        {/* Header - z-indexを50に設定して最前面に */}
        <header className="bg-white shadow-sm sticky top-0 z-50">
          <div className="px-4 py-4">
            <h1 className="text-2xl font-bold text-gray-800">
              Aca-Practice
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              アカペラ練習支援
            </p>
          </div>
        </header>

        {/* Stepper Navigation (Timeline) */}
        <div className="bg-white border-b">
          <div className="px-4 py-4">
            <div className="relative">
              {/* Vertical line */}
              <div className="absolute left-[15px] top-0 bottom-0 w-0.5 bg-gray-200" />

              {steps.map((step) => {
                const isCompleted = completedSteps.has(step.id);

                return (
                  <div
                    key={step.id}
                    className="relative flex items-start mb-6 last:mb-0 cursor-pointer hover:bg-gray-50 rounded-lg p-2 -m-2 transition-colors"
                    onClick={() => handleStepClick(step.id)}
                  >
                    {/* Step icon - z-indexを0に設定 */}
                    <div className="relative z-0 flex-shrink-0">
                      {isCompleted ? (
                        <CheckCircle2 className="w-8 h-8 text-green-500 bg-white" />
                      ) : (
                        <Circle className="w-8 h-8 text-blue-500 bg-white" />
                      )}
                    </div>

                    {/* Step content */}
                    <div className="ml-4 flex-1 pb-2">
                      <h3
                        className={`text-base font-semibold ${
                          isCompleted ? 'text-green-600' : 'text-blue-600'
                        }`}
                      >
                        {step.title}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Info Section */}
        <main className="px-4 py-6">
          <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
            <h2 className="text-xl font-bold text-gray-800 mb-2">
              練習フローを選択してください
            </h2>
            <p className="text-sm text-gray-600">
              上記のタイムラインから、実施したい練習をタップしてください
            </p>
          </div>
        </main>

        {/* Modal */}
        {openModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-40 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto relative">
              {/* Close button */}
              <button
                onClick={closeModal}
                className="sticky top-4 right-4 float-right z-10 bg-gray-100 hover:bg-gray-200 rounded-full p-2 transition-colors"
              >
                <X className="w-6 h-6 text-gray-600" />
              </button>

              {/* Modal content */}
              <div className="p-6 clear-both">
                {openModal === 1 && (
                  <IceBreaker onComplete={() => handleStepComplete(1)} />
                )}
                {openModal === 2 && (
                  <BreathTraining onComplete={() => handleStepComplete(2)} />
                )}
                {openModal === 3 && (
                  <CadencePractice onComplete={() => handleStepComplete(3)} />
                )}
                {openModal === 4 && (
                  <Recording onComplete={() => handleStepComplete(4)} />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
