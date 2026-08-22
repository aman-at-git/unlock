import { LogOut, User } from 'lucide-react'
import type { AppUser } from '@/lib/auth'
import { Wordmark } from '@/components/Logo'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export function TopBar({
  user,
  backend,
  onSignOut,
  onProfile,
  onHome,
}: {
  user: AppUser
  backend: 'firebase' | 'local' | null
  onSignOut: () => void
  onProfile?: () => void
  onHome?: () => void
}) {
  const label = user.name ?? (user.kind === 'google' ? 'Account' : 'Guest')

  return (
    <header className="border-border/60 border-b">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
        <button
          onClick={onHome}
          aria-label="Home"
          className="text-foreground/80 hover:text-foreground transition"
        >
          <Wordmark />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 gap-2 rounded-full pr-3 pl-1">
              <Avatar className="size-6">
                {user.photo && <AvatarImage src={user.photo} alt="" />}
                <AvatarFallback className="text-[11px]">
                  {label.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="max-w-28 truncate text-xs font-normal">{label}</span>
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="font-normal">
              <p className="truncate text-sm">{label}</p>
              {user.email && <p className="text-muted-foreground truncate text-xs">{user.email}</p>}
              <p className="text-muted-foreground/70 mt-1.5 text-[11px]">
                {backend === 'firebase'
                  ? 'Progress syncs to your account'
                  : 'Progress saved on this device only'}
              </p>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            {onProfile && (
              <DropdownMenuItem onClick={onProfile}>
                <User className="size-4" />
                Learner profile
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={onSignOut}>
              <LogOut className="size-4" />
              {user.kind === 'guest' ? 'Leave guest session' : 'Sign out'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
