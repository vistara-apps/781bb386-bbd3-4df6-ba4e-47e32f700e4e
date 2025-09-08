import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Filter, SortAsc, Users, Sparkles } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ContactRow } from './ContactRow'
import { useFilteredContacts, useContactSearch } from '@/hooks/useContacts'
import type { Contact, ContactFilters } from '@/types'
import { cn } from '@/lib/utils'

interface ContactListProps {
  contacts: Contact[]
  loading?: boolean
  onContactSelect?: (contact: Contact) => void
  onContactMessage?: (contact: Contact) => void
  onPrioritizeContacts?: (contactIds: string[]) => void
  selectedContactId?: string
  className?: string
}

export function ContactList({
  contacts,
  loading = false,
  onContactSelect,
  onContactMessage,
  onPrioritizeContacts,
  selectedContactId,
  className
}: ContactListProps) {
  const [filters, setFilters] = useState<ContactFilters>({
    search: '',
    sortBy: 'priorityScore',
    sortOrder: 'desc'
  })
  const [showFilters, setShowFilters] = useState(false)

  const filteredContacts = useFilteredContacts(contacts, filters)

  const handleSearchChange = (value: string) => {
    setFilters(prev => ({ ...prev, search: value }))
  }

  const handlePrioritizeAll = () => {
    const contactIds = filteredContacts.map(c => c.contactId)
    onPrioritizeContacts?.(contactIds)
  }

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="flex items-center gap-cf-md">
                  <div className="w-12 h-12 bg-cf-text-secondary/20 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-cf-text-secondary/20 rounded w-1/3" />
                    <div className="h-3 bg-cf-text-secondary/20 rounded w-2/3" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Contacts ({filteredContacts.length})
          </CardTitle>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className={cn(showFilters && "bg-cf-surface")}
            >
              <Filter className="w-4 h-4" />
            </Button>
            
            {onPrioritizeContacts && (
              <Button
                variant="accent"
                size="sm"
                onClick={handlePrioritizeAll}
                disabled={filteredContacts.length === 0}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Prioritize
              </Button>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-cf-text-secondary" />
          <Input
            placeholder="Search contacts..."
            value={filters.search || ''}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Filters */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-4 border-t border-cf-text-secondary/10 pt-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-cf-text-primary mb-2 block">
                    Relationship Type
                  </label>
                  <select
                    value={filters.relationshipType || ''}
                    onChange={(e) => setFilters(prev => ({ 
                      ...prev, 
                      relationshipType: e.target.value as Contact['relationshipType'] || undefined 
                    }))}
                    className="w-full h-10 px-3 py-2 bg-cf-surface border border-cf-text-secondary/20 rounded-cf-md text-cf-text-primary text-sm"
                  >
                    <option value="">All Types</option>
                    <option value="close_friend">Close Friend</option>
                    <option value="colleague">Colleague</option>
                    <option value="acquaintance">Acquaintance</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium text-cf-text-primary mb-2 block">
                    Sort By
                  </label>
                  <select
                    value={filters.sortBy || 'priorityScore'}
                    onChange={(e) => setFilters(prev => ({ 
                      ...prev, 
                      sortBy: e.target.value as ContactFilters['sortBy']
                    }))}
                    className="w-full h-10 px-3 py-2 bg-cf-surface border border-cf-text-secondary/20 rounded-cf-md text-cf-text-primary text-sm"
                  >
                    <option value="priorityScore">Priority Score</option>
                    <option value="displayName">Name</option>
                    <option value="lastInteraction">Last Interaction</option>
                    <option value="createdAt">Date Added</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-cf-text-primary mb-2 block">
                  Priority Range
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={filters.priorityRange?.[0] || 0}
                    onChange={(e) => setFilters(prev => ({ 
                      ...prev, 
                      priorityRange: [parseInt(e.target.value), prev.priorityRange?.[1] || 100]
                    }))}
                    className="flex-1"
                  />
                  <span className="text-sm text-cf-text-secondary w-12">
                    {filters.priorityRange?.[0] || 0}-{filters.priorityRange?.[1] || 100}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardHeader>

      <CardContent className="p-0">
        {filteredContacts.length === 0 ? (
          <div className="p-8 text-center">
            <Users className="w-12 h-12 text-cf-text-secondary/50 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-cf-text-primary mb-2">
              No contacts found
            </h3>
            <p className="text-cf-text-secondary">
              {filters.search 
                ? "Try adjusting your search or filters"
                : "Start by importing your Farcaster connections"
              }
            </p>
          </div>
        ) : (
          <div className="space-y-2 p-4">
            <AnimatePresence mode="popLayout">
              {filteredContacts.map((contact) => (
                <ContactRow
                  key={contact.contactId}
                  contact={contact}
                  variant={contact.priorityScore >= 80 ? 'prioritized' : 'default'}
                  onSelect={onContactSelect}
                  onMessage={onContactMessage}
                  isSelected={contact.contactId === selectedContactId}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
