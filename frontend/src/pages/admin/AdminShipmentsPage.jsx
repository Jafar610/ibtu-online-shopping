import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Truck,
  PlusCircle,
  CheckCircle2,
  Clock,
  Package,
  AlertCircle,
  MapPin,
  Loader2,
  RotateCcw,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import ShipmentFilters from '../../components/admin/ShipmentFilters'
import ShipmentTable from '../../components/admin/ShipmentTable'
import ShipmentFormModal from '../../components/admin/ShipmentFormModal'
import adminShipmentApi from '../../services/api/adminShipmentApi'
import adminOrderApi from '../../services/api/adminOrderApi'

export default function AdminShipmentsPage() {
  const [shipments, setShipments] = useState([])
  const [pagination, setPagination] = useState({ total: 0, total_pages: 1 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCourier, setSelectedCourier] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [sortBy, setSortBy] = useState('date-desc')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 8

  // Modal State
  const [formModalOpen, setFormModalOpen] = useState(false)
  const [formMode, setFormMode] = useState('create') // 'create' | 'edit'
  const [selectedShipment, setSelectedShipment] = useState(null)

  // Eligible orders for new shipment dispatch
  const [eligibleOrders, setEligibleOrders] = useState([])

  // Feedback Notification
  const [feedback, setFeedback] = useState(null)

  const showFeedback = (msg, type = 'success') => {
    setFeedback({ msg, type })
    setTimeout(() => setFeedback(null), 4000)
  }

  const fetchShipments = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params = {
        page: currentPage,
        limit: pageSize,
      }
      if (searchTerm.trim()) params.search = searchTerm.trim()
      if (selectedCourier !== 'all') params.courier_name = selectedCourier
      if (selectedStatus !== 'all') params.shipment_status = selectedStatus

      const data = await adminShipmentApi.getShipments(params)
      setShipments(data.shipments || [])
      setPagination(data.pagination || { total: 0, total_pages: 1 })
    } catch (err) {
      setError(err.message || 'Failed to load shipments. Please retry.')
    } finally {
      setIsLoading(false)
    }
  }, [currentPage, pageSize, searchTerm, selectedCourier, selectedStatus])

  // Load eligible orders for new shipment creation
  const fetchEligibleOrders = useCallback(async () => {
    try {
      const [confirmedData, processingData] = await Promise.all([
        adminOrderApi.getOrders({ order_status: 'confirmed', limit: 100 }),
        adminOrderApi.getOrders({ order_status: 'processing', limit: 100 }),
      ])
      const combined = [
        ...(confirmedData.orders || []),
        ...(processingData.orders || []),
      ]
      setEligibleOrders(combined)
    } catch {
      // Non-critical: eligible orders list is optional for edit mode
      setEligibleOrders([])
    }
  }, [])

  useEffect(() => {
    fetchShipments()
  }, [fetchShipments])

  const handleResetFilters = () => {
    setSearchTerm('')
    setSelectedCourier('all')
    setSelectedStatus('all')
    setSortBy('date-desc')
    setCurrentPage(1)
  }

  // Handle Form Submission
  const handleFormSubmit = async (payload) => {
    try {
      if (formMode === 'create') {
        const result = await adminShipmentApi.createShipment(payload.orderId, payload)
        setFormModalOpen(false)
        showFeedback(`Shipment created for Order #${payload.orderId}!`)
        fetchShipments()
        return { success: true }
      } else {
        await adminShipmentApi.updateShipmentStatus(
          selectedShipment.id,
          payload.shipmentStatus || selectedShipment.shipmentStatus,
          payload.deliveryNotes
        )
        setFormModalOpen(false)
        showFeedback(`Shipment updated successfully!`)
        fetchShipments()
        return { success: true }
      }
    } catch (err) {
      return { success: false, message: err.message || 'Operation failed.' }
    }
  }

  const handleOpenCreateModal = async () => {
    setFormMode('create')
    setSelectedShipment(null)
    await fetchEligibleOrders()
    setFormModalOpen(true)
  }

  const handleOpenEditModal = (shp) => {
    setFormMode('edit')
    setSelectedShipment(shp)
    setFormModalOpen(true)
  }

  const totalShipments = pagination.total || 0
  const totalPages = pagination.total_pages || 1

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Breadcrumb Navigation */}
        <AdminBreadcrumb items={[{ label: 'Sales Management' }, { label: 'Shipments' }]} />

        {/* Page Header */}
        <AdminPageHeader
          title="Shipment Dispatch & Logistics Management"
          subtitle="Manage Ethiopian postal dispatches, assign courier tracking numbers, and monitor milestone delivery progress."
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="px-4 py-2 rounded-xl bg-[#103321] hover:bg-[#103321]/90 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5 text-[#95C623]" />
              <span>Create Shipment</span>
            </button>
          </div>
        </AdminPageHeader>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between shadow-xs animate-fadeIn ${
              feedback.type === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#95C623]" />
              <span>{feedback.msg}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-gray-400 hover:text-gray-600 font-bold"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-800 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchShipments}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 flex items-center gap-1.5 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
              Total Dispatches
            </span>
            <div className="text-xl font-extrabold text-[#103321]">
              {isLoading ? '—' : totalShipments}
            </div>
            <span className="text-[10px] text-gray-500 block">Registered shipments</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider block">
              Packaging & QA
            </span>
            <div className="text-xl font-extrabold text-indigo-700">
              {isLoading ? '—' : shipments.filter((s) => s.shipmentStatus === 'processing').length}
            </div>
            <span className="text-[10px] text-gray-500 block">At fulfillment station</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wider block">
              Active In Transit
            </span>
            <div className="text-xl font-extrabold text-blue-700">
              {isLoading ? '—' : shipments.filter(
                (s) => s.shipmentStatus === 'shipped' || s.shipmentStatus === 'in_transit' || s.shipmentStatus === 'out_for_delivery'
              ).length}
            </div>
            <span className="text-[10px] text-gray-500 block">On courier routes</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">
              Delivered Successfully
            </span>
            <div className="text-xl font-extrabold text-emerald-700">
              {isLoading ? '—' : shipments.filter((s) => s.shipmentStatus === 'delivered').length}
            </div>
            <span className="text-[10px] text-gray-500 block">Completed handoffs</span>
          </div>
        </div>

        {/* Filters */}
        <ShipmentFilters
          searchTerm={searchTerm}
          setSearchTerm={(term) => {
            setSearchTerm(term)
            setCurrentPage(1)
          }}
          selectedCourier={selectedCourier}
          setSelectedCourier={(c) => {
            setSelectedCourier(c)
            setCurrentPage(1)
          }}
          selectedStatus={selectedStatus}
          setSelectedStatus={(st) => {
            setSelectedStatus(st)
            setCurrentPage(1)
          }}
          sortBy={sortBy}
          setSortBy={setSortBy}
          onReset={handleResetFilters}
          totalResults={totalShipments}
        />

        {/* Loading State */}
        {isLoading && (
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#103321] mx-auto mb-3" />
            <p className="text-xs text-gray-500 font-medium">Loading shipments from backend…</p>
          </div>
        )}

        {/* Shipment Table */}
        {!isLoading && !error && (
          <ShipmentTable
            shipments={shipments}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            onEditShipment={handleOpenEditModal}
          />
        )}

        {/* Empty State */}
        {!isLoading && !error && shipments.length === 0 && (
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center space-y-3">
            <Truck className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="text-sm font-bold text-gray-500">No shipments found</p>
            <p className="text-xs text-gray-400">Try adjusting your filters or create a new shipment dispatch.</p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-2 px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* Shipment Create & Edit Form Modal */}
        <ShipmentFormModal
          isOpen={formModalOpen}
          mode={formMode}
          shipment={selectedShipment}
          eligibleOrders={eligibleOrders}
          onClose={() => setFormModalOpen(false)}
          onSubmit={handleFormSubmit}
        />
      </div>
    </AdminLayout>
  )
}
