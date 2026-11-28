import { Smartphone, Building2, Banknote, Info } from 'lucide-react'
import { useCheckout } from '../../context/CheckoutContext'
import ReceiptUpload from './ReceiptUpload'

export default function PaymentInstructions() {
  const { paymentMethod, paymentInstructions } = useCheckout()
  const normalizedMethod = paymentMethod === 'cod' ? 'cash_on_delivery' : paymentMethod
  const config = paymentInstructions[normalizedMethod] || {}

  return (
    <div className="space-y-5">
      {/* Cash on Delivery */}
      {normalizedMethod === 'cash_on_delivery' && (
        <div className="p-5 bg-white rounded-2xl border border-gray-200 shadow-xs space-y-3 animate-fadeIn">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#103321] text-[#95C623] flex items-center justify-center">
              <Banknote className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-serif font-bold text-sm text-[#103321]">
                {config.provider_name || 'Cash on Delivery (COD)'} Instructions
              </h4>
              <p className="text-[11px] text-gray-500">Pay cash or mobile transfer upon package doorstep arrival</p>
            </div>
          </div>

          <div className="space-y-2 text-xs text-gray-600 leading-relaxed pt-1">
            <p>
              • <strong>Inspection on Delivery:</strong> You may open and inspect your packaged cultural attire in the presence of our courier before handing over payment.
            </p>
            <p>
              • <strong>Exact Change Appreciated:</strong> To ensure speedy delivery, please prepare the exact Birr amount indicated in your final order invoice.
            </p>
            {config.instructions && (
              <p className="pt-1 text-[#103321] font-medium">
                • {config.instructions}
              </p>
            )}
          </div>

          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-800 flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              <strong>Availability Note:</strong> Cash on Delivery is currently supported for Addis Ababa delivery zones. No upfront receipt upload is required.
            </span>
          </div>
        </div>
      )}

      {/* Telebirr */}
      {normalizedMethod === 'telebirr' && (
        <div className="p-5 bg-white rounded-2xl border border-gray-200 shadow-xs space-y-4 animate-fadeIn">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#103321] text-[#95C623] flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-serif font-bold text-sm text-[#103321]">
                {config.provider_name || 'Telebirr'} Payment Guidance
              </h4>
              <p className="text-[11px] text-gray-500">Ethio Telecom Telebirr Mobile Money</p>
            </div>
          </div>

          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-2.5 text-xs text-gray-700">
            <p className="font-bold text-[#103321]">How to complete payment via Telebirr:</p>
            <ol className="list-decimal pl-4 space-y-1.5 text-gray-600 text-[11px]">
              <li>Open your <strong>Telebirr App</strong> or dial <strong>*127#</strong>.</li>
              <li>Select <strong>Send Money / Pay Merchant</strong>.</li>
              <li>
                Account Number / Merchant Phone:
                <span className="font-mono font-bold text-[#103321] ml-1 bg-white px-2 py-0.5 rounded border border-gray-200">
                  {config.account_number || '+251911223344'}
                </span>
                {config.account_name && (
                  <span className="text-gray-500 ml-1">({config.account_name})</span>
                )}
              </li>
              <li>Enter your order total in ETB and your Order Number as the payment reference.</li>
              <li>Take a clear screenshot of the confirmed SMS or in-app receipt.</li>
            </ol>
            {config.instructions && (
              <p className="text-[11px] text-gray-500 pt-1 border-t border-gray-200">
                {config.instructions}
              </p>
            )}
          </div>

          <ReceiptUpload />
        </div>
      )}

      {/* CBE Birr */}
      {normalizedMethod === 'cbe_birr' && (
        <div className="p-5 bg-white rounded-2xl border border-gray-200 shadow-xs space-y-4 animate-fadeIn">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#103321] text-[#95C623] flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-serif font-bold text-sm text-[#103321]">
                {config.provider_name || 'CBE Birr'} Payment Guidance
              </h4>
              <p className="text-[11px] text-gray-500">Commercial Bank of Ethiopia Mobile Wallet</p>
            </div>
          </div>

          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-2.5 text-xs text-gray-700">
            <p className="font-bold text-[#103321]">How to complete payment via CBE Birr:</p>
            <ol className="list-decimal pl-4 space-y-1.5 text-gray-600 text-[11px]">
              <li>Dial <strong>*847#</strong> or open the <strong>CBE Birr App</strong>.</li>
              <li>Select <strong>Pay Bill / Buy Goods / Transfer</strong>.</li>
              <li>
                Account / Shortcode:
                <span className="font-mono font-bold text-[#103321] ml-1 bg-white px-2 py-0.5 rounded border border-gray-200">
                  {config.account_number || '+251911223344'}
                </span>
                {config.account_name && (
                  <span className="text-gray-500 ml-1">({config.account_name})</span>
                )}
              </li>
              <li>Enter the order amount in ETB and confirm with your PIN.</li>
              <li>Save the CBE transaction confirmation SMS or receipt screenshot.</li>
            </ol>
            {config.instructions && (
              <p className="text-[11px] text-gray-500 pt-1 border-t border-gray-200">
                {config.instructions}
              </p>
            )}
          </div>

          <ReceiptUpload />
        </div>
      )}

      {/* Bank Transfer */}
      {normalizedMethod === 'bank_transfer' && (
        <div className="p-5 bg-white rounded-2xl border border-gray-200 shadow-xs space-y-4 animate-fadeIn">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#103321] text-[#95C623] flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-serif font-bold text-sm text-[#103321]">
                {config.provider_name || 'Commercial Bank of Ethiopia (CBE)'} Guidance
              </h4>
              <p className="text-[11px] text-gray-500">Bank Deposit & Mobile Banking Transfer</p>
            </div>
          </div>

          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-2.5 text-xs text-gray-700">
            <p className="font-bold text-[#103321]">Official Bank Account Details:</p>
            <div className="space-y-1.5 text-[11px] text-gray-600">
              <p>
                <strong>Bank Name:</strong> {config.bank_name || 'Commercial Bank of Ethiopia'}
              </p>
              <p>
                <strong>Account Holder:</strong> {config.account_name || 'IBTU Habeshan Tibeb Plc'}
              </p>
              <p>
                <strong>Account Number:</strong>{' '}
                <span className="font-mono font-bold text-[#103321] bg-white px-2 py-0.5 rounded border border-gray-200">
                  {config.account_number || '1000123456789'}
                </span>
              </p>
              {config.branch && (
                <p>
                  <strong>Branch:</strong> {config.branch}
                </p>
              )}
              <p>
                <strong>Reference Note:</strong> Always include your customer name or order number as the transfer remark.
              </p>
            </div>
            {config.instructions && (
              <p className="text-[11px] text-gray-500 pt-1 border-t border-gray-200">
                {config.instructions}
              </p>
            )}
          </div>

          <ReceiptUpload />
        </div>
      )}
    </div>
  )
}
