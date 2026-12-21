<script setup>
import { useRouter } from 'vue-router'
import {
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuPortal,
	DropdownMenuRoot,
	DropdownMenuTrigger,
} from 'reka-ui'
import { MoreHorizontal } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/useAuthStore'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { workspaceCopy } from '@/features/workspaces/copy'
import Avatar from '@/ui/Avatar.vue'

/** The signed-in person and their menu. compact: just the picture, for the icon rail. */
defineProps({ compact: { type: Boolean, default: false } })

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
			v-if="compact"
			:aria-label="`${copy.accountMenu}: ${auth.user?.name ?? ''}`"
			class="flex size-11 items-center justify-center rounded-full hover:ring-2 hover:ring-border-strong"
		>
			<Avatar :name="auth.user?.name ?? ''" :src="auth.user?.avatar" size="sm" />
		</DropdownMenuTrigger>
		<DropdownMenuTrigger v-else class="flex w-full items-center gap-3 rounded-nav p-2 text-left hover:bg-border/60">
			<Avatar :name="auth.user?.name ?? ''" :src="auth.user?.avatar" size="sm" />
			<span class="min-w-0 flex-1">
				<span class="block truncate text-[14px] font-bold text-text">{{ auth.user?.name }}</span>
				<span class="block truncate text-[13px] text-muted">{{ auth.user?.email }}</span>
			</span>
			<MoreHorizontal class="size-4 shrink-0 text-muted" aria-hidden="true" />
		</DropdownMenuTrigger>

		<DropdownMenuPortal>
			<DropdownMenuContent
				align="start"
				:side="compact ? 'right' : 'top'"
				:side-offset="6"
				class="z-50 w-[220px] rounded-control border border-border bg-surface p-1.5 shadow-popover"
			>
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
