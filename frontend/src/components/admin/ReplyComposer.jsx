import { Mail, Info } from 'lucide-react'

export default function ReplyComposer({
  recipientEmail,
  defaultSubject = '',
}) {
  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
        <Mail className="w-4 h-4 text-[#103321]" />
        <h3 className="font-serif font-bold text-base text-[#103321]">
          Customer Email Reply
        </h3>
      </div>

      {/* Accurate Backend Capability Notice */}
      <div className="p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-2xl text-xs text-amber-900 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="font-bold">Email Delivery Not Configured: </strong>
          The backend does not currently provide an outbound email/SMTP reply endpoint for contact messages. Use your external mail client to reply to{' '}
          <span className="font-mono font-bold">{recipientEmail}</span>, and record follow-up details in Internal Admin Notes above.
        </div>
      </div>

      <div className="space-y-3 text-xs opacity-65">
        <div>
          <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
            Recipient Email
          </label>
          <input
            type="email"
            readOnly
            value={recipientEmail || ''}
            className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-gray-700 font-mono outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
            Subject Line
          </label>
          <input
            type="text"
            disabled
            value={defaultSubject ? `Re: ${defaultSubject}` : ''}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs text-gray-500 outline-none cursor-not-allowed"
          />
        </div>
      </div>
    </div>
  )
}
