import React from 'react'
import { motion } from 'framer-motion'
import { MessageCircle, Star, User, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn, getInitials, formatRelativeTime } from '@/lib/utils'
import type { ContactRowProps } from '@/types'

export function ContactRow({ 
  contact, 
  variant = 'default', 
  onSelect, 
  onMessage, 
  isSelected = false 
}: ContactRowProps) {
  const isPrioritized = variant === 'prioritized' || contact.priorityScore >= 80

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "group relative flex items-center gap-cf-md p-cf-md rounded-cf-md border transition-all duration-200 hover:shadow-cf-card cursor-pointer",
        isSelected 
          ? "border-cf-primary bg-cf-primary/5" 
          : "border-cf-text-secondary/10 bg-cf-surface hover:border-cf-text-secondary/20",
        isPrioritized && "ring-1 ring-cf-accent/20"
      )}
      onClick={() => onSelect?.(contact)}
    >
      {/* Priority indicator */}
      {isPrioritized && (
        <div className="absolute -top-1 -right-1">
          <div className="w-3 h-3 bg-cf-accent rounded-full animate-pulse" />
        </div>
      )}

      {/* Avatar */}
      <div className="relative flex-shrink-0">
        {contact.avatar ? (
          <img
            src={contact.avatar}
            alt={contact.displayName}
            className="w-12 h-12 rounded-full object-cover"
          />
        ) : (
          <div className="w-12 h-12 rounded-full bg-cf-primary/10 flex items-center justify-center">
            <span className="text-sm font-medium text-cf-primary">
              {getInitials(contact.displayName)}
            </span>
          </div>
        )}
        
        {/* Priority score badge */}
        <div className="absolute -bottom-1 -right-1 bg-cf-bg border border-cf-text-secondary/20 rounded-full px-1.5 py-0.5">
          <span className="text-xs font-medium text-cf-text-secondary">
            {contact.priorityScore}
          </span>
        </div>
      </div>

      {/* Contact info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <h3 className="font-medium text-cf-text-primary truncate">
            {contact.displayName}
          </h3>
          {contact.relationshipType && (
            <span className={cn(
              "text-xs px-2 py-0.5 rounded-full",
              contact.relationshipType === 'close_friend' && "bg-cf-accent/10 text-cf-accent",
              contact.relationshipType === 'colleague' && "bg-cf-primary/10 text-cf-primary",
              contact.relationshipType === 'acquaintance' && "bg-cf-text-secondary/10 text-cf-text-secondary",
              contact.relationshipType === 'other' && "bg-cf-text-secondary/10 text-cf-text-secondary"
            )}>
              {contact.relationshipType.replace('_', ' ')}
            </span>
          )}
        </div>
        
        {contact.bio && (
          <p className="text-sm text-cf-text-secondary truncate mb-2">
            {contact.bio}
          </p>
        )}

        {/* Tags */}
        {contact.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {contact.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 text-xs px-2 py-0.5 bg-cf-text-secondary/10 text-cf-text-secondary rounded-cf-sm"
              >
                <Tag className="w-3 h-3" />
                {tag}
              </span>
            ))}
            {contact.tags.length > 3 && (
              <span className="text-xs text-cf-text-secondary">
                +{contact.tags.length - 3} more
              </span>
            )}
          </div>
        )}

        {/* Last interaction */}
        {contact.lastInteraction && (
          <p className="text-xs text-cf-text-secondary">
            Last interaction: {formatRelativeTime(contact.lastInteraction)}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          size="sm"
          variant="ghost"
          onClick={(e) => {
            e.stopPropagation()
            onMessage?.(contact)
          }}
          className="h-8 w-8 p-0"
        >
          <MessageCircle className="w-4 h-4" />
        </Button>
        
        <Button
          size="sm"
          variant="ghost"
          onClick={(e) => {
            e.stopPropagation()
            // Handle favorite/star action
          }}
          className="h-8 w-8 p-0"
        >
          <Star className="w-4 h-4" />
        </Button>
      </div>

      {/* Priority score bar */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-cf-text-secondary/10 rounded-b-cf-md overflow-hidden">
        <div 
          className="h-full bg-gradient-to-r from-cf-primary to-cf-accent transition-all duration-500"
          style={{ width: `${contact.priorityScore}%` }}
        />
      </div>
    </motion.div>
  )
}
