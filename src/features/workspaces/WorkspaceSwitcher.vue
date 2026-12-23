<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import {
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuPortal,
	DropdownMenuRoot,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from 'reka-ui'
import { ChevronsUpDown, Plus } from 'lucide-vue-next'
import { useWorkspaces } from './queries'
import { initials } from '@/lib/initials'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { workspaceCopy } from './copy'

// compact: just the workspace's square mark, for the icon rail.
defineProps({ compact: { type: Boolean, default: false } })

const copy = workspaceCopy.switcher
const router = useRouter()
const workspace = useWorkspaceStore()
const { data: workspaces, errorUpdateCount, refetch } = useWorkspaces()

const current = computed(() => workspaces.value?.find((w) => w.slug === workspace.slug))
const others = computed(() => (workspaces.value ?? []).filter((w) => w.slug !== workspace.slug))
// Not isError: that resets while retrying, and the focused retry item would vanish.
const failed = computed(() => !workspaces.value && errorUpdateCount.value > 0)
</script>

<template>
	<DropdownMenuRoot>
		<DropdownMenuTrigger
			v-if="compact"
			:aria-label="`${copy.label}: ${current?.name ?? ''}`"
			class="flex size-11 items-center justify-center rounded-control bg-accent text-[16px] font-extrabold text-accent-contrast hover:brightness-110"
		>
			{{ current ? initials(current.name) : '·' }}
		</DropdownMenuTrigger>
		<DropdownMenuTrigger
			v-else
			:aria-label="copy.label"
			class="flex w-full items-center gap-3 rounded-control bg-surface p-2.5 text-left shadow-card hover:bg-surface-raised"
		>
			<span
				class="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-accent text-[16px] font-extrabold text-accent-contrast"
			>
				{{ current ? initials(current.name) : '·' }}
			</span>
			<span class="min-w-0 flex-1">
				<span class="block truncate text-[15px] font-extrabold text-text">{{ current?.name ?? '…' }}</span>
				<span class="block truncate text-[13px] text-muted">
					{{ current?.is_owner ? copy.owner : (current?.role?.label ?? '') }}
				</span>
			</span>
			<ChevronsUpDown class="size-4 shrink-0 text-icon-muted" aria-hidden="true" />
		</DropdownMenuTrigger>

		<DropdownMenuPortal>
			<DropdownMenuContent
				align="start"
				:side="compact ? 'right' : 'bottom'"
				:side-offset="6"
				class="z-50 w-[260px] rounded-control border border-border bg-surface p-2 shadow-popover"
			>
				<DropdownMenuLabel class="px-3 py-2 text-[13px] font-bold text-muted">
					{{ copy.others }}
				</DropdownMenuLabel>

				<DropdownMenuItem
					v-for="item in others"
					:key="item.slug"
					class="flex cursor-pointer items-center gap-3 rounded-nav px-3 py-2.5 text-[15px] text-text outline-none data-highlighted:bg-surface-subtle"
					@select="router.push(`/${item.slug}`)"
				>
					<span
						class="flex size-7 items-center justify-center rounded-[6px] bg-surface-subtle text-[13px] font-bold text-secondary"
					>
						{{ initials(item.name) }}
					</span>
					<span class="min-w-0 flex-1 truncate">{{ item.name }}</span>
				</DropdownMenuItem>

				<template v-if="failed">
					<p class="px-3 py-2 text-[14px] text-danger-text" role="alert">{{ copy.loadFailed }}</p>
					<!-- prevent: the menu stays open, so the list appears where they asked for it. -->
					<DropdownMenuItem
						class="flex cursor-pointer items-center gap-3 rounded-nav px-3 py-2.5 text-[15px] font-semibold text-accent-text outline-none data-highlighted:bg-accent-soft"
						@select.prevent="refetch()"
					>
						{{ copy.retry }}
					</DropdownMenuItem>
				</template>
				<p v-else-if="workspaces && others.length === 0" class="px-3 py-2 text-[14px] text-muted">{{ copy.onlyOne }}</p>

				<DropdownMenuSeparator class="my-2 h-px bg-divider" />

				<DropdownMenuItem
					class="flex cursor-pointer items-center gap-3 rounded-nav px-3 py-2.5 text-[15px] text-text outline-none data-highlighted:bg-surface-subtle"
					@select="router.push('/workspaces')"
				>
					{{ copy.seeAll }}
				</DropdownMenuItem>

				<DropdownMenuItem
					class="flex cursor-pointer items-center gap-2 rounded-nav px-3 py-2.5 text-[15px] font-semibold text-accent-text outline-none data-highlighted:bg-accent-soft"
					@select="router.push('/welcome')"
				>
					<Plus class="size-4" aria-hidden="true" />
					{{ copy.create }}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenuPortal>
	</DropdownMenuRoot>
</template>
