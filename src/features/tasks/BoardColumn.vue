<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Sortable from 'sortablejs'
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
const props = defineProps({
	column: { type: Object, required: true },
	project: { type: Object, required: true },
	tasks: { type: Array, required: true },
})
const emit = defineEmits(['drop'])
const copy = tasksCopy.board

const list = ref(null)
let sortable = null
let next = null // what followed the card before it was picked up

/**
 * Sortable moves the card in the page itself, but the page belongs to Vue.
 * So the card goes back where it was, the board is told where it landed, and
 * Vue draws the new order.
 */
function onEnd({ item, from, to, newIndex }) {
	const landedAfter = to.children[newIndex - 1]?.dataset.task
	// `next` is gone if the board was drawn again mid-drag; then the card goes back
	// at the end of its column, and the answer below puts it where it belongs.
	from.insertBefore(item, next?.parentNode === from ? next : null)
	emit('drop', {
		taskId: Number(item.dataset.task),
		columnId: Number(to.dataset.column),
		afterId: landedAfter ? Number(landedAfter) : null,
	})
}

onMounted(() => {
	sortable = Sortable.create(list.value, {
		group: 'tasks',
		animation: 150,
		// On a touch screen a short hold picks a card up, so scrolling still works.
		delay: 200,
		delayOnTouchOnly: true,
		ghostClass: 'opacity-40',
		disabled: !props.project.me.can_contribute,
		// A control on a card is there to be pressed, not to drag the card by.
		// preventOnFilter would swallow the press itself, and the menu opens on it.
		filter: 'button',
		preventOnFilter: false,
		onStart: ({ item }) => (next = item.nextSibling),
		onEnd,
	})
})
watch(() => props.project.me.can_contribute, (allowed) => sortable?.option('disabled', !allowed))
onBeforeUnmount(() => sortable?.destroy())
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
		<ul ref="list" :data-column="column.id" class="flex min-h-2 flex-col gap-2">
			<li v-for="task in tasks" :key="task.id" :data-task="task.id"><TaskCard :task="task" :project="project" /></li>
		</ul>
		<p v-if="tasks.length === 0 && !project.me.can_contribute" class="px-3.5 py-3 text-[14px] text-muted">{{ copy.emptyColumn }}</p>
		<AddTask v-if="project.me.can_contribute" :project="project" :column="column" class="mt-2" />
	</section>
</template>
