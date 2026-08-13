import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto py-4 text-center text-xs text-slate-500">
      <div className="max-w-7xl mx-auto px-4">
        PT Repo Manager &copy; {new Date().getFullYear()} — Practical Test Repository Management System
      </div>
    </footer>
  );
};
