import React from 'react';
import { ShieldAlert } from 'lucide-react';

interface AdminOnlyOverlayProps {
  isAdmin: boolean;
  message?: string;
  children: React.ReactNode;
}

export const AdminOnlyOverlay: React.FC<AdminOnlyOverlayProps> = ({
  isAdmin,
  message = 'Esta sección es exclusiva para administradores del club.',
  children,
}) => {
  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <div className="relative rounded overflow-hidden">
      <div className="blur-sm pointer-events-none select-none opacity-60" aria-hidden="true">
        {children}
      </div>
      <div className="absolute inset-0 z-10 flex items-center justify-center p-4 bg-slate-900/15 backdrop-blur-[2px]">
        <div className="bg-white border-2 border-[#08244b] rounded-md p-5 max-w-xs w-full text-center space-y-2 shadow-sm">
          <div className="w-10 h-10 rounded-full bg-[#08244b] text-[#f4ad18] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-[#08244b]">Debes ser administrador</h3>
          <p className="text-xs text-slate-600">{message}</p>
        </div>
      </div>
    </div>
  );
};
