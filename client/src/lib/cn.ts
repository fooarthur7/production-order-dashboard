// Adapted from TailAdmin Vue src/utils/cn.ts
import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

const merge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': ['text-theme-xs', 'text-theme-sm', 'text-theme-xl', 'text-title-sm', 'text-heading-six', 'text-metric'],
      shadow: ['shadow-theme-xs', 'shadow-theme-lg'],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return merge(clsx(...inputs))
}
