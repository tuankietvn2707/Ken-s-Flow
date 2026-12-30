import {plainText} from '../../../lib/assessment';
import React from 'react';
import RichTextEditor from '../../ui/RichTextEditor';

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export const EssayQuestion: React.FC<Props> = ({ value, onChange }) => {
  return (
    <div className="space-y-4">
      <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Viết nội dung tự luận</p>
      <RichTextEditor
        value={value}
        onChange={onChange}
        placeholder="Trình bày bài viết của bạn tại đây... (Hỗ trợ định dạng in đậm, nghiêng, kích thước)"
        minHeight="200px"
      />
      <p className="text-xs font-semibold text-slate-600 text-right">
        {plainText(value).split(/\s+/).filter(Boolean).length} từ
      </p>
    </div>
  );
};
