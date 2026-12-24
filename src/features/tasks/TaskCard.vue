<script setup>
import { computed, nextTick } from 'vue'
import { fill } from '@/lib/fill'
import { toast } from '@/lib/toast'
import AvatarStack from '@/ui/AvatarStack.vue'
import Menu from '@/ui/Menu.vue'
import DueDate from './DueDate.vue'
import PriorityBadge from './PriorityBadge.vue'
import { useTaskActions } from './useTaskActions'
import { useTaskPanel } from './useTaskPanel'
import { tasksCopy } from './copy'

/** One task on the board. Flat at rest and lifting on hover, the way a project tile does, because it opens. */
const props = defineProps({
	task: { type: Object, required: true },
	project: { type: Object, required: true },
})
const copy = tasksCopy.card
const { move } = useTaskActions()
const { taskLink } = useTaskPanel()

const moves = computed(() =>
	props.project.columns.map((column) => ({
		label: column.name,
		checked: column.id === props.task.column_id,
		run: () => moveTo(column),
	})),
)

/**
 * The card is drawn again in its new column, so the button this menu was opened
 * from has gone by the time the menu closes, and the focus Reka hands back to it
 * falls to the page. The card's new button answers to the same task, so it can be
 * found and given the focus instead. A move that failed leaves the first button
 * where it was, and the same line finds that one.
 *
 * It also says what it did. Dragging shows itself; this does not, and only the
 * menu comes through here, so no drag raises one of these.
 */
async function moveTo(column) {
	const { id, title } = props.task
	if (await move(props.task, column.id)) toast(fill(copy.moved, { title, column: column.name }))
	await nextTick()
	document.querySelector(`[data-menu-for="${id}"]`)?.focus()
}
</script>

<template>
	<article class="panel relative rounded-control bg-surface p-3.5 transition-shadow hover:shadow-popover">
		<div class="flex items-start gap-1">
			<h3 class="min-w-0 flex-1 text-[15px] leading-snug font-semibold break-words text-text">
				<!-- ::after covers the card, so the whole card opens the task. -->
				<RouterLink :to="taskLink(task.id)" draggable="false" class="after:absolute after:inset-0 after:rounded-control">{{ task.title }}</RouterLink>
			</h3>
			<!-- Dragging needs a mouse or a finger; this does the same from the keyboard. -->
			<Menu v-if="project.me.can_contribute" :label="fill(copy.moveLabel, { title: task.title })" :heading="copy.moveTo" :items="moves" :data-menu-for="task.id" class="relative z-10 -mt-1.5 -mr-1.5" />
		</div>
		<div class="mt-3 flex min-h-7 items-center gap-2.5">
			<PriorityBadge :priority="task.priority" />
			<DueDate v-if="task.due_date" :task="task" />
			<AvatarStack v-if="task.assignees.length" :people="task.assignees" :max="3" class="ml-auto" />
		</div>
	</article>
</template>
