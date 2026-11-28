import { useState } from 'react'
import { X, Check, Loader2, Upload, Trash2 } from 'lucide-react'

const DEFAULT_CATEGORY_IMAGES = [
  'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80',
]

export default function CategoryFormModal({
  isOpen,
  onClose,
  category = null,
  existingCategories = [],
  onSave,
}) {
  const isEditing = Boolean(category)

  const [name, setName] = useState(category?.name || '')
  const [amharicName, setAmharicName] = useState(category?.amharicName || '')
  const [slug, setSlug] = useState(category?.slug || '')
  const [description, setDescription] = useState(category?.description || '')
  const [parentId, setParentId] = useState(category?.parent_id ? String(category.parent_id) : '')
  const [status, setStatus] = useState(category?.status || 'Active')
  const [image, setImage] = useState(category?.image || DEFAULT_CATEGORY_IMAGES[0])
  const [selectedFile, setSelectedFile] = useState(null)
  const [filePreview, setFilePreview] = useState(null)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isOpen) return null

  const handleNameChange = (val) => {
    setName(val)
    if (!isEditing && !slug) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '')
      )
    }
  }

  const validate = () => {
    const errs = {}
    if (!name.trim()) errs.name = 'Category name is required.'

    const cleanSlug = slug.trim().toLowerCase()
    if (!cleanSlug) {
      errs.slug = 'Category slug is required.'
    } else {
      const isDuplicate = existingCategories.some(
        (c) => c.slug.toLowerCase() === cleanSlug && (!isEditing || c.id !== category?.id)
      )
      if (isDuplicate) {
        errs.slug = 'This slug is already used by another category. Please choose a unique slug.'
      }
    }

    if (parentId && isEditing && Number(parentId) === category?.id) {
      errs.parent = 'A category cannot be its own parent.'
    }

    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, image: 'File size exceeds 5MB limit.' }))
      return
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrors((prev) => ({ ...prev, image: 'Only JPEG, PNG, and WebP images are allowed.' }))
      return
    }

    if (filePreview) URL.revokeObjectURL(filePreview)
    setErrors((prev) => ({ ...prev, image: null }))
    setSelectedFile(file)
    setFilePreview(URL.createObjectURL(file))
  }

  const handleRemoveSelectedFile = () => {
    if (filePreview) URL.revokeObjectURL(filePreview)
    setSelectedFile(null)
    setFilePreview(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setIsSubmitting(true)
    try {
      const payload = {
        id: category?.id,
        name: name.trim(),
        amharicName: amharicName.trim() || null,
        slug: slug.trim().toLowerCase(),
        description: description.trim(),
        parent_id: parentId ? Number(parentId) : null,
        parentCategory: parentId ? existingCategories.find((c) => c.id === Number(parentId))?.slug : null,
        status,
        image: filePreview || image.trim(),
        image_url: filePreview || image.trim(),
        selectedFile,
      }

      await onSave(payload)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-100 p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <div>
            <h3 className="font-serif font-extrabold text-lg text-[#103321]">
              {isEditing ? `Edit Category: ${category.name}` : 'Add New Category'}
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Organize Ethiopian garments and accessories into intuitive shopping collections.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Category Name */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Category Name (English) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Habesha Kemis"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-hidden focus:border-[#103321]"
            />
            {errors.name && <p className="text-[11px] text-red-500 mt-1">{errors.name}</p>}
          </div>

          {/* Amharic Name */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              የአማርኛ ስም (Amharic Translation)
            </label>
            <input
              type="text"
              value={amharicName}
              onChange={(e) => setAmharicName(e.target.value)}
              placeholder="e.g. የሀበሻ ቀሚስ"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-hidden focus:border-[#103321]"
            />
          </div>

          {/* Slug */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              URL Slug <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. habesha-kemis"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-mono focus:outline-hidden focus:border-[#103321]"
            />
            {errors.slug && <p className="text-[11px] text-red-500 mt-1">{errors.slug}</p>}
          </div>

          {/* Parent Category & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Parent Category (Optional)
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs bg-white focus:outline-hidden focus:border-[#103321] cursor-pointer"
              >
                <option value="">None (Top-Level Category)</option>
                {existingCategories
                  .filter((c) => !isEditing || c.id !== category?.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
              {errors.parent && <p className="text-[11px] text-red-500 mt-1">{errors.parent}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs bg-white focus:outline-hidden focus:border-[#103321] cursor-pointer"
              >
                <option value="Active">Active (Visible)</option>
                <option value="Inactive">Inactive (Hidden)</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of this Ethiopian cultural collection..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-hidden focus:border-[#103321]"
            />
          </div>

          {/* Single Category Image Upload */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-gray-700">
              Category Banner Image
            </label>
            <div className="p-4 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 hover:border-[#95C623] transition-colors text-center">
              <Upload className="w-7 h-7 text-[#103321] mx-auto mb-1.5 opacity-80" />
              <p className="text-xs font-bold text-gray-700">
                Upload Image File (JPEG, PNG, WebP — Max 5MB)
              </p>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Single banner image for this collection
              </p>
              <label className="mt-3 inline-block px-4 py-2 rounded-xl bg-[#103321] text-white text-xs font-bold cursor-pointer hover:bg-[#1a4d35] transition-colors">
                <span>{selectedFile ? 'Replace Image' : 'Browse Device File'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {selectedFile && (
                <p className="text-xs text-emerald-600 font-semibold mt-2">
                  ✓ Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(0)} KB)
                </p>
              )}
              {errors.image && <p className="text-[11px] text-red-500 mt-2">{errors.image}</p>}
            </div>

            {(filePreview || image) && (
              <div className="relative h-24 rounded-xl overflow-hidden border border-gray-200 group">
                <img
                  src={filePreview || image}
                  alt="Banner Preview"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.src = DEFAULT_CATEGORY_IMAGES[0]
                  }}
                />
                {selectedFile && (
                  <button
                    type="button"
                    onClick={handleRemoveSelectedFile}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-red-600 text-white opacity-90 hover:opacity-100 transition-opacity cursor-pointer"
                    title="Remove selected image"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Buttons */}
          <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-[#103321] hover:bg-[#95C623] hover:text-[#103321] text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>{isEditing ? 'Save Changes' : 'Create Category'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
