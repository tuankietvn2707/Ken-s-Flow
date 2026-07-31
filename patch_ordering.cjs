const fs = require('fs');
let code = fs.readFileSync('src/components/student-portal/quiz/OrderingQuestion.tsx', 'utf8');

const targetStr = `      {/* Student Selection Destination Box */}
      <div className="space-y-2">
        <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Câu trả lời của bạn</p>
        <div className="min-h-[70px] w-full p-4 rounded-2xl border-2 border-dashed border-slate-200 bg-white flex flex-wrap gap-2 items-center">
          {(() => {
            const selectedWords = value ? String(value).split(' ').filter(Boolean) : [];
            
            if (selectedWords.length === 0) {
              return <p className="text-slate-400 text-sm font-bold italic m-auto">Chạm các từ bên dưới để ghép thành câu đúng...</p>;
            }
            return selectedWords.map((word, index) => (
              <motion.button
                key={index}
                type="button"
                onClick={() => {
                  playSynthSound('click');
                  const nextWords = [...selectedWords];
                  nextWords.splice(index, 1);
                  onChange(nextWords.join(' '));
                }}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileHover={{ scale: 1.05 }}
                className="px-5 py-2.5 md:px-6 md:py-3 bg-sky-500 text-white text-base md:text-lg font-black rounded-2xl shadow-sm border-2 border-sky-600 border-b-4 border-b-sky-700 hover:bg-sky-600 transition-all cursor-pointer active:translate-y-1 active:border-b-2"
              >
                {word}
              </motion.button>
            ));
          })()}
        </div>
      </div>

      {/* Scrambled Word Bank Box */}
      <div className="space-y-3">
        <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Hộp từ vựng xáo trộn</p>
        <div className="flex flex-wrap gap-2.5 p-4 bg-slate-50 rounded-2xl border border-slate-200 min-h-[90px] justify-center items-center">
          {(() => {
            const options = question.options || [];
            const selectedWords = value ? String(value).split(' ').filter(Boolean) : [];
            
            const usedIndices: number[] = [];
            selectedWords.forEach(word => {
              const idx = options.findIndex((w, i) => w === word && !usedIndices.includes(i));
              if (idx !== -1) {
                usedIndices.push(idx);
              }
            });
            return options.map((word, index) => {
              const isUsed = usedIndices.includes(index);
              return (
                <motion.button
                  key={index}
                  type="button"
                  disabled={isUsed}
                  onClick={() => {
                    playSynthSound('click');
                    const nextWords = [...selectedWords, word];
                    onChange(nextWords.join(' '));
                  }}
                  whileHover={!isUsed ? { scale: 1.05, y: -2 } : {}}
                  whileTap={!isUsed ? { scale: 0.95 } : {}}
                  className={\`px-5 py-2.5 md:px-6 md:py-3 text-base md:text-lg font-black rounded-2xl transition-all \${
                    isUsed
                      ? 'bg-slate-200/50 border-slate-200 text-transparent select-none pointer-events-none opacity-20'
                      : 'bg-white text-slate-800 border-2 border-slate-200 border-b-4 border-b-slate-300 hover:border-sky-300 hover:bg-sky-50/50 cursor-pointer shadow-xs active:translate-y-1 active:border-b-2'
                  }\`}
                >
                  {word}
                </motion.button>
              );
            });
          })()}
        </div>
      </div>`;

const replaceStr = `      {/* Student Selection Destination Box */}
      <div className="space-y-2">
        <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Câu trả lời của bạn</p>
        
        {type === 'listen-fill' ? (
          <textarea
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Gõ lại câu bạn nghe được vào đây..."
            className="w-full min-h-[100px] p-4 text-base md:text-lg font-medium rounded-2xl border-2 border-slate-200 focus:border-sky-500 focus:ring-4 focus:ring-sky-500/20 outline-none transition-all resize-y bg-white"
          />
        ) : (
          <div className="min-h-[70px] w-full p-4 rounded-2xl border-2 border-dashed border-slate-200 bg-white flex flex-wrap gap-2 items-center">
            {(() => {
              const selectedWords = value ? String(value).split(' ').filter(Boolean) : [];
              
              if (selectedWords.length === 0) {
                return <p className="text-slate-400 text-sm font-bold italic m-auto">Chạm các từ bên dưới để ghép thành câu đúng...</p>;
              }
              return selectedWords.map((word, index) => (
                <motion.button
                  key={index}
                  type="button"
                  onClick={() => {
                    playSynthSound('click');
                    const nextWords = [...selectedWords];
                    nextWords.splice(index, 1);
                    onChange(nextWords.join(' '));
                  }}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  whileHover={{ scale: 1.05 }}
                  className="px-5 py-2.5 md:px-6 md:py-3 bg-sky-500 text-white text-base md:text-lg font-black rounded-2xl shadow-sm border-2 border-sky-600 border-b-4 border-b-sky-700 hover:bg-sky-600 transition-all cursor-pointer active:translate-y-1 active:border-b-2"
                >
                  {word}
                </motion.button>
              ));
            })()}
          </div>
        )}
      </div>

      {/* Scrambled Word Bank Box */}
      {type === 'ordering' && (
      <div className="space-y-3">
        <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Hộp từ vựng xáo trộn</p>
        <div className="flex flex-wrap gap-2.5 p-4 bg-slate-50 rounded-2xl border border-slate-200 min-h-[90px] justify-center items-center">
          {(() => {
            const options = question.options || [];
            const selectedWords = value ? String(value).split(' ').filter(Boolean) : [];
            
            const usedIndices: number[] = [];
            selectedWords.forEach(word => {
              const idx = options.findIndex((w, i) => w === word && !usedIndices.includes(i));
              if (idx !== -1) {
                usedIndices.push(idx);
              }
            });
            return options.map((word, index) => {
              const isUsed = usedIndices.includes(index);
              return (
                <motion.button
                  key={index}
                  type="button"
                  disabled={isUsed}
                  onClick={() => {
                    playSynthSound('click');
                    const nextWords = [...selectedWords, word];
                    onChange(nextWords.join(' '));
                  }}
                  whileHover={!isUsed ? { scale: 1.05, y: -2 } : {}}
                  whileTap={!isUsed ? { scale: 0.95 } : {}}
                  className={\`px-5 py-2.5 md:px-6 md:py-3 text-base md:text-lg font-black rounded-2xl transition-all \${
                    isUsed
                      ? 'bg-slate-200/50 border-slate-200 text-transparent select-none pointer-events-none opacity-20'
                      : 'bg-white text-slate-800 border-2 border-slate-200 border-b-4 border-b-slate-300 hover:border-sky-300 hover:bg-sky-50/50 cursor-pointer shadow-xs active:translate-y-1 active:border-b-2'
                  }\`}
                >
                  {word}
                </motion.button>
              );
            });
          })()}
        </div>
      </div>
      )}`;

if (code.includes('Câu trả lời của bạn')) {
  code = code.replace(targetStr, replaceStr);
  fs.writeFileSync('src/components/student-portal/quiz/OrderingQuestion.tsx', code);
  console.log("Replaced successfully");
} else {
  console.log("Could not find targetStr");
}
