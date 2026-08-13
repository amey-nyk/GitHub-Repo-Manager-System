import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { FolderGit2, Shield, ArrowRight, Github, UserCheck, Loader2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

export const Login: React.FC = () => {
  const { login, loginWithAccount } = useAuth();
  const [searchParams] = useSearchParams();
  const errorParam = searchParams.get('error');

  const [githubAccount, setGithubAccount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [accountError, setAccountError] = useState('');

  const handleAccountLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = githubAccount.trim().replace(/^@/, '');
    if (!cleanUser) {
      setAccountError('Please enter your GitHub account username.');
      return;
    }

    setAccountError('');
    setIsSubmitting(true);
    try {
      await loginWithAccount(cleanUser);
    } catch {
      setAccountError('Unable to log in with the provided GitHub account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 bg-gradient-to-br from-sky-200 via-white to-sky-100">
      <div className="max-w-md w-full card-bg p-8 text-center shadow-xl rounded-2xl border border-sky-100">
        <div className="w-16 h-16 bg-sky-100 text-sky-800 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
          <FolderGit2 className="w-8 h-8 text-sky-700" />
        </div>

        <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-1">
          PT Repo Manager
        </h1>
        <p className="text-sm text-sky-700 mb-6">
          Practical Test Repository Management Portal for Tech Leads & Engineering Managers
        </p>

        {errorParam && (
          <div className="mb-6 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-medium">
            Authentication failed. Please ensure your GitHub account has admin access to the target organization.
          </div>
        )}

        <div className="bg-sky-50 p-4 rounded-xl text-left border border-sky-100 mb-6 space-y-2 text-xs text-sky-700">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <Shield className="w-4 h-4 text-emerald-600" />
            <span>Secure Role-Based Governance</span>
          </div>
          <p>• Only manages repositories with configured prefix (default: <code className="font-mono text-slate-900">pt-</code>)</p>
          <p>• Automated retention policy enforcement & lifecycle controls</p>
          <p>• Immutable append-only audit trail logging</p>
        </div>

        {/* GitHub Account Username Login Form */}
        <form onSubmit={handleAccountLogin} className="mb-6 text-left">
          <label htmlFor="github-account-input" className="block text-xs font-semibold text-slate-700 mb-2">
            Enter GitHub Account / Username
          </label>
          <div className="relative mb-3">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Github className="w-4 h-4" />
            </div>
            <input
              id="github-account-input"
              type="text"
              value={githubAccount}
              onChange={(e) => setGithubAccount(e.target.value)}
              placeholder="e.g. octocat or your-github-username"
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-sky-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all placeholder:text-slate-400"
              disabled={isSubmitting}
              required
            />
          </div>

          {accountError && (
            <p className="text-xs text-red-600 mb-3 font-medium">{accountError}</p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm rounded-xl shadow-sm hover:shadow transition-all duration-200 group disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <UserCheck className="w-4 h-4 text-white" />
            )}
            <span>Sign In with GitHub Account</span>
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200"></div>
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-3 text-slate-500 font-medium">Or Authorize via OAuth</span>
          </div>
        </div>

        <button
          onClick={login}
          type="button"
          className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl shadow-md transition-all duration-200 group"
          aria-label="Sign in with GitHub OAuth"
        >
          <Github className="w-5 h-5 text-white" />
          <span>Authorize with GitHub OAuth</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>

        <p className="text-[12px] text-slate-500 mt-6">
          Requires GitHub account credentials or Tech Lead OAuth authorization.
        </p>
      </div>
    </div>
  );
};

