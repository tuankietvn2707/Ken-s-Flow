import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';

export default function Onboarding({ onSave }: { onSave: (name: string) => void }) {
  const [name, setName] = useState('');
  const [step, setStep] = useState(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      setStep(2);
      setTimeout(() => {
        onSave(name.trim());
      }, 2500);
    }
  };

  if (step === 2) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div></div>
          <h1 className="text-2xl font-bold text-sky-950">
            Welcome <span className="text-sky-600">{name}</span> to WebApp!
          </h1>
          <p className="text-sky-700/80 animate-pulse">Preparing your workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-md w-full glass rounded-3xl shadow-xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-8 h-8 text-sky-600" />
          </div>
          <h1 className="text-2xl font-bold text-sky-950">Welcome!</h1>
          <p className="text-sky-700/80">We are glad to have you on board.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-sky-900 mb-2">You are_______?</label>
            <Input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name..."
              className="bg-white"
            />
          </div>
          <Button
            type="submit"
            className="w-full py-6 text-base"
          >
            Start Now
          </Button>
        </form>
      </div>
    </div>
  );
}

