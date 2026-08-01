import React from 'react';
import { Shield, ArrowLeft, Lock, FileText, CheckCircle } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-slate-100 border border-slate-100 p-8 sm:p-12">
        
        {/* Header */}
        <div className="flex flex-col items-center text-center pb-8 border-b border-slate-100">
          <div className="bg-sky-50 p-4 rounded-2xl text-sky-600 mb-4 ring-4 ring-sky-50">
            <Shield className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Privacy Policy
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
              1. Overview
            </h2>
            <p>
              TutorFlow is committed to protecting your privacy and personal information. This Privacy Policy explains how we collect, use, store, and safeguard your information when you use the TutorFlow application (including web versions and associated services).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              2. Information We Collect
            </h2>
            <p>
              We collect the following types of information to provide and improve our service:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Account Information:</strong> When signing in via Google or email account, we receive basic public information such as full name, email address, and profile picture.
              </li>
              <li>
                <strong>Teaching & Management Data:</strong> Information regarding classes, students, grades, homework assignments (including file attachments and quiz test results).
              </li>
              <li>
                <strong>Financial Data:</strong> Tuition payments, income/expenses, salary tracking, and personal financial goals entered and managed by you.
              </li>
              <li>
                <strong>Integration Data (Google Calendar):</strong> If you enable Google Calendar synchronization, we access your schedule to display and manage lesson schedules conveniently. We do not share your calendar data with any third parties.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              3. How We Use Information
            </h2>
            <p>
              Collected information is used for the following purposes:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>To provide, operate, and maintain all features of the TutorFlow application.</li>
              <li>To synchronize lesson schedules with your Google Calendar account upon permission.</li>
              <li>To send real-time notifications regarding homework and tuition between teachers and students.</li>
              <li>To secure accounts and prevent unauthorized access, spoofing, or fraudulent behavior.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              4. Security & Data Storage
            </h2>
            <p>
              Your data is stored securely on Firebase's high-security cloud database platform (powered by Google Cloud). We enforce strict Security Rules to ensure only authorized accounts can access and edit their corresponding personal data.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              5. Your Data Rights
            </h2>
            <p>
              You maintain full control over your data:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>You can view, edit, or delete personal information directly from the application interface.</li>
              <li>You can unlink Google Calendar or revoke Google account permissions at any time via your Google account settings.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              6. Contact Us
            </h2>
            <p>
              If you have any questions or feedback regarding this Privacy Policy, please contact the developer via email:
            </p>
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 mt-2 flex items-center gap-3">
              <div className="bg-sky-500 text-white p-2 rounded-xl">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Customer Support Email</p>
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
