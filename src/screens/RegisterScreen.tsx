import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { UserRole } from '../types/index.js';
import {
  Leaf,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Sprout,
  Compass,
  Building2,
  FlaskConical,
  Wallet,
  Building,
} from 'lucide-react';

interface RegisterScreenProps {
  onNavigate: (screen: string) => void;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({ onNavigate }) => {
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('Farmer');
  const [walletAddress, setWalletAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [emailFieldError, setEmailFieldError] = useState<string | null>(null);
  const [phoneFieldError, setPhoneFieldError] = useState<string | null>(null);

  const [emailShake, setEmailShake] = useState(false);
  const [phoneShake, setPhoneShake] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setEmailFieldError(null);
    setPhoneFieldError(null);

    let hasValidationError = false;

    if (!name || !email || !phone || !password || !confirmPassword) {
      setError('Please fill in all required fields.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    // Client-side email domain validation
    if (!email.trim().toLowerCase().endsWith('@farmsgo.in')) {
      setEmailFieldError('Email address must end with @farmsgo.in (e.g. yourname@farmsgo.in)');
      setEmailShake(true);
      setTimeout(() => setEmailShake(false), 500);
      hasValidationError = true;
    }

    if (hasValidationError) {
      return;
    }

    setIsSubmitting(true);

    try {
      await register({
        name,
        email,
        phone,
        role,
        organization: organization.trim() || undefined,
        walletAddress: walletAddress.trim() || undefined,
        password,
      });
      onNavigate('dashboard');
    } catch (err: any) {
      const msg: string = err?.message || 'Registration failed.';

      if (msg.toLowerCase().includes('phone')) {
        setPhoneFieldError('Phone number already exists');
        setPhoneShake(true);
        setTimeout(() => setPhoneShake(false), 500);
      } else if (msg.toLowerCase().includes('email') || msg.toLowerCase().includes('@farmsgo.in')) {
        setEmailFieldError(msg);
        setEmailShake(true);
        setTimeout(() => setEmailShake(false), 500);
      } else {
        setError(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-5rem)] flex items-center justify-center px-3.5 sm:px-6 py-6 sm:py-10">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-botani-green/10 border border-botani-green/20 text-botani-green text-xs font-medium uppercase tracking-widest mb-3">
            <Leaf className="w-3.5 h-3.5" />
            <span>FarmsGo Stakeholder Onboarding</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-serif font-bold text-botani-text">Stakeholder Registration</h1>
          <p className="text-botani-muted text-xs sm:text-sm mt-2 max-w-md mx-auto">
            Register your entity to participate in dynamic decentralized Ashwagandha batch custody and cryptographic verification.
          </p>
        </div>

        {/* Card Form */}
        <div className="bg-botani-surface p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-botani-border shadow-elevated">
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name & Organization */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1.5">
                  Authorized Signatory Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ramesh Patel / Dr. Shruti"
                  className="w-full px-4 py-3 rounded-xl bg-botani-bg border border-botani-border focus:border-botani-green focus:ring-1 focus:ring-botani-green text-botani-text text-sm transition-all outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1.5">
                  Organization / Facility Name (Optional)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="e.g. Patel Organic Farms / GreenLabs"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-botani-bg border border-botani-border focus:border-botani-green focus:ring-1 focus:ring-botani-green text-botani-text text-sm transition-all outline-none"
                  />
                  <Building className="w-4 h-4 text-botani-muted absolute left-3.5 top-3.5" />
                </div>
              </div>
            </div>

            {/* Email & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1.5">
                  Official Email Address (@farmsgo.in) *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailFieldError) setEmailFieldError(null);
                  }}
                  placeholder="stakeholder@farmsgo.in"
                  className={`w-full px-4 py-3 rounded-xl bg-botani-bg border text-botani-text text-sm transition-all outline-none ${
                    emailFieldError
                      ? 'border-red-500 ring-2 ring-red-200'
                      : 'border-botani-border focus:border-botani-green focus:ring-1 focus:ring-botani-green'
                  } ${emailShake ? 'animate-shake' : ''}`}
                />
                {emailFieldError && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{emailFieldError}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1.5">
                  Mobile Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (phoneFieldError) setPhoneFieldError(null);
                  }}
                  placeholder="+91 98765 43210"
                  className={`w-full px-4 py-3 rounded-xl bg-botani-bg border text-botani-text text-sm transition-all outline-none ${
                    phoneFieldError
                      ? 'border-red-500 ring-2 ring-red-200'
                      : 'border-botani-border focus:border-botani-green focus:ring-1 focus:ring-botani-green'
                  } ${phoneShake ? 'animate-shake' : ''}`}
                />
                {phoneFieldError && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{phoneFieldError}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Role Selection Dropdown */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-2">
                Select Your Supply-Chain Role *
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-4 py-3 rounded-xl bg-botani-bg border border-botani-border focus:border-botani-green focus:ring-1 focus:ring-botani-green text-botani-text text-sm transition-all outline-none"
              >
                <option value="Farmer">Farmer / Cultivator</option>
                <option value="Wild Collector">Wild Collector</option>
                <option value="Collection Center">Collection Center</option>
                <option value="Laboratory">Testing Laboratory</option>
                <option value="Manufacturer">Ayurvedic Medicine Manufacturer</option>
                <option value="Quality Assurance Officer">Quality Assurance (QA) Officer</option>
              </select>
            </div>

            {/* Wallet Address */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1.5">
                Ethereum Sepolia Wallet Address (Optional)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value)}
                  placeholder="0x... (Auto-generated if empty)"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-botani-bg border border-botani-border focus:border-botani-green focus:ring-1 focus:ring-botani-green text-botani-text text-xs font-mono transition-all outline-none"
                />
                <Wallet className="w-4 h-4 text-botani-muted absolute left-3.5 top-3.5" />
              </div>
            </div>

            {/* Password & Confirm Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1.5">
                  Account Password *
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full px-4 py-3 rounded-xl bg-botani-bg border border-botani-border focus:border-botani-green focus:ring-1 focus:ring-botani-green text-botani-text text-sm transition-all outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-botani-muted mb-1.5">
                  Confirm Password *
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-4 py-3 rounded-xl bg-botani-bg border border-botani-border focus:border-botani-green focus:ring-1 focus:ring-botani-green text-botani-text text-sm transition-all outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 px-6 rounded-full bg-botani-green hover:bg-botani-green-dark text-white font-medium text-sm shadow-card flex items-center justify-center gap-2 transition-all disabled:opacity-50 mt-4"
            >
              <span>{isSubmitting ? 'Registering with Firebase...' : `Complete ${role} Registration`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Footer link to Login */}
        <div className="text-center mt-6 text-sm text-botani-muted">
          Already have a registered stakeholder account?{' '}
          <button
            onClick={() => onNavigate('login')}
            className="font-medium text-botani-green hover:underline"
          >
            Sign In Here
          </button>
        </div>
      </div>
    </div>
  );
};
