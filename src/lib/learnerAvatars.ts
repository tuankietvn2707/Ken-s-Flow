import type { Student } from '../types';

export const avatarGroups = ['Thiếu nhi', 'Thiếu niên', 'Sinh viên', 'Người đi làm', 'Thú cưng', 'Vui nhộn'];
const descriptions = [
  'Bím tóc hoa', 'Kính tròn', 'Tóc búi đôi', 'Mũ lưỡi trai', 'Nơ tím', 'Băng đô cam',
  'Tai nghe hồng', 'Áo khoác xanh', 'Kẹp sao', 'Kính đen', 'Đuôi ngựa', 'Áo đỏ',
  'Khuyên tròn', 'Sơ mi xanh', 'Áo tím', 'Tai nghe trắng', 'Kính mát', 'Áo trắng',
  'Áo be', 'Vest xanh', 'Áo xanh lá', 'Kính vuông', 'Vest hồng', 'Tóc bạc',
  'Gấu trúc đỏ', 'Thỏ hồng', 'Mèo vằn', 'Chim cánh cụt', 'Cún Shiba', 'Gấu nâu',
  'Phi hành gia', 'Rồng xanh', 'Hướng dương', 'Robot', 'Kỳ lân', 'Hành tinh',
];
export const portraits = descriptions.map((name, index) => ({
  id: 'ken-' + (index + 1), name, index, group: Math.floor(index / 6),
}));
export type Learner = Pick<Student,'id'|'gender'|'birthYear'|'profileAvatar'|'avatar'>;
export const frameNames = ['Nguyên bản', 'Ngôi sao', 'Trái tim'];
export function withFrame(portrait: typeof portraits[number], frame: number) {
  const id = 'ken-' + (portrait.index + 1) + (frame ? '-' + frame : '');
  return {...portrait, id, frame};
}
const catalog = frameNames.flatMap((_, frame) => portraits.map(p => withFrame(p, frame)));
const lookup = new Map(catalog.map(p => [p.id,p]));
export const portraitById = (id?: string) => id ? lookup.get(id) : undefined;

export function suggestedPortrait(learner: Learner, used = new Set<string>()) {
  const age = learner.birthYear ? new Date().getFullYear() - learner.birthYear : null;
  const group = age === null ? 4 : age < 12 ? 0 : age < 18 ? 1 : age < 24 ? 2 : 3;
  const seed = Array.from(learner.id || '').reduce((n,c) => (Math.imul(31,n) + c.charCodeAt(0)) >>> 0, 7);
  const gender = learner.gender?.toLowerCase();
  const parity = gender === 'nữ' || gender === 'female' ? 0 : gender === 'nam' || gender === 'male' ? 1 : null;
  const matches = portraits.filter(p => p.group === group &&
    (group >= 4 || parity === null || p.index % 2 === parity));
  const rotate = (items: typeof portraits) => {
    const pivot = seed % items.length;
    return [...items.slice(pivot), ...items.slice(0,pivot)];
  };
  const preferred = rotate(matches);
  const fun = rotate(portraits.slice(24));
  const rest = rotate(portraits.slice(0,24)).sort((a,b) => {
    const rank = (p: typeof a) => Math.abs(group - p.group) + (parity !== null && p.index % 2 !== parity ? 5 : 0);
    return rank(a) - rank(b);
  });
  // Prefer the matching age group and nonhuman characters before other age groups.
  for (const options of [[...preferred, ...fun], rest]) {
    for (let frame = 0; frame < frameNames.length; frame++) {
      for (const item of options) {
        const candidate = withFrame(item, frame);
        if (!used.has(candidate.id)) return candidate;
      }
    }
  }
  return withFrame(preferred[0], 0);
}

export function portraitFor(learner: Learner) {
  return portraitById(learner.profileAvatar) ?? suggestedPortrait(learner);
}

export function planPortraits(students: Student[]) {
  const used = new Set(students.map(s => s.profileAvatar).filter((id): id is string => !!id));
  return students.filter(s => !s.profileAvatar && !s.avatar && s.status !== 'inactive')
    .sort((a,b) => Number(!a.birthYear) - Number(!b.birthYear) || a.id.localeCompare(b.id))
    .map(student => {
      const portrait = suggestedPortrait(student, used);
      used.add(portrait.id);
      return {student, portrait};
    });
}
