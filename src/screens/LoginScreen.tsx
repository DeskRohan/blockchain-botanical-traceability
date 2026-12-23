import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { ArrowRight, AlertCircle, Lock, Leaf, ShieldCheck, Eye, EyeOff } from 'lucide-react';

interface LoginScreenProps {
  onNavigate: (screen: string) => void;
  onVerifyBatch?: (batchId?: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onNavigate }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Please enter both email/phone and password.');
      return;
    }

    setIsSubmitting(true);

    try {
      await login({ email, password });
      onNavigate('dashboard');
    } catch (err: any) {
      setError(
        err?.message ||
          'Authentication failed. Please check credentials or register a new account.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-4rem)] flex items-center justify-center px-4 sm:px-6 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="bg-white p-7 sm:p-9 rounded-2xl border border-botani-border shadow-card">
          <div className="mb-7 space-y-3">
            <div className="inline-flex items-center gap-2">
              <div className="relative w-10 h-10 rounded-xl bg-[#0053E2] text-white flex items-center justify-center shadow-sm">
                <Leaf className="w-5 h-5" />
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#FFC220] border-2 border-white" />
              </div>
              <div>
                <div className="font-brand text-xl font-bold leading-none">
                  FarmsGo
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#66635C] mt-0.5">
                  Stakeholder Portal
                </div>
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-serif font-bold text-[#302D2B]">Sign in</h1>
              <p className="text-sm text-[#66635C] mt-1">
                Access your botanical supply-chain and verification workspace.
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="fg-label">Official Email (@farmsgo.in) or Phone</label>
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="stakeholder@farmsgo.in or phone number"
                className="fg-input px-3.5 py-2.5"
              />
            </div>

            <div>
              <label className="fg-label">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="fg-input px-3.5 py-2.5 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#66635C] hover:text-[#302D2B]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-[#0053E2] hover:bg-[#003EB0] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 mt-2 touch-target"
            >
              <Lock className="w-4 h-4" />
              <span>{isSubmitting ? 'Authenticating...' : 'Sign In to Portal'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-botani-border text-center text-xs text-[#66635C]">
            Need to onboard a new entity?{' '}
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="font-semibold text-[#0053E2] hover:underline inline-flex items-center gap-1"
            >
              <span>Register Stakeholder Account</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 text-[11px] text-[#66635C]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#0053E2]" />
          <span>Secured by Firebase Authentication &amp; Ethereum Sepolia</span>
        </div>
      </div>
    </div>
  );
};
