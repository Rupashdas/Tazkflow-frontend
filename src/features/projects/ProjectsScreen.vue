<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { FolderPlus, Plus, Search } from 'lucide-vue-next'
import Button from '@/ui/Button.vue'
import SelectField from '@/ui/SelectField.vue'
import { fill } from '@/lib/fill'
import { useDebounced } from '@/lib/useDebounced'
import { useCan } from '@/features/workspaces/useCan'
import NewProjectDialog from './NewProjectDialog.vue'
import ProjectCard from './ProjectCard.vue'
import { useProjects } from './queries'
import { projectsCopy } from './copy'

const copy = projectsCopy.list
const route = useRoute()
const router = useRouter()
const { can, ready } = useCan()

const SEGMENTS = ['all', 'active', 'at_risk', 'completed', 'archived']

/** Every filter lives in the URL, so a reload or a shared link keeps it. */
function setQuery(changes) {
	router.replace({ query: { ...route.query, ...changes } })
}

const segment = computed(() => (SEGMENTS.includes(route.query.segment) ? route.query.segment : 'all'))
const sort = computed(() => (['name', 'due'].includes(route.query.sort) ? route.query.sort : 'recent'))

// String(), because a repeated ?search= in the URL arrives as an array.
const searchInUrl = computed(() => String(route.query.search ?? ''))

const search = ref(searchInUrl.value)
const { settled, now } = useDebounced(search)
watch(settled, (value) => setQuery({ search: value.trim() || undefined }))

// Back, and the sidebar's own Projects link, change the URL without building
// this screen again. Comparing trimmed, so typing a space does not fight back.
watch(searchInUrl, (value) => {
	if (value === search.value.trim()) return
	search.value = value
	now(value)
})

const projects = useProjects({ segment, sort, search: computed(() => settled.value.trim()) })
const cards = computed(() => projects.data.value?.pages.flatMap((page) => page.data) ?? [])
const counts = computed(() => projects.data.value?.pages[0].meta.counts ?? null)

const sortOptions = [
	{ value: 'recent', label: copy.sortRecent },
	{ value: 'name', label: copy.sortName },
	{ value: 'due', label: copy.sortDue },
]

const createOpen = ref(false)

// Ctrl K will open this page with ?new=1. The settings screens are held back
// until the workspace has loaded, but this one is not, and can() is false
// until then — so wait for ready, or the parameter is spent on nothing.
watch(
	[() => route.query.new, ready],
	([asked, isReady]) => {
		if (!asked || !isReady) return
		createOpen.value = can('projects.create')
		setQuery({ new: undefined })
	},
	{ immediate: true },
)

function clearSearch() {
	search.value = ''
	now('')
}
</script>

<template>
	<div class="@container mx-auto w-full max-w-[1200px] px-10 pt-8 pb-12 max-md:px-5 max-md:pt-5">
		<div class="flex items-end justify-between gap-5 max-md:flex-col max-md:items-start">
			<div>
				<h1 class="text-[40px] leading-[1.05] font-extrabold tracking-[-0.035em] text-text max-md:text-[30px]">{{ copy.title }}</h1>
				<p class="mt-2 text-secondary">{{ copy.subtitle }}</p>
			</div>
			<Button v-if="can('projects.create')" @click="createOpen = true">
				<Plus class="size-[18px]" aria-hidden="true" />
				{{ copy.create }}
			</Button>
		</div>

		<div class="mt-7 flex flex-wrap items-center gap-3">
			<div class="flex flex-wrap gap-1 rounded-control bg-surface-subtle p-1" role="group" :aria-label="copy.segmentLabel">
				<button
					v-for="name in SEGMENTS"
					:key="name"
					type="button"
					:aria-pressed="segment === name"
					class="flex h-9 items-center gap-2 rounded-[9px] px-3.5 text-[14px] font-bold"
					:class="segment === name ? 'bg-surface text-text shadow-card' : 'text-secondary hover:text-text'"
					@click="setQuery({ segment: name === 'all' ? undefined : name })"
				>
					{{ copy.segments[name] }}
					<span v-if="counts" class="text-muted">{{ counts[name] }}</span>
				</button>
			</div>

			<label class="ml-auto flex h-11 w-[240px] items-center gap-2.5 rounded-control border border-border-strong bg-surface px-3.5 max-md:w-full">
				<Search class="size-4 shrink-0 text-muted" aria-hidden="true" />
				<span class="sr-only">{{ copy.search }}</span>
				<input v-model="search" type="search" maxlength="120" :placeholder="copy.search" class="min-w-0 flex-1 bg-transparent text-[15px] text-text outline-none placeholder:text-muted" />
			</label>
			<SelectField
				:model-value="sort"
				:options="sortOptions"
				:aria-label="copy.sortLabel"
				class="w-[170px]"
				@update:model-value="(value) => setQuery({ sort: value === 'recent' ? undefined : value })"
			/>
		</div>

		<div v-if="projects.isPending.value" class="mt-6 grid gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
			<div v-for="n in 6" :key="n" class="h-[190px] animate-pulse rounded-card bg-surface-subtle" />
		</div>

		<div v-else-if="projects.isError.value" class="mt-6 rounded-card border border-border bg-surface p-8 shadow-card" role="alert">
			<h2 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.errorTitle }}</h2>
			<button type="button" class="mt-4 text-[15px] font-semibold text-accent-text" @click="projects.refetch()">{{ copy.retry }}</button>
		</div>

		<div v-else-if="cards.length === 0" class="mt-6 rounded-card bg-surface-raised p-9 max-md:p-6">
			<template v-if="settled.trim()">
				<h2 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ fill(copy.noMatch, { search: settled.trim() }) }}</h2>
				<button type="button" class="mt-3 text-[15px] font-semibold text-accent-text" @click="clearSearch">{{ copy.clearSearch }}</button>
			</template>
			<h2 v-else-if="segment !== 'all'" class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.emptySegment }}</h2>
			<template v-else>
				<div class="flex size-12 items-center justify-center rounded-card bg-accent-soft">
					<FolderPlus class="size-6 text-accent-soft-text" aria-hidden="true" />
				</div>
				<h2 class="mt-5 text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.emptyTitle }}</h2>
				<p class="mt-2 max-w-[560px] text-secondary">{{ can('projects.create') ? copy.emptyBody : copy.emptyNoAccess }}</p>
			</template>
		</div>

		<template v-else>
			<ul class="mt-6 grid gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
				<li v-for="project in cards" :key="project.id"><ProjectCard :project="project" /></li>
			</ul>
			<div v-if="projects.hasNextPage.value" class="mt-6 flex justify-center">
				<Button variant="secondary" :loading="projects.isFetchingNextPage.value" @click="projects.fetchNextPage()">{{ copy.more }}</Button>
			</div>
		</template>

		<NewProjectDialog v-model:open="createOpen" />
	</div>
</template>
