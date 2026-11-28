import { useState, useEffect } from 'react'
import { Plus, CheckCircle2, Home, Briefcase, Tag, Edit2, Phone, MapPin, RefreshCw, AlertCircle } from 'lucide-react'
import ShippingAddressForm from './ShippingAddressForm'
import { addressApi } from '../../services/api/addressApi'
import { useAuth } from '../../context/AuthContext'

export default function ShippingAddressSelector({
  selectedAddress,
  onSelectAddress,
}) {
  const { isAuthenticated, isInitializing: isAuthInitializing } = useAuth()
  const [addresses, setAddresses] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [isAddingNew, setIsAddingNew] = useState(false)
  const [editingAddress, setEditingAddress] = useState(null)

  const loadAddresses = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await addressApi.getAddresses()
      const list = res.data || []
      setAddresses(list)

      // If no address is currently selected, pick default address or first address
      if (!selectedAddress && list.length > 0) {
        const defaultAddr = list.find((a) => a.isDefault || a.is_default) || list[0]
        if (defaultAddr && onSelectAddress) {
          onSelectAddress(defaultAddr)
        }
      }
    } catch (err) {
      console.error('Failed to load checkout addresses:', err)
      setError(err.message || 'Failed to load delivery addresses.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (isAuthInitializing) return

    if (isAuthenticated) {
      loadAddresses()
    } else {
      // Guest customer checkout: no saved backend addresses
      setAddresses([])
      setIsLoading(false)
    }
  }, [isAuthenticated, isAuthInitializing])

  const handleSaveNewAddress = async (newAddr) => {
    if (isAuthenticated) {
      try {
        const res = await addressApi.createAddress(newAddr)
        await loadAddresses()
        if (onSelectAddress) {
          onSelectAddress(res.data)
        }
        setIsAddingNew(false)
        setEditingAddress(null)
      } catch (err) {
        console.error('Failed to save new address:', err)
        alert(err.message || 'Failed to save address.')
      }
    } else {
      // Guest: use local in-memory address object
      const guestAddr = {
        id: `guest-${Date.now()}`,
        ...newAddr,
      }
      setAddresses([guestAddr])
      if (onSelectAddress) {
        onSelectAddress(guestAddr)
      }
      setIsAddingNew(false)
      setEditingAddress(null)
    }
  }

  const handleSaveEditedAddress = async (editedAddr) => {
    if (isAuthenticated && editingAddress?.id) {
      try {
        const res = await addressApi.updateAddress(editingAddress.id, editedAddr)
        await loadAddresses()
        if (selectedAddress?.id === editingAddress.id && onSelectAddress) {
          onSelectAddress(res.data)
        }
        setEditingAddress(null)
      } catch (err) {
        console.error('Failed to update address:', err)
        alert(err.message || 'Failed to update address.')
      }
    } else {
      // Guest: update local in-memory address
      const updated = addresses.map((a) => (a.id === editedAddr.id ? editedAddr : a))
      setAddresses(updated)
      if (selectedAddress?.id === editedAddr.id && onSelectAddress) {
        onSelectAddress(editedAddr)
      }
      setEditingAddress(null)
    }
  }

  const getTypeIcon = (type) => {
    switch (type?.toLowerCase()) {
      case 'home':
        return <Home className="w-3.5 h-3.5" />
      case 'work':
        return <Briefcase className="w-3.5 h-3.5" />
      default:
        return <Tag className="w-3.5 h-3.5" />
    }
  }

  if (isAddingNew) {
    return (
      <ShippingAddressForm
        onSave={handleSaveNewAddress}
        onCancel={() => setIsAddingNew(false)}
      />
    )
  }

  if (editingAddress) {
    return (
      <ShippingAddressForm
        initialData={editingAddress}
        onSave={handleSaveEditedAddress}
        onCancel={() => setEditingAddress(null)}
      />
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-serif font-bold text-base text-[#103321] flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#95C623]" />
          <span>Delivery Address</span>
        </h3>

        <button
          type="button"
          onClick={() => setIsAddingNew(true)}
          className="text-xs text-[#103321] hover:text-[#95C623] font-bold flex items-center gap-1 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Deliver to New Address</span>
        </button>
      </div>

      {isLoading ? (
        <div className="p-8 text-center bg-gray-50 rounded-2xl border border-gray-100 space-y-2">
          <RefreshCw className="w-6 h-6 text-[#95C623] animate-spin mx-auto" />
          <p className="text-xs font-semibold text-gray-600">Loading delivery addresses...</p>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 text-red-800 rounded-xl border border-red-200 text-xs flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={loadAddresses}
            className="font-bold underline cursor-pointer ml-2"
          >
            Retry
          </button>
        </div>
      ) : addresses.length === 0 ? (
        <div className="p-6 text-center bg-gray-50 rounded-2xl border border-gray-200 space-y-3">
          <p className="text-xs text-gray-500">
            {isAuthenticated
              ? 'No saved shipping addresses found. Please enter your delivery address below.'
              : 'Enter your delivery address details below to proceed with your order.'}
          </p>
          <button
            type="button"
            onClick={() => setIsAddingNew(true)}
            className="px-4 py-2 rounded-xl bg-[#103321] text-white text-xs font-bold hover:bg-[#95C623] hover:text-[#103321] transition-all cursor-pointer inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Delivery Address</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {addresses.map((addr) => {
            const isSelected = String(selectedAddress?.id) === String(addr.id)
            const isDefault = Boolean(addr.isDefault || addr.is_default)

            return (
              <div
                key={addr.id}
                onClick={() => onSelectAddress(addr)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer relative flex flex-col justify-between ${
                  isSelected
                    ? 'border-[#95C623] bg-white ring-2 ring-[#95C623]/30 shadow-sm'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                          isSelected
                            ? 'border-[#103321] bg-[#103321] text-[#95C623]'
                            : 'border-gray-300 bg-white'
                        }`}
                      >
                        {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-[#95C623]" />}
                      </div>

                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-gray-100 text-gray-700">
                        {getTypeIcon(addr.addressType || addr.address_type)}
                        <span>{addr.addressType || addr.address_type || 'Home'}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isDefault && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#103321] text-[#95C623]">
                          Default
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setEditingAddress(addr)
                        }}
                        className="p-1 text-gray-400 hover:text-[#103321] transition-colors cursor-pointer"
                        title="Edit address"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-serif font-bold text-sm text-[#103321]">
                      {addr.recipientName || addr.recipient_name}
                    </h4>
                    <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-[#95C623]" />
                      <span>{addr.phone}</span>
                    </p>
                  </div>

                  <div className="text-xs text-gray-600 leading-tight pt-1 border-t border-gray-50">
                    <p className="font-medium text-gray-800">{addr.addressLine1 || addr.address_line1}</p>
                    {(addr.addressLine2 || addr.address_line2) && (
                      <p className="text-gray-500">{addr.addressLine2 || addr.address_line2}</p>
                    )}
                    <p>
                      {addr.city}, {addr.region}
                    </p>
                    <p className="font-semibold text-[#103321]">{addr.country || 'Ethiopia'}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
