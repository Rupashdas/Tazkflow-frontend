<script setup>
import { computed, ref, watch } from 'vue'
import { Search, TriangleAlert, X } from 'lucide-vue-next'
import SelectField from '@/ui/SelectField.vue'
import { useDebounced } from '@/lib/useDebounced'
import { optionsOf, PRIORITIES } from '@/features/projects/labels'
import { useTaskFilters } from './useTaskFilters'
import { tasksCopy } from './copy'

/** The row of filters above the board and the list. */
const props = defineProps({ project: { type: Object, required: true } })
const copy = tasksCopy.filters
const { filters, active, setFilters, clearFilters } = useTaskFilters()

// String(), because a repeated ?search= in the URL arrives as an array.
const searchInUrl = computed(() => String(filters.value.search ?? ''))

const search = ref(searchInUrl.value)
const { settled, now } = useDebounced(search)
watch(settled, (value) => setFilters({ search: value.trim() || undefined }))

// Back, and the Board tab itself, change the URL without building this row
// again. Comparing trimmed, so typing a space does not fight back.
watch(searchInUrl, (value) => {
	if (value === search.value.trim()) return
	search.value = value
	now(value)
})

const any = (label) => ({ value: 'any', label })
const people = computed(() => [
	any(copy.anyone),
	{ value: 'me', label: copy.me },
	{ value: 'none', label: copy.noOne },
	...props.project.members.map((person) => ({ value: String(person.id), label: person.name })),
])
const priorities = [any(copy.anyPriority), ...optionsOf(PRIORITIES)]
const pick = (key, value) => setFilters({ [key]: value === 'any' ? undefined : value })

// No now('') here: it would save the empty search while the URL still holds the
// other filters, and that second navigation would undo this one.
function clear() {
	search.value = ''
	clearFilters()
}
</script>

<template>
	<div class="mb-5 flex flex-wrap items-center gap-3">
		<label class="flex h-11 w-[220px] items-center gap-2.5 rounded-control border border-border-strong bg-surface px-3.5 max-md:w-full">
			<Search class="size-4 shrink-0 text-muted" aria-hidden="true" />
			<span class="sr-only">{{ copy.search }}</span>
			<input v-model="search" type="search" maxlength="255" :placeholder="copy.search" class="min-w-0 flex-1 bg-transparent text-[15px] text-text outline-none placeholder:text-muted" />
		</label>
		<SelectField :model-value="filters.assignee ?? 'any'" :options="people" :aria-label="copy.assignee" class="w-[170px]" @update:model-value="(value) => pick('assignee', value)" />
		<SelectField :model-value="filters.priority ?? 'any'" :options="priorities" :aria-label="copy.priority" class="w-[160px]" @update:model-value="(value) => pick('priority', value)" />
		<button
			type="button"
			:aria-pressed="Boolean(filters.overdue)"
			class="flex h-11 items-center gap-2 rounded-control border px-4 text-[15px] font-bold"
			:class="filters.overdue ? 'border-danger-text bg-danger-soft text-danger-text' : 'border-border-strong bg-surface text-secondary hover:text-text'"
			@click="setFilters({ overdue: filters.overdue ? undefined : '1' })"
		>
			<TriangleAlert class="size-4" aria-hidden="true" />
			{{ copy.overdue }}
		</button>
		<button v-if="active" type="button" class="flex h-11 items-center gap-1.5 px-2 text-[15px] font-semibold text-accent-text" @click="clear">
			<X class="size-4" aria-hidden="true" />
			{{ copy.clear }}
		</button>
	</div>
</template>
