import {stateLabels,homeworkState} from '../../../lib/assessment';
import { ClassSession } from '../../../types';

export const EDUCATIONAL_TIPS: string[] = [
  'Học tiếng Anh 15 phút mỗi ngày giúp tăng phản xạ giao tiếp tự nhiên lên gấp 5 lần!',
  'Đừng ngại trả lời sai! Sai sót chính là cách bộ não sửa đổi thông tin tối ưu nhất.',
  'Luyện phát âm qua file ghi âm giúp bạn tự điều chỉnh ngữ điệu chuẩn bản xứ.',
  'Bạn có biết? Hoàn thành bài tập trắc nghiệm Online giúp tích lũy thêm 25 điểm KN đấy!',
  'TutorFlow Platform tối ưu hóa lộ trình cá nhân hóa, giúp bạn học nhanh và nhớ lâu hơn.',
  'Hệ thống tự động lưu nháp liên tục, bạn có thể dừng lại và tiếp tục làm bất cứ lúc nào!',
];

export const formatExplanationHtml = (explanation: string): string =>
  explanation
    .replace(/\*\*(.*?)\*\*/g, '<strong class="font-black">$1</strong>')
    .replace(/__(.*?)__/g, '<strong class="font-black">$1</strong>')
    .replace(/\n/g, '<br/>');

export const hasRichHtmlMarkup = (htmlStr: string): boolean =>
  /<[a-z][\s\S]*>/i.test(htmlStr) || htmlStr.includes('&nbsp;') || htmlStr.includes('<br>');

export const getHomeworkStatusText = (cls: ClassSession) => {
  const state = homeworkState(cls);
  return {
    text: stateLabels[state],
    color:
      state === 'reviewed'
        ? 'text-emerald-700 bg-emerald-50 border border-emerald-100'
        : state === 'empty'
          ? 'text-rose-700 bg-rose-50 border border-rose-100'
          : 'text-amber-800 bg-amber-50 border border-amber-100',
  };
};
