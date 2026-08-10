const fs = require('fs');
let code = fs.readFileSync('src/components/HomeworkManagement.tsx', 'utf8');

code = code.replace(
`const ensureQuizAudioData = async (questions: QuizQuestion[]): Promise<QuizQuestion[]> => {
  if (!questions || questions.length === 0) return questions;
  return Promise.all(
    questions.map(async (q) => {
      const textToPlay = q.correctText || q.questionText;
      if ((q.type === 'listen-fill' || q.type === 'audio') && textToPlay && !q.audioData) {
        try {
          const res = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: textToPlay, gender: 'Female' })
          });
          if (res.ok) {
            const data = await res.json();
            if (data.audioData) {
              try {
                let base64String = data.audioData;
                if (base64String.startsWith('data:audio/mp3;base64,')) {
                  base64String = base64String.replace('data:audio/mp3;base64,', '');
                } else if (base64String.startsWith('data:audio/mpeg;base64,')) {
                  base64String = base64String.replace('data:audio/mpeg;base64,', '');
                }
                
                const byteCharacters = atob(base64String);
                const byteNumbers = new Array(byteCharacters.length);
                for (let i = 0; i < byteCharacters.length; i++) {
                  byteNumbers[i] = byteCharacters.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                const blob = new Blob([byteArray], { type: 'audio/mp3' });
                
                const storageRef = ref(storage, \`quiz_audio/\${Date.now()}_\${Math.random().toString(36).substring(7)}.mp3\`);
                const snapshot = await uploadBytes(storageRef, blob);
                const downloadUrl = await getDownloadURL(snapshot.ref);
                
                return { ...q, audioData: downloadUrl };
              } catch (uploadError) {
                console.error('Error uploading TTS audio to Storage:', uploadError);
                // Fallback to base64 if storage fails
                return { ...q, audioData: data.audioData };
              }
            }
          }
        } catch (e) {
          console.warn('Could not pre-generate audio for question:', e);
        }
      }
      return q;
    })
  );
};`,
`const ensureQuizAudioData = async (questions: QuizQuestion[]): Promise<QuizQuestion[]> => {
  if (!questions || questions.length === 0) return questions;
  return Promise.all(
    questions.map(async (q) => {
      const textToPlay = q.correctText || q.questionText;
      let currentAudioData = q.audioData;
      
      if ((q.type === 'listen-fill' || q.type === 'audio') && textToPlay && !currentAudioData) {
        try {
          const res = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: textToPlay, gender: 'Female' })
          });
          if (res.ok) {
            const data = await res.json();
            if (data.audioData) {
              currentAudioData = data.audioData;
            }
          }
        } catch (e) {
          console.warn('Could not pre-generate audio for question:', e);
        }
      }
      
      if (currentAudioData && currentAudioData.startsWith('data:audio')) {
        try {
          let base64String = currentAudioData;
          if (base64String.startsWith('data:audio/mp3;base64,')) {
            base64String = base64String.replace('data:audio/mp3;base64,', '');
          } else if (base64String.startsWith('data:audio/mpeg;base64,')) {
            base64String = base64String.replace('data:audio/mpeg;base64,', '');
          } else if (base64String.startsWith('data:audio/webm;base64,')) {
            base64String = base64String.replace('data:audio/webm;base64,', '');
          }
          
          // Support for generic data uri without explicit mimetype in replace
          const parts = currentAudioData.split(',');
          if (parts.length === 2 && parts[0].includes('base64')) {
             base64String = parts[1];
          }
          
          const byteCharacters = atob(base64String);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray], { type: 'audio/mp3' });
          
          const storageRef = ref(storage, \`quiz_audio/\${Date.now()}_\${Math.random().toString(36).substring(7)}.mp3\`);
          const snapshot = await uploadBytes(storageRef, blob);
          const downloadUrl = await getDownloadURL(snapshot.ref);
          
          return { ...q, audioData: downloadUrl };
        } catch (uploadError) {
          console.error('Error uploading TTS audio to Storage:', uploadError);
          return { ...q, audioData: currentAudioData };
        }
      }
      
      return { ...q, audioData: currentAudioData };
    })
  );
};`
);

fs.writeFileSync('src/components/HomeworkManagement.tsx', code);
