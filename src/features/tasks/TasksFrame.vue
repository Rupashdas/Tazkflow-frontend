<script setup>
import { computed } from 'vue'
import FilterBar from './FilterBar.vue'
import { useTasks } from './queries'
import { useTaskFilters } from './useTaskFilters'
import { tasksCopy } from './copy'

/** What the board and the list share: the filters, loading, failing, and the tasks. The slot gets { tasks }. */
const props = defineProps({ project: { type: Object, required: true } })
const copy = tasksCopy.board
const { filters, active } = useTaskFilters()
const { data: board, isPending, isError, refetch } = useTasks(computed(() => props.project.id), filters)
</script>

<template>
	<FilterBar :project="project" />

	<!-- Waiting is the one thing the two screens cannot share: a board grows sideways and a list downwards. -->
	<slot v-if="isPending" name="loading">
		<div class="flex gap-4 overflow-hidden">
			<div
				v-for="column in project.columns"
				:key="column.id"
				class="h-[320px] w-[280px] shrink-0 animate-pulse rounded-card bg-surface-subtle"
			/>
		</div>
	</slot>
	<div v-else-if="isError" class="panel rounded-card bg-surface p-7" role="alert">
		<h2 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.errorTitle }}</h2>
		<button type="button" class="mt-4 text-[15px] font-semibold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
	</div>
	<template v-else>
		<!-- A board with a ceiling has to admit it: a short board that looks whole is worse than a warning. -->
		<p v-if="board.meta.truncated" class="mb-4 text-[14px] text-muted" role="status">{{ copy.truncated }}</p>
		<p v-if="active && board.data.length === 0" class="mb-4 text-secondary" role="status">{{ copy.noMatch }}</p>
		<slot :tasks="board.data" />
	</template>
</template>
