import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date): string {
  const d = new Date(date)
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatRelativeTime(date: string | Date): string {
  const now = new Date()
  const d = new Date(date)
  const diffInSeconds = Math.floor((now.getTime() - d.getTime()) / 1000)

  if (diffInSeconds < 60) {
    return 'Just now'
  } else if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60)
    return `${minutes}m ago`
  } else if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600)
    return `${hours}h ago`
  } else if (diffInSeconds < 604800) {
    const days = Math.floor(diffInSeconds / 86400)
    return `${days}d ago`
  } else {
    return formatDate(d)
  }
}

export function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount / 100) // Convert cents to dollars
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null
  
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}

export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export function validateFarcasterUsername(username: string): boolean {
  // Farcaster usernames are alphanumeric and can contain hyphens and underscores
  const usernameRegex = /^[a-zA-Z0-9_-]+$/
  return usernameRegex.test(username) && username.length >= 1 && username.length <= 16
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(word => word.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('')
}

export function getRandomColor(): string {
  const colors = [
    'hsl(210, 80%, 50%)', // cf-primary
    'hsl(160, 80%, 40%)', // cf-accent
    'hsl(280, 80%, 50%)', // purple
    'hsl(30, 80%, 50%)',  // orange
    'hsl(120, 80%, 40%)', // green
    'hsl(0, 80%, 50%)',   // red
    'hsl(200, 80%, 50%)', // cyan
    'hsl(60, 80%, 50%)',  // yellow
  ]
  return colors[Math.floor(Math.random() * colors.length)]
}

export function calculatePriorityScore(
  lastInteraction: string | undefined,
  mutualConnections: number,
  engagementFrequency: number
): number {
  let score = 0
  
  // Base score from mutual connections (0-30 points)
  score += Math.min(mutualConnections * 2, 30)
  
  // Engagement frequency score (0-40 points)
  score += Math.min(engagementFrequency * 10, 40)
  
  // Recency score (0-30 points)
  if (lastInteraction) {
    const daysSinceInteraction = Math.floor(
      (Date.now() - new Date(lastInteraction).getTime()) / (1000 * 60 * 60 * 24)
    )
    
    if (daysSinceInteraction <= 1) score += 30
    else if (daysSinceInteraction <= 7) score += 20
    else if (daysSinceInteraction <= 30) score += 10
    else if (daysSinceInteraction <= 90) score += 5
  }
  
  return Math.min(score, 100)
}

export function sortContactsByPriority<T extends { priorityScore: number }>(
  contacts: T[]
): T[] {
  return [...contacts].sort((a, b) => b.priorityScore - a.priorityScore)
}

export function filterContacts<T extends { displayName: string; tags: string[] }>(
  contacts: T[],
  searchTerm: string,
  selectedTags: string[] = []
): T[] {
  return contacts.filter(contact => {
    const matchesSearch = searchTerm === '' || 
      contact.displayName.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesTags = selectedTags.length === 0 || 
      selectedTags.some(tag => contact.tags.includes(tag))
    
    return matchesSearch && matchesTags
  })
}

export function groupContactsByLetter<T extends { displayName: string }>(
  contacts: T[]
): Record<string, T[]> {
  return contacts.reduce((groups, contact) => {
    const firstLetter = contact.displayName.charAt(0).toUpperCase()
    if (!groups[firstLetter]) {
      groups[firstLetter] = []
    }
    groups[firstLetter].push(contact)
    return groups
  }, {} as Record<string, T[]>)
}

export function createFrameMetadata(
  title: string,
  image: string,
  buttons: Array<{ label: string; action?: string; target?: string }>,
  postUrl: string,
  inputText?: string
): Record<string, string> {
  const metadata: Record<string, string> = {
    'fc:frame': 'vNext',
    'fc:frame:title': title,
    'fc:frame:image': image,
    'fc:frame:post_url': postUrl,
  }

  if (inputText) {
    metadata['fc:frame:input:text'] = inputText
  }

  buttons.forEach((button, index) => {
    const buttonIndex = index + 1
    metadata[`fc:frame:button:${buttonIndex}`] = button.label
    
    if (button.action) {
      metadata[`fc:frame:button:${buttonIndex}:action`] = button.action
    }
    
    if (button.target) {
      metadata[`fc:frame:button:${buttonIndex}:target`] = button.target
    }
  })

  return metadata
}

export function parseFrameRequest(body: any) {
  try {
    return {
      fid: body.untrustedData?.fid,
      buttonIndex: body.untrustedData?.buttonIndex,
      inputText: body.untrustedData?.inputText,
      messageHash: body.untrustedData?.messageHash,
      timestamp: body.untrustedData?.timestamp,
      network: body.untrustedData?.network,
      url: body.untrustedData?.url,
      castId: body.untrustedData?.castId,
      messageBytes: body.trustedData?.messageBytes,
    }
  } catch (error) {
    console.error('Error parsing frame request:', error)
    return null
  }
}
