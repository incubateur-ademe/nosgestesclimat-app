import type { BadgeColor } from '@/design-system/layout/Badge'
import Badge from '@/design-system/layout/Badge'
import { cn } from 'cn'

type SectionProps = React.ComponentPropsWithoutRef<'section'>

export function Section({ className, children, ...props }: SectionProps) {
  return (
    <section
      className={cn('flex scroll-mt-24 flex-col gap-6', className)}
      {...props}>
      {children}
    </section>
  )
}

interface SectionTitleProps extends React.ComponentPropsWithoutRef<'h2'> {
  color: BadgeColor
}

export function SectionTitle({
  className,
  children,
  color,
  ...props
}: SectionTitleProps) {
  return (
    <Badge
      tag="h2"
      color={color}
      border={false}
      className={cn('-mb-1 self-start text-xl font-bold', className)}
      {...props}>
      {children}
    </Badge>
  )
}

/** Long-form reading text, as in the action's markdown fields */
export function SectionBody({
  className,
  children,
  ...props
}: React.ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      className={cn(
        'text-lg/7 [&_.markdown_p]:mb-6 [&_.markdown_ul]:mb-6 [&_.markdown_ul:last-child]:mb-0 [&_.markdown_ul>li]:mb-4',
        className
      )}
      {...props}>
      {children}
    </div>
  )
}
