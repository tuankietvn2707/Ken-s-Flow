import React from 'react';
import { FileText, ArrowLeft, Scale, ShieldAlert, CheckCircle } from 'lucide-react';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-slate-100 border border-slate-100 p-8 sm:p-12">
        
        {/* Header */}
        <div className="flex flex-col items-center text-center pb-8 border-b border-slate-100">
          <div className="bg-sky-50 p-4 rounded-2xl text-sky-600 mb-4 ring-4 ring-sky-50">
            <FileText className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Terms of Service
          </h1>
          <p className="text-sm font-bold text-slate-400 mt-2 uppercase tracking-wider">
            TutorFlow - Teacher & Student Management
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Last Updated: June 24, 2026
          </p>
        </div>

        {/* Content */}
        <div className="mt-8 space-y-8 text-slate-600 leading-relaxed text-sm">
          
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing or using the TutorFlow application, you agree to comply with and be bound by these Terms of Service. If you do not agree to any portion of these terms, please do not use our services.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              2. Lawful Use of Service
            </h2>
            <p>
              You agree to use TutorFlow only for lawful purposes related to teaching management, class administration, tuition tracking, homework, and personal financial tracking. You agree not to:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Use the service for any illegal, harmful, or fraudulent purpose.</li>
              <li>Upload or attach files containing malware, viruses, or content violating copyright laws.</li>
              <li>Attempt to gain unauthorized access to other user accounts or service servers.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              3. Account & Security
            </h2>
            <p>
              When signing in via Google Sign-In or Email, you are responsible for maintaining the confidentiality of your credentials. You are fully responsible for all activities occurring under your account. Please notify us immediately upon detecting any unauthorized account usage.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              4. Intellectual Property Rights
            </h2>
            <p>
              All interface content, designs, logos, and source code of the TutorFlow application remain the exclusive property of the developer. You may not copy, distribute, or reproduce any part of the service without prior written consent.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              5. Disclaimer & Limitation of Liability
            </h2>
            <p>
              TutorFlow is provided on an "as is" and "as available" basis. We make every reasonable effort to maintain continuous, stable, and safe operation, but we do not guarantee the service will be completely error-free or uninterrupted.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              6. Changes to Terms of Service
            </h2>
            <p>
              We reserve the right to update or modify these Terms of Service at any time to reflect feature improvements or legal regulatory updates. Any changes take effect immediately upon posting to this page.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              7. Contact Information
            </h2>
            <p>
              If you have any questions regarding these Terms of Service, please send feedback to:
            </p>
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 mt-2 flex items-center gap-3">
              <div className="bg-sky-500 text-white p-2 rounded-xl">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Legal & Support Department</p>
                <p className="text-sm font-black text-slate-700">tuankietvn2707@gmail.com</p>
              </div>
            </div>
          </section>

        </div>

        {/* Footer */}
        <div className="mt-12 pt-8 border-t border-slate-100 flex justify-between items-center text-xs text-slate-400">
          <p>© 2026 TutorFlow. All rights reserved.</p>
          <button 
            onClick={() => window.location.href = '/'}
            className="flex items-center gap-1.5 font-bold text-sky-600 hover:text-sky-700 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </button>
        </div>

      </div>
    </div>
  );
}
