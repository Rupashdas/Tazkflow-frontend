<script setup>
import { FolderKanban, Home, Settings } from 'lucide-vue-next'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { workspaceCopy } from '@/features/workspaces/copy'
import WorkspaceSwitcher from '@/features/workspaces/WorkspaceSwitcher.vue'
import UserMenu from './UserMenu.vue'

/**
 * The main menu folded to icons, each with its name under it, while a section
 * such as Settings uses the room beside it. It carries the same places as the
 * full sidebar, so entering settings never takes a destination away. Searching
 * is not one of them: the top bar's own button is on these pages too.
 */
const copy = workspaceCopy.shell
const workspace = useWorkspaceStore()

const itemClass =
	'group flex w-full flex-col items-center gap-1 rounded-nav py-1.5 text-[12px] font-bold text-secondary hover:text-text'
const currentClass =
	'group flex w-full flex-col items-center gap-1 rounded-nav py-1.5 text-[12px] font-bold text-accent-text'
const iconClass =
	'flex size-10 items-center justify-center rounded-nav group-hover:bg-border/60'
</script>

<template>
	<div class="flex h-full w-[72px] flex-col items-center gap-4 px-1.5">
		<WorkspaceSwitcher compact />

		<nav :aria-label="copy.menu" class="flex w-full flex-col gap-1">
			<RouterLink :to="`/${workspace.slug}`" :class="itemClass">
				<span :class="iconClass"><Home class="size-5" aria-hidden="true" /></span>
				{{ copy.home }}
			</RouterLink>
			<RouterLink :to="`/${workspace.slug}/projects`" :class="itemClass">
				<span :class="iconClass"><FolderKanban class="size-5" aria-hidden="true" /></span>
				{{ copy.projects }}
			</RouterLink>
		</nav>

		<!-- Settings sits low, above the person, as it does in the full sidebar.
		     Always "open" here: the rail only shows while a settings page is. -->
		<div class="mt-auto flex w-full flex-col items-center gap-2">
			<RouterLink :to="`/${workspace.slug}/settings`" :class="currentClass" aria-current="page">
				<span class="flex size-10 items-center justify-center rounded-nav bg-surface shadow-card">
					<Settings class="size-5" aria-hidden="true" />
				</span>
				{{ copy.settings }}
			</RouterLink>
			<UserMenu compact />
		</div>
	</div>
</template>
