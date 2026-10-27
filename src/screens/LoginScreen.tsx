import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { ArrowRight, AlertCircle, Lock, Leaf } from 'lucide-react';

interface LoginScreenProps {
  onNavigate: (screen: string) => void;
  onVerifyBatch?: (batchId?: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onNavigate }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
      setError(err?.message || 'Authentication failed. Please check credentials or register a new account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-5rem)] flex items-center justify-center px-3.5 sm:px-6 lg:px-8 py-6 sm:py-10">
      <div className="w-full max-w-md bg-botani-surface p-6 sm:p-10 rounded-2xl sm:rounded-3xl border border-botani-border shadow-elevated">
        <div className="text-center mb-6 sm:mb-8">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-botani-green/10 text-botani-green flex items-center justify-center mx-auto mb-3 border border-botani-green/30">
            <Leaf className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-botani-text">
            Welcome Back
          </h2>
          <p className="text-sm text-botani-muted mt-1">
            Sign in to access your FarmsGo botanical traceability portal.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-2">
              Official Email (@farmsgo.in) or Phone
            </label>
            <input
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. stakeholder@farmsgo.in or phone number"
              className="w-full px-4 py-3.5 rounded-xl bg-botani-bg border border-botani-border focus:border-botani-green focus:ring-1 focus:ring-botani-green text-botani-text text-sm transition-all outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-2">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full px-4 py-3.5 rounded-xl bg-botani-bg border border-botani-border focus:border-botani-green focus:ring-1 focus:ring-botani-green text-botani-text text-sm transition-all outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 px-6 rounded-xl bg-botani-green hover:bg-botani-green-dark text-white font-medium text-sm shadow-card flex items-center justify-center gap-2 transition-all disabled:opacity-50 mt-4 cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>{isSubmitting ? 'Authenticating...' : 'Sign In to Portal'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-botani-border text-center">
          <p className="text-sm text-botani-muted">
            Need to onboard a new entity?{' '}
            <button
              onClick={() => onNavigate('register')}
              className="font-semibold text-botani-green hover:underline inline-flex items-center gap-1 mt-1 cursor-pointer"
            >
              <span>Register Stakeholder Account</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
