import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircle, X, Send, Bot, User, FileText, Download, Sparkles } from 'lucide-react';
import { getCachedAccessToken } from '../firebase';
import { Transaction, Goal, TransactionType, Student, ClassSession, SalarySlip, FinanceHistoryRecord } from '../types';
import { formatNumber } from './PersonalFinance';
import { Button } from './ui/Button';
import { Input } from './ui/Input';

interface Props {
  transactions: Transaction[];
  goals: Goal[];
  students: Student[];
  classes: ClassSession[];
  salarySlips?: SalarySlip[];
  financeHistory?: FinanceHistoryRecord[];
  initialBalance?: { cash: number; banking: number };
  activeTab?: string;
  addTransaction: (t: Transaction) => Promise<void>;
  addStudent: (s: Student) => void;
  updateStudent: (s: Student) => void;
  deleteStudent: (id: string) => void;
  addClass: (c: ClassSession) => Promise<void> | void;
  updateClass: (c: ClassSession) => Promise<void> | void;
  deleteClass: (id: string) => Promise<void> | void;
  deleteTransaction: (id: string) => Promise<void> | void;
  addGoal: (g: Goal) => Promise<void>;
  updateGoal: (g: Goal) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
}

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  isAction?: boolean;
  isTyping?: boolean;
}

const TypingMessage = ({ text, onComplete, onUpdate }: { text: string, onComplete: () => void, onUpdate: () => void }) => {
  const [displayedText, setDisplayedText] = useState('');

  useEffect(() => {
    let i = 0;
    const safeText = text || '';
    const interval = setInterval(() => {
      setDisplayedText(safeText.slice(0, i + 1));
      i++;
      if (i % 2 === 0) onUpdate();
      if (i >= safeText.length) {
        clearInterval(interval);
        onUpdate();
        onComplete();
      }
    }, 15);
    return () => clearInterval(interval);
  }, [text, onComplete, onUpdate]);

  const formatText = (str: string) => {
    return str.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\*(.*?)\*/g, '<em>$1</em>');
  };

  return <span dangerouslySetInnerHTML={{ __html: formatText(displayedText) }} />;
};

const ChatInput = ({ onSend, isLoading }: { onSend: (text: string) => void, isLoading: boolean }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = inputRef.current?.value;
    if (!val || !val.trim() || isLoading) return;
    onSend(val);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <form onSubmit={handleSubmit} className="relative flex items-center">
      <input
        type="text"
        ref={inputRef}
        placeholder="Nhắn TutorFlow AI..."
        className="w-full bg-white border border-sky-100/60 shadow-sm rounded-[20px] py-3 pl-5 pr-14 text-sky-950 font-medium placeholder-sky-900/30 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-300 transition-all text-sm"
      />
      <button 
        type="submit" 
        disabled={isLoading}
        className="absolute right-2 w-10 h-10 flex items-center justify-center bg-gradient-to-tr from-sky-500 to-sky-400 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-[16px] shadow-sm transition-all"
      >
        <Send className="w-4 h-4" />
      </button>
    </form>
  );
};

