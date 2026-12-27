import type { ComponentProps } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** Bouton des espaces adhérent et bureau : arrondi, sans capitales. */
export function SpaceButton({ className, ...props }: ComponentProps<typeof Button>) {
  return (
    <Button
      className={cn('rounded-control text-base tracking-normal normal-case', className)}
      {...props}
    />
  )
}
