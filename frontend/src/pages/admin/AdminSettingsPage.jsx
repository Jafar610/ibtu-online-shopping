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

  const [storeSettings, setStoreSettings] = useState({
    general: {
      store_name: 'IBTU Cultural Fashion',
      store_email: 'support@ibtu.com',
      store_phone: '+251 11 000 0000',
      address: 'Bole, Addis Ababa, Ethiopia',
      currency: 'ETB',
      timezone: 'Africa/Addis_Ababa',
    },
    store: {
      tax_rate_percent: 15,
      standard_shipping_fee: 150,
      free_shipping_threshold: 5000,
      low_stock_threshold: 5,
      allow_guest_cart: true,
      require_review_moderation: true,
    },
    notifications: {
      notify_new_order: true,
      notify_receipt_upload: true,
      notify_low_stock: true,
      notify_new_review: true,
      notify_contact_message: true,
    },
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

  const loadSettingsData = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [instructions, settings] = await Promise.all([
        adminSettingsApi.getPaymentInstructions(),
        adminSettingsApi.getStoreSettings(),
      ])
      setInstructionsMap(instructions)
      syncFormToMethod(instructions, selectedMethod)
      if (settings && (settings.general || settings.store || settings.notifications)) {
        setStoreSettings((prev) => ({
          general: { ...prev.general, ...(settings.general || {}) },
          store: { ...prev.store, ...(settings.store || {}) },
          notifications: { ...prev.notifications, ...(settings.notifications || {}) },
        }))
      }
    } catch (err) {
      setError(err.message || 'Failed to load settings from backend.')
    } finally {
      setIsLoading(false)
    }
  }, [selectedMethod])

  useEffect(() => {
    loadSettingsData()
  }, [loadSettingsData])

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
      await loadSettingsData()
    } catch (err) {
      showFeedback(err.message || 'Failed to update payment instructions.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveStoreSection = async (e, sectionKey, label) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      const updated = await adminSettingsApi.updateStoreSettings({
        [sectionKey]: storeSettings[sectionKey],
      })
      if (updated) {
        setStoreSettings((prev) => ({
          general: { ...prev.general, ...(updated.general || {}) },
          store: { ...prev.store, ...(updated.store || {}) },
          notifications: { ...prev.notifications, ...(updated.notifications || {}) },
        }))
      }
      showFeedback(`${label} saved to backend successfully.`)
    } catch (err) {
      showFeedback(err.message || `Failed to save ${label.toLowerCase()}.`, 'error')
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
          description="Manage backend-persisted payment instructions, general store info, catalog rules, and notification preferences."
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

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadSettingsData}
              className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-12 text-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#103321] mx-auto mb-2" />
            <p className="text-xs text-gray-500">Loading store settings…</p>
          </div>
        ) : activeTab === 'payments' ? (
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
          </div>
        ) : activeTab === 'general' ? (
          <form
            onSubmit={(e) => handleSaveStoreSection(e, 'general', 'General Info')}
            className="bg-white rounded-2xl border border-gray-200 shadow-xs p-6 space-y-4 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Store Name</label>
                <input
                  type="text"
                  value={storeSettings.general.store_name}
                  onChange={(e) =>
                    setStoreSettings((prev) => ({
                      ...prev,
                      general: { ...prev.general, store_name: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#103321]"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Support Email</label>
                <input
                  type="email"
                  value={storeSettings.general.store_email}
                  onChange={(e) =>
                    setStoreSettings((prev) => ({
                      ...prev,
                      general: { ...prev.general, store_email: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#103321]"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Support Phone</label>
                <input
                  type="text"
                  value={storeSettings.general.store_phone}
                  onChange={(e) =>
                    setStoreSettings((prev) => ({
                      ...prev,
                      general: { ...prev.general, store_phone: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#103321]"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Store Address</label>
                <input
                  type="text"
                  value={storeSettings.general.address}
                  onChange={(e) =>
                    setStoreSettings((prev) => ({
                      ...prev,
                      general: { ...prev.general, address: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#103321]"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Default Currency</label>
                <select
                  value={storeSettings.general.currency}
                  onChange={(e) =>
                    setStoreSettings((prev) => ({
                      ...prev,
                      general: { ...prev.general, currency: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 bg-white outline-none focus:border-[#103321]"
                >
                  <option value="ETB">ETB (Ethiopian Birr)</option>
                  <option value="USD">USD (US Dollar)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Timezone</label>
                <input
                  type="text"
                  value={storeSettings.general.timezone}
                  onChange={(e) =>
                    setStoreSettings((prev) => ({
                      ...prev,
                      general: { ...prev.general, timezone: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#103321]"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#103321] text-white font-bold flex items-center gap-2 hover:bg-[#103321]/90 disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-4 h-4 text-[#95C623]" />
                <span>{saving ? 'Saving…' : 'Save General Info'}</span>
              </button>
            </div>
          </form>
        ) : activeTab === 'store' ? (
          <form
            onSubmit={(e) => handleSaveStoreSection(e, 'store', 'Store & Catalog Rules')}
            className="bg-white rounded-2xl border border-gray-200 shadow-xs p-6 space-y-4 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-gray-700 mb-1">VAT / Tax Rate (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={storeSettings.store.tax_rate_percent}
                  onChange={(e) =>
                    setStoreSettings((prev) => ({
                      ...prev,
                      store: { ...prev.store, tax_rate_percent: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#103321]"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Standard Shipping Fee (ETB)</label>
                <input
                  type="number"
                  min="0"
                  value={storeSettings.store.standard_shipping_fee}
                  onChange={(e) =>
                    setStoreSettings((prev) => ({
                      ...prev,
                      store: { ...prev.store, standard_shipping_fee: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#103321]"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Free Shipping Threshold (ETB)</label>
                <input
                  type="number"
                  min="0"
                  value={storeSettings.store.free_shipping_threshold}
                  onChange={(e) =>
                    setStoreSettings((prev) => ({
                      ...prev,
                      store: { ...prev.store, free_shipping_threshold: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#103321]"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Default Low Stock Threshold</label>
                <input
                  type="number"
                  min="0"
                  value={storeSettings.store.low_stock_threshold}
                  onChange={(e) =>
                    setStoreSettings((prev) => ({
                      ...prev,
                      store: { ...prev.store, low_stock_threshold: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#103321]"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(storeSettings.store.allow_guest_cart)}
                  onChange={(e) =>
                    setStoreSettings((prev) => ({
                      ...prev,
                      store: { ...prev.store, allow_guest_cart: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 accent-[#103321]"
                />
                <span className="font-semibold text-gray-800">Allow guest shopping cart before sign-in</span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(storeSettings.store.require_review_moderation)}
                  onChange={(e) =>
                    setStoreSettings((prev) => ({
                      ...prev,
                      store: { ...prev.store, require_review_moderation: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 accent-[#103321]"
                />
                <span className="font-semibold text-gray-800">Require admin moderation for new product reviews</span>
              </label>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#103321] text-white font-bold flex items-center gap-2 hover:bg-[#103321]/90 disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-4 h-4 text-[#95C623]" />
                <span>{saving ? 'Saving…' : 'Save Store Rules'}</span>
              </button>
            </div>
          </form>
        ) : (
          <form
            onSubmit={(e) => handleSaveStoreSection(e, 'notifications', 'Notification Preferences')}
            className="bg-white rounded-2xl border border-gray-200 shadow-xs p-6 space-y-4 text-xs"
          >
            <div className="space-y-3">
              {[
                { key: 'notify_new_order', label: 'Alert when a new customer order is placed' },
                { key: 'notify_receipt_upload', label: 'Alert when a payment receipt is uploaded for review' },
                { key: 'notify_low_stock', label: 'Alert when product variant stock drops below threshold' },
                { key: 'notify_new_review', label: 'Alert when a product review awaits moderation' },
                { key: 'notify_contact_message', label: 'Alert when a new customer inquiry is submitted' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100 cursor-pointer"
                >
                  <span className="font-semibold text-gray-800">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(storeSettings.notifications[item.key])}
                    onChange={(e) =>
                      setStoreSettings((prev) => ({
                        ...prev,
                        notifications: {
                          ...prev.notifications,
                          [item.key]: e.target.checked,
                        },
                      }))
                    }
                    className="w-4 h-4 accent-[#103321]"
                  />
                </label>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#103321] text-white font-bold flex items-center gap-2 hover:bg-[#103321]/90 disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-4 h-4 text-[#95C623]" />
                <span>{saving ? 'Saving…' : 'Save Preferences'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </AdminLayout>
  )
}
