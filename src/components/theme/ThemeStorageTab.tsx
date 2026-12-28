import React from 'react';
import { ArrowRight, Check, Snowflake, Sparkles, Star } from 'lucide-react';
import { SharpStar } from '../dashboard/NationalDayThemeBanner';
import { ThemeSettings } from '../../types/theme';

interface ThemeStorageTabProps {
  themeSettings: ThemeSettings;
  includeTet: boolean;
  isChristmas: boolean;
  isNationalDay: boolean;
  onApplyTheme: (themeId: 'national-day' | 'default' | 'tet' | 'christmas') => void;
}

export const ThemeStorageTab: React.FC<ThemeStorageTabProps> = ({
  themeSettings,
  includeTet,
  isChristmas,
  isNationalDay,
  onApplyTheme,
}) => {
  const isTet = themeSettings.activeThemeId === 'tet';
  const isDefault = themeSettings.activeThemeId === 'default' && !themeSettings.isNationalDayEnabled;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="font-extrabold text-slate-900 text-sm">Kho Lưu Trữ Theme System</h4>
          <p className="text-xs text-slate-500 font-medium">
            Chọn nhanh các chủ đề đã được lưu trữ & thiết kế sẵn
          </p>
        </div>
        <span className="text-xs font-bold px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl">
          {includeTet ? 4 : 3} Themes sẵn sàng
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div
          className={`p-4 rounded-3xl border-2 transition-all flex flex-col justify-between space-y-4 ${
            isChristmas
              ? 'bg-gradient-to-br from-emerald-50 via-teal-50/40 to-white border-emerald-400 ring-2 ring-emerald-400/30 shadow-sm'
              : 'bg-white border-slate-200 hover:border-emerald-300'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center border border-emerald-300 shadow-xs">
                <Snowflake className="w-5 h-5 text-white" />
              </div>
              <div>
                <h5 className="font-extrabold text-slate-900 text-sm">Giáng Sinh 2026</h5>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                  Mùa Lễ Hội
                </span>
              </div>
            </div>
            {isChristmas ? (
              <span className="px-2.5 py-1 bg-emerald-600 text-white text-[10px] font-black rounded-lg shadow-xs flex items-center gap-1">
                <Check className="w-3 h-3" /> ĐANG DÙNG
              </span>
            ) : (
              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-lg border border-emerald-200">
                Hot 2026
              </span>
            )}
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Chủ đề Mùa Đông Giáng Sinh 2026 với bông tuyết nhẹ rơi, màu xanh cây thông, viền bento card kẹo gậy và ánh
            chuông vàng ngân vang.
          </p>

          <button
            type="button"
            onClick={() => onApplyTheme('christmas')}
            disabled={isChristmas}
            className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
              isChristmas
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/20'
            }`}
          >
            <span>{isChristmas ? 'Đang kích hoạt' : 'Áp dụng Giáng Sinh 2026'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div
          className={`p-4 rounded-3xl border-2 transition-all flex flex-col justify-between space-y-4 ${
            isNationalDay
              ? 'bg-gradient-to-br from-red-50 via-amber-50/50 to-white border-red-300 ring-2 ring-red-400/30'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-red-600 text-amber-300 flex items-center justify-center border border-amber-300/50 shadow-xs">
                <SharpStar className="w-5 h-5 text-amber-300 fill-amber-300" />
              </div>
              <div>
                <h5 className="font-extrabold text-slate-900 text-sm">Mừng Quốc Khánh 2/9</h5>
                <span className="text-[10px] font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-md">
                  Cờ Đỏ Sao Vàng
                </span>
              </div>
            </div>
            {isNationalDay ? (
              <span className="px-2.5 py-1 bg-red-600 text-amber-300 text-[10px] font-black rounded-lg shadow-xs flex items-center gap-1">
                <Check className="w-3 h-3" /> ĐANG DÙNG
              </span>
            ) : (
              <span className="px-2.5 py-1 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-lg">
                Kho Lưu Trữ
              </span>
            )}
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Theme chào mừng ngày Quốc khánh Việt Nam 2/9 với ngôi sao vàng 5 cánh sắc nét, banner và biểu đồ màu cờ sắc
            thắm.
          </p>

          <button
            type="button"
            onClick={() => onApplyTheme('national-day')}
            disabled={isNationalDay}
            className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
              isNationalDay
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                : 'bg-red-600 text-amber-300 hover:bg-red-700 shadow-md shadow-red-600/20'
            }`}
          >
            <span>{isNationalDay ? 'Đang kích hoạt' : 'Áp dụng Quốc Khánh'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div
          className={`p-4 rounded-3xl border-2 transition-all flex flex-col justify-between space-y-4 ${
            isDefault
              ? 'bg-gradient-to-br from-sky-50 via-indigo-50/50 to-white border-sky-300 ring-2 ring-sky-400/30'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-sky-500 text-white flex items-center justify-center border border-sky-300 shadow-xs">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h5 className="font-extrabold text-slate-900 text-sm">Giao Diện Tiêu Chuẩn</h5>
                <span className="text-[10px] font-bold text-sky-600 bg-sky-100 px-2 py-0.5 rounded-md">
                  Modern Light
                </span>
              </div>
            </div>
            {isDefault ? (
              <span className="px-2.5 py-1 bg-sky-600 text-white text-[10px] font-black rounded-lg shadow-xs flex items-center gap-1">
                <Check className="w-3 h-3" /> ĐANG DÙNG
              </span>
            ) : (
              <span className="px-2.5 py-1 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-lg">
                Giao diện gốc
              </span>
            )}
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Giao diện mặc định thanh lịch của TutorFlow với tone màu xanh Sky & Indigo hiện đại, tối giản và dịu mắt.
          </p>

          <button
            type="button"
            onClick={() => onApplyTheme('default')}
            disabled={isDefault}
            className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
              isDefault
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                : 'bg-sky-600 text-white hover:bg-sky-700 shadow-md shadow-sky-600/20'
            }`}
          >
            <span>{isDefault ? 'Đang kích hoạt' : 'Sử dụng Tiêu Chuẩn'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {includeTet && (
          <div className={`p-4 rounded-3xl border-2 flex flex-col justify-between space-y-4 ${isTet ? 'border-red-500 bg-amber-50' : 'border-amber-200 bg-white'}`}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center border border-amber-300 shadow-xs">
                  <Star className="w-5 h-5 text-amber-200" />
                </div>
                <div>
                  <h5 className="font-extrabold text-slate-900 text-sm">Tết Nguyên Đán</h5>
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md">
                    Khai Xuân Đón Lộc
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-slate-200 text-slate-700 text-[10px] font-bold rounded-lg">{isTet ? 'Đang bật' : '2027'}</span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Chủ đề Tết Nguyên Đán rực rỡ sắc xuân với hoa mai vàng, phong bao lì xì và thông điệp may mắn đầu năm.
            </p>

            <button
              type="button"
              onClick={() => onApplyTheme('tet')}
              className="w-full py-2.5 rounded-xl font-bold text-xs bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 transition-all cursor-pointer"
            >
              {isTet ? 'Đang kích hoạt' : 'Áp dụng chủ đề Tết'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
