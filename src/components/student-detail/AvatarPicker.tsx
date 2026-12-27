import React, {useState} from 'react';
import { Check, ChevronDown, Shuffle } from 'lucide-react';
import { avatarGroups, frameNames, withFrame, portraitById, portraits } from '../../lib/learnerAvatars';
import { LearnerAvatar } from '../ui/LearnerAvatar';

interface Props {
  value: string;
  onChange: (id: string) => void;
  open?: boolean;
  disabled?: boolean;
}

export function AvatarPicker({value, onChange, open = false, disabled}: Props) {
  const selected = portraitById(value) ?? withFrame(portraits[0], 0);
  const [expanded, setExpanded] = useState(open);
  const [group, setGroup] = useState(selected.group);
  return (
    <fieldset disabled={disabled} className="rounded-2xl border border-sky-100 bg-white p-4 text-left">
      <div className="flex items-center gap-3">
        <div className="h-16 w-16 shrink-0 rounded-2xl shadow-sm ring-2 ring-white">
          <LearnerAvatar student={{id:'preview', birthYear:'', profileAvatar:selected.id}}/>
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-bold text-slate-900">Ảnh đại diện</h4>
          <p className="text-xs mt-1 text-slate-600">{selected.name} · {avatarGroups[selected.group]}</p>
        </div>
        <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}
          className="flex shrink-0 items-center gap-1 rounded-xl bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800 hover:bg-sky-100">
          {expanded ? 'Thu gọn' : 'Đổi ảnh'}<ChevronDown size={15} className={expanded ? 'rotate-180' : ''}/>
        </button>
      </div>
      {expanded && <div className="mt-4 border-t border-slate-100 pt-3">
        <div className="flex gap-1.5 flex-wrap" aria-label="Nhóm ảnh">
          {avatarGroups.map((label, row) => (
            <button type="button" key={label} aria-pressed={group === row} onClick={() => setGroup(row)}
              className={'rounded-full px-3 py-2 text-xs font-semibold ' + (group === row ? 'bg-sky-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-sky-50')}>
              {label}
            </button>
          ))}
        </div>
        <div className="my-4 grid grid-cols-3 sm:grid-cols-6 gap-3 max-w-xl">
          {portraits.filter(p => p.group === group).map(p => (
            <button type="button" aria-pressed={selected.index === p.index} aria-label={p.name} title={p.name}
              key={p.id} onClick={() => onChange(withFrame(p, selected.frame).id)}
              className={'aspect-square relative rounded-2xl hover:scale-105 transition-transform focus-visible:outline-sky-800 ' +
                (selected.index === p.index ? 'ring-[3px] ring-sky-600 ring-offset-2' : '')}>
              <LearnerAvatar student={{id:'preview', birthYear:'', profileAvatar:p.id}}/>
              {selected.index === p.index && <span className="absolute -right-1 -bottom-1 rounded-full bg-sky-700 p-1 text-white ring-2 ring-white"><Check size={13}/></span>}
            </button>
          ))}
        </div>
        <div className="flex gap-2 flex-wrap mb-3 items-center">
          <span className="text-xs font-semibold text-slate-600">Khung ảnh</span>
          {frameNames.map((label, frame) => (
            <button type="button" key={label} aria-pressed={frame === selected.frame}
              onClick={() => onChange(withFrame(selected, frame).id)}
              className={'text-xs font-bold border rounded-xl px-2.5 py-2 ' +
                (frame === selected.frame ? 'border-sky-500 bg-sky-50 text-sky-800' : 'border-slate-200 text-slate-600')}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex justify-between items-center gap-2">
          <span className="text-xs text-slate-500">Ảnh sẽ hiện trên cổng học viên sau khi lưu.</span>
          <button type="button" className="flex gap-1 text-sky-700 items-center text-xs font-bold shrink-0" onClick={() => {
            const next = portraits[(selected.index + 1 + Math.floor(Math.random() * (portraits.length-1))) % portraits.length];
            onChange(withFrame(next, selected.frame).id);
            setGroup(next.group);
          }}><Shuffle size={14}/>Ngẫu nhiên</button>
        </div>
      </div>}
    </fieldset>
  );
}
