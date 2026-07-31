const fs = require('fs');

let content = fs.readFileSync('src/components/student-portal/DuolingoQuiz.tsx', 'utf8');

const imports = `import { MultipleChoiceQuestion } from './quiz/MultipleChoiceQuestion';
import { FillBlankQuestion } from './quiz/FillBlankQuestion';
import { ClozeQuestion } from './quiz/ClozeQuestion';
import { OrderingQuestion } from './quiz/OrderingQuestion';
import { EssayQuestion } from './quiz/EssayQuestion';
import { AudioQuestion } from './quiz/AudioQuestion';
`;

if (!content.includes('import { MultipleChoiceQuestion }')) {
  content = content.replace("import { AudioRecorder } from './AudioRecorder';", imports + "\nimport { AudioRecorder } from './AudioRecorder';");
}

const startComment = "{/* INTERACTIVE INPUTS AREA BASED ON QUESTION TYPE */}";
const endMarker = `              </div>

            </motion.div>
          ) : (`;

const startIndex = content.indexOf(startComment);
const endIndex = content.indexOf(endMarker);

if (startIndex !== -1 && endIndex !== -1) {
  const newBlock = `
              {/* INTERACTIVE INPUTS AREA BASED ON QUESTION TYPE */}
              <div className="mt-8 bg-white border border-slate-200 shadow-xs rounded-[32px] p-6 md:p-8">
                {currentType === 'multiple-choice' && (
                  <MultipleChoiceQuestion
                    question={currentQuestion}
                    selectedOpt={selectedOpt}
                    checkedState={checkedState}
                    onOptionSelect={(oIndex) => {
                      playSynthSound('click');
                      setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: oIndex }));
                      setCheckedState('selected');
                      setMascotState('excited');
                      setTimeout(() => setMascotState('idle'), 1200);
                    }}
                  />
                )}
                
                {currentType === 'fill-blank' && (
                  <FillBlankQuestion
                    question={currentQuestion}
                    value={String(currentTextValue || '')}
                    onChange={(val) => setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: val }))}
                  />
                )}

                {currentType === 'cloze' && (
                  <ClozeQuestion
                    question={currentQuestion}
                    value={String(currentTextValue || '')}
                    onChange={(val) => setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: val }))}
                    selectedBlankIndex={selectedBlankIndex}
                    setSelectedBlankIndex={setSelectedBlankIndex}
                  />
                )}

                {(currentType === 'ordering' || currentType === 'listen-fill') && (
                  <OrderingQuestion
                    question={currentQuestion}
                    value={String(currentTextValue || '')}
                    onChange={(val) => setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: val }))}
                    type={currentType as any}
                    isPlaying={isPlaying}
                    setIsPlaying={setIsPlaying}
                    playAudio={(rate, onStateChange, onData) => {
                      playTextToSpeech(
                        currentQuestion.correctText || '', 
                        rate, 
                        currentQuestion.audioData, 
                        onStateChange,
                        onData
                      );
                    }}
                    visualizerRefs={visualizerRefs}
                  />
                )}

                {currentType === 'essay' && (
                  <EssayQuestion
                    value={String(currentTextValue || '')}
                    onChange={(val) => setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: val }))}
                  />
                )}

                {currentType === 'audio' && (
                  <AudioQuestion
                    value={String(currentTextValue || '')}
                    onChange={(val) => setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: val }))}
                  />
                )}
`;
              
  content = content.substring(0, startIndex) + newBlock + content.substring(endIndex);
  fs.writeFileSync('src/components/student-portal/DuolingoQuiz.tsx', content);
  console.log("Replaced interactive area successfully!");
} else {
  console.log("Could not find start or end bounds. Start: " + startIndex + ", End: " + endIndex);
}
