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
  const hasQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;
  const hasFile = !!cls.homeworkFile;

  const quizSubmitted = !!cls.studentQuizSubmission && !cls.studentQuizSubmission.isDraft;
  const fileSubmitted = !!cls.studentSubmission && !cls.studentSubmission.isDraft;

  const quizDraft = !!cls.studentQuizSubmission && cls.studentQuizSubmission.isDraft;
  const fileDraft = !!cls.studentSubmission && cls.studentSubmission.isDraft;

  if (hasQuiz && hasFile) {
    if (quizSubmitted && fileSubmitted) {
      return { text: 'Đã hoàn thành tất cả', color: 'text-emerald-700 bg-emerald-50 border border-emerald-100' };
    }
    if (quizDraft || fileDraft) {
      return { text: 'Đang làm nháp', color: 'text-amber-700 bg-amber-50 border border-amber-100 font-extrabold' };
    }
    if (quizSubmitted) {
      return { text: 'Đã làm trắc nghiệm (Chưa nộp file)', color: 'text-amber-700 bg-amber-50 border border-amber-100' };
    }
    if (fileSubmitted) {
      return { text: 'Đã nộp file (Chưa làm trắc nghiệm)', color: 'text-amber-700 bg-amber-50 border border-amber-100' };
    }
    return { text: 'Chưa làm bài', color: 'text-rose-700 bg-rose-50 border border-rose-100' };
  }

  if (hasQuiz) {
    if (quizDraft) {
      return { text: 'Bản nháp (Chưa nộp)', color: 'text-amber-700 bg-amber-50 border border-amber-100 font-extrabold animate-pulse' };
    }
    if (quizSubmitted) {
      return { text: `Đã hoàn thành: ${cls.studentQuizSubmission!.score}`, color: 'text-emerald-700 bg-emerald-50 border border-emerald-100' };
    }
    return { text: 'Chưa làm trắc nghiệm', color: 'text-rose-700 bg-rose-50 border border-rose-100' };
  }

  if (hasFile) {
    if (cls.teacherFeedback?.comment || cls.teacherFeedback?.grade) {
      return { text: 'Đã chấm điểm', color: 'text-emerald-700 bg-emerald-50 border border-emerald-100' };
    }
    if (fileDraft) {
      return { text: 'Bản nháp (Chưa nộp)', color: 'text-amber-700 bg-amber-50 border border-amber-100 font-extrabold animate-pulse' };
    }
    if (fileSubmitted) {
      return { text: 'Đã nộp bài làm', color: 'text-sky-700 bg-sky-50 border border-sky-100' };
    }
    return { text: 'Chưa nộp bài', color: 'text-rose-700 bg-rose-50 border border-rose-100' };
  }

  return { text: 'Không có bài tập', color: 'text-slate-500 bg-slate-50 border border-slate-100' };
};
