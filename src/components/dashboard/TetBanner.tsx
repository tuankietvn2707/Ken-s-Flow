import React from 'react';

// The decorative artwork is only requested when the banner is mounted.
export default function TetBanner({ motionEnabled }: { motionEnabled: boolean }) {
  return (
    <section className="tet-banner" data-motion={motionEnabled} aria-label="Chúc Mừng Năm Mới">
      <div className="tet-art" aria-hidden="true">
        <img decoding="async" className="cloud-left" src="/don-loc/xuan/may-xuan.svg" alt="" />
        <img decoding="async" className="cloud-right" src="/don-loc/xuan/may-xuan.svg" alt="" />
        <img decoding="async" className="lanterns" src="/don-loc/xuan/den-long.svg" alt="" />
        <img decoding="async" className="apricot" src="/don-loc/xuan/mai-vang.svg" alt="" />
        <img decoding="async" className="peach" src="/don-loc/xuan/dao-hong.svg" alt="" />
        <img decoding="async" className="fan" src="/don-loc/xuan/quat.svg" alt="" />
        <img decoding="async" className="envelopes" src="/don-loc/xuan/loc-xuan.svg" alt="" />
        <img decoding="async" className="swallow" src="/don-loc/en-xuan.svg" alt="" />
        <img decoding="async" className="goat" src="/don-loc/xuan/de-li-xi.webp" alt="" />
        <img decoding="async" className="gold" src="/don-loc/xuan/vang.svg" alt="" />
      </div>
      <div className="tet-wishes">
        <div className="tet-year">Xuân Đinh Mùi 2027</div>
        <h2>Chúc Mừng Năm Mới</h2>
        <p>Vạn sự như ý · Khai xuân đắc lộc · Học hành tấn tới</p>
      </div>
    </section>
  );
}
