/**
 * Chuẩn hóa chuỗi định danh: NFC Unicode, trim khoảng trắng, chuyển chữ thường
 */
export function normalizeIdentityString(str?: string | null): string {
  if (!str) return '';
  return str
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * Chuẩn hóa loại bỏ dấu tiếng Việt để so sánh phụ trợ (chống lệch dấu)
 */
export function removeVietnameseDiacritics(str?: string | null): string {
  if (!str) return '';
  return normalizeIdentityString(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd');
}

/**
 * Kiểm tra xem 2 định danh (Tên hoặc Mã/ID) có tương đương hay không
 */
export function matchesIdentity(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return false;
  const normA = normalizeIdentityString(a);
  const normB = normalizeIdentityString(b);
  if (!normA || !normB) return false;

  if (normA === normB) return true;

  const diacriticsA = removeVietnameseDiacritics(normA);
  const diacriticsB = removeVietnameseDiacritics(normB);
  if (diacriticsA === diacriticsB) return true;

  return false;
}

export interface SlotOwnershipOptions {
  aliases?: string[];
  isTutor?: boolean;
  expectedOldBookedBy?: string | null;
  expectedOldStudentName?: string | null;
}

/**
 * Xác minh xem một khung giờ (TimeSlot) có thuộc quyền sở hữu của học viên đang yêu cầu hay không
 */
export function isSlotOwnedByStudent(
  slot: { reservedByTutor?:boolean; bookedBy?: string | null; studentName?: string | null; tutorId?: string },
  studentId?: string | null,
  studentName?: string | null,
  options?: SlotOwnershipOptions
): boolean {
  if (!slot) return false;
  if (slot.reservedByTutor) return !!studentId && slot.bookedBy === studentId;

  if (options?.expectedOldBookedBy && slot.bookedBy && options.expectedOldBookedBy.trim() === slot.bookedBy.trim()) {
    return true;
  }
  if (options?.expectedOldStudentName && slot.studentName && matchesIdentity(slot.studentName, options.expectedOldStudentName)) {
    return true;
  }

  const candidateList = [
    studentId,
    studentName,
    options?.expectedOldBookedBy,
    options?.expectedOldStudentName,
    ...(options?.aliases || []),
  ].filter((item): item is string => Boolean(item && item.trim().length > 0));

  if (candidateList.length === 0) return false;

  for (const cand of candidateList) {
    if (slot.bookedBy && matchesIdentity(slot.bookedBy, cand)) {
      return true;
    }
    if (slot.studentName && matchesIdentity(slot.studentName, cand)) {
      return true;
    }
  }

  return false;
}

/**
 * Helper định dạng thứ và ngày tiếng Việt (ví dụ: "Thứ Hai, 15/09/2026")
 */
export function formatVietnameseDate(dateStr: string): string {
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);
    const daysOfWeek = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const dayName = daysOfWeek[dateObj.getDay()];
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${dayName}, ${pad(day)}/${pad(month)}/${year}`;
  } catch {
    return dateStr;
  }
}
