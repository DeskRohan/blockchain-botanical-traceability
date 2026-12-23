import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { ShieldCheck, ArrowRight, AlertCircle, KeyRound, Lock, Eye, EyeOff } from 'lucide-react';

interface KycAdminLoginScreenProps {
  onLoginSuccess: () => void;
}

export const KycAdminLoginScreen: React.FC<KycAdminLoginScreenProps> = ({ onLoginSuccess }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('kyc@farmsgo.in');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail.endsWith('@farmsgo.in')) {
      setError(
        'Access Restricted. Only official @farmsgo.in email accounts (e.g. kyc@farmsgo.in) are authorized for the KYC Admin Portal.'
      );
      return;
    }

    if (cleanEmail !== 'kyc@farmsgo.in') {
      setError(
        'Access Denied. Only kyc@farmsgo.in is registered as the authorized KYC Verification Officer.'
      );
      return;
    }

    if (password !== '123456') {
      setError('Invalid password for KYC Admin portal. (Password: 123456)');
      return;
    }

    setIsSubmitting(true);

    try {
      await login({ email: cleanEmail, password });
      onLoginSuccess();
    } catch (err: any) {
      setError(err.message || 'KYC Admin Login failed. Check credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center px-4 sm:px-6 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFC220]/25 border border-[#FFC220]/60 text-[#302D2B] text-[11px] font-semibold uppercase tracking-wider">
            <Lock className="w-3 h-3" />
            <span>Restricted • KYC Audit Portal</span>
          </div>
          <h1 className="text-3xl font-serif font-bold text-[#302D2B]">FarmsGo KYC Login</h1>
          <p className="text-[#66635C] text-sm">
            Restricted to authorized FarmsGo Quality Officers (@farmsgo.in) evaluating e-KYC
            submissions.
          </p>
        </div>

        <div className="bg-white p-7 rounded-2xl border border-botani-border shadow-card">
          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="fg-label">FarmsGo Officer Email (@farmsgo.in) *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="kyc@farmsgo.in"
                className="fg-input px-3.5 py-2.5 font-mono text-xs"
              />
            </div>

            <div>
              <label className="fg-label">Admin Password *</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="123456"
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
              <div className="text-[11px] text-[#0053E2] font-mono mt-1.5 flex items-center gap-1">
                <KeyRound className="w-3 h-3" />
                <span>Authorized Login: kyc@farmsgo.in / 123456</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-6 rounded-xl bg-[#0053E2] hover:bg-[#003EB0] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 mt-2 touch-target"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {isSubmitting ? 'Verifying FarmsGo Credentials...' : 'Sign In to KYC Panel'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
