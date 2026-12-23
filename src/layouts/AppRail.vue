<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { FolderKanban, Home, Settings } from 'lucide-vue-next'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { workspaceCopy } from '@/features/workspaces/copy'
import WorkspaceSwitcher from '@/features/workspaces/WorkspaceSwitcher.vue'
import UserMenu from './UserMenu.vue'
import { isSettingsPath } from './inSettings'

/**
 * The main menu: icons with their names under them, on every page. Settings
 * pages put their own nav beside it (SettingsNav). Searching is not here: the
 * top bar's own button is on every page.
 */
const copy = workspaceCopy.shell
const workspace = useWorkspaceStore()
const route = useRoute()

const onHome = computed(() => route.name === 'home')
const onSettings = computed(() => isSettingsPath(route.path))

/**
 * Whether a project's own pages count as "Projects". Vue Router cannot answer
 * this: `projects` and `projects/:project` are sibling route records, not one
 * inside the other, so neither active-class nor exact-active-class matches
 * across them and the rail would show nothing selected on a project page.
 */
const inProjects = computed(() => {
	const base = `/${workspace.slug}/projects`
	return route.path === base || route.path.startsWith(`${base}/`)
})

const itemClass =
	'group flex w-full flex-col items-center gap-1 rounded-nav py-1.5 text-[12px] font-bold text-rail-fg hover:text-rail-fg-strong'
const currentClass =
	'group flex w-full flex-col items-center gap-1 rounded-nav py-1.5 text-[12px] font-bold text-rail-fg-strong'
const iconClass =
	'flex size-10 items-center justify-center rounded-nav group-hover:bg-rail-hover'
const currentIconClass = 'flex size-10 items-center justify-center rounded-nav bg-rail-current'
</script>

<template>
	<div class="rail flex h-full w-[72px] flex-col items-center gap-4 bg-rail px-1.5 py-4">
		<WorkspaceSwitcher />

		<nav :aria-label="copy.menu" class="flex w-full flex-col gap-1">
			<RouterLink :to="`/${workspace.slug}`" :class="onHome ? currentClass : itemClass">
				<span :class="onHome ? currentIconClass : iconClass"><Home class="size-5" aria-hidden="true" /></span>
				{{ copy.home }}
			</RouterLink>
			<!-- aria-current by hand: a project's own pages are under Projects, but Vue Router sees sibling records. -->
			<RouterLink
				:to="`/${workspace.slug}/projects`"
				:class="inProjects ? currentClass : itemClass"
				:aria-current="inProjects ? 'page' : undefined"
			>
				<span :class="inProjects ? currentIconClass : iconClass">
					<FolderKanban class="size-5" aria-hidden="true" />
				</span>
				{{ copy.projects }}
			</RouterLink>
		</nav>

		<!-- Settings is used now and then, not every day: it sits low, above the person. -->
		<div class="mt-auto flex w-full flex-col items-center gap-2">
			<!-- aria-current by hand: account pages count as Settings and are not under its route. -->
			<RouterLink
				:to="`/${workspace.slug}/settings`"
				:class="onSettings ? currentClass : itemClass"
				:aria-current="onSettings ? 'page' : undefined"
			>
				<span :class="onSettings ? currentIconClass : iconClass">
					<Settings class="size-5" aria-hidden="true" />
				</span>
				{{ copy.settings }}
			</RouterLink>
			<UserMenu />
		</div>
	</div>
</template>
