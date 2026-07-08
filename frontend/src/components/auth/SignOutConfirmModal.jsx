import { LogOut, AlertCircle, X } from 'lucide-react'
import { Button } from '@/components/ui'

export default function SignOutConfirmModal({ isOpen, onClose, onConfirm }) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
      <div className="w-full max-w-md bg-surface border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-surface-2">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-danger/15 border border-danger/30 flex items-center justify-center text-danger">
              <LogOut size={18} />
            </div>
            <h3 className="text-base font-bold text-white">Sign Out Confirmation</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-tertiary hover:text-white hover:bg-white/5 transition-colors bg-transparent border-none cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <p className="text-sm text-text-secondary leading-relaxed">
            Are you sure you want to sign out of your BuildLedger session? Any unsaved form progress will be lost.
          </p>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-white/10 bg-surface-2 flex items-center justify-end gap-3">
          <Button
            variant="ghost"
            onClick={onClose}
            className="hover:bg-white/5"
          >
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            className="bg-danger hover:bg-danger/80 text-white font-bold px-5"
          >
            <LogOut size={16} className="mr-2" />
            Sign Out
          </Button>
        </div>
      </div>
    </div>
  )
}