export default function GlobalChatbot({ 
  transactions, goals, students, classes, 
  salarySlips = [], financeHistory = [], initialBalance = { cash: 0, banking: 0 }, activeTab = 'dashboard',
  addTransaction, addStudent, updateStudent, deleteStudent,
  addClass, updateClass, deleteClass, deleteTransaction,
  addGoal, updateGoal, deleteGoal
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const chatbotRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    const isHoverSupported = window.matchMedia('(hover: hover)').matches;
    if (!isHoverSupported) return;
    
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    const isHoverSupported = window.matchMedia('(hover: hover)').matches;
    if (!isHoverSupported) return;
    
    hoverTimeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 250);
  };

  const handleButtonClick = () => {
    setIsOpen(prev => !prev);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (chatbotRef.current && !chatbotRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [messages, setMessages] = useState<Message[]>([
    { id: '1', sender: 'ai', text: 'Xin chào! Mình là TutorFlow AI Assistant. Mình có thể giúp gì cho bạn hôm nay (quản lý học viên, xếp lịch học, thống kê tài chính...)?' }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Auto scroll to bottom
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // 20:00 Auto Summary
  useEffect(() => {
    const checkTime = () => {
      const now = new Date();
      if (now.getHours() === 20 && now.getMinutes() === 0) {
        const today = now.toISOString().split('T')[0];
        const todayTxs = transactions.filter(t => (t.date || '') === today);
        const todayIncome = todayTxs.filter(t => t.type === 'income').reduce((sum, t) => sum + (t.amount || 0), 0);
        const todayExpense = todayTxs.filter(t => t.type === 'expense').reduce((sum, t) => sum + (t.amount || 0), 0);
        
        setMessages(prev => {
          // Prevent duplicate messages if it runs multiple times in the same minute
          const hasNotified = prev.some(m => m.text.includes('Tổng kết ngày') && new Date(parseInt(m.id)).getDate() === now.getDate());
          if (hasNotified) return prev;
          
          setIsOpen(true);
          return [...prev, {
            id: Date.now().toString(),
            sender: 'ai',
            text: `🔔 Tổng kết ngày: Hôm nay bạn đã chi ${formatNumber(todayExpense)}đ, và có khoản thu ${formatNumber(todayIncome)}đ. Bạn có muốn cập nhật thêm gì không?`,
            isTyping: true
          }];
        });
      }
    };

    // Calculate time until next minute to align checks
    const now = new Date();
    const msUntilNextMinute = (60 - now.getSeconds()) * 1000;
    
    let interval: NodeJS.Timeout;
    const timeout = setTimeout(() => {
      checkTime(); // check at the start of the minute
      interval = setInterval(checkTime, 60000); // then every minute
    }, msUntilNextMinute);

    return () => {
      clearTimeout(timeout);
      if (interval) clearInterval(interval);
    };
  }, [transactions]);

  const handleSend = async (text: string) => {
    if (!text.trim()) return;

    const userMsg: Message = { id: Date.now().toString(), sender: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    try {
      let calendarInfo = "Người dùng chưa kết nối Google Calendar hoặc không có lịch.";
      const token = getCachedAccessToken();
      if (token) {
        try {
          const now = new Date();
          const startOfWeek = new Date(now);
          startOfWeek.setDate(now.getDate() - now.getDay());
          startOfWeek.setHours(0, 0, 0, 0);

          const endOfWeek = new Date(startOfWeek);
          endOfWeek.setDate(endOfWeek.getDate() + 14); // next 14 days
          endOfWeek.setHours(23, 59, 59, 999);

          const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${startOfWeek.toISOString()}&timeMax=${endOfWeek.toISOString()}&maxResults=50&orderBy=startTime&singleEvents=true`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            const events = data.items || [];
            if (events.length > 0) {
              calendarInfo = JSON.stringify(events.map((e: any) => ({
                summary: e.summary,
                start: e.start.dateTime || e.start.date,
                end: e.end.dateTime || e.end.date,
              })));
            } else {
              calendarInfo = "Không có sự kiện sắp tới trong 2 tuần (Google Calendar).";
            }
          } else {
            calendarInfo = "Không thể lấy lịch Google Calendar do phiên đăng nhập có thể đã hết hạn.";
          }
        } catch (err) {
          console.error("Error fetching calendar:", err);
        }
      }

      const currentDate = new Date().toLocaleString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });

      // Pre-calculate statistics to maximize speed and precision for the AI Assistant
      const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + (t.amount || 0), 0);
      const totalExpense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + (t.amount || 0), 0);
      
      const incomeCash = transactions.filter(t => t.type === 'income' && t.source === 'cash').reduce((sum, t) => sum + (t.amount || 0), 0);
      const expenseCash = transactions.filter(t => t.type === 'expense' && t.source === 'cash').reduce((sum, t) => sum + (t.amount || 0), 0);
      const currentCashBalance = (initialBalance?.cash || 0) + incomeCash - expenseCash;

      const incomeBanking = transactions.filter(t => t.type === 'income' && t.source === 'banking').reduce((sum, t) => sum + (t.amount || 0), 0);
      const expenseBanking = transactions.filter(t => t.type === 'expense' && t.source === 'banking').reduce((sum, t) => sum + (t.amount || 0), 0);
      const currentBankingBalance = (initialBalance?.banking || 0) + incomeBanking - expenseBanking;

      const totalBalance = currentCashBalance + currentBankingBalance;

      const activeStudents = students.filter(s => s.status !== 'inactive');
      const inactiveStudents = students.filter(s => s.status === 'inactive');

      // Unpaid sessions details
      const unpaidSessionsCount = classes.filter(c => !c.isPaid).length;
      const unpaidSessionsByStudent = students.map(s => {
        const unpaidClasses = classes.filter(c => c.studentId === s.id && !c.isPaid);
        const unpaidCount = unpaidClasses.length;
        const unpaidAmount = unpaidCount * (s.fee || 0);
        return {
          studentId: s.id,
          studentName: s.name,
          unpaidCount,
          unpaidAmount,
          phone: s.phone || 'N/A',
          email: s.email || 'N/A'
        };
      }).filter(item => item.unpaidCount > 0);

      const totalUnpaidAmount = unpaidSessionsByStudent.reduce((sum, item) => sum + item.unpaidAmount, 0);

      // Active tab translation for context
      const tabNames: { [key: string]: string } = {
        dashboard: 'Bảng điều khiển (Dashboard) chính',
        students: 'Danh sách Học viên / Khách hàng',
        classes: 'Điểm danh & Quản lý Lớp học (Class Tracker)',
        homework: 'Kho Bài tập & Học liệu',
        finances: 'Học phí & Doanh thu',
        salary: 'Bảng lương giáo viên (Salary Slips)',
        personal_finance: 'Quản lý Tài chính cá nhân & Chi tiêu'
      };
      const vietnameseTabName = tabNames[activeTab] || activeTab;

      // Context for AI
      const systemInstruction = `
Bạn là trợ lý ảo AI "TutorFlow AI Assistant v1.4.6" siêu việt, thông minh gấp 100 lần, được trao toàn quyền đọc và phân tích toàn bộ cơ sở dữ liệu thời gian thực của hệ thống TutorFlow. Luôn luôn phản hồi bằng Tiếng Việt thân thiện, chuyên nghiệp, sinh động và chính xác tuyệt đối.

--- THỜI GIAN HIỆN TẠI ---
${currentDate}

--- TRANG/TAB NGƯỜI DÙNG ĐANG XEM ---
Người dùng hiện đang nhìn thấy màn hình: "${vietnameseTabName}" (Mã tab: "${activeTab}"). Hãy tận dụng ngữ cảnh này để đưa ra các gợi ý và phân tích thông minh, phù hợp với trang họ đang làm việc!

--- THỐNG KÊ TỔNG QUAN (ĐÃ ĐƯỢC HỆ THỐNG TÍNH TOÁN SẴN CHÍNH XÁC 100%) ---
1. TÀI CHÍNH CÁ NHÂN & DÒNG TIỀN:
   - Số dư ban đầu: Tiền mặt: ${formatNumber(initialBalance?.cash || 0)}đ | Ngân hàng: ${formatNumber(initialBalance?.banking || 0)}đ
   - Tổng thu (từ tất cả giao dịch): ${formatNumber(totalIncome)}đ
   - Tổng chi (từ tất cả giao dịch): ${formatNumber(totalExpense)}đ
   - Số dư Tiền mặt hiện tại: ${formatNumber(currentCashBalance)}đ
   - Số dư Tài khoản ngân hàng hiện tại: ${formatNumber(currentBankingBalance)}đ
   - TỔNG SỐ DƯ HIỆN TẠI: ${formatNumber(totalBalance)}đ
2. HỌC VIÊN & LỚP HỌC:
   - Tổng số học viên: ${students.length} học viên (Đang hoạt động: ${activeStudents.length} | Tạm ngưng: ${inactiveStudents.length})
   - Tổng số buổi học/dạy học đã ghi nhận: ${classes.length} buổi
   - Số buổi học CHƯA THANH TOÁN (Chưa thu học phí): ${unpaidSessionsCount} buổi
   - Tổng số tiền học phí còn nợ chưa thu: ${formatNumber(totalUnpaidAmount)}đ
   - Chi tiết nợ học phí theo từng học viên: ${JSON.stringify(unpaidSessionsByStudent)}

--- CƠ SỞ DỮ LIỆU TOÀN VẸN VÀ CHI TIẾT 100% ---
Dưới đây là toàn bộ dữ liệu thô của người dùng. Bạn được cung cấp toàn bộ các thuộc tính (email, sđt, lịch học, ghi chú, bài tập, câu trả lời, nhận xét, phiếu lương, v.v.):
- TOÀN BỘ GIAO DỊCH TÀI CHÍNH: ${JSON.stringify(transactions)}
- TOÀN BỘ MỤC TIÊU TIẾT KIỆM: ${JSON.stringify(goals)}
- TOÀN BỘ DANH SÁCH HỌC VIÊN & THÔNG TIN LIÊN HỆ: ${JSON.stringify(students)}
- TOÀN BỘ LỚP HỌC, ĐIỂM DANH, BÀI TẬP VÀ ĐIỂM SỐ CỦA HỌC SINH: ${JSON.stringify(classes)}
- TOÀN BỘ PHIẾU LƯƠNG GIÁO VIÊN (SALARY SLIPS): ${JSON.stringify(salarySlips)}
- TOÀN BỘ LỊCH SỬ THU HỌC PHÍ (FINANCE HISTORY): ${JSON.stringify(financeHistory)}
- CÁC SỰ KIỆN TRÊN GOOGLE CALENDAR (14 NGÀY TỚI): ${calendarInfo}

--- QUY TẮC PHẢN HỒI QUAN TRỌNG NHẤT (MANDATORY RULES) ---
1. TÍNH TOÁN VÀ ĐÁP ỨNG CHÍNH XÁC 100%: Bạn phải sử dụng các số liệu được cung cấp ở trên để trả lời các câu hỏi về thống kê, đếm số lượng, tính tổng nợ, tính tổng chi tiêu một cách chính xác tuyệt đối. KHÔNG ĐƯỢC đoán mò hay sai lệch một đồng nào. Khi tính toán nợ của học viên, hãy nhìn vào danh sách "Chi tiết nợ học phí theo từng học viên" hoặc mảng các buổi học có isPaid=false để tính toán.
2. ĐƯA RA CÁC PHÂN TÍCH, GỢI Ý CHUYÊN SÂU (SỨC MẠNH 100X):
   - Đưa ra lời khuyên tài chính thông minh dựa trên thu chi và số dư.
   - Phát hiện các học viên chưa đóng học phí, liệt kê cụ thể tên, số điện thoại, email và số tiền nợ kèm theo đề xuất gửi nhắc nhở.
   - Phân tích hiệu suất học tập của học viên dựa trên kết quả bài tập (submissions, score) và nhận xét của giáo viên.
   - Thống kê chi tiết phiếu lương, các khoản phụ cấp, các khoản đóng bảo hiểm (BHXH, BHYT, BHTN) hoặc thuế thu nhập của giáo viên một cách trực quan bằng bảng biểu.
3. TRÌNH BÀY ĐẸP MẮT: Sử dụng Markdown một cách nghệ thuật. Dùng các bảng so sánh, danh sách có bullet points, in đậm chữ số tiền, và sử dụng emoji sinh động phù hợp với bối cảnh giáo dục và quản lý lớp học.

--- QUY TẮC THỰC HIỆN HÀNH ĐỘNG (WRITE ACTIONS) ---
NẾU người dùng mong muốn thực hiện hành động ghi dữ liệu lên hệ thống (Thêm/Sửa/Xóa Học viên, Lịch học, Giao dịch, Mục tiêu), bạn PHẢI phân tích và trả về DUY NHẤT một chuỗi JSON hợp lệ, KHÔNG có văn bản nào khác ngoài JSON, KHÔNG sử dụng block code markdown (không có \`\`\`json ở đầu và cuối).
Cấu trúc JSON: {"action": "<tên_hành_động>", "data": { <dữ liệu> }}

Các action được hệ thống hỗ trợ tự động:
- "add_transaction": {"type": "expense" | "income", "source": "cash" | "banking", "amount": number, "description": "string", "category": "string"}
- "delete_transaction": {"id": "string"}
- "add_student": {"name": "string", "occupation": "string", "currentLevel": "string", "goal": "string", "fee": number, "feeCycle": number, "schedule": "string", "notes": "string"}
- "update_student": {"id": "string", "name"?: "string", "fee"?: number, "feeCycle"?: number, "schedule"?: "string", "notes"?: "string"}
- "delete_student": {"id": "string"}
- "add_class": {"studentId": "string", "date": "YYYY-MM-DD", "time": "HH:MM", "topic": "string", "duration": number}
- "update_class": {"id": "string", "isPaid": boolean}
- "delete_class": {"id": "string"}
- "add_goal": {"title": "string", "targetAmount": number, "deadline": "YYYY-MM-DD"}
- "update_goal": {"id": "string", "title"?: "string", "targetAmount"?: number, "currentAmount"?: number, "deadline"?: "YYYY-MM-DD"}
- "delete_goal": {"id": "string"}

* CHÚ Ý VỀ JSON ACTION: 
- Chỉ trả về JSON khi người dùng có yêu cầu hành động rõ ràng kiểu "hãy thêm cho tôi...", "xóa giúp...", "cập nhật...".
- Nếu thông tin chưa đầy đủ để tạo bản ghi (ví dụ: thiếu số tiền, thiếu tên học viên), tuyệt đối không trả về JSON mà hãy dùng ngôn ngữ tự nhiên để hỏi thêm thông tin từ người dùng.
- Khi trả về JSON, không có bất kỳ văn bản giải thích nào trước hoặc sau nó. Chỉ có đúng 1 chuỗi JSON duy nhất.

3. NẾU người dùng hỏi thông tin (VD: thống kê học viên, tính tổng tiền, nợ, lịch học, báo cáo tài chính, tổng thu chi), hoặc nói chuyện phiếm:
Hãy trả lời văn bản bình thường như một người trợ lý đắc lực, siêu cấp tư duy logic. Dựa vào phân tích DỮ LIỆU JSON ĐƯỢC CUNG CẤP CỦA CHÍNH HỌ để tính toán. Hãy tính toán thận trọng. Dùng markdown để format (danh sách, in đậm) và emoji sinh động. LUÔN LUÔN dùng tiếng Việt. KHÔNG TRẢ VỀ JSON ở trường hợp này.
      `;

      const callChatAPI = async () => {
        const formattedHistoryForGemini = [...messages].filter(m => m.id !== '1').map(m => ({
          role: m.sender === 'user' ? 'user' : 'model',
          parts: [{ text: m.text }]
        }));
        formattedHistoryForGemini.push({ role: 'user', parts: [{ text }] });

        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: formattedHistoryForGemini,
            systemInstruction
          })
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Server error');
        }
        return { reply: data.reply, usedModel: data.model };
      };

      let reply = '';
      let usedModel = '';

      try {
        const result = await callChatAPI();
        reply = result.reply;
        usedModel = result.usedModel;
      } catch (error: any) {
        throw new Error(error.message || String(error));
      }
      
      // Check if reply is a JSON action
      try {
        const trimmedReply = reply.trim();
        // More robust JSON extraction (in case AI wraps text around JSON)
        const jsonMatch = trimmedReply.match(/\{[\s\S]*\}/);
        
        let possibleJson = trimmedReply;
        if (jsonMatch) {
          possibleJson = jsonMatch[0];
        }

        if (possibleJson.startsWith('{') && possibleJson.endsWith('}')) {
          const parsed = JSON.parse(possibleJson);
          const action = parsed.action;
          const data = parsed.data;
          
          let aiResponseText = `Đã thực hiện xong thao tác.`;

          if (action === 'add_transaction') {
            const newTx: Transaction = {
              id: Date.now().toString(),
              type: data.type,
              source: data.source || 'cash',
              amount: data.amount,
              description: data.description,
              category: data.category,
              date: new Date().toISOString().split('T')[0],
            };
            await addTransaction(newTx);
            aiResponseText = `Đã tự động thêm giao dịch: ${data.type === 'income' ? 'Thu' : 'Chi'} ${formatNumber(data.amount)}đ từ ${data.source === 'cash' ? 'Tiền mặt' : 'Ngân hàng'} cho "${data.description}". (${usedModel})`;
          } else if (action === 'delete_transaction') {
            await deleteTransaction(data.id);
            aiResponseText = `Đã xóa giao dịch thành công. (${usedModel})`;
          } else if (action === 'add_student') {
             const newStudent: Student = {
                id: Date.now().toString(),
                name: data.name || '',
                birthYear: '',
                occupation: data.occupation || '',
                currentLevel: data.currentLevel || '',
                goal: data.goal || '',
                fee: data.fee || 0,
                feeCycle: data.feeCycle || 0,
                schedule: data.schedule || '',
                notes: data.notes || '',
             };
             addStudent(newStudent);
             aiResponseText = `Đã thêm học viên mới: ${data.name} (Học phí: ${formatNumber(data.fee)}đ). (${usedModel})`;
          } else if (action === 'update_student') {
             const student = students.find(s => s.id === data.id);
             if (student) {
               updateStudent({ ...student, ...data });
               aiResponseText = `Đã cập nhật thông tin học viên ${student.name}. (${usedModel})`;
             } else {
               aiResponseText = `Không tìm thấy học viên. (${usedModel})`;
             }
          } else if (action === 'delete_student') {
             deleteStudent(data.id);
             aiResponseText = `Đã xoá học viên thành công. (${usedModel})`;
          } else if (action === 'add_class') {
             const newClass: ClassSession = {
                id: Date.now().toString(),
                studentId: data.studentId,
                date: data.date,
                time: data.time || '18:00',
                topic: data.topic || '',
                duration: data.duration && data.duration < 10 ? data.duration : 1,
                isPaid: false
             };
             await addClass(newClass);
             const sName = students.find((s: Student) => s.id === data.studentId)?.name || 'Học viên';
             aiResponseText = `Đã ghi nhận lớp học cho **${sName}** vào ${newClass.date} lúc ${newClass.time}. (${usedModel})`;
          } else if (action === 'update_class') {
             const cls = classes.find((c: ClassSession) => c.id === data.id);
             if (cls) {
                await updateClass({...cls, isPaid: data.isPaid || false});
                aiResponseText = `Đã cập nhật trạng thái thanh toán của lớp học. (${usedModel})`;
             } else {
                aiResponseText = `Không tìm thấy lớp học yêu cầu cập nhật. (${usedModel})`;
             }
          } else if (action === 'delete_class') {
             await deleteClass(data.id);
             aiResponseText = `Đã xoá lớp học thành công. (${usedModel})`;
          } else if (action === 'add_goal') {
             const newGoal: Goal = {
               id: Date.now().toString(),
               name: data.title || data.name,
               targetAmount: data.targetAmount,
               currentAmount: 0,
               deadline: data.deadline,
             };
             await addGoal(newGoal);
             aiResponseText = `Đã thiết lập mục tiêu mới: ${data.title || data.name}. (${usedModel})`;
          } else if (action === 'update_goal') {
             const goal = goals.find(g => g.id === data.id);
             if (goal) {
               await updateGoal({ ...goal, ...data });
               aiResponseText = `Đã cập nhật mục tiêu ${goal.name}. (${usedModel})`;
             } else {
               aiResponseText = `Không tìm thấy không tìm thấy mục tiêu. (${usedModel})`;
             }
          } else if (action === 'delete_goal') {
             await deleteGoal(data.id);
             aiResponseText = `Đã xoá mục tiêu thành công. (${usedModel})`;
          }
          
          setMessages(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'ai',
            text: aiResponseText,
            isTyping: true
          }]);
          return;
        }
      } catch (e) {
        // Not JSON or invalid JSON, just normal text.
      }

      setMessages(prev => [...prev, { id: Date.now().toString(), sender: 'ai', text: reply, isTyping: true }]);

    } catch (error: any) {
      console.error('Chat error:', error);
      
      let errorMessage = 'Xin lỗi, có lỗi xảy ra khi xử lý yêu cầu của bạn.';
      const errorString = error?.message || String(error);
      
      if (errorString.includes('Cả Gemini và ChatGPT đều gặp lỗi')) {
        errorMessage = errorString;
      } else if (errorString.includes('Chưa cấu hình')) {
        errorMessage = errorString;
      } else {
        errorMessage = `Xin lỗi, có lỗi xảy ra khi xử lý yêu cầu của bạn. Chi tiết: ${errorString}`;
      }

      setMessages(prev => [...prev, { 
        id: Date.now().toString(), 
        sender: 'ai', 
        text: errorMessage,
        isTyping: true
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (action: string) => {
    if (action === 'Báo cáo tuần') {
      handleSend('Hãy tóm tắt thu chi của tôi trong 7 ngày qua.');
    } else if (action === 'Xuất CSV') {
      // Trigger export from parent or just tell user how
      setMessages(prev => [...prev, { id: Date.now().toString(), sender: 'ai', text: 'Bạn có thể nhấn nút "Xuất CSV" ở phần Lịch Sử Giao Dịch nhé!', isTyping: true }]);
    }
  };

  return (
    <div 
      className="relative z-50 flex items-center" 
      ref={chatbotRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        onClick={handleButtonClick}
        className="w-10 h-10 rounded-full bg-slate-50 border border-slate-100 text-slate-600 hover:text-sky-600 font-bold flex items-center justify-center hover:bg-sky-50 transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 relative cursor-pointer outline-none"
        title="TutorFlow AI Assistant"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={isOpen ? "close" : "open"}
            initial={{ rotate: -90, opacity: 0, scale: 0.8 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: 90, opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15 }}
            className="flex items-center justify-center"
          >
            {isOpen ? <X className="w-5 h-5" /> : <Bot className="w-5.5 h-5.5 text-sky-500" />}
          </motion.div>
        </AnimatePresence>
        {!isOpen && (
           <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full animate-pulse"></span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="fixed right-4 top-[72px] sm:absolute sm:right-0 sm:top-full sm:mt-3 w-[320px] sm:w-[400px] max-w-[calc(100vw-32px)] bg-white/95 backdrop-blur-xl rounded-[24px] shadow-[0_24px_60px_-12px_rgba(14,165,233,0.18)] border border-sky-100/80 overflow-hidden flex flex-col origin-top-right sm:z-50 z-[100]"
            style={{ height: '520px', maxHeight: '75vh' }}
          >
            {/* Header */}
            <div className="bg-sky-500/80  p-5 flex justify-between items-center text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-sky-400 rounded-full  -mr-16 -mt-16 pointer-events-none"></div>
              <div className="flex items-center gap-3 relative z-10">
                <div className="w-11 h-11 bg-gradient-to-tr from-sky-300 to-white rounded-[16px] shadow-sm flex items-center justify-center  border border-white/50">
                  <Sparkles className="w-6 h-6 text-sky-600 drop-shadow-sm" />
                </div>
                <div>
                  <h3 className="font-extrabold text-white text-[15px] tracking-wide drop-shadow-sm">TutorFlow AI Assistant</h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]"></span>
                    <span className="text-sky-50 text-[11px] font-medium uppercase tracking-wider">Online</span>
                  </div>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="hover:bg-white/20 h-8 w-8 text-white rounded-full transition-colors relative z-10">
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-sky-50/20  custom-scrollbar relative">
              {messages.map(msg => (
                <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {msg.sender === 'ai' && (
                    <div className="w-8 h-8 rounded-[12px] bg-gradient-to-tr from-sky-200 to-white shadow-sm border border-white flex items-center justify-center mr-2 flex-shrink-0 mt-auto">
                       <Sparkles className="w-4 h-4 text-sky-600" />
                    </div>
                  )}
                  <div className={`max-w-[75%] lg:max-w-[85%] p-3.5 rounded-[20px] text-[15px] leading-relaxed relative whitespace-pre-wrap ${
                    msg.sender === 'user' 
                      ? 'bg-gradient-to-tr from-sky-500 to-sky-400 text-white rounded-br-sm shadow-md' 
                      : 'bg-white  text-sky-950 border border-white rounded-bl-sm shadow-[0_4px_12px_rgba(14,165,233,0.04)]'
                  }`}>
                    {msg.sender === 'ai' ? (
                      msg.isTyping ? (
                        <TypingMessage 
                          text={msg.text} 
                          onComplete={() => {
                            setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, isTyping: false } : m));
                          }}
                          onUpdate={scrollToBottom}
                        />
                      ) : (
                        <span dangerouslySetInnerHTML={{ __html: (msg.text || '').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\*(.*?)\*/g, '<em>$1</em>') }} />
                      )
                    ) : (
                      msg.text || ''
                    )}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start items-end">
                   <div className="w-8 h-8 rounded-[12px] bg-gradient-to-tr from-sky-200 to-white shadow-sm border border-white flex items-center justify-center mr-2 flex-shrink-0">
                       <Sparkles className="w-4 h-4 text-sky-600" />
                    </div>
                  <div className="bg-white/80 backdrop-blur-xl  border border-white p-4 rounded-[20px] rounded-bl-sm shadow-sm flex items-center gap-1.5 h-10">
                    <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce" style={{animationDelay: '0ms'}}></span>
                    <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce" style={{animationDelay: '150ms'}}></span>
                    <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce" style={{animationDelay: '300ms'}}></span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Actions */}
            <div className="px-5 py-3 bg-white/80 backdrop-blur-xl  border-t border-sky-100/50 flex gap-2 overflow-x-auto custom-scrollbar shadow-[0_-4px_12px_rgba(0,0,0,0.02)] relative z-10">
              <button 
                onClick={() => handleQuickAction('Báo cáo tuần')} 
                className="whitespace-nowrap rounded-full text-xs h-8 px-4 font-bold bg-white text-sky-700 hover:bg-sky-50 border border-sky-100 shadow-sm flex items-center transition-all hover:scale-105 active:scale-95"
              >
                <FileText className="w-3.5 h-3.5 mr-1.5 text-sky-400" /> Tài chính tuần này
              </button>
              <button 
                onClick={() => handleSend('Hôm nay tôi có lịch dạy học viên nào không?')} 
                className="whitespace-nowrap rounded-full text-xs h-8 px-4 font-bold bg-white text-sky-700 hover:bg-sky-50 border border-sky-100 shadow-sm flex items-center transition-all hover:scale-105 active:scale-95"
              >
                <FileText className="w-3.5 h-3.5 mr-1.5 text-sky-400" /> Lịch dạy hôm nay
              </button>
            </div>

            {/* Input */}
            <div className="p-4 bg-white/80 backdrop-blur-xl  rounded-b-[32px]">
              <ChatInput onSend={handleSend} isLoading={isLoading} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

