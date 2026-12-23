<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { FolderKanban, Home, Settings } from 'lucide-vue-next'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { workspaceCopy } from '@/features/workspaces/copy'
import WorkspaceSwitcher from '@/features/workspaces/WorkspaceSwitcher.vue'
import UserMenu from './UserMenu.vue'

/**
 * The full sidebar, shown everywhere but settings. In settings it folds into
 * AppRail, and the settings pages take the room beside it (SettingsNav).
 */
const copy = workspaceCopy.shell
const workspace = useWorkspaceStore()
const route = useRoute()

/**
 * Whether a project's own pages count as "Projects". Vue Router cannot answer
 * this: `projects` and `projects/:project` are sibling route records, not one
 * inside the other, so neither active-class nor exact-active-class matches
 * across them and the sidebar would show nothing selected on a project page.
 */
const inProjects = computed(() => {
	const base = `/${workspace.slug}/projects`
	return route.path === base || route.path.startsWith(`${base}/`)
})

const linkClass = 'flex h-10 items-center gap-3 rounded-nav px-3 text-[15px] text-secondary hover:bg-border/60 hover:text-text'
const activeClass = 'bg-surface font-bold text-accent-text shadow-card hover:bg-surface hover:text-accent-text'
</script>

<template>
	<div class="flex h-full flex-col gap-6">
		<WorkspaceSwitcher />

		<nav :aria-label="copy.menu" class="flex flex-col gap-0.5">
			<RouterLink :to="`/${workspace.slug}`" :class="linkClass" :exact-active-class="activeClass">
				<Home class="size-[18px]" aria-hidden="true" />
				{{ copy.home }}
			</RouterLink>
			<!-- aria-current by hand: a project's own pages are under Projects, but Vue Router sees sibling records. -->
			<RouterLink
				:to="`/${workspace.slug}/projects`"
				:class="[linkClass, inProjects ? activeClass : '']"
				:aria-current="inProjects ? 'page' : undefined"
			>
				<FolderKanban class="size-[18px]" aria-hidden="true" />
				{{ copy.projects }}
			</RouterLink>
		</nav>

		<!-- Settings is used now and then, not every day: it sits low, above the person. -->
		<div class="mt-auto flex flex-col gap-2">
			<RouterLink :to="`/${workspace.slug}/settings`" :class="linkClass">
				<Settings class="size-[18px]" aria-hidden="true" />
				{{ copy.settings }}
			</RouterLink>
			<UserMenu />
		</div>
	</div>
</template>
