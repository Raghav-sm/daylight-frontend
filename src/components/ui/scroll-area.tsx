'use client'

import * as React from 'react'
import { ScrollArea as ScrollAreaPrimitive } from 'radix-ui'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const scrollAreaVariants = cva('relative overflow-hidden', {
  variants: {
    variant: {
      default: '',
      chat: 'min-h-0 flex-1',
    },
  },
  defaultVariants: { variant: 'default' },
})

const scrollbarVariants = cva('flex touch-none select-none p-px transition-colors', {
  variants: {
    orientation: {
      vertical: 'h-full w-2.5 border-l border-l-transparent',
      horizontal: 'h-2.5 flex-col border-t border-t-transparent',
    },
  },
  defaultVariants: { orientation: 'vertical' },
})

const scrollThumbVariants = cva('relative flex-1 rounded-full bg-border')

function ScrollArea({ className, variant, children, ...props }: React.ComponentProps<typeof ScrollAreaPrimitive.Root> & VariantProps<typeof scrollAreaVariants>) {
  return (
    <ScrollAreaPrimitive.Root data-slot="scroll-area" data-variant={variant} className={cn(scrollAreaVariants({ variant }), className)} {...props}>
      <ScrollAreaPrimitive.Viewport data-slot="scroll-area-viewport" className="size-full rounded-[inherit]">
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollBar />
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  )
}

function ScrollBar({ className, orientation = 'vertical', ...props }: React.ComponentProps<typeof ScrollAreaPrimitive.Scrollbar> & VariantProps<typeof scrollbarVariants>) {
  return (
    <ScrollAreaPrimitive.Scrollbar data-slot="scroll-area-scrollbar" orientation={orientation} className={cn(scrollbarVariants({ orientation }), className)} {...props}>
      <ScrollAreaPrimitive.Thumb data-slot="scroll-area-thumb" className={scrollThumbVariants()} />
    </ScrollAreaPrimitive.Scrollbar>
  )
}

export { ScrollArea, ScrollBar, scrollAreaVariants, scrollbarVariants, scrollThumbVariants }
