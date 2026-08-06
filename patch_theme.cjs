const fs = require('fs');
let code = fs.readFileSync('src/components/ThemeSettingsModal.tsx', 'utf8');

const fireworksHandler = `
  const handleToggleFireworks = () => {
    setThemeSettings(prev => {
      const nextEnabled = prev.enableFireworks === false ? true : false;
      const updated = { ...prev, enableFireworks: nextEnabled };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
      toast.success(nextEnabled ? 'Đã bật pháo hoa!' : 'Đã tắt pháo hoa!');
      return updated;
    });
  };
`;

code = code.replace("const handleToggleNationalDay = () => {", fireworksHandler + "\n  const handleToggleNationalDay = () => {");

const fireworksUI = `
                {/* Switcher Card for Fireworks */}
                <div className={\`p-5 rounded-2xl border-2 shadow-xs flex items-center justify-between gap-4 \${
                  themeSettings.enableFireworks !== false
                    ? 'bg-gradient-to-br from-indigo-50/80 via-white to-blue-50/50 border-indigo-200/80'
                    : 'bg-white border-slate-200'
                }\`}>
                  <div className="flex items-center gap-3.5">
                    <div className={\`w-10 h-10 rounded-xl flex items-center justify-center shadow-xs shrink-0 \${
                      themeSettings.enableFireworks !== false
                        ? 'bg-indigo-600 text-white border border-indigo-300/50'
                        : 'bg-slate-100 text-slate-400 border border-slate-200'
                    }\`}>
                      <Sparkles className={\`w-6 h-6 \${themeSettings.enableFireworks !== false ? 'text-yellow-300 animate-pulse' : 'text-slate-400'}\`} />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                        <span>Hiệu ứng Pháo hoa</span>
                      </h4>
                      <p className="text-xs text-slate-600 font-medium mt-0.5">
                        {themeSettings.enableFireworks !== false
                          ? 'Đang bật hiệu ứng pháo hoa trang trí'
                          : 'Đang tắt hiệu ứng pháo hoa'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleFireworks}
                    className={\`flex items-center gap-2 px-4 py-2 rounded-2xl font-black text-xs transition-all duration-200 cursor-pointer shadow-sm border-2 \${
                      themeSettings.enableFireworks !== false
                        ? 'bg-indigo-600 text-white border-indigo-400/60 hover:bg-indigo-700'
                        : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                    }\`}
                  >
                    {themeSettings.enableFireworks !== false ? (
                      <>
                        <ToggleRight className="w-5 h-5 text-white" />
                        Đang Bật
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-5 h-5" />
                        Đang Tắt
                      </>
                    )}
                  </button>
                </div>
`;

code = code.replace("{/* Sub-style Selection Options (when enabled) */}", fireworksUI + "\n                {/* Sub-style Selection Options (when enabled) */}");

fs.writeFileSync('src/components/ThemeSettingsModal.tsx', code);
