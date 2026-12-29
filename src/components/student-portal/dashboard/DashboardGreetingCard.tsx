import React from 'react';
import { GraduationCap, MessageCircleHeart } from 'lucide-react';

export function DashboardGreetingCard({
  name,
  comment,
  isTet,
}: {
  name: string;
  comment?: string;
  isTet: boolean;
}) {
  return (
    <section className="portal-paper portal-greeting">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="portal-kicker">Chào mừng trở lại</p>
          <h2>{name}</h2>
          <p className="portal-caption mt-1">
            {isTet
              ? 'Chúc bạn năm mới học thật vui và tiến bộ mỗi ngày!'
              : 'Chúc bạn có một ngày học tập thật hứng khởi!'}
          </p>
        </div>
        {isTet ? <span className="portal-art" aria-hidden="true" /> : <GraduationCap size={38} />}
      </div>
      {comment && (
        <div className="portal-note">
          <h3>
            <MessageCircleHeart size={16} /> Lời khen gần nhất
          </h3>
          <p>“{comment}”</p>
        </div>
      )}
    </section>
  );
}
