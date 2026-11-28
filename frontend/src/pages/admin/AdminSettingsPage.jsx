import { useState, useEffect, useCallback } from 'react'
import {
  Store,
  CreditCard,
  Bell,
  Save,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Loader2,
  RotateCcw,
  Info,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import adminSettingsApi from '../../services/api/adminSettingsApi'

const PAYMENT_METHODS = [
  { key: 'telebirr', label: 'Telebirr' },
  { key: 'cbe_birr', label: 'CBE Birr' },
  { key: 'bank_transfer', label: 'Bank Transfer' },
  { key: 'cash_on_delivery', label: 'Cash on Delivery' },
]

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState('payments')
  const [instructionsMap, setInstructionsMap] = useState({})
  const [selectedMethod, setSelectedMethod] = useState('telebirr')
  const [formFields, setFormFields] = useState({
    instructions: '',
    account_name: '',
    account_number: '',
    bank_name: '',
    branch: '',
  })

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const showFeedback = (text, type = 'success') => {
    setFeedback({ text, type })
    setTimeout(() => setFeedback(null), 4000)
  }

  const syncFormToMethod = (map, methodKey) => {
    const entry = map?.[methodKey] || {}
    setFormFields({
      instructions: entry.instructions || '',
      account_name: entry.account_name || '',
      account_number: entry.account_number || '',
      bank_name: entry.bank_name || '',
      branch: entry.branch || '',
    })
  }

  const loadPaymentInstructions = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await adminSettingsApi.getPaymentInstructions()
      setInstructionsMap(data)
      syncFormToMethod(data, selectedMethod)
    } catch (err) {
      setError(err.message || 'Failed to load payment instructions from backend.')
    } finally {
      setIsLoading(false)
    }
  }, [selectedMethod])

  useEffect(() => {
    loadPaymentInstructions()
  }, [loadPaymentInstructions])

  const handleMethodSelect = (methodKey) => {
    setSelectedMethod(methodKey)
    syncFormToMethod(instructionsMap, methodKey)
  }

  const handleSavePaymentInstructions = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      const payload = {}
      if (formFields.instructions.trim()) payload.instructions = formFields.instructions.trim()
      if (formFields.account_name.trim()) payload.account_name = formFields.account_name.trim()
      if (formFields.account_number.trim()) payload.account_number = formFields.account_number.trim()
      if (formFields.bank_name.trim()) payload.bank_name = formFields.bank_name.trim()
      if (formFields.branch.trim()) payload.branch = formFields.branch.trim()

      await adminSettingsApi.updatePaymentInstructions(selectedMethod, payload)
      showFeedback(`Updated ${selectedMethod} payment instructions in backend.`)
      await loadPaymentInstructions()
    } catch (err) {
      showFeedback(err.message || 'Failed to update payment instructions.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const tabs = [
    { id: 'payments', label: 'Ethiopian Payment Instructions', icon: CreditCard },
    { id: 'general', label: 'General Info', icon: Store },
    { id: 'store', label: 'Store & Catalog Rules', icon: Layers },
    { id: 'notifications', label: 'Notification Preferences', icon: Bell },
  ]

  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminBreadcrumb
          items={[
            { label: 'Admin', path: '/admin/dashboard' },
            { label: 'Store Settings' },
          ]}
        />

        <AdminPageHeader
          title="System Settings & Store Configuration"
          subtitle="Manage backend-persisted payment instructions and inspect configuration boundaries."
        />

        {feedback && (
          <div
            className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 ${
              feedback.type === 'error'
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}
          >
            {feedback.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#95C623]" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#103321] text-white'
                    : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {activeTab === 'payments' ? (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-6 space-y-5">
            <div className="flex flex-wrap gap-2">
              {PAYMENT_METHODS.map((pm) => (
                <button
                  key={pm.key}
                  type="button"
                  onClick={() => handleMethodSelect(pm.key)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    selectedMethod === pm.key
                      ? 'bg-[#103321]/10 border-[#103321] text-[#103321]'
                      : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {pm.label}
                </button>
              ))}
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={loadPaymentInstructions}
                  className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retry
                </button>
              </div>
            )}

            {isLoading ? (
              <div className="py-8 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#103321] mx-auto mb-2" />
                <p className="text-xs text-gray-500">Loading payment instructions…</p>
              </div>
            ) : (
              <form onSubmit={handleSavePaymentInstructions} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Account Name</label>
                    <input
                      type="text"
                      value={formFields.account_name}
                      onChange={(e) => setFormFields({ ...formFields, account_name: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#103321]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Account / Phone Number</label>
                    <input
                      type="text"
                      value={formFields.account_number}
                      onChange={(e) => setFormFields({ ...formFields, account_number: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#103321]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Bank Name</label>
                    <input
                      type="text"
                      value={formFields.bank_name}
                      onChange={(e) => setFormFields({ ...formFields, bank_name: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#103321]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Branch</label>
                    <input
                      type="text"
                      value={formFields.branch}
                      onChange={(e) => setFormFields({ ...formFields, branch: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#103321]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Customer Checkout Instructions</label>
                  <textarea
                    rows={3}
                    value={formFields.instructions}
                    onChange={(e) => setFormFields({ ...formFields, instructions: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#103321] resize-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2.5 rounded-xl bg-[#103321] text-white font-bold flex items-center gap-2 hover:bg-[#103321]/90 disabled:opacity-50 cursor-pointer"
                  >
                    <Save className="w-4 h-4 text-[#95C623]" />
                    <span>{saving ? 'Saving…' : 'Save Payment Instructions'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-6">
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong className="font-bold block mb-1">
                  Persistent Settings API Not Implemented for This Category
                </strong>
                The backend does not currently provide a database settings table or REST endpoint for{' '}
                <span className="font-semibold">{activeTab}</span> configuration (currency, tax, shipping, and environment settings are managed server-side). Local browser simulation has been disabled to prevent misleading persistence.
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
