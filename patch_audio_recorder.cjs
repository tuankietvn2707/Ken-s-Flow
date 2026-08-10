const fs = require('fs');
let code = fs.readFileSync('src/components/student-portal/AudioRecorder.tsx', 'utf8');

if (!code.includes("import { storage }")) {
  code = code.replace("import React,", "import { storage } from '../../firebase';\\nimport { ref, uploadBytes, getDownloadURL } from 'firebase/storage';\\nimport React,");
}

code = code.replace(
/const reader = new FileReader\(\);[\s\S]*?reader\.onloadend = \(\) => \{[\s\S]*?const base64Data = reader\.result as string;[\s\S]*?let currentStep = 1;[\s\S]*?const interval = setInterval\(\(\) => \{[\s\S]*?\}, 1200\);[\s\S]*?\};/,
`        const uploadAudio = async () => {
          try {
            const storageRef = ref(storage, \`student_audio/\${Date.now()}_\${Math.random().toString(36).substring(7)}.webm\`);
            const snapshot = await uploadBytes(storageRef, recordedBlob);
            const downloadUrl = await getDownloadURL(snapshot.ref);
            
            // Simulated 3-stage high-fidelity speech processing for premium student UX
            let currentStep = 1;
            const interval = setInterval(() => {
              currentStep += 1;
              if (currentStep <= 3) {
                setProcessingStep(currentStep);
              } else {
                clearInterval(interval);
                setIsProcessing(false);
                setProcessingStep(0);
                setAudioUrl(downloadUrl);
                const sizeInBytes = recordedBlob.size;
                setAudioSizeKb(Math.round(sizeInBytes / 1024));
                onAudioSave(downloadUrl);
              }
            }, 1200);
          } catch (error) {
            console.error("Error uploading audio:", error);
            setIsProcessing(false);
            setProcessingStep(0);
          }
        };
        uploadAudio();`
);

fs.writeFileSync('src/components/student-portal/AudioRecorder.tsx', code);
