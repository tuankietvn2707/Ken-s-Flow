const fs = require('fs');
let code = fs.readFileSync('src/components/HomeworkManagement.tsx', 'utf8');

code = code.replace(
`                                              onClick={async () => {
                                                const newAudio = await playTextToSpeech(q.correctText || '', 1.0, q.audioData);
                                                if (newAudio && !q.audioData) {
                                                  setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, audioData: newAudio } : item));
                                                }
                                              }}`,
`                                              onClick={async () => {
                                                const newAudio = await playTextToSpeech(q.correctText || '', 1.0, q.audioData);
                                                if (newAudio && !q.audioData && typeof newAudio === 'string' && !newAudio.startsWith('blob:')) {
                                                  // Only set state if we got back a base64 string or url we want to save, but playTextToSpeech already plays it and returning blob doesn't need save to db necessarily, though wait, we are trying to ensure all data is in Storage when assigning. So ensureQuizAudioData will handle this when Assigning homework. For now we just let it be.
                                                  setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, audioData: newAudio } : item));
                                                }
                                              }}`
);
code = code.replace(
`                                              onClick={async () => {
                                                const newAudio = await playTextToSpeech(q.correctText || '', 0.5, q.audioData);
                                                if (newAudio && !q.audioData) {
                                                  setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, audioData: newAudio } : item));
                                                }
                                              }}`,
`                                              onClick={async () => {
                                                const newAudio = await playTextToSpeech(q.correctText || '', 0.5, q.audioData);
                                                if (newAudio && !q.audioData && typeof newAudio === 'string' && !newAudio.startsWith('blob:')) {
                                                  setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, audioData: newAudio } : item));
                                                }
                                              }}`
);

code = code.replace(
`                                          onClick={async () => {
                                            const newAudio = await playTextToSpeech(q.correctText || '', 1.0, q.audioData);
                                            if (newAudio && !q.audioData) {
                                              setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, audioData: newAudio } : item));
                                            }
                                          }}`,
`                                          onClick={async () => {
                                            const newAudio = await playTextToSpeech(q.correctText || '', 1.0, q.audioData);
                                            if (newAudio && !q.audioData && typeof newAudio === 'string' && !newAudio.startsWith('blob:')) {
                                              setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, audioData: newAudio } : item));
                                            }
                                          }}`
);
code = code.replace(
`                                          onClick={async () => {
                                            const newAudio = await playTextToSpeech(q.correctText || '', 0.5, q.audioData);
                                            if (newAudio && !q.audioData) {
                                              setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, audioData: newAudio } : item));
                                            }
                                          }}`,
`                                          onClick={async () => {
                                            const newAudio = await playTextToSpeech(q.correctText || '', 0.5, q.audioData);
                                            if (newAudio && !q.audioData && typeof newAudio === 'string' && !newAudio.startsWith('blob:')) {
                                              setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, audioData: newAudio } : item));
                                            }
                                          }}`
);

fs.writeFileSync('src/components/HomeworkManagement.tsx', code);
