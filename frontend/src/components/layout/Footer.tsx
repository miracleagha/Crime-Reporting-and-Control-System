import React from 'react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-white/5 bg-black/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center">
                <svg className="w-5 h-5 text-[#050505]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 4a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V6a2 2 0 00-2-2H6zm0 10a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H6zm10-10a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V6a2 2 0 00-2-2h-2zm-2 12a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </div>
              <span className="font-semibold">CRCS</span>
            </div>
            <p className="text-sm text-white/50 max-w-xs">
              A modern platform for reporting and tracking crime incidents securely and efficiently.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="tech-label text-white/30 mb-4">Quick Links</h4>
            <ul className="space-y-2">
              <li><Link to="/" className="text-sm text-white/50 hover:text-emerald-400 transition-colors">Home</Link></li>
              <li><Link to="/login" className="text-sm text-white/50 hover:text-emerald-400 transition-colors">Sign In</Link></li>
              <li><Link to="/signup" className="text-sm text-white/50 hover:text-emerald-400 transition-colors">Report a Crime</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="tech-label text-white/30 mb-4">Contact</h4>
            <ul className="space-y-2">
              <li className="text-sm text-white/50">Emergency: 911</li>
              <li className="text-sm text-white/50">Support: support@crcs.edu</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-white/5 text-center">
          <p className="text-xs text-white/30">
            © {new Date().getFullYear()} Crime Reporting & Control System. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
