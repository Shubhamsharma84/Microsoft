
import React from 'react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-200 text-center py-4 mt-auto">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-sm text-slate-600">
          &copy; ${new Date().getFullYear()} AI Test Engineer Assistant. Powered by Gemini.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
