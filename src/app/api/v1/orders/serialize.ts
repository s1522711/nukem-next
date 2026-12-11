import type { Order, OrderItem } from '@prisma/client'
import { getShipmentStatus } from '@/lib/shipment'

export function serializeOrder(order: Order & { items: OrderItem[] }) {
  const shipment = getShipmentStatus(order.createdAt.getTime(), Date.now())
  return {
    id: order.id,
    total: order.total,
    discount: order.discount,
    couponCode: order.couponCode,
    name: order.name,
    country: order.country,
    last4: order.last4cc,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map(i => ({ itemCode: i.itemCode, itemName: i.itemName, price: i.price, quantity: i.quantity })),
    shipment: {
      progress: shipment.progress,
      delivered: shipment.delivered,
      history: shipment.history.map(s => ({ code: s.code, message: s.message, at: new Date(s.at).toISOString() })),
    },
  }
}
