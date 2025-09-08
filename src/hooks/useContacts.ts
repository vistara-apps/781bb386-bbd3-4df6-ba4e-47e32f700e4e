import { useState, useEffect, useCallback } from 'react'
import { contactService, subscriptions } from '@/lib/supabase'
import type { Contact, UseContactsReturn, ContactFilters } from '@/types'
import { filterContacts, sortContactsByPriority } from '@/lib/utils'

export function useContacts(userId: string | null): UseContactsReturn {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchContacts = useCallback(async () => {
    if (!userId) {
      setContacts([])
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)
      const fetchedContacts = await contactService.getByUserId(userId)
      setContacts(fetchedContacts)
    } catch (err) {
      console.error('Error fetching contacts:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch contacts')
    } finally {
      setLoading(false)
    }
  }, [userId])

  const createContact = useCallback(async (
    contactData: Omit<Contact, 'contactId' | 'createdAt' | 'updatedAt'>
  ): Promise<Contact> => {
    try {
      const newContact = await contactService.create(contactData)
      setContacts(prev => [newContact, ...prev])
      return newContact
    } catch (err) {
      console.error('Error creating contact:', err)
      throw err
    }
  }, [])

  const updateContact = useCallback(async (
    contactId: string, 
    updates: Partial<Contact>
  ): Promise<Contact> => {
    try {
      const updatedContact = await contactService.update(contactId, updates)
      setContacts(prev => 
        prev.map(contact => 
          contact.contactId === contactId ? updatedContact : contact
        )
      )
      return updatedContact
    } catch (err) {
      console.error('Error updating contact:', err)
      throw err
    }
  }, [])

  const deleteContact = useCallback(async (contactId: string): Promise<void> => {
    try {
      await contactService.delete(contactId)
      setContacts(prev => prev.filter(contact => contact.contactId !== contactId))
    } catch (err) {
      console.error('Error deleting contact:', err)
      throw err
    }
  }, [])

  // Set up real-time subscription
  useEffect(() => {
    if (!userId) return

    const subscription = subscriptions.subscribeToUserContacts(userId, (payload) => {
      const { eventType, new: newRecord, old: oldRecord } = payload
      
      switch (eventType) {
        case 'INSERT':
          if (newRecord) {
            setContacts(prev => [newRecord, ...prev])
          }
          break
        case 'UPDATE':
          if (newRecord) {
            setContacts(prev => 
              prev.map(contact => 
                contact.contactId === newRecord.contactId ? newRecord : contact
              )
            )
          }
          break
        case 'DELETE':
          if (oldRecord) {
            setContacts(prev => 
              prev.filter(contact => contact.contactId !== oldRecord.contactId)
            )
          }
          break
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [userId])

  // Initial fetch
  useEffect(() => {
    fetchContacts()
  }, [fetchContacts])

  return {
    contacts,
    loading,
    error,
    refetch: fetchContacts,
    createContact,
    updateContact,
    deleteContact,
  }
}

export function useFilteredContacts(
  contacts: Contact[], 
  filters: ContactFilters
): Contact[] {
  return useState(() => {
    let filtered = [...contacts]

    // Apply search filter
    if (filters.search) {
      filtered = filterContacts(filtered, filters.search)
    }

    // Apply tag filter
    if (filters.tags && filters.tags.length > 0) {
      filtered = filtered.filter(contact =>
        filters.tags!.some(tag => contact.tags.includes(tag))
      )
    }

    // Apply relationship type filter
    if (filters.relationshipType) {
      filtered = filtered.filter(contact =>
        contact.relationshipType === filters.relationshipType
      )
    }

    // Apply priority range filter
    if (filters.priorityRange) {
      const [min, max] = filters.priorityRange
      filtered = filtered.filter(contact =>
        contact.priorityScore >= min && contact.priorityScore <= max
      )
    }

    // Apply sorting
    if (filters.sortBy) {
      filtered.sort((a, b) => {
        const aValue = a[filters.sortBy!]
        const bValue = b[filters.sortBy!]
        
        if (typeof aValue === 'string' && typeof bValue === 'string') {
          const comparison = aValue.localeCompare(bValue)
          return filters.sortOrder === 'desc' ? -comparison : comparison
        }
        
        if (typeof aValue === 'number' && typeof bValue === 'number') {
          const comparison = aValue - bValue
          return filters.sortOrder === 'desc' ? -comparison : comparison
        }
        
        return 0
      })
    } else {
      // Default sort by priority score
      filtered = sortContactsByPriority(filtered)
    }

    return filtered
  })[0]
}

export function useContactSearch(userId: string | null) {
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState<Contact[]>([])
  const [searching, setSearching] = useState(false)

  const search = useCallback(async (term: string) => {
    if (!userId || !term.trim()) {
      setSearchResults([])
      return
    }

    try {
      setSearching(true)
      const results = await contactService.searchContacts(userId, term)
      setSearchResults(results)
    } catch (err) {
      console.error('Error searching contacts:', err)
      setSearchResults([])
    } finally {
      setSearching(false)
    }
  }, [userId])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      search(searchTerm)
    }, 300) // Debounce search

    return () => clearTimeout(timeoutId)
  }, [searchTerm, search])

  return {
    searchTerm,
    setSearchTerm,
    searchResults,
    searching,
  }
}

export function useContactAnalytics(contacts: Contact[]) {
  return useState(() => {
    const totalContacts = contacts.length
    const averagePriorityScore = contacts.length > 0 
      ? contacts.reduce((sum, contact) => sum + contact.priorityScore, 0) / contacts.length
      : 0

    const relationshipTypes = contacts.reduce((acc, contact) => {
      const type = contact.relationshipType || 'other'
      acc[type] = (acc[type] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const topTags = contacts
      .flatMap(contact => contact.tags)
      .reduce((acc, tag) => {
        acc[tag] = (acc[tag] || 0) + 1
        return acc
      }, {} as Record<string, number>)

    const sortedTags = Object.entries(topTags)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([tag, count]) => ({ tag, count }))

    const highPriorityContacts = contacts.filter(contact => contact.priorityScore >= 80).length
    const mediumPriorityContacts = contacts.filter(contact => 
      contact.priorityScore >= 50 && contact.priorityScore < 80
    ).length
    const lowPriorityContacts = contacts.filter(contact => contact.priorityScore < 50).length

    return {
      totalContacts,
      averagePriorityScore: Math.round(averagePriorityScore),
      relationshipTypes,
      topTags: sortedTags,
      priorityDistribution: {
        high: highPriorityContacts,
        medium: mediumPriorityContacts,
        low: lowPriorityContacts,
      },
    }
  })[0]
}
