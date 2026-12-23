<script setup>
import { computed, ref, useId, watch } from 'vue'
import { useRouter } from 'vue-router'
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'
import { ArrowRightLeft, FileText, FolderKanban, Home, Plus, Search, UserPlus } from 'lucide-vue-next'
import { fill } from '@/lib/fill'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { useCan } from '@/features/workspaces/useCan'
import { useWorkspaces } from '@/features/workspaces/queries'
import { workspaceCopy } from '@/features/workspaces/copy'
import { useNavGroups } from './useNavGroups'
import { layoutCopy } from './copy'

/**
 * Ctrl K: type to find a page or an action and open it with Enter.
 * The input is a combobox and the results a listbox, so a screen reader
 * announces the highlighted result while focus stays in the input.
 */
const open = defineModel('open', { type: Boolean, default: false })

const copy = layoutCopy.palette
const router = useRouter()
const workspace = useWorkspaceStore()
const { can } = useCan()
const groups = useNavGroups()
const { data: workspaces } = useWorkspaces()
const listId = useId()

const query = ref('')
const highlighted = ref(0)

const everything = computed(() => [
	{ section: copy.pages, label: workspaceCopy.shell.home, icon: Home, run: () => router.push(`/${workspace.slug}`) },
	{ section: copy.pages, label: workspaceCopy.shell.projects, icon: FolderKanban, run: () => router.push(`/${workspace.slug}/projects`) },
	...groups.value.flatMap((group) =>
		group.items.map((item) => ({
			section: copy.pages,
			label: item.label,
			hint: group.label,
			icon: FileText,
			run: () => router.push(item.to),
		})),
	),
	...(can('members.invite')
		? [
				{
					section: copy.actions,
					label: copy.invite,
					icon: UserPlus,
					run: () => router.push({ path: `/${workspace.slug}/settings/members`, query: { invite: '1' } }),
				},
			]
		: []),
	...(can('projects.create')
		? [
				{
					section: copy.actions,
					label: copy.newProject,
					icon: Plus,
					run: () => router.push({ path: `/${workspace.slug}/projects`, query: { new: '1' } }),
				},
			]
		: []),
	{ section: copy.actions, label: copy.createWorkspace, icon: Plus, run: () => router.push('/welcome') },
	...(workspaces.value ?? [])
		.filter((w) => w.slug !== workspace.slug)
		.map((w) => ({ section: copy.workspaces, label: w.name, icon: ArrowRightLeft, run: () => router.push(`/${w.slug}`) })),
])

// Every word typed has to appear somewhere in the label or its group.
const results = computed(() => {
	const words = query.value.toLowerCase().split(/\s+/).filter(Boolean)
	return everything.value
		.filter((item) => words.every((word) => `${item.label} ${item.hint ?? ''}`.toLowerCase().includes(word)))
		.map((item, index) => ({ ...item, id: `${listId}-${index}`, index }))
})

// Results grouped by section, in the order the sections first appear.
const sections = computed(() => {
	const map = new Map()
	for (const item of results.value) {
		if (!map.has(item.section)) map.set(item.section, [])
		map.get(item.section).push(item)
	}
	return [...map].map(([label, items]) => ({ label, items }))
})

watch(query, () => (highlighted.value = 0))
watch(open, (isOpen) => {
	if (isOpen) {
		query.value = ''
		highlighted.value = 0
	}
})

function move(step) {
	const count = results.value.length
	if (count) highlighted.value = (highlighted.value + step + count) % count
}

function choose(item) {
	if (!item) return
	open.value = false
	item.run()
}

// Focus stays in the input, so how many matched has to be said on its own.
const status = computed(() => {
	if (!query.value.trim()) return ''
	const count = results.value.length
	if (count === 0) return fill(copy.empty, { query: query.value })
	return count === 1 ? copy.oneResult : fill(copy.results, { count })
})

const activeId = computed(() => results.value[highlighted.value]?.id)

function scrollIntoView() {
	document.getElementById(activeId.value)?.scrollIntoView({ block: 'nearest' })
}
watch(highlighted, () => requestAnimationFrame(scrollIntoView))
</script>

<template>
	<DialogRoot v-model:open="open">
		<DialogPortal>
			<DialogOverlay class="fixed inset-0 z-50 bg-overlay" />
			<DialogContent
				:aria-describedby="undefined"
				class="fixed top-[12vh] left-1/2 z-50 flex max-h-[70vh] w-[600px] max-w-[calc(100vw-32px)] -translate-x-1/2 flex-col overflow-hidden rounded-card border border-border bg-surface shadow-popover"
			>
				<DialogTitle class="sr-only">{{ copy.title }}</DialogTitle>
				<!-- The field is the only thing here that takes focus, and it holds it from
				     the moment this opens, so there is no focused state to switch on: the
				     line under the row simply wears the accent while the palette is up. A
				     ring around the field would be a box fighting the rounded corners. -->
				<div class="flex items-center gap-3 border-b border-accent px-5">
					<Search class="size-5 shrink-0 text-muted" aria-hidden="true" />
					<input
						v-model="query"
						role="combobox"
						:aria-expanded="results.length > 0"
						:aria-controls="listId"
						:aria-activedescendant="activeId"
						aria-autocomplete="list"
						:aria-label="copy.title"
						:placeholder="copy.placeholder"
						class="h-16 min-w-0 flex-1 bg-transparent text-[17px] text-text outline-none placeholder:text-muted focus-visible:outline-none"
						@keydown.down.prevent="move(1)"
						@keydown.up.prevent="move(-1)"
						@keydown.enter.prevent="choose(results[highlighted])"
					/>
				</div>

				<div :id="listId" role="listbox" :aria-label="copy.title" class="min-h-0 flex-1 overflow-y-auto p-2">
					<div v-for="section in sections" :key="section.label" role="group" :aria-label="section.label" class="mb-1">
						<p class="px-3 pt-2 pb-1 text-[13px] font-bold text-muted" aria-hidden="true">{{ section.label }}</p>
						<div
							v-for="item in section.items"
							:id="item.id"
							:key="item.id"
							role="option"
							:aria-selected="item.index === highlighted"
							class="flex cursor-pointer items-center gap-3 rounded-nav px-3 py-2.5 text-[15px] text-text"
							:class="item.index === highlighted ? 'bg-accent-soft text-accent-soft-text' : ''"
							@mousemove="highlighted = item.index"
							@click="choose(item)"
						>
							<component :is="item.icon" class="size-[18px] shrink-0 opacity-75" aria-hidden="true" />
							<span class="min-w-0 flex-1 truncate font-semibold">{{ item.label }}</span>
							<span v-if="item.hint" class="truncate text-[13px] text-muted">{{ item.hint }}</span>
						</div>
					</div>
					<!-- Hidden from readers: the status line below says it. -->
					<p v-if="results.length === 0" class="px-3 py-8 text-center text-secondary" aria-hidden="true">
						{{ fill(copy.empty, { query }) }}
					</p>
				</div>

				<p class="sr-only" role="status">{{ status }}</p>

				<p class="border-t border-divider px-5 py-2.5 text-[13px] text-muted max-md:hidden">{{ copy.hint }}</p>
			</DialogContent>
		</DialogPortal>
	</DialogRoot>
</template>
