import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { UserRole } from '../types/index.js';
import { Leaf, ArrowRight, AlertCircle, Wallet, Building, ShieldCheck, Eye, EyeOff } from 'lucide-react';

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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
    <div className="min-h-[calc(100dvh-4rem)] flex items-center justify-center px-4 sm:px-6 py-10">
      <div className="w-full max-w-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="fg-eyebrow mx-auto">
            <Leaf className="w-3.5 h-3.5" />
            <span>FarmsGo Stakeholder Onboarding</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#302D2B]">
            Stakeholder Registration
          </h1>
          <p className="text-[#66635C] text-sm max-w-lg mx-auto">
            Register your entity to participate in decentralized botanical batch custody and
            cryptographic verification.
          </p>
        </div>

        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-botani-border shadow-card">
          {error && (
            <div
              role="alert"
              className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Group 1: Identity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="fg-label">Authorized Signatory Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ramesh Patel / Dr. Shruti"
                  className="fg-input px-3.5 py-2.5"
                />
              </div>

              <div>
                <label className="fg-label">Organization / Facility (Optional)</label>
                <div className="relative">
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="e.g. Patel Organic Farms"
                    className="fg-input pl-9 pr-3.5 py-2.5"
                  />
                  <Building className="w-4 h-4 text-[#827F77] absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>
            </div>

            {/* Group 2: Contact */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="fg-label">Official Email (@farmsgo.in) *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailFieldError) setEmailFieldError(null);
                  }}
                  placeholder="stakeholder@farmsgo.in"
                  className={`fg-input px-3.5 py-2.5 ${
                    emailFieldError ? 'border-red-500 ring-2 ring-red-100' : ''
                  } ${emailShake ? 'animate-shake' : ''}`}
                />
                {emailFieldError && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{emailFieldError}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="fg-label">Mobile Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (phoneFieldError) setPhoneFieldError(null);
                  }}
                  placeholder="+91 98765 43210"
                  className={`fg-input px-3.5 py-2.5 ${
                    phoneFieldError ? 'border-red-500 ring-2 ring-red-100' : ''
                  } ${phoneShake ? 'animate-shake' : ''}`}
                />
                {phoneFieldError && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{phoneFieldError}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Group 3: Role & Wallet */}
            <div className="pt-4 border-t border-botani-border grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="fg-label">Supply-Chain Role *</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="fg-input px-3.5 py-2.5"
                >
                  <option value="Farmer">Farmer / Cultivator</option>
                  <option value="Wild Collector">Wild Collector</option>
                  <option value="Collection Center">Collection Center</option>
                  <option value="Laboratory">Testing Laboratory</option>
                  <option value="Manufacturer">Ayurvedic Medicine Manufacturer</option>
                  <option value="Quality Assurance Officer">Quality Assurance (QA) Officer</option>
                </select>
              </div>

              <div>
                <label className="fg-label">Ethereum Sepolia Wallet (Optional)</label>
                <div className="relative">
                  <input
                    type="text"
                    value={walletAddress}
                    onChange={(e) => setWalletAddress(e.target.value)}
                    placeholder="0x... (Auto-generated if empty)"
                    className="fg-input pl-9 pr-3.5 py-2.5 font-mono text-xs"
                  />
                  <Wallet className="w-4 h-4 text-[#827F77] absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>
            </div>

            {/* Group 4: Security */}
            <div className="pt-4 border-t border-botani-border grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="fg-label">Account Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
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

              <div>
                <label className="fg-label">Confirm Password *</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="fg-input px-3.5 py-2.5 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#66635C] hover:text-[#302D2B]"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-6 rounded-xl bg-[#0053E2] hover:bg-[#003EB0] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 mt-2 touch-target"
            >
              <span>
                {isSubmitting ? 'Registering with Firebase...' : `Complete ${role} Registration`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#66635C] px-1">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0053E2]" />
            <span>e-KYC required before batch issuance</span>
          </span>
          <span>
            Already registered?{' '}
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="font-semibold text-[#0053E2] hover:underline"
            >
              Sign In Here
            </button>
          </span>
        </div>
      </div>
    </div>
  );
};
