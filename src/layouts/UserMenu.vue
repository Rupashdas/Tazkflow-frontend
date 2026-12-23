<script setup>
import { useRouter } from 'vue-router'
import {
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuPortal,
	DropdownMenuRoot,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from 'reka-ui'
import { useAuthStore } from '@/stores/useAuthStore'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { workspaceCopy } from '@/features/workspaces/copy'
import Avatar from '@/ui/Avatar.vue'

/** The signed-in person's picture, at the foot of the rail, and their menu. */

const copy = workspaceCopy.shell
const auth = useAuthStore()
const workspace = useWorkspaceStore()
const router = useRouter()

async function signOut() {
	await auth.logout()
	await router.replace('/login')
}

const itemClass =
	'cursor-pointer rounded-nav px-3 py-2.5 text-[15px] text-text outline-none data-highlighted:bg-surface-subtle'
</script>

<template>
	<DropdownMenuRoot>
		<DropdownMenuTrigger
			:aria-label="`${copy.accountMenu}: ${auth.user?.name ?? ''}`"
			class="flex size-11 items-center justify-center rounded-full hover:ring-2 hover:ring-border-strong"
		>
			<Avatar :name="auth.user?.name ?? ''" :src="auth.user?.avatar" size="sm" />
		</DropdownMenuTrigger>
		<DropdownMenuPortal>
			<DropdownMenuContent
				align="start"
				side="right"
				:side-offset="6"
				class="z-50 w-[260px] rounded-control border border-border bg-surface p-1.5 shadow-popover"
			>
				<!-- The trigger is a picture now, so this menu is the only place that can
				     say which account is signed in. -->
				<div class="flex items-center gap-3 px-3 py-2">
					<Avatar :name="auth.user?.name ?? ''" :src="auth.user?.avatar" size="sm" />
					<span class="min-w-0 flex-1">
						<span class="block truncate text-[14px] font-bold text-text">{{ auth.user?.name }}</span>
						<span class="block truncate text-[13px] text-muted">{{ auth.user?.email }}</span>
					</span>
				</div>

				<DropdownMenuSeparator class="my-1.5 h-px bg-divider" />

				<DropdownMenuItem :class="itemClass" @select="router.push(`/${workspace.slug}/account`)">
					{{ copy.accountSettings }}
				</DropdownMenuItem>
				<DropdownMenuItem :class="itemClass" @select="router.push(`/${workspace.slug}/settings`)">
					{{ copy.workspaceSettings }}
				</DropdownMenuItem>
				<DropdownMenuItem :class="itemClass" @select="signOut">
					{{ copy.signOut }}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenuPortal>
	</DropdownMenuRoot>
</template>
