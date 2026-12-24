<script setup>
import { computed } from 'vue'
import BoardColumn from './BoardColumn.vue'
import { useTasks } from './queries'
import { useTaskActions } from './useTaskActions'
import { tasksCopy } from './copy'

/** The project's board: one column per board column, every task of the project in it. */
const props = defineProps({ project: { type: Object, required: true } })
const copy = tasksCopy.board
const { data: board, isPending, isError, refetch } = useTasks(computed(() => props.project.id))
const { move } = useTaskActions()

function drop({ taskId, columnId, afterId }) {
	const inColumn = board.value.data.filter((task) => task.column_id === columnId)
	const before = inColumn[inColumn.findIndex((task) => task.id === taskId) - 1]?.id ?? null
	const task = board.value.data.find((other) => other.id === taskId)

	// Put down where it was picked up: nothing to save.
	if (task.column_id === columnId && before === afterId) return
	move(task, columnId, afterId)
}
</script>

<template>
	<div v-if="isPending" class="flex gap-4 overflow-hidden">
		<div
			v-for="column in project.columns"
			:key="column.id"
			class="h-[320px] w-[280px] shrink-0 animate-pulse rounded-card bg-surface-subtle"
		/>
	</div>
	<div v-else-if="isError" class="panel rounded-card bg-surface p-7" role="alert">
		<h2 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.errorTitle }}</h2>
		<button type="button" class="mt-4 text-[15px] font-semibold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
	</div>
	<template v-else>
		<!-- A board with a ceiling has to admit it: a short board that looks whole is worse than a warning. -->
		<p v-if="board.meta.truncated" class="mb-4 text-[14px] text-muted" role="status">{{ copy.truncated }}</p>
		<!--
			The negative margin lets the first and last column scroll to the edge of the container
			(the page, below the 1200px the container is centred at). scroll-pl keeps the gutter on
			a phone: a snap aligns to the padding box edge, which the bleed puts at the screen edge.
		-->
		<div class="-mx-10 flex items-start gap-4 overflow-x-auto px-10 pb-4 max-md:-mx-5 max-md:snap-x max-md:scroll-pl-5 max-md:px-5">
			<BoardColumn
				v-for="column in project.columns"
				:key="column.id"
				:column="column"
				:project="project"
				:tasks="board.data.filter((task) => task.column_id === column.id)"
				@drop="drop"
			/>
		</div>
	</template>
</template>
