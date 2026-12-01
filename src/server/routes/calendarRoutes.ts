import type { Express, Request, Response } from "express";
import { createRateLimiter } from "../utils/rateLimiter.js";
import { generateContentWithFallback } from "../utils/aiRunner.js";
import {
  isLikelyPersonalNonTeachingEvent,
  matchCalendarEventSmart,
  type CalendarAiMatch,
} from "../../components/google-calendar/gcalTypes.js";
import type { Student, StudentGroup } from "../../types.js";

interface CompactEventInput {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  start?: string;
  end?: string;
}

export function registerCalendarRoutes(app: Express): void {
  const calendarAiRateLimit = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 30,
    bucket: "calendar_ai_match",
  });

  app.post("/api/calendar/match-events", calendarAiRateLimit, async (req: Request, res: Response) => {
    try {
      const {
        events = [],
        groups = [],
        students = [],
        tutorName = "",
        forceAi = false,
      } = req.body || {};
      const safeTutorName = String(tutorName || "").slice(0, 120);

      if (!Array.isArray(events) || events.length === 0) {
        return res.json({ matches: [], usedAi: false });
      }

      const safeEvents: CompactEventInput[] = events.slice(0, 60).map((e: any) => ({
        id: String(e?.id || ""),
        summary: String(e?.summary || "").slice(0, 300),
        description: String(e?.description || "").slice(0, 500),
        location: String(e?.location || "").slice(0, 200),
        start: String(e?.start?.dateTime || e?.start?.date || e?.start || "").slice(0, 50),
        end: String(e?.end?.dateTime || e?.end?.date || e?.end || "").slice(0, 50),
      })).filter((e) => e.id);

      const safeGroups: StudentGroup[] = Array.isArray(groups)
        ? groups
            .slice(0, 80)
            .map((g: any): StudentGroup => ({
              id: String(g?.id || ""),
              name: String(g?.name || "").slice(0, 150),
              studentIds: Array.isArray(g?.studentIds) ? g.studentIds.map(String) : [],
              notes: String(g?.notes || "").slice(0, 300),
              createdAt: String(g?.createdAt || ""),
            }))
            .filter((g) => g.id && g.name)
        : [];

      const safeStudents: Student[] = Array.isArray(students)
        ? students
            .slice(0, 200)
            .map((s: any): Student => ({
              id: String(s?.id || ""),
              name: String(s?.name || "").slice(0, 150),
              firstName: s?.firstName ? String(s.firstName).slice(0, 80) : undefined,
              lastName: s?.lastName ? String(s.lastName).slice(0, 80) : undefined,
              classCode: s?.classCode ? String(s.classCode).slice(0, 40) : undefined,
              goal: String(s?.goal || "").slice(0, 200),
              notes: String(s?.notes || "").slice(0, 300),
              schedule: String(s?.schedule || "").slice(0, 200),
              status: s?.status === "inactive" ? "inactive" : "active",
              role: s?.role === "client" ? "client" : "student",
              birthYear: "",
              occupation: "",
              currentLevel: "",
              fee: 0,
              feeCycle: 8,
            }))
            .filter((s) => s.id && s.name)
        : [];

      const validGroupIds = new Set(safeGroups.map((g) => g.id));
      const validStudentIds = new Set(safeStudents.map((s) => s.id));
      const studentNameById = new Map(safeStudents.map((s) => [s.id, s.name]));

      const deterministicResults = new Map<string, CalendarAiMatch>();
      const aiCandidates: CompactEventInput[] = [];

      for (const evt of safeEvents) {
        if (isLikelyPersonalNonTeachingEvent(evt)) {
          deterministicResults.set(evt.id, {
            eventId: evt.id,
            matchType: "none",
            targetId: null,
            confidence: 0.98,
            reason: "Lịch công việc cá nhân / trực nhật",
          });
          continue;
        }
        const smart = matchCalendarEventSmart(evt, safeStudents, safeGroups, {
          tutorName: safeTutorName,
        });
        if (!forceAi && !smart.needsAi && (smart.matchedGroup || smart.matchedStudent)) {
          deterministicResults.set(evt.id, {
            eventId: evt.id,
            matchType: smart.matchedGroup ? "group" : "student",
            targetId: smart.matchedGroup ? smart.matchedGroup.id : smart.matchedStudent!.id,
            confidence: smart.confidence,
            reason: smart.reason,
          });
        } else {
          aiCandidates.push(evt);
        }
      }

      if (aiCandidates.length === 0 || (safeGroups.length === 0 && safeStudents.length === 0)) {
        return res.json({
          matches: Array.from(deterministicResults.values()),
          usedAi: false,
        });
      }

      const compactGroupsContext = safeGroups.map((g) => ({
        id: g.id,
        name: g.name,
        notes: g.notes || "",
        members: (g.studentIds || []).map((id) => ({
          id,
          name: studentNameById.get(id) || id,
        })),
      }));

      const compactStudentsContext = safeStudents
        .filter((s) => s.status !== "inactive")
        .map((s) => ({
          id: s.id,
          name: s.name,
          firstName: s.firstName || "",
          lastName: s.lastName || "",
          classCode: s.classCode || "",
          goal: s.goal || "",
          schedule: s.schedule || "",
          notes: s.notes || "",
          role: s.role || "student",
        }));

      const systemInstruction = `Bạn là trợ lý AI chuyên đối soát lịch dạy gia sư từ Google Calendar về hệ thống quản lý lớp học TutorFlow.
Nhiệm vụ: Với mỗi sự kiện Google Calendar, xác định xem nó thuộc về MỘT NHÓM HỌC (group) hay MỘT HỌC VIÊN LẺ (student) trong danh sách chính thức, hoặc KHÔNG PHẢI LỊCH DẠY (none).

QUY TẮC BẮT BUỘC:
1. ƯU TIÊN NHẬN DIỆN NHÓM (matchType: "group"):
   - Nếu tiêu đề/mô tả nhắc tên nhóm (kể cả không dấu, viết tắt, khác thứ tự từ, vd "Thư & Linh", "Thu Linh", "Nhóm Thư và Linh" vs nhóm "Nhóm Thư - Linh").
   - Hoặc nếu tiêu đề/mô tả nhắc ĐỒNG THỜI từ 2 thành viên trở lên thuộc cùng một nhóm (vd nhắc "Thư" và "Linh" và cả hai cùng thuộc 1 nhóm trong danh sách groups -> BẮT BUỘC ghép về groupId của nhóm đó!).
2. NHẬN DIỆN HỌC VIÊN LẺ (matchType: "student"):
   - Chỉ chọn khi sự kiện dành cho 1 học viên (hoặc tên thân mật/viết tắt/không dấu/chỉ có tên riêng trùng với học viên trong danh sách, kết hợp đối chiếu lịch học/mục tiêu nếu có nhiều người trùng tên).
3. LỊCH CÁ NHÂN / NGOÀI LỀ (matchType: "none"):
   - Các sự kiện rõ ràng không liên quan tới học viên/nhóm (vd: "Công việc trực nhật", "Nhặt lá", "Lau nhà", "Họp", "Phòng họp", "Sinh nhật", "Khám răng", "Ăn tối", "Gym", "Bay", "Nghỉ lễ") -> BẮT BUỘC trả về matchType: "none", targetId: null.
   - CẢNH BÁO TRÙNG TÊN GIÁO VIÊN: ${safeTutorName ? `Tên giáo viên là "${safeTutorName}". ` : ""}Tuyệt đối KHÔNG lấy tên của giáo viên / người phụ trách trong mô tả sự kiện cá nhân để gán nhầm vào học viên trùng tên.
4. Tuyệt đối chỉ trả về ID có thật trong danh sách groups hoặc students được cung cấp. Không tự bịa ID.
5. Trả về JSON hợp lệ duy nhất.`;

      const prompt = `Danh sách NHÓM HỌC (groups):
${JSON.stringify(compactGroupsContext)}

Danh sách HỌC VIÊN (students):
${JSON.stringify(compactStudentsContext)}

Danh sách SỰ KIỆN GOOGLE CALENDAR cần đối soát:
${JSON.stringify(aiCandidates)}

Hãy trả về JSON đúng cấu trúc:
{
  "matches": [
    {
      "eventId": "id sự kiện",
      "matchType": "group" | "student" | "none",
      "targetId": "id của group hoặc student tương ứng, hoặc null nếu none",
      "confidence": 0.92,
      "reason": "Giải thích ngắn gọn bằng tiếng Việt (tối đa 12 từ)"
    }
  ]
}`;

      let aiMatches: CalendarAiMatch[] = [];
      let usedAi = false;

      try {
        const rawText = await generateContentWithFallback({
          prompt,
          systemInstruction,
          responseJson: true,
        });

        let parsed: any;
        try {
          parsed = JSON.parse(rawText);
        } catch {
          const cleaned = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
          parsed = JSON.parse(cleaned);
        }

        const rawList = Array.isArray(parsed?.matches)
          ? parsed.matches
          : Array.isArray(parsed)
            ? parsed
            : [];

        usedAi = true;
        for (const item of rawList) {
          const eventId = String(item?.eventId || "").trim();
          if (!eventId) continue;

          const matchType =
            item?.matchType === "group" || item?.matchType === "student" ? item.matchType : "none";
          const targetId = item?.targetId ? String(item.targetId).trim() : null;
          const confidence = Number.isFinite(Number(item?.confidence))
            ? Math.min(Math.max(Number(item.confidence), 0), 1)
            : 0.7;
          const reason = String(item?.reason || "").slice(0, 140);

          if (matchType === "group" && targetId && validGroupIds.has(targetId) && confidence >= 0.55) {
            aiMatches.push({ eventId, matchType: "group", targetId, confidence, reason });
          } else if (matchType === "student" && targetId && validStudentIds.has(targetId) && confidence >= 0.55) {
            aiMatches.push({ eventId, matchType: "student", targetId, confidence, reason });
          } else {
            aiMatches.push({ eventId, matchType: "none", targetId: null, confidence, reason });
          }
        }
      } catch (aiErr: any) {
        console.warn("[Calendar AI Match] Fallback to deterministic matching:", aiErr?.message || aiErr);
        for (const evt of aiCandidates) {
          const smart = matchCalendarEventSmart(evt, safeStudents, safeGroups);
          if (smart.matchedGroup || smart.matchedStudent) {
            aiMatches.push({
              eventId: evt.id,
              matchType: smart.matchedGroup ? "group" : "student",
              targetId: smart.matchedGroup ? smart.matchedGroup.id : smart.matchedStudent!.id,
              confidence: smart.confidence,
              reason: smart.reason,
            });
          } else {
            aiMatches.push({
              eventId: evt.id,
              matchType: "none",
              targetId: null,
              confidence: 0,
              reason: "",
            });
          }
        }
      }

      const merged = new Map<string, CalendarAiMatch>(deterministicResults);
      for (const m of aiMatches) {
        merged.set(m.eventId, m);
      }

      return res.json({
        matches: Array.from(merged.values()),
        usedAi,
      });
    } catch (error: any) {
      console.error("Calendar match-events error:", error);
      return res.status(500).json({ error: error.message || "Lỗi nhận diện lịch học bằng AI" });
    }
  });
}
