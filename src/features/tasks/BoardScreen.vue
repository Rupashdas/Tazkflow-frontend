<script setup>
import BoardColumn from './BoardColumn.vue'
import TasksFrame from './TasksFrame.vue'
import { useTaskActions } from './useTaskActions'

/** The project's board: one column per board column, every task of the project in it. */
defineProps({ project: { type: Object, required: true } })
const { move } = useTaskActions()

function drop(tasks, { taskId, columnId, afterId }) {
	const inColumn = tasks.filter((task) => task.column_id === columnId)
	const before = inColumn[inColumn.findIndex((task) => task.id === taskId) - 1]?.id ?? null
	const task = tasks.find((other) => other.id === taskId)

	// Put down where it was picked up: nothing to save.
	if (task.column_id === columnId && before === afterId) return
	move(task, columnId, afterId)
}
</script>

<template>
	<TasksFrame v-slot="{ tasks }" :project="project">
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
				:tasks="tasks.filter((task) => task.column_id === column.id)"
				@drop="(landing) => drop(tasks, landing)"
			/>
		</div>
	</TasksFrame>
</template>
