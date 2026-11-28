/**
 * IBTU E-Commerce Frontend
 * src/services/api/wishlistApi.js
 *
 * Centralized Wishlist API Service connecting to Node.js / Express backend
 * All operations require authenticated customer sessions.
 */

import apiClient from './apiClient'
import { API_ENDPOINTS, formatImageUrl } from '../../config/apiConfig'

const DEFAULT_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80'

/**
 * Normalizes a raw wishlist item from backend into frontend product representation
 */
export function normalizeWishlistItem(raw) {
  if (!raw) return null

  const primaryImgUrl = raw.primary_image?.image_url || raw.image_url || raw.image
  const formattedImage = formatImageUrl(primaryImgUrl, DEFAULT_PRODUCT_IMAGE)

  const minPrice = raw.price?.min !== undefined
    ? Number(raw.price.min)
    : (typeof raw.price === 'number' ? Number(raw.price) : 0)
  const maxPrice = raw.price?.max !== undefined ? Number(raw.price.max) : minPrice
  const hasDiscount = raw.originalPrice && raw.originalPrice > minPrice

  const productId = raw.product_id || raw.id

  return {
    id: productId,
    product_id: productId,
    wishlist_item_id: raw.id || raw.item_id,
    slug: raw.product_slug || raw.slug || String(productId),
    name: raw.product_name || raw.name,
    product_name: raw.product_name || raw.name,
    amharicName: raw.amharic_name || raw.amharicName || null,
    shortDescription: raw.short_description || null,
    category: raw.category?.slug || raw.category_slug || (typeof raw.category === 'string' ? raw.category : 'habesha-kemis'),
    categoryName: raw.category?.name || raw.category_name || 'Habesha Kemis',
    categoryObj: raw.category || null,
    price: minPrice,
    originalPrice: hasDiscount ? raw.originalPrice : (maxPrice > minPrice ? maxPrice : null),
    priceRange: raw.price || { min: minPrice, max: maxPrice, currency: 'ETB' },
    image: formattedImage,
    primary_image: raw.primary_image,
    inStock: raw.stock_status === 'in_stock' || Boolean(raw.inStock ?? true),
    stock_status: raw.stock_status || (raw.inStock ? 'in_stock' : 'out_of_stock'),
    badge: raw.badge || (raw.is_featured ? 'Featured' : null),
    rating: raw.rating || 4.8,
    added_at: raw.added_at,
  }
}

/**
 * Normalizes full wishlist data
 */
export function normalizeWishlist(data) {
  if (!data) {
    return {
      id: null,
      name: 'My Wishlist',
      total_items: 0,
      items: [],
    }
  }

  const items = Array.isArray(data.items) ? data.items.map(normalizeWishlistItem) : []
  return {
    id: data.id,
    name: data.name || 'My Wishlist',
    total_items: data.total_items !== undefined ? Number(data.total_items) : items.length,
    items,
  }
}

export const wishlistApi = {
  /**
   * GET /api/wishlist
   * Retrieves active customer's saved wishlist items
   */
  async getWishlist() {
    const res = await apiClient.get(API_ENDPOINTS.WISHLIST.GET)
    return {
      ...res,
      data: normalizeWishlist(res.data),
    }
  },

  /**
   * POST /api/wishlist/items
   * Adds an active product to the customer's wishlist
   */
  async addItem(productId) {
    const res = await apiClient.post(API_ENDPOINTS.WISHLIST.ADD_ITEM, {
      product_id: Number(productId),
    })
    return res
  },

  /**
   * DELETE /api/wishlist/items/:productId
   * Removes a product from customer's wishlist
   */
  async removeItem(productId) {
    const res = await apiClient.delete(API_ENDPOINTS.WISHLIST.REMOVE_ITEM(productId))
    return res
  },

  /**
   * GET /api/wishlist/check/:productId
   * Checks if a product exists in customer's wishlist
   */
  async checkStatus(productId) {
    const res = await apiClient.get(API_ENDPOINTS.WISHLIST.CHECK(productId))
    return res
  },

  /**
   * DELETE /api/wishlist
   * Clears all items in customer's wishlist
   */
  async clearWishlist() {
    const res = await apiClient.delete(API_ENDPOINTS.WISHLIST.CLEAR)
    return res
  },

  /**
   * POST /api/wishlist/items/:productId/add-to-cart
   * Moves product from wishlist to cart
   */
  async moveToCart(productId, variantId, quantity = 1) {
    const payload = {
      variant_id: Number(variantId),
      quantity: Number(quantity) || 1,
    }
    const res = await apiClient.post(API_ENDPOINTS.WISHLIST.MOVE_TO_CART(productId), payload)
    return res
  },
}

export default wishlistApi
