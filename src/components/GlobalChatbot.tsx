import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircle, X, Send, Bot, User, FileText, Download, Sparkles } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import OpenAI from 'openai';
import { getCachedAccessToken } from '../firebase';
import { Transaction, Goal, TransactionType, Student, ClassSession } from '../types';
import { formatNumber } from './PersonalFinance';
import { Button } from './ui/Button';
import { Input } from './ui/Input';

interface Props {
  transactions: Transaction[];
  goals: Goal[];
  students: Student[];
  classes: ClassSession[];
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

export default function GlobalChatbot({ 
  transactions, goals, students, classes, 
  addTransaction, addStudent, updateStudent, deleteStudent,
  addClass, updateClass, deleteClass, deleteTransaction,
  addGoal, updateGoal, deleteGoal
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', sender: 'ai', text: 'Xin chào! Mình là TutorFlow AI Assistant. Mình có thể giúp gì cho bạn hôm nay (quản lý học viên, xếp lịch học, thống kê tài chính...)?' }
  ]);
  const [input, setInput] = useState('');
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

  const handleSend = async (text: string = input) => {
    if (!text.trim()) return;

    const userMsg: Message = { id: Date.now().toString(), sender: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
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

      // Context for AI
      const systemInstruction = `
Bạn là trợ lý AI thông minh "TutorFlow AI Assistant", quản lý cả học viên, lịch dạy học và tài chính cá nhân. Luôn luôn trả lời bằng Tiếng Việt.
Thời gian hiện tại của thiết bị: ${currentDate}
Dữ liệu hiện tại của người dùng:
- Giao dịch gần đây: ${JSON.stringify(transactions.slice(0, 50))}
- Mục tiêu tiết kiệm: ${JSON.stringify(goals)}
- Current students: ${JSON.stringify(students.map(s => ({id: s.id, name: s.name, fullName: ((s.lastName || '') + ' ' + (s.firstName || '')).trim(), currentLevel: s.currentLevel, goal: s.goal})))}
- Class sessions: ${JSON.stringify(classes.slice(0, 20).map(c => ({id: c.id, studentId: c.studentId, date: c.date, topic: c.topic, isPaid: c.isPaid})))}
- Sự kiện trên Google Calendar (14 ngày tới): ${calendarInfo}

QUY TẮC QUAN TRỌNG:
1. NẾU người dùng yêu cầu thực hiện thao tác Thêm/Sửa/Xóa (Học viên, Lịch học, Giao dịch, Mục tiêu), bạn PHẢI phân tích và trả về DUY NHẤT một chuỗi JSON hợp lệ, KHÔNG có markdown hay văn bản nào khác.
Cấu trúc JSON: {"action": "<tên_hành_động>", "data": { <dữ liệu tương ứng> }}

Các action hỗ trợ:
- "add_transaction": {"type": "expense" | "income", "source": "cash" | "banking", "amount": number, "description": "string", "category": "string"}
- "delete_transaction": {"id": "string"}
- "add_student": {"name": "string", "occupation": "string", "currentLevel": "string", "goal": "string", "fee": number, "feeCycle": number, "schedule": "string", "notes": "string"}
- "update_student": {"id": "string", "name"?: "string", "fee"?: number, "feeCycle"?: number, "schedule"?: "string", "notes"?: "string"}
- "delete_student": {"id": "string"}
- "add_class": {"studentId": "string", "date": "YYYY-MM-DD", "time": "HH:MM", "topic": "string", "duration": number} (Dùng để GHI NHẬN LỚP HỌC, điểm danh, lưu lịch học. Nếu user nói "ghi nhận lớp cho X hôm nay" -> tự lấy date hôm nay, time 18:00, duration 1 nếu ko rõ).
- "update_class": {"id": "string", "isPaid": boolean}
- "delete_class": {"id": "string"}
- "add_goal": {"title": "string", "targetAmount": number, "deadline": "YYYY-MM-DD"}
- "update_goal": {"id": "string", "title"?: "string", "targetAmount"?: number, "currentAmount"?: number, "deadline"?: "YYYY-MM-DD"}
- "delete_goal": {"id": "string"}

* Chú ý: NẾU thông tin chưa đủ (ví dụ thiếu mã học viên, số tiền), KHÔNG trả về JSON. Thay vào đó hãy đặt câu hỏi văn bản để hỏi người dùng lấy thêm chi tiết. Để tìm studentId, hãy dựa vào tên trong danh sách ưu tiên tìm kiếm bằng cách so sánh linh hoạt.

2. NẾU người dùng hỏi thông tin (VD: học viên, lịch học, báo cáo tài chính, tổng thu chi):
Hãy trả lời như một người trợ lý đắc lực, thân thiện, dựa vào phân tích từ dữ liệu JSON được cung cấp. Trả lời chi tiết nhưng súc tích, dễ hiểu, dùng emoji để sinh động. KHÔNG trả về JSON, LUÔN LUÔN dùng tiếng Việt.
      `;

      const callGemini = async () => {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) throw new Error("Missing_GEMINI_API_KEY");
        const ai = new GoogleGenAI({ apiKey });
        
        const formattedHistoryForGemini = [...messages].filter(m => m.id !== '1').map(m => ({
          role: m.sender === 'user' ? 'user' : 'model',
          parts: [{ text: m.text }]
        }));
        formattedHistoryForGemini.push({ role: 'user', parts: [{ text }] });

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: formattedHistoryForGemini,
          config: {
            systemInstruction: systemInstruction,
            temperature: 0.7,
          }
        });
        return response.text || '';
      };

      const callOpenAI = async () => {
        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) throw new Error("Missing_OPENAI_API_KEY");
        const openai = new OpenAI({ apiKey, dangerouslyAllowBrowser: true });
        
        const formattedHistoryForOpenAI: OpenAI.Chat.ChatCompletionMessageParam[] = [...messages].filter(m => m.id !== '1').map(m => ({
          role: m.sender === 'user' ? 'user' : 'assistant',
          content: m.text
        }));
        formattedHistoryForOpenAI.push({ role: 'user', content: text });

        const response = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemInstruction },
            ...formattedHistoryForOpenAI
          ],
          temperature: 0.7,
        });
        return response.choices[0].message.content || '';
      };

      let reply = '';
      let usedModel = '';

      try {
        // Try Gemini first
        reply = await callGemini();
        usedModel = 'Gemini';
      } catch (geminiError: any) {
        const errStr = geminiError?.message || String(geminiError);
        const isQuotaOrMissing = errStr.includes('429') || errStr.includes('Quota') || errStr.includes('RESOURCE_EXHAUSTED') || errStr.includes('503') || errStr.includes('Missing_GEMINI_API_KEY');
        
        if (isQuotaOrMissing) {
          console.warn('Gemini failed or missing, falling back to OpenAI...', errStr);
          try {
            reply = await callOpenAI();
            usedModel = 'ChatGPT';
          } catch (openAiError: any) {
            const oaErrStr = openAiError?.message || String(openAiError);
            if (errStr.includes('Missing_GEMINI_API_KEY') && oaErrStr.includes('Missing_OPENAI_API_KEY')) {
                throw new Error("Chưa cấu hình GEMINI_API_KEY hoặc OPENAI_API_KEY. Vui lòng thêm biến môi trường.");
            }
            throw new Error(`Cả Gemini và ChatGPT đều gặp lỗi hoặc hết lượt.\nGemini: ${errStr}\nChatGPT: ${oaErrStr}`);
          }
        } else {
          throw geminiError;
        }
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
               title: data.title,
               targetAmount: data.targetAmount,
               currentAmount: 0,
               deadline: data.deadline,
             };
             await addGoal(newGoal);
             aiResponseText = `Đã thiết lập mục tiêu mới: ${data.title}. (${usedModel})`;
          } else if (action === 'update_goal') {
             const goal = goals.find(g => g.id === data.id);
             if (goal) {
               await updateGoal({ ...goal, ...data });
               aiResponseText = `Đã cập nhật mục tiêu ${goal.title}. (${usedModel})`;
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
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="absolute bottom-20 right-0 w-[340px] sm:w-[400px] bg-white/70 backdrop-blur-3xl rounded-[32px] shadow-[0_12px_40px_rgba(14,165,233,0.15)] border border-white overflow-hidden flex flex-col"
            style={{ height: '560px', maxHeight: '85vh' }}
          >
            {/* Header */}
            <div className="bg-sky-500/80 backdrop-blur-md p-5 flex justify-between items-center text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-sky-400 rounded-full blur-[40px] -mr-16 -mt-16 pointer-events-none"></div>
              <div className="flex items-center gap-3 relative z-10">
                <div className="w-11 h-11 bg-gradient-to-tr from-sky-300 to-white rounded-[16px] shadow-sm flex items-center justify-center backdrop-blur-md border border-white/50">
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
            <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-sky-50/20 backdrop-blur-md custom-scrollbar relative">
              {messages.map(msg => (
                <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {msg.sender === 'ai' && (
                    <div className="w-8 h-8 rounded-[12px] bg-gradient-to-tr from-sky-200 to-white shadow-sm border border-white flex items-center justify-center mr-2 flex-shrink-0 mt-auto">
                       <Sparkles className="w-4 h-4 text-sky-600" />
                    </div>
                  )}
                  <div className={`max-w-[75%] p-3.5 rounded-[20px] text-[14px] leading-relaxed relative ${
                    msg.sender === 'user' 
                      ? 'bg-gradient-to-tr from-sky-500 to-sky-400 text-white rounded-br-sm shadow-md' 
                      : 'bg-white/80 backdrop-blur-md text-sky-950 border border-white rounded-bl-sm shadow-[0_4px_12px_rgba(14,165,233,0.04)]'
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
                  <div className="bg-white/80 backdrop-blur-md border border-white p-4 rounded-[20px] rounded-bl-sm shadow-sm flex items-center gap-1.5 h-10">
                    <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce" style={{animationDelay: '0ms'}}></span>
                    <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce" style={{animationDelay: '150ms'}}></span>
                    <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce" style={{animationDelay: '300ms'}}></span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Actions */}
            <div className="px-5 py-3 bg-white/40 backdrop-blur-md border-t border-sky-100/50 flex gap-2 overflow-x-auto custom-scrollbar shadow-[0_-4px_12px_rgba(0,0,0,0.02)] relative z-10">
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
            <div className="p-4 bg-white/60 backdrop-blur-xl rounded-b-[32px]">
              <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="relative flex items-center">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Nhắn TutorFlow AI..."
                  className="w-full bg-white/80 border border-sky-100/60 shadow-sm rounded-[20px] py-3 pl-5 pr-14 text-sky-950 font-medium placeholder-sky-900/30 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-300 transition-all text-sm"
                />
                <button 
                  type="submit" 
                  disabled={!input.trim() || isLoading}
                  className="absolute right-2 w-10 h-10 flex items-center justify-center bg-gradient-to-tr from-sky-500 to-sky-400 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-[16px] shadow-sm transition-all"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FAB Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-16 h-16 rounded-[24px] bg-gradient-to-tr from-sky-400 to-sky-300 text-white shadow-[0_8px_24px_rgba(56,189,248,0.4)] hover:shadow-[0_12px_32px_rgba(56,189,248,0.5)] flex items-center justify-center transition-all relative"
      >
        {!isOpen && (
           <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-500 border-[2.5px] border-white rounded-full shadow-sm"></span>
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={isOpen ? "close" : "open"}
            initial={{ rotate: -90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: 90, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {isOpen ? <X className="w-7 h-7 drop-shadow-sm" /> : <Sparkles className="w-7 h-7 drop-shadow-sm" />}
          </motion.div>
        </AnimatePresence>
      </motion.button>
    </div>
  );
}

