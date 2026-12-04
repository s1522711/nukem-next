'use server'

import { prisma } from '@/lib/prisma'
import { createSession, getSession } from '@/lib/session'
import { hashPassword, validateNewPassword } from '@/lib/password'
import { validateImageFile } from '@/lib/uploads'
import { revalidatePath } from 'next/cache'
import { writeFile, mkdir, unlink } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { put, del } from '@vercel/blob'

// On Vercel the filesystem is read-only, so uploads go to Vercel Blob.
// Locally (no BLOB_READ_WRITE_TOKEN) they are written to public/img/products.
const useBlob = !!process.env.BLOB_READ_WRITE_TOKEN

async function checkAdmin() {
  const session = await getSession()
  if (!session || !session.admin) {
    throw new Error('Unauthorized')
  }
  return session
}

export async function deleteUser(formData: FormData) {
  await checkAdmin()
  const userId = parseInt(formData.get('userId') as string, 10)
  
  if (userId) {
    // Delete user's orders first (foreign key constraint)
    await prisma.order.deleteMany({ where: { userId } })
    await prisma.user.delete({ where: { id: userId } })
    revalidatePath('/admin')
  }
}

export async function toggleAdmin(formData: FormData) {
  await checkAdmin()
  const userId = parseInt(formData.get('userId') as string, 10)
  const currentAdmin = formData.get('currentAdmin') === 'true'
  
  if (userId) {
    await prisma.user.update({
      where: { id: userId },
      data: { admin: !currentAdmin }
    })
    revalidatePath('/admin')
  }
}

export async function setUserPassword(formData: FormData): Promise<{ error?: string }> {
  const session = await checkAdmin()
  const userId = parseInt(formData.get('userId') as string, 10)
  const newPassword = formData.get('newPassword') as string
  const confirmPassword = formData.get('confirmPassword') as string

  if (!userId) {
    return { error: 'Invalid user' }
  }
  const validationError = validateNewPassword(newPassword, confirmPassword)
  if (validationError) {
    return { error: validationError }
  }

  const existing = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } })
  if (!existing) {
    return { error: 'User not found' }
  }

  // Bumping sessionVersion signs the user out everywhere.
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { password: await hashPassword(newPassword), sessionVersion: { increment: 1 } },
  })
  // An admin resetting their own password keeps this browser signed in.
  if (updated.id === session.userId) {
    await createSession(updated)
  }

  return {}
}

export async function deleteItem(formData: FormData) {
  await checkAdmin()
  const itemId = parseInt(formData.get('itemId') as string, 10)
  
  if (itemId) {
    const item = await prisma.item.findUnique({ where: { id: itemId } })
    if (item?.imageLocation) {
      try {
        if (item.imageLocation.startsWith('/img/products/')) {
          const filePath = join(process.cwd(), 'public', item.imageLocation)
          if (existsSync(filePath)) {
            await unlink(filePath)
          }
        } else if (useBlob && item.imageLocation.includes('.blob.vercel-storage.com/')) {
          await del(item.imageLocation)
        }
      } catch (e) {
        console.error('Failed to delete image file:', e)
      }
    }

    await prisma.item.delete({ where: { id: itemId } })
    revalidatePath('/admin')
  }
}

export async function addItem(formData: FormData): Promise<{ error?: string }> {
  await checkAdmin()
  
  const itemCode = formData.get('itemCode') as string
  const itemName = formData.get('itemName') as string
  const price = parseFloat(formData.get('price') as string)
  const flairText = formData.get('flairText') as string
  const flairColorClass = formData.get('flairColorClass') as string
  const flairTextColorClass = formData.get('flairTextColorClass') as string
  const flairLink = formData.get('flairLink') as string
  const imageFile = formData.get('imageFile') as File
  const highYield = formData.get('highYield') === 'true'

  if (!itemCode || !itemName || isNaN(price) || price < 0) {
    return { error: 'Asset ID, name and a valid price are required' }
  }
  if (await prisma.item.findUnique({ where: { itemCode }, select: { id: true } })) {
    return { error: 'An asset with that ID already exists' }
  }

  let imageLocation = '/img/index/tsar-bobma.webp'

  if (imageFile && imageFile.size > 0) {
    const imageError = validateImageFile(imageFile)
    if (imageError) {
      return { error: imageError }
    }

    const fileName = `${Date.now()}-${imageFile.name.replace(/[^a-zA-Z0-9.-]/g, '')}`

    if (useBlob) {
      const blob = await put(`products/${fileName}`, imageFile, { access: 'public' })
      imageLocation = blob.url
    } else {
      const buffer = Buffer.from(await imageFile.arrayBuffer())
      const uploadsDir = join(process.cwd(), 'public', 'img', 'products')
      if (!existsSync(uploadsDir)) {
        await mkdir(uploadsDir, { recursive: true })
      }
      await writeFile(join(uploadsDir, fileName), buffer)
      imageLocation = `/img/products/${fileName}`
    }
  }
  
  await prisma.item.create({
    data: {
      itemCode,
      itemName,
      price,
      imageLocation,
      flairText: flairText || null,
      flairColorClass: flairColorClass || null,
      flairTextColorClass: flairTextColorClass || null,
      flairLink: flairLink || null,
      highYield
    }
  })
  revalidatePath('/admin')
  return {}
}
