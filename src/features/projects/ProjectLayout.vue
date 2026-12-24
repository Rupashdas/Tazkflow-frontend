<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Archive } from 'lucide-vue-next'
import AvatarStack from '@/ui/AvatarStack.vue'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import ProjectMark from './ProjectMark.vue'
import StatusBadge from './StatusBadge.vue'
import { useProject } from './queries'
import { projectsCopy } from './copy'

/** The frame of every page of a project: its name, its people and the tabs. */
const copy = projectsCopy.layout
const route = useRoute()
const workspace = useWorkspaceStore()
const { data: project, isPending, isError, error, refetch } = useProject(computed(() => route.params.project))

const missing = computed(() => error.value?.response?.status === 404)
const tabs = computed(() => [
	{ name: 'project-board', label: copy.tabs.board },
	{ name: 'project-list', label: copy.tabs.list },
	{ name: 'project-overview', label: copy.tabs.overview },
	...(project.value?.me.can_manage ? [{ name: 'project-settings', label: copy.tabs.settings }] : []),
])
</script>

<template>
	<div class="@container mx-auto w-full max-w-[1200px] px-10 pt-8 pb-12 max-md:px-5 max-md:pt-5">
		<div v-if="isPending" class="space-y-4">
			<div class="h-11 w-[320px] max-w-full animate-pulse rounded-control bg-surface" />
			<div class="h-10 w-[420px] max-w-full animate-pulse rounded-control bg-surface" />
			<div class="h-[280px] animate-pulse rounded-card bg-surface" />
		</div>

		<div v-else-if="isError" class="panel rounded-card bg-surface p-9" role="alert">
			<h1 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ missing ? copy.missingTitle : copy.errorTitle }}</h1>
			<p v-if="missing" class="mt-2 text-secondary">{{ copy.missingBody }}</p>
			<RouterLink v-if="missing" :to="`/${workspace.slug}/projects`" class="mt-4 inline-block text-[15px] font-semibold text-accent-text">
				{{ copy.back }}
			</RouterLink>
			<button v-else type="button" class="mt-4 text-[15px] font-semibold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
		</div>

		<template v-else>
			<header class="flex items-center gap-4">
				<ProjectMark :project="project" />
				<div class="min-w-0 flex-1">
					<h1 class="truncate text-[28px] leading-tight font-extrabold tracking-[-0.03em] text-text max-md:text-[24px]">{{ project.name }}</h1>
				</div>
				<StatusBadge :status="project.status" class="max-md:hidden" />
				<AvatarStack :people="project.members" class="max-md:hidden" />
			</header>

			<p v-if="project.archived_at" class="mt-5 flex items-center gap-2.5 rounded-control bg-surface px-4 py-3 text-[14px] text-secondary" role="status">
				<Archive class="size-4 shrink-0" aria-hidden="true" />
				{{ copy.archived }}
			</p>

			<!-- The line is on the wrapper and the row is pulled down onto it, rather than
			     each tab being pulled down inside the row. A tab hanging 1px below the
			     scroller made Windows draw a vertical scrollbar beside the tabs. -->
			<div class="mt-6 border-b border-divider">
				<nav :aria-label="copy.tabsLabel" class="-mb-px flex gap-1 overflow-x-auto">
					<RouterLink
						v-for="tab in tabs"
						:key="tab.name"
						:to="{ name: tab.name, params: { workspace: workspace.slug, project: project.id } }"
						class="shrink-0 border-b-2 border-transparent px-3.5 py-2.5 text-[15px] font-bold text-secondary hover:text-text"
						active-class="!border-accent !text-accent-text"
					>
						{{ tab.label }}
					</RouterLink>
				</nav>
			</div>

			<div class="pt-6">
				<!-- key: another project starts its pages afresh instead of keeping this one's form values. -->
				<RouterView v-slot="{ Component }"><component :is="Component" :key="project.id" :project="project" /></RouterView>
			</div>
		</template>
	</div>
</template>
