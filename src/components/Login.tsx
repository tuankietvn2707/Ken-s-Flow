import React, { useState } from 'react';
import { auth, googleProvider, setCachedAccessToken, setSigningIn } from '../firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider, sendPasswordResetEmail } from 'firebase/auth';
import { Wallet, AlertTriangle, Smartphone, Mail, Globe, X, Check, Code } from 'lucide-react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { motion } from 'motion/react';
import { toast } from 'sonner';

export default function Login({ onBackToHome }: { onBackToHome?: () => void }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [showCapacitorInfo, setShowCapacitorInfo] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const authPromise = isLogin 
        ? signInWithEmailAndPassword(auth, email.trim(), password)
        : createUserWithEmailAndPassword(auth, email.trim(), password);
        
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('TIMEOUT')), 12000)
      );

      await Promise.race([authPromise, timeoutPromise]);
    } catch (err: any) {
      console.error('Auth Error:', err);
      if (err.message === 'TIMEOUT') {
        setError('Kết nối máy chủ mất quá nhiều thời gian. Vui lòng kiểm tra lại Wifi/4G hoặc thử đăng nhập lại.');
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        setError('Mật khẩu hoặc email không chính xác. Nếu bạn từng đăng ký bằng Google, hãy bấm "Quên mật khẩu" bên dưới.');
      } else if (err.code === 'auth/network-request-failed') {
        setError('Lỗi kết nối mạng. Vui lòng kiểm tra lại kết nối mạng trên điện thoại.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Định dạng email không hợp lệ.');
      } else {
        setError(err.message || 'Đã xảy ra lỗi. Vui lòng thử lại.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Vui lòng nhập email trước khi yêu cầu khôi phục mật khẩu.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setResetSent(true);
      toast.success('Đã gửi email khôi phục mật khẩu. Vui lòng kiểm tra hộp thư đến!');
    } catch (err: any) {
      console.error('Password reset error:', err);
      if (err.code === 'auth/user-not-found') {
        setError('Không tìm thấy tài khoản nào với email này.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Email không đúng định dạng.');
      } else {
        setError(err.message || 'Không thể gửi email khôi phục mật khẩu.');
      }
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    // Chỉ kiểm tra redirect result trên Web khi có redirect thực sự, bỏ qua trên native app Xcode/Capacitor để tránh treo
    const isCap = typeof window !== 'undefined' && (
      (window as any).Capacitor || 
      window.location.protocol === 'capacitor:' || 
      window.location.protocol === 'file:' ||
      (window.location.hostname === 'localhost' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent))
    );

    if (isCap) return;

    const handleRedirect = async () => {
      if (!auth || typeof auth.onAuthStateChanged !== 'function') return;
      try {
        const result = await Promise.race([
          getRedirectResult(auth),
          new Promise((resolve) => setTimeout(() => resolve(null), 3000))
        ]);
        if (result) {
          const credential = GoogleAuthProvider.credentialFromResult(result as any);
          if (credential?.accessToken) {
            setCachedAccessToken(credential.accessToken);
          }
        }
      } catch (err: any) {
        console.warn('Passive getRedirectResult check safely ignored on page mount:', err);
      }
    };
    handleRedirect();
  }, []);

  const handleGoogleLogin = async () => {
    setError('');

    // Kiểm tra xem có phải môi trường ứng dụng di động đóng gói (Capacitor) hay không
    const isCap = typeof window !== 'undefined' && (
      (window as any).Capacitor || 
      window.location.protocol === 'capacitor:' || 
      (window.location.hostname === 'localhost' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent))
    );

    if (isCap) {
      setShowCapacitorInfo(true);
      return;
    }

    setLoading(true);
    setSigningIn(true);
    const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
    const hostname = typeof window !== 'undefined' ? window.location.hostname : 'hiện tại';

    try {
      // Ưu tiên đăng nhập bằng Popup
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });

      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setCachedAccessToken(credential.accessToken);
      }
    } catch (err: any) {
      console.warn('Google popup login error:', err);
      const errStr = String(err?.message || err?.code || '');

      if (err?.code === 'auth/unauthorized-domain' || errStr.includes('unauthorized-domain')) {
        setError(`Tên miền "${hostname}" chưa được ủy quyền. Vui lòng vào Firebase Console -> Authentication -> Settings -> Authorized domains và thêm tên miền "${hostname}".`);
      } else if (err?.code === 'auth/popup-closed-by-user' || errStr.includes('popup-closed-by-user')) {
        setError('Bạn đã đóng cửa sổ đăng nhập Google. Vui lòng bấm lại nút Google để thử lại.');
      } else if (isInIframe) {
        setError('Đăng nhập Google bị hạn chế khi xem trong khung nhúng (Preview / Iframe). Vui lòng bấm "Mở ứng dụng ở Tab mới" bên dưới hoặc đăng nhập bằng Email/Mật khẩu.');
      } else {
        // Thử dự phòng bằng Redirect nếu đang ở Tab mới độc lập
        try {
          const provider = new GoogleAuthProvider();
          provider.setCustomParameters({ prompt: 'select_account' });
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirectErr: any) {
          console.warn('Redirect login safely caught:', redirectErr);
          const redirectErrStr = String(redirectErr?.message || redirectErr?.code || '');
          if (redirectErr?.code === 'auth/unauthorized-domain' || redirectErrStr.includes('unauthorized-domain')) {
            setError(`Tên miền "${hostname}" chưa được ủy quyền. Vui lòng vào Firebase Console -> Authentication -> Settings -> Authorized domains và thêm tên miền "${hostname}".`);
          } else {
            setError(`Đăng nhập Google gặp hạn chế trên trình duyệt/tên miền này (${err?.message || redirectErr?.message || 'auth/argument-error'}). Vui lòng đăng nhập bằng Email/Mật khẩu bên trên.`);
          }
        }
      }
    } finally {
      setLoading(false);
      setSigningIn(false);
    }
  };

  return (
    <div className="fixed inset-0 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans overflow-y-auto overflow-x-hidden bg-slate-50 overscroll-none">
      {/* Animated Mesh Gradients */}
      <div className="absolute top-0 -left-4 w-72 h-72 bg-sky-300 rounded-full mix-blend-multiply  opacity-30 animate-blob pointer-events-none"></div>
      <div className="absolute top-0 -right-4 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply  opacity-30 animate-blob animation-delay-2000 pointer-events-none"></div>
      <div className="absolute -bottom-8 left-20 w-72 h-72 bg-emerald-300 rounded-full mix-blend-multiply  opacity-30 animate-blob animation-delay-4000 pointer-events-none"></div>

      {/* Floating Decorative Elements */}
      <div className="absolute top-[20%] left-[8%] animate-float-slow opacity-50 pointer-events-none">
        <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="18" cy="18" r="16" stroke="url(#loginGrad1)" strokeWidth="3" strokeDasharray="4 4" />
          <defs>
            <linearGradient id="loginGrad1" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38BDF8" stopOpacity="0.7" />
              <stop offset="1" stopColor="#818CF8" stopOpacity="0.2" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      <div className="absolute bottom-[25%] right-[10%] animate-float opacity-40 pointer-events-none">
        <svg width="50" height="50" viewBox="0 0 50 50" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="3" y="3" width="44" height="44" rx="14" stroke="url(#loginGrad2)" strokeWidth="3" transform="rotate(12 25 25)" />
          <defs>
            <linearGradient id="loginGrad2" x1="0" y1="0" x2="50" y2="50" gradientUnits="userSpaceOnUse">
              <stop stopColor="#A78BFA" stopOpacity="0.6" />
              <stop offset="1" stopColor="#38BDF8" stopOpacity="0.15" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      <div className="absolute top-[60%] left-[75%] animate-float-fast opacity-30 pointer-events-none">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M14 0V28M0 14H28" stroke="url(#loginGrad3)" strokeWidth="5" strokeLinecap="round" />
          <defs>
            <linearGradient id="loginGrad3" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
              <stop stopColor="#34D399" stopOpacity="0.6" />
              <stop offset="1" stopColor="#38BDF8" stopOpacity="0.2" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Logo */}
      <motion.div 
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="sm:mx-auto sm:w-full sm:max-w-md relative z-10"
      >
        <div className="flex justify-center">
          <div className="bg-gradient-to-br from-sky-500 to-indigo-600 text-white p-3 rounded-2xl shadow-[0_8px_32px_rgba(14,165,233,0.3)]">
            <Wallet className="w-8 h-8" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold animate-rainbow-text tracking-tight">
          TutorFlow
        </h2>
        <p className="mt-2 text-center text-sm text-slate-500 font-medium">
          {isForgotPassword 
            ? 'Khôi phục mật khẩu tài khoản' 
            : (isLogin ? 'Đăng nhập để quản lý lớp học' : 'Đăng ký tài khoản mới')}
        </p>
      </motion.div>

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.15, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10"
      >
        <div className="bg-white/80 backdrop-blur-xl  border border-white/60 shadow-[0_8px_40px_rgba(14,165,233,0.08)] rounded-[28px] py-8 px-6 sm:px-10 relative overflow-hidden">
          <div className="bg-noise rounded-[28px]"></div>
          <div className="relative z-10">
            {isForgotPassword ? (
              <form className="space-y-5" onSubmit={handleForgotPasswordSubmit}>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-rose-50 border border-rose-200 text-rose-600 px-4 py-3 rounded-xl text-sm font-medium"
                  >
                    {error}
                  </motion.div>
                )}

                {resetSent ? (
                  <div className="space-y-4 text-center py-4">
                    <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-emerald-100 text-emerald-600">
                      <Check className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-medium text-slate-600 leading-relaxed">
                      Một email khôi phục mật khẩu đã được gửi đến <span className="font-semibold text-slate-900">{email}</span>. Vui lòng kiểm tra hộp thư (bao gồm cả thư rác) để đặt lại mật khẩu của bạn.
                    </p>
                    <Button
                      type="button"
                      onClick={() => {
                        setIsForgotPassword(false);
                        setResetSent(false);
                        setError('');
                      }}
                      className="w-full py-4 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                    >
                      Quay lại Đăng nhập
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-700">Địa chỉ Email</label>
                      <Input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="bg-white border-slate-200/80 focus:border-sky-400 focus:ring-sky-200"
                        placeholder="you@example.com"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={loading}
                      className="w-full py-4 text-base bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 rounded-[16px] font-bold text-white shadow-md hover:shadow-lg transition-all"
                    >
                      {loading ? 'Đang gửi...' : 'Gửi yêu cầu khôi phục'}
                    </Button>

                    <div className="text-center pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsForgotPassword(false);
                          setError('');
                        }}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-700 outline-none cursor-pointer"
                      >
                        ← Quay lại Đăng nhập
                      </button>
                    </div>
                  </>
                )}
              </form>
            ) : (
              <>
                <form className="space-y-5" onSubmit={handleSubmit}>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-rose-50 border border-rose-200 text-rose-600 px-4 py-3 rounded-xl text-sm font-medium space-y-2"
                    >
                      <p>{error}</p>
                      {(error.includes('khung nhúng') || error.includes('Iframe')) && (
                        <a
                          href={window.location.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 bg-sky-100 hover:bg-sky-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          <Globe className="w-3.5 h-3.5" />
                          Mở ứng dụng ở Tab mới
                        </a>
                      )}
                    </motion.div>
                  )}
                  <div className="space-y-1.5">
                    <label className="block text-sm font-semibold text-slate-700">Email</label>
                    <Input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="bg-white border-slate-200/80 focus:border-sky-400 focus:ring-sky-200"
                      placeholder="you@example.com"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-sm font-semibold text-slate-700">Mật khẩu</label>
                      {isLogin && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsForgotPassword(true);
                            setError('');
                          }}
                          className="text-xs font-semibold text-sky-600 hover:text-sky-700 outline-none cursor-pointer"
                        >
                          Quên mật khẩu?
                        </button>
                      )}
                    </div>
                    <Input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="bg-white border-slate-200/80 focus:border-sky-400 focus:ring-sky-200"
                      placeholder="••••••••"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full py-6 text-base bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 shadow-[0_8px_24px_rgba(14,165,233,0.3)] hover:shadow-[0_12px_32px_rgba(14,165,233,0.4)] transition-all duration-300 rounded-[16px] relative overflow-hidden group btn-magnetic"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></div>
                    <span className="relative z-10 font-bold tracking-wide">
                      {loading ? 'Đang xử lý...' : (isLogin ? 'Đăng nhập' : 'Đăng ký')}
                    </span>
                  </Button>
                </form>

                <div className="mt-6">
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200/80" />
                    </div>
                    <div className="relative flex justify-center text-sm">
                      <span className="px-3 bg-white text-slate-500 font-medium rounded-full">Hoặc tiếp tục với</span>
                    </div>
                  </div>

                  <div className="mt-6">
                    <Button
                      variant="outline"
                      onClick={handleGoogleLogin}
                      disabled={loading}
                      className="w-full flex items-center justify-center border-slate-200/80 bg-white/80 backdrop-blur-xl hover:bg-white hover:shadow-md transition-all duration-300 rounded-[16px] py-5 group btn-magnetic"
                    >
                      <svg className="w-5 h-5 mr-2.5" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                      <span className="font-semibold text-slate-700">Google</span>
                    </Button>
                  </div>
                </div>

                <div className="mt-6 text-center flex flex-col items-center gap-2">
                  <Button
                    variant="link"
                    onClick={() => { setIsLogin(!isLogin); setError(''); }}
                    className="text-sm text-sky-600 hover:text-sky-700 font-semibold"
                  >
                    {isLogin ? 'Chưa có tài khoản? Đăng ký ngay' : 'Đã có tài khoản? Đăng nhập'}
                  </Button>

                  {onBackToHome && (
                    <button
                      type="button"
                      onClick={onBackToHome}
                      className="text-xs text-slate-400 hover:text-slate-600 transition-colors font-bold mt-2 cursor-pointer border-none bg-transparent outline-none"
                    >
                      ← Quay lại Trang chủ
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </motion.div>

      {/* Capacitor Google Sign-In Info Modal */}
      {showCapacitorInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100 z-50"
          >
            <div className="p-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5 font-bold">
                  <Smartphone className="w-5 h-5 text-sky-500" />
                  <span className="text-base text-slate-800">Đăng nhập trên Điện thoại</span>
                </div>
                <button
                  onClick={() => setShowCapacitorInfo(false)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-4 space-y-4">
                <div className="flex gap-3 p-3.5 bg-sky-50/50 border border-sky-100/50 rounded-2xl">
                  <AlertTriangle className="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Vì chính sách bảo mật của Apple & Google, tính năng Đăng nhập Google trực tiếp qua Popup/Redirect <strong>không được hỗ trợ</strong> bên trong ứng dụng di động đóng gói (WKWebView).
                  </p>
                </div>

                <div className="space-y-3.5">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Vui lòng chọn 1 trong 2 cách sau:</h4>
                  
                  {/* Cách 1 */}
                  <div className="flex gap-3">
                    <div className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 font-bold text-xs flex items-center justify-center shrink-0">
                      1
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-indigo-500" /> Sử dụng Email & Mật khẩu
                      </p>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Nhập Email của bạn rồi bấm nút <strong className="text-indigo-600">"Quên mật khẩu?"</strong> bên ngoài để hệ thống gửi liên kết đặt lại mật khẩu mới. Sau đó bạn đăng nhập bằng email & mật khẩu này bình thường.
                      </p>
                    </div>
                  </div>

                  {/* Cách 2 */}
                  <div className="flex gap-3">
                    <div className="w-6 h-6 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 font-bold text-xs flex items-center justify-center shrink-0">
                      2
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1">
                        <Globe className="w-3.5 h-3.5 text-emerald-500" /> Sử dụng trên trình duyệt web
                      </p>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Mở trình duyệt (Safari hoặc Chrome) trên điện thoại và truy cập trực tiếp website: <a href="https://ken-s-flow.vercel.app" target="_blank" rel="noopener noreferrer" className="text-sky-600 font-bold hover:underline">https://ken-s-flow.vercel.app</a> để đăng nhập bằng tài khoản Google.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <Button
                  onClick={() => {
                    setShowCapacitorInfo(false);
                    setIsForgotPassword(true);
                  }}
                  className="w-full py-4 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-sm rounded-xl font-bold text-white shadow-md hover:shadow-lg transition-all"
                >
                  Đặt mật khẩu đăng nhập bằng Email
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
