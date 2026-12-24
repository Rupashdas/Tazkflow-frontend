<script setup>
import { fill } from '@/lib/fill'
import { TONES } from '@/lib/tones'
import AddTask from './AddTask.vue'
import TaskCard from './TaskCard.vue'
import { tasksCopy } from './copy'

/**
 * One column of the board. It has no track behind it: on the tinted page the
 * cards are the surface and the gap between the columns does the separating.
 * A filled track would read wrong in the dark, where every soft fill is
 * lighter than a card and the cards would look sunken into it.
 */
defineProps({
	column: { type: Object, required: true },
	project: { type: Object, required: true },
	tasks: { type: Array, required: true },
})
const copy = tasksCopy.board
</script>

<template>
	<section :aria-labelledby="`column-${column.id}`" class="flex w-[280px] shrink-0 snap-start flex-col">
		<!-- px-3.5 matches a card's own padding, so the header reads off the same left edge as the titles. -->
		<header class="flex h-10 items-center gap-2.5 px-3.5">
			<span class="size-2.5 rounded-full" :class="TONES[column.color].solid" aria-hidden="true" />
			<h2 :id="`column-${column.id}`" class="truncate text-[15px] font-extrabold text-text">{{ column.name }}</h2>
			<!-- Read out as "4 tasks": on its own the number could be a limit or a position. -->
			<span class="text-[14px] text-muted" aria-hidden="true">{{ tasks.length }}</span>
			<span class="sr-only">{{ fill(copy.count, { n: tasks.length }) }}</span>
		</header>
		<ul class="flex min-h-2 flex-col gap-2">
			<li v-for="task in tasks" :key="task.id"><TaskCard :task="task" /></li>
		</ul>
		<p v-if="tasks.length === 0 && !project.me.can_contribute" class="px-3.5 py-3 text-[14px] text-muted">{{ copy.emptyColumn }}</p>
		<AddTask v-if="project.me.can_contribute" :project="project" :column="column" class="mt-2" />
	</section>
</template>
